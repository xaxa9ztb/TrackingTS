// Quản lý dự án — mô hình dữ liệu + nhập / xuất Excel (theo file "Quản lý Lắp đặt NI" đang dùng).
//
// File Excel gồm 2 sheet:
//   "Nhân sự" — Fitter allocation: mỗi dòng một fitter, mỗi cột một ngày; tên dự án ghi trong ô và kéo dài
//               bằng ô gộp (merge) HOẶC tô cùng màu (tên có thể nằm giữa đoạn tô màu). Ô màu xám = dự kiến.
//   "Plan"    — Lịch trình dự án (bảng Excel): thông số thang, hàng về, bàn giao hố, lắp đặt, nhân sự, giám sát.
//               Cột ngày có thể là ngày thật, chữ "25.10.2026", hoặc trạng thái ("xong", "đã về", "chưa có"…).
//
// Nhập: dùng SheetJS (js/xlsx.full.min.js) — ExcelJS lỗi khi đọc file có bảng Excel (ListObject).
// Xuất: dùng ExcelJS (ghi được màu, ô gộp, độ rộng cột) — tái tạo đúng 2 sheet trên để vẫn dùng Excel như cũ.
// File JS thuần: chạy trong trình duyệt (window.PMIO) và Node (kiểm thử).
(function (root) {
    'use strict';

    // ---------------- tiện ích ----------------
    const pad = (n) => String(n).padStart(2, '0');
    const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
    const isISO = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
    // Số ngày Excel ↔ 'YYYY-MM-DD' — tính theo UTC (không phụ thuộc múi giờ máy, tránh lệch 1 ngày)
    const serialToISO = (n) => { const d = new Date(Math.round((Math.floor(n) - 25569) * 864e5)); return iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); };
    const isoToUTCDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
    const addDays = (s, n) => { const d = isoToUTCDate(s); d.setUTCDate(d.getUTCDate() + n); return iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); };
    const daysBetween = (a, b) => { const out = []; for (let d = a; d <= b; d = addDays(d, 1)) out.push(d); return out; };
    const validDate = (y, m, d) => { if (m < 1 || m > 12 || d < 1 || d > 31) return false; const t = isoToUTCDate(iso(y, m, d)); return t.getUTCMonth() === m - 1 && t.getUTCDate() === d; };
    const fmtVN = (s) => (isISO(s) ? s.split('-').reverse().join('/') : '');
    const plain = (s) => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd')
        .replace(/[^a-z0-9]+/g, ' ').trim();
    let seq = 0;
    const uid = (p) => p + Date.now().toString(36) + (seq++).toString(36) + Math.random().toString(36).slice(2, 5);

    // ---------------- mô hình ----------------
    // Mốc tiến độ: { date: 'YYYY-MM-DD' | '', done: bool, note: '' , check?: 'YYYY-MM-DD' (gợi ý khi ngày có thể nhập nhầm định dạng) }
    const MILESTONES = [
        { key: 'factory', label: 'Xuất xưởng đã xác nhận', short: 'Xuất xưởng' },
        { key: 'port', label: 'Về đến cảng', short: 'Về cảng' },
        { key: 'arrival', label: 'Thời gian hàng về dự kiến', short: 'Hàng về' },
        { key: 'shaftReady', label: 'Thời gian XD bàn giao hố', short: 'XD giao hố' },
        { key: 'ownerStart', label: 'Thời gian Chủ nhà yêu cầu lắp đặt', short: 'CĐT yêu cầu lắp' },
        { key: 'teamStart', label: 'Kế hoạch Team nhận hố', short: 'Team nhận hố' },
        { key: 'mechDone', label: 'Xong lắp cơ khí', short: 'Xong cơ khí' },
        { key: 'testReady', label: 'Sẵn sàng test', short: 'Sẵn sàng test' },
        { key: 'sais', label: 'SAIS — nghiệm thu nội bộ', short: 'SAIS' },
        { key: 'inspect', label: 'Kiểm định (trước khi bàn giao khách hàng)', short: 'Kiểm định' },
        { key: 'handover', label: 'Kế hoạch bàn giao (nếu có)', short: 'Bàn giao' },
    ];
    // Lọc dự án theo mốc: key = mốc cần xét ('' = bất kỳ mốc nào), cond = tình trạng của mốc đó so với hôm nay t
    //   next7 / next30: đến hạn trong 7 / 30 ngày tới (chưa xong) · month: rơi vào tháng này · overdue: đã qua chưa xác nhận
    //   done: đã xác nhận xong · pending: có ngày, chưa xong · nodate: chưa có ngày · '' : chỉ cần mốc có ngày hoặc đã xong
    const MS_CONDS = [['', 'Có ngày'], ['next7', 'Đến hạn 7 ngày tới'], ['next30', 'Đến hạn 30 ngày tới'], ['month', 'Trong tháng này'],
        ['overdue', 'Đã qua, chưa xác nhận'], ['pending', 'Có ngày, chưa xong'], ['done', 'Đã xong'], ['nodate', 'Chưa có ngày']];
    function msMatch(p, key, cond, t) {
        if (!key && !cond) return true;
        if (/^ph:/.test(key || '')) {                                        // giai đoạn: tình trạng xét theo ngày kết thúc giai đoạn
            const sp = phaseSpan(p, key); if (cond === 'nodate') return !sp; if (!sp) return false;
            if (!cond || cond === 'pending' || cond === 'done') return true;
            const plus = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
            if (cond === 'month') return sp[0].slice(0, 7) <= t.slice(0, 7) && sp[1].slice(0, 7) >= t.slice(0, 7);
            if (cond === 'overdue') return sp[1] < t;
            const n = cond === 'next7' ? 7 : 30; return sp[0] <= plus(t, n) && sp[1] >= t;
        }
        const plus = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
        const ok = (v) => {
            v = v || {};
            const d = v.date || '';
            switch (cond) {
                case 'next7': return !!d && !v.done && d >= t && d <= plus(t, 7);
                case 'next30': return !!d && !v.done && d >= t && d <= plus(t, 30);
                case 'month': return !!d && d.slice(0, 7) === t.slice(0, 7);
                case 'overdue': return !!d && !v.done && d < t;
                case 'pending': return !!d && !v.done;
                case 'done': return !!v.done;
                case 'nodate': return !d && !v.done;
                default: return !!d || !!v.done;
            }
        };
        const keys = key ? [key] : MILESTONES.map(m => m.key);
        return cond === 'nodate' && !key ? keys.every(k => ok(p[k])) : keys.some(k => ok(p[k]));
    }
    // Lọc theo KHOẢNG THỜI GIAN của một mốc (VD dự án có "Team nhận hố" trong Quý 1/2027) + sắp xếp theo ngày mốc
    //   mã khoảng: m0 / m1 (tháng này / tới), q0 / q1 (quý này / tới), Q:2027-1 (quý cụ thể), M:2027-03 (tháng cụ thể), Y:2027, custom
    function periodOptions(t) {
        const y = +t.slice(0, 4), q = Math.floor((+t.slice(5, 7) - 1) / 3) + 1, out = [['', 'Mọi thời gian'], ['m0', 'Tháng này'], ['m1', 'Tháng tới'], ['q0', 'Quý này'], ['q1', 'Quý tới']];
        for (let k = -2; k < 8; k++) { const i = q - 1 + k, qq = ((i % 4) + 4) % 4 + 1, yy = y + Math.floor(i / 4); out.push(['Q:' + yy + '-' + qq, 'Quý ' + qq + '/' + yy]); }
        [y, y + 1].forEach(yy => out.push(['Y:' + yy, 'Năm ' + yy]));
        out.push(['custom', 'Tự chọn từ ngày – đến ngày…']);
        return out;
    }
    function periodRange(code, t, from, to) {
        if (!code) return null;
        const iso = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);
        const end = (y, m) => iso(y, m + 1, 0);
        let y = +t.slice(0, 4), m = +t.slice(5, 7);
        const quarter = (yy, qq) => [iso(yy, qq * 3 - 2, 1), end(yy, qq * 3)];
        if (code === 'm0') return [iso(y, m, 1), end(y, m)];
        if (code === 'm1') { if (++m > 12) { m = 1; y++; } return [iso(y, m, 1), end(y, m)]; }
        const q = Math.floor((m - 1) / 3) + 1;
        if (code === 'q0') return quarter(y, q);
        if (code === 'q1') return q === 4 ? quarter(y + 1, 1) : quarter(y, q + 1);
        let r;
        if ((r = /^Q:(\d{4})-([1-4])$/.exec(code))) return quarter(+r[1], +r[2]);
        if ((r = /^M:(\d{4})-(\d{2})$/.exec(code))) return [iso(+r[1], +r[2], 1), end(+r[1], +r[2])];
        if ((r = /^Y:(\d{4})$/.exec(code))) return [iso(+r[1], 1, 1), iso(+r[1], 12, 31)];
        if (code === 'custom') { const a = from || '0000-01-01', b = to || '9999-12-31'; return a <= b ? [a, b] : [b, a]; }
        return null;
    }
    // GIAI ĐOẠN (khớp thanh Gantt): hàng = xuất xưởng → hàng về; lắp đặt = nhận hố → bàn giao (chưa có ngày bàn giao: kiểm định /
    // SAIS / sẵn sàng test / xong cơ khí, cuối cùng +30 ngày); toàn dự án = mốc sớm nhất → mốc muộn nhất
    const PHASES = [
        { key: 'ph:goods', label: 'Giai đoạn hàng (xuất xưởng → hàng về)', short: 'Giai đoạn hàng', a: ['factory', 'port', 'arrival'], b: ['arrival', 'port', 'factory'] },
        { key: 'ph:install', label: 'Giai đoạn lắp đặt → bàn giao (nhận hố → bàn giao)', short: 'Lắp đặt → bàn giao', a: ['teamStart', 'ownerStart', 'shaftReady'], b: ['handover', 'inspect', 'sais', 'testReady', 'mechDone'], plus: 30 },
        { key: 'ph:all', label: 'Toàn dự án (xuất xưởng → bàn giao)', short: 'Toàn dự án' },
    ];
    function phaseSpan(p, key) {
        const d = (k) => (p[k] && p[k].date) || '';
        if (key === 'ph:all') { const ds = MILESTONES.map(m => d(m.key)).filter(Boolean).sort(); return ds.length ? [ds[0], ds[ds.length - 1]] : null; }
        const ph = PHASES.find(x => x.key === key); if (!ph) return null;
        const a = ph.a.map(d).find(Boolean); if (!a) return null;
        let b = ph.b.map(d).find(Boolean) || (ph.plus ? addDays(a, ph.plus) : a);
        if (b < a) b = a;
        return [a, b];
    }
    // ngày của mốc key (key '' = mốc sớm nhất nằm trong khoảng, hoặc mốc sớm nhất có ngày nếu không có khoảng)
    // key là giai đoạn (ph:…): giai đoạn có giao với khoảng → trả ngày bắt đầu giai đoạn (để sắp xếp)
    function msDateIn(p, key, range) {
        if (/^ph:/.test(key || '')) { const sp = phaseSpan(p, key); return sp && (!range || (sp[0] <= range[1] && sp[1] >= range[0])) ? sp[0] : ''; }
        const keys = key ? [key] : MILESTONES.map(m => m.key);
        const ds = keys.map(k => (p[k] && p[k].date) || '').filter(d => d && (!range || (d >= range[0] && d <= range[1]))).sort();
        return ds[0] || '';
    }
    // Cột sheet "Plan" theo đúng thứ tự file gốc (khớp theo tên cột khi nhập, nên đổi thứ tự cột vẫn đọc được)
    const PLAN_COLUMNS = [
        { h: 'STT', w: 6 },
        { h: 'Tên Dự án', k: 'name', w: 22 },
        { h: 'Địa chỉ dự án', k: 'address', w: 26 },
        { h: 'Dự án tỉnh', k: 'province', t: 'yesno', w: 10 },
        { h: 'Số lượng thang', k: 'liftCount', t: 'num', w: 9 },
        { h: 'Loại thang', k: 'liftType', w: 10 },
        { h: 'Hành trình', k: 'travel', w: 10 },
        { h: 'Tải trọng', k: 'load', w: 10 },
        { h: 'Số điểm dừng', k: 'stops', t: 'num', w: 8 },
        { h: 'Xuất xưởng đã xác nhận', k: 'factory', t: 'ms', w: 13 },
        { h: 'PT vận chuyển', k: 'transport', w: 14 },
        { h: 'Về đến cảng', k: 'port', t: 'ms', w: 13 },
        { h: 'Thời gian hàng về dự kiến', k: 'arrival', t: 'ms', w: 15 },
        { h: 'Thời gian XD bàn giao hố', k: 'shaftReady', t: 'ms', w: 15 },
        { h: 'Thời gian Chủ nhà yêu cầu lắp đặt', k: 'ownerStart', t: 'ms', w: 16 },
        { h: 'Kế hoạch Team nhận hố', k: 'teamStart', t: 'ms', w: 15 },
        { h: 'Nhân sự', k: 'teamPlan', w: 18 },
        { h: 'Kế hoạch bàn giao (nếu có)', k: 'handover', t: 'ms', w: 16 },
        { h: 'Ghi chú', k: 'note', w: 28 },
        { h: 'Giám sát', k: 'supervisor', w: 13 },
        { h: 'Đã hoàn thành', k: 'done', t: 'yesno', w: 12 },
        { h: 'Xong lắp cơ khí', k: 'mechDone', t: 'ms', w: 13 },
        { h: 'Sẵn sàng test', k: 'testReady', t: 'ms', w: 13 },
        { h: 'SAIS nghiệm thu nội bộ', k: 'sais', t: 'ms', w: 13 },
        { h: 'Kiểm định', k: 'inspect', t: 'ms', w: 13 },
        { h: 'Hình thức thi công', k: 'mode', t: 'mode', w: 12 },
        { h: 'Subcon', k: 'subcon', w: 18 },
        { h: 'WBS', k: 'wbs', w: 14 },
    ];
    const emptyMs = () => ({ date: '', done: false, note: '' });
    function newProject(over) {
        const p = { id: uid('p'), name: '', address: '', province: null, liftCount: '', liftType: '', travel: '', load: '', stops: '',
            transport: '', teamPlan: '', note: '', supervisor: '', done: false, color: '', wbs: '', mode: '', subcon: '', bl: [], prog: {}, pre: {}, log: [], cm: [] };
        MILESTONES.forEach(m => { p[m.key] = emptyMs(); });
        return Object.assign(p, over || {});
    }
    const emptyData = () => ({ version: 1, updatedAt: '', fitters: [], projects: [], alloc: {}, baselines: [], subcons: [], rfqs: [] });
    // Hình thức thi công: 'in' fitter inhouse · 'sub' giao subcon · 'mix' kết hợp · '' chưa ghi
    const MODES = { in: 'Inhouse', sub: 'Subcon', mix: 'Kết hợp' };
    const parseMode = (v) => { const t = plain(v); return !t ? '' : /ket hop|mix/.test(t) ? 'mix' : /sub|thau phu|s c/.test(t) ? 'sub' : /in ?house|noi bo|fitter/.test(t) ? 'in' : ''; };
    // dữ liệu cũ / bản chung do máy khác lưu: bổ sung trường còn thiếu (mốc mới, baseline, subcon)
    function fix(d) {
        if (!d) return d;
        ['fitters', 'projects', 'baselines', 'subcons', 'rfqs'].forEach(k => { if (!Array.isArray(d[k])) d[k] = []; });
        if (!d.alloc || typeof d.alloc !== 'object') d.alloc = {};
        // Điều phối nhân sự tách khỏi Lịch trình: tên chỉ có trong lưới nhân sự (fromGrid, bản cũ) = CÔNG VIỆC RIÊNG của điều phối
        // (task: true) — không hiện ở Lịch trình dự án / Phân tích / sheet Plan; vẫn phân công, tô màu, xuất sheet Nhân sự như cũ
        d.projects.forEach(p => { if (p.fromGrid) { p.task = true; delete p.fromGrid; } });
        d.projects.forEach(p => { MILESTONES.forEach(m => { if (!p[m.key] || typeof p[m.key] !== 'object') p[m.key] = emptyMs(); }); if (p.mode == null) p.mode = ''; if (p.subcon == null) p.subcon = ''; if (!Array.isArray(p.bl)) p.bl = []; ['log', 'cm'].forEach(k => { if (!Array.isArray(p[k])) p[k] = []; }); ['prog', 'pre'].forEach(k => { if (!p[k] || typeof p[k] !== 'object' || Array.isArray(p[k])) p[k] = {}; }); });
        // baseline CHUNG (bản đầu) → chuyển thành baseline của TỪNG dự án rồi bỏ danh sách chung
        if (d.baselines.length) {
            const byId = {}; d.projects.forEach(p => { byId[p.id] = p; });
            d.baselines.slice().sort((a, b) => String(a.at).localeCompare(String(b.at))).forEach(b => {
                new Set([...Object.keys(b.ms || {}), ...Object.keys(b.al || {})]).forEach(pid => {
                    const p = byId[pid]; if (!p || p.bl.some(x => x.id === b.id + pid)) return;
                    p.bl.push({ id: b.id + pid, name: b.name || 'BL' + p.bl.length, at: b.at || '', by: b.by || '', note: b.note || '', ms: (b.ms || {})[pid] || {}, al: (b.al || {})[pid] || null });
                });
            });
            d.projects.forEach(p => p.bl.sort((x, y) => String(x.at).localeCompare(String(y.at))));   // bản cũ nhất đứng đầu
            d.baselines = [];
        }
        return d;
    }

    // ---------------- đọc giá trị ô ----------------
    const DONE_WORDS = /^(xong|da xong|da ve|roi|da roi|ok|done|hoan thanh|da hoan thanh|co|da)\b/;
    const EMPTY_WORDS = /^(chua|chua co|khong|khong co|n\/?a|-+)$/;
    // ô ngày / trạng thái → mốc. cell = ô SheetJS ({t, v, w, z}); ctx dùng cho cảnh báo
    function parseMilestone(cell, ctx, warnings) {
        const ms = emptyMs();
        if (!cell || cell.v === undefined || cell.v === null || cell.v === '') return ms;
        if (cell.t === 'n' && cell.v > 20000 && cell.v < 80000) {
            ms.date = serialToISO(cell.v);
            // Định dạng hiển thị kiểu Mỹ (tháng/ngày): người dùng Việt dễ gõ "6/11" nghĩa 6 tháng 11 nhưng Excel hiểu 11 tháng 6
            const fmt = String(cell.z || '');
            const [y, m, d] = ms.date.split('-').map(Number);
            if (/^\[?\$?[^dmy]*m{1,2}[/.\-]d/i.test(fmt) && d <= 12 && m <= 12 && d !== m) {
                ms.check = iso(y, d, m);
                warnings.push({ type: 'date', where: ctx, msg: `${ctx}: ô hiển thị “${cell.w}” đang lưu ${fmtVN(ms.date)} — có thể ý là ${fmtVN(ms.check)} (Excel định dạng tháng/ngày). Đã nhập ${fmtVN(ms.date)}, hãy kiểm tra.`, suggest: ms.check });
            }
            return ms;
        }
        const raw = String(cell.v).trim();
        const p = plain(raw);
        const dm = raw.match(/(\d{1,2})[./\-](\d{1,2})[./\-](\d{2,4})/);
        if (dm) {
            let [d, m, y] = [Number(dm[1]), Number(dm[2]), Number(dm[3])];
            if (y < 100) y += 2000;
            if (validDate(y, m, d)) ms.date = iso(y, m, d);
            else if (validDate(y, d, m)) { ms.date = iso(y, d, m); warnings.push({ type: 'date', where: ctx, msg: `${ctx}: “${raw}” không phải ngày/tháng hợp lệ — đã hiểu là ${fmtVN(ms.date)}.` }); }
            const rest = plain(raw.replace(dm[0], ''));
            if (rest && DONE_WORDS.test(rest)) ms.done = true;
            else if (rest) ms.note = raw.replace(dm[0], '').trim();
            return ms;
        }
        if (DONE_WORDS.test(p)) { ms.done = true; if (!/^(xong|da xong|da ve|roi|ok|done)$/.test(p)) ms.note = raw; return ms; }
        if (EMPTY_WORDS.test(p)) return ms;
        ms.note = raw;
        return ms;
    }
    const yesNo = (v) => { const p = plain(v); if (!p) return null; if (/^(co|yes|x|roi|xong|da|da hoan thanh|hoan thanh|true|1)$/.test(p)) return true; if (/^(khong|no|chua|false|0)$/.test(p)) return false; return null; };
    const cellText = (c) => (c && c.v !== undefined && c.v !== null ? String(c.w !== undefined && c.t !== 'n' ? c.w : c.v).trim() : '');

    // ---------------- màu ô ----------------
    const fillOf = (cell) => {
        const s = cell && cell.s;
        if (!s) return '';
        if (s.patternType && s.patternType !== 'solid') return '';
        const c = s.fgColor && s.fgColor.rgb;
        if (!c || /^(FF)?FFFFFF$/i.test(c)) return '';
        return c.length === 8 ? c.slice(2).toUpperCase() : c.toUpperCase();
    };
    // màu xám (trung tính) → "dự kiến"
    const isGray = (hex) => { if (!hex) return false; const r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16); return Math.max(r, g, b) - Math.min(r, g, b) < 12 && r < 235; };
    const TENTATIVE_FILL = 'B3B3B3';
    // bảng màu cho dự án chưa có màu (nền nhạt, chữ đậm vẫn đọc được)
    const PALETTE = ['66CCFF', 'FFCC66', '99FF99', 'FF99CC', 'B4A7F5', 'FFB27F', '7FE0C8', 'F5E26B', 'A9C8FF', 'E6A8FF', 'C2E07A', 'FF8F8F'];

    function assignColors(projects) {
        const used = new Set(projects.filter(p => p.color).map(p => p.color.replace('#', '').toUpperCase()));
        let i = 0;
        projects.forEach(p => {
            if (p.color) return;
            const free = PALETTE.find(c => !used.has(c));
            const c = free || PALETTE[i++ % PALETTE.length];
            used.add(c); p.color = '#' + c;
        });
    }

    // ---------------- khớp tên dự án (sheet Nhân sự ghi tên ngắn) ----------------
    const STOP = /\b(toa nha|du an|cong trinh|nha|biet thu)\b/g;
    function matchProject(label, projects) {
        const L = plain(label), Ls = L.replace(STOP, ' ').replace(/\s+/g, ' ').trim();
        if (!L) return { project: null, candidates: [] };
        const exact = projects.filter(p => plain(p.name) === L || (p.aliases || []).some(a => plain(a) === L));
        if (exact.length === 1) return { project: exact[0], candidates: exact };
        const wordIn = (hay, needle) => needle && (' ' + hay + ' ').includes(' ' + needle + ' ');
        const cand = projects.filter(p => { const N = plain(p.name), Ns = N.replace(STOP, ' ').replace(/\s+/g, ' ').trim(); return wordIn(N, L) || wordIn(L, N) || (Ls && Ns && (wordIn(Ns, Ls) || wordIn(Ls, Ns))); });
        return { project: cand.length === 1 ? cand[0] : null, candidates: cand };
    }

    // ---------------- NHẬP ----------------
    function findSheet(wb, re) { const n = wb.SheetNames.find(s => re.test(plain(s))); return n ? { name: n, ws: wb.Sheets[n] } : null; }

    function parseWorkbook(XLSX, wb) {
        const warnings = [], data = emptyData();
        const enc = (r, c) => XLSX.utils.encode_cell({ r, c });

        // ---- Plan ----
        const plan = findSheet(wb, /^plan|lich trinh|ke hoach/);
        if (plan) {
            const ws = plan.ws, rng = XLSX.utils.decode_range(ws['!ref'] || 'A1:A1');
            let hr = -1, cols = {};
            for (let r = rng.s.r; r <= Math.min(rng.e.r, rng.s.r + 10) && hr < 0; r++) {
                for (let c = rng.s.c; c <= rng.e.c; c++) { if (plain(cellText(ws[enc(r, c)])) === 'ten du an') { hr = r; break; } }
            }
            if (hr >= 0) {
                for (let c = rng.s.c; c <= rng.e.c; c++) {
                    const h = plain(cellText(ws[enc(hr, c)]));
                    const col = PLAN_COLUMNS.find(x => x.k && plain(x.h) === h) || PLAN_COLUMNS.find(x => x.k && h && (plain(x.h).startsWith(h) || h.startsWith(plain(x.h))));
                    if (col && !cols[col.k]) cols[col.k] = { c, col };
                }
                for (let r = hr + 1; r <= rng.e.r; r++) {
                    const nameCell = cols.name && ws[enc(r, cols.name.c)];
                    const name = cellText(nameCell);
                    if (!name) continue;
                    const p = newProject({ name });
                    const nf = fillOf(nameCell); // màu dự án (bản xuất từ ứng dụng tô ô Tên dự án)
                    if (nf && !isGray(nf)) p.color = '#' + nf;
                    Object.keys(cols).forEach(k => {
                        const { c, col } = cols[k], cell = ws[enc(r, c)];
                        const ctx = `Plan ${enc(r, c)} (${name} · ${col.h})`;
                        if (col.t === 'ms') p[k] = parseMilestone(cell, ctx, warnings);
                        else if (col.t === 'mode') p[k] = parseMode(cellText(cell));
                        else if (col.t === 'yesno') p[k] = yesNo(cellText(cell)) ?? (k === 'done' ? false : null);
                        else if (col.t === 'num') { const v = cell && cell.v; p[k] = typeof v === 'number' ? v : (cellText(cell).match(/\d+/) ? Number(cellText(cell).match(/\d+/)[0]) : ''); }
                        else if (k === 'load') { const t = cellText(cell), m = t.match(/[\d.,]+/); p[k] = m ? Number(m[0].replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.')) : t; }
                        else if (k !== 'name') p[k] = cellText(cell);
                    });
                    data.projects.push(p);
                }
            } else warnings.push({ type: 'sheet', msg: `Sheet “${plan.name}”: không tìm thấy dòng tiêu đề có cột “Tên Dự án”.` });
        } else warnings.push({ type: 'sheet', msg: 'Không có sheet “Plan” (lịch trình dự án).' });

        // ---- Nhân sự (fitter allocation) ----
        const grid = findSheet(wb, /^nhan su|fitter|allocation|dieu phoi/);
        const gridStats = { fitters: 0, days: 0, cells: 0, tentative: 0 };
        if (grid) {
            const ws = grid.ws, rng = XLSX.utils.decode_range(ws['!ref'] || 'A1:A1');
            // dòng ngày: dòng đầu tiên có ≥ 5 ô là ngày
            let dr = -1, dateCols = [];
            for (let r = rng.s.r; r <= Math.min(rng.e.r, rng.s.r + 10) && dr < 0; r++) {
                const ds = [];
                for (let c = rng.s.c; c <= rng.e.c; c++) { const x = ws[enc(r, c)]; if (x && x.t === 'n' && x.v > 30000 && x.v < 80000) ds.push({ c, date: serialToISO(x.v) }); }
                if (ds.length >= 5) { dr = r; dateCols = ds; }
            }
            if (dr >= 0) {
                // cột tên: ô "Tên" trên dòng ngày, mặc định cột ngay trước ngày đầu tiên
                let nc = dateCols[0].c - 1;
                for (let c = rng.s.c; c < dateCols[0].c; c++) if (plain(cellText(ws[enc(dr, c)])) === 'ten') nc = c;
                const merges = ws['!merges'] || [];
                const mergeAt = (r, c) => merges.find(m => r >= m.s.r && r <= m.e.r && c >= m.s.c && c <= m.e.c);
                gridStats.days = dateCols.length;
                const colorProject = {}; // màu → dự án (để gán ô tô màu không ghi tên)
                const rows = [];
                for (let r = dr + 1; r <= rng.e.r; r++) {
                    const name = cellText(ws[enc(r, nc)]);
                    if (!name) continue;
                    const fitter = { id: uid('f'), name, empId: '' };
                    data.fitters.push(fitter);
                    const days = dateCols.map(({ c, date }) => {
                        const m = mergeAt(r, c), top = m ? ws[enc(m.s.r, m.s.c)] : ws[enc(r, c)];
                        const own = ws[enc(r, c)];
                        return { date, text: cellText(top), color: fillOf(own) || fillOf(top), col: c };
                    });
                    rows.push({ fitter, days, r });
                }
                // nhãn → dự án
                const labelMap = {}, created = {};
                const projectFor = (label, color) => {
                    const key = plain(label);
                    if (labelMap[key]) return labelMap[key];
                    // chỉ khớp với dự án của sheet Plan (nhãn ngắn khác nhau trong lưới là các dự án khác nhau)
                    const { project, candidates } = matchProject(label, data.projects.filter(x => !x.fromGrid));
                    let p = project;
                    if (!p) {
                        p = newProject({ name: label, fromGrid: true });
                        data.projects.push(p);
                        created[key] = p;
                        if (candidates.length > 1) warnings.push({ type: 'match', msg: `Nhân sự: “${label}” khớp nhiều dự án (${candidates.map(c => c.name).join(', ')}) — đã tạo dự án riêng “${label}”, có thể gộp trong ứng dụng.` });
                    } else if (plain(p.name) !== key) {
                        p.aliases = (p.aliases || []).concat(label);
                    }
                    if (color && !isGray(color) && !p.color) p.color = '#' + color;
                    labelMap[key] = p;
                    return p;
                };
                rows.forEach(({ days }) => days.forEach(d => { if (d.text) { const p = projectFor(d.text, d.color); if (d.color && !isGray(d.color) && !colorProject[d.color]) colorProject[d.color] = p; } }));
                rows.forEach(({ fitter, days, r }) => {
                    const out = {};
                    // nhãn từng ngày: chữ của ô (hoặc ô gộp); ô không chữ lấy nhãn gần nhất trong đoạn cùng màu liền kề
                    days.forEach((d, i) => {
                        let label = d.text;
                        if (!label && d.color) {
                            for (let j = i - 1; j >= 0 && days[j].color === d.color; j--) if (days[j].text) { label = days[j].text; break; }
                            if (!label) for (let j = i + 1; j < days.length && days[j].color === d.color; j++) if (days[j].text) { label = days[j].text; break; }
                        }
                        if (!label && d.color && !isGray(d.color) && colorProject[d.color]) label = colorProject[d.color].name;
                        if (!label) {
                            if (d.color) warnings.push({ type: 'cell', msg: `Nhân sự ${enc(r, d.col)} (${fitter.name}, ${fmtVN(d.date)}): ô có màu nhưng không ghi dự án — bỏ qua.` });
                            return;
                        }
                        const p = projectFor(label, d.color);
                        const cellv = { p: p.id };
                        if (isGray(d.color)) { cellv.t = 1; gridStats.tentative++; }
                        out[d.date] = cellv;
                        gridStats.cells++;
                    });
                    data.alloc[fitter.id] = out;
                });
                gridStats.fitters = data.fitters.length;
                gridStats.from = dateCols[0].date; gridStats.to = dateCols[dateCols.length - 1].date;
            } else warnings.push({ type: 'sheet', msg: `Sheet “${grid.name}”: không tìm thấy dòng ngày.` });
        } else warnings.push({ type: 'sheet', msg: 'Không có sheet “Nhân sự” (điều phối fitter).' });

        // màu cho dự án chưa có màu: ưu tiên màu chưa dùng trong file
        assignColors(data.projects);
        data.updatedAt = new Date().toISOString();
        return { data, warnings, stats: { projects: data.projects.length, fromGrid: data.projects.filter(p => p.fromGrid).length, ...gridStats } };
    }

    // ---------------- XUẤT ----------------
    const WEEKDAY_FORMULA = (a) => `IF("Thứ "&WEEKDAY(${a})="Thứ 1","Chủ Nhật","Thứ "&WEEKDAY(${a}))`;
    const VN_WEEKDAY = (s) => { const w = isoToUTCDate(s).getUTCDay(); return w === 0 ? 'Chủ Nhật' : 'Thứ ' + (w + 1); };
    const thin = { style: 'thin', color: { argb: 'FFBFBFBF' } };
    const border = { top: thin, left: thin, bottom: thin, right: thin };

    // khoảng ngày có phân công (mở rộng tròn tuần T2 → CN)
    function allocRange(data) {
        let a = '', b = '';
        Object.values(data.alloc || {}).forEach(m => Object.keys(m).forEach(d => { if (!a || d < a) a = d; if (!b || d > b) b = d; }));
        return a ? { from: a, to: b } : null;
    }
    const msOut = (m) => {
        if (!m) return null;
        if (m.date && m.done) return `xong ${fmtVN(m.date)}`;
        if (m.date) return isoToUTCDate(m.date);
        if (m.done) return m.note || 'xong';
        return m.note || null;
    };

    // ---------------- XUẤT BẢNG LỊCH TRÌNH ĐANG XEM ----------------
    // list: các dự án đúng như bảng đang hiện (đã lọc + sắp xếp); o: { today, title, filter (mô tả bộ lọc), team(p), pct(p), alerts(p) → [chuỗi] }
    // Mốc: ô ngày thật (định dạng dd/mm/yyyy) tô màu như trên ứng dụng — xanh đã xong, đỏ quá hạn, vàng trong 7 ngày, cam cần kiểm tra; ghi chú mốc = chú thích ô
    const PLAN_TABLE_MS = ['factory', 'port', 'arrival', 'shaftReady', 'ownerStart', 'teamStart', 'mechDone', 'testReady', 'sais', 'inspect', 'handover'];
    function buildPlanTable(ExcelJS, list, opts) {
        const o = opts || {}, t = o.today || '';
        const wb = new ExcelJS.Workbook(); wb.creator = 'Bộ công cụ dự án — Quản lý dự án';
        const ws = wb.addWorksheet('Lịch trình', { views: [{ state: 'frozen', xSplit: 2, ySplit: 4 }], pageSetup: { paperSize: 8, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
        const msOf = (k) => MILESTONES.find(m => m.key === k);
        const cols = [['STT', 5], ['Tên dự án', 30], ['WBS', 13], ['Địa chỉ', 26], ['Tỉnh', 6], ['SL', 5], ['Loại thang', 11], ['Hành trình', 10], ['Tải trọng', 10], ['Điểm dừng', 7]];
        PLAN_TABLE_MS.forEach((k, i) => { cols.push([msOf(k).short, 12, k]); if (i === 0) cols.push(['PT vận chuyển', 12]); });
        cols.push(['Hình thức', 11], ['Subcon', 16], ['Nhân sự', 24]); if (o.pct) cols.push(['% HT', 7]);
        cols.push(['Ghi chú', 30], ['Giám sát', 14], ['Xong', 6], ['Cảnh báo', 30]);
        ws.columns = cols.map(c => ({ width: c[1] }));
        const N = cols.length;
        const thin = { style: 'thin', color: { argb: 'FFBFBFBF' } }, BOX = { top: thin, left: thin, bottom: thin, right: thin };
        const fill = (c) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: c } });
        ws.mergeCells(1, 1, 1, N); Object.assign(ws.getCell(1, 1), { value: o.title || 'LỊCH TRÌNH DỰ ÁN', font: { bold: true, size: 14 } });
        ws.mergeCells(2, 1, 2, N); Object.assign(ws.getCell(2, 1), { value: (o.filter || 'Tất cả dự án') + ' · ' + list.length + ' dự án · xuất ngày ' + (t ? fmtVN(t) : ''), font: { italic: true, color: { argb: 'FF555555' } } });
        const hr = ws.getRow(4);
        cols.forEach((c, i) => { const x = hr.getCell(i + 1); x.value = c[0]; x.font = { bold: true }; x.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; x.fill = fill(c[2] && c[2] === o.msKey ? 'FFDCE6F8' : 'FFF2F4F7'); x.border = BOX; });
        hr.height = 32;
        const ex = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null; };
        list.forEach((p, i) => {
            const r = ws.getRow(5 + i), v = [];
            const load = p.load !== '' && p.load != null ? (typeof p.load === 'number' ? p.load + 'kg' : p.load) : '';
            v.push(i + 1, p.name || '', p.wbs || '', p.address || '', p.province === true ? 'Có' : p.province === false ? 'Không' : '', p.liftCount === '' || p.liftCount == null ? '' : (isFinite(+p.liftCount) ? +p.liftCount : p.liftCount),
                p.liftType || '', p.travel || '', load, p.stops === '' || p.stops == null ? '' : (isFinite(+p.stops) ? +p.stops : p.stops));
            const msCells = {};
            PLAN_TABLE_MS.forEach((k, j) => { msCells[v.length + 1] = p[k] || {}; v.push(''); if (j === 0) v.push(p.transport || ''); });
            v.push(p.mode ? MODES[p.mode] || p.mode : '', p.mode && p.mode !== 'in' ? (p.subcon || '') : '', o.team ? o.team(p) : (p.teamPlan || ''));
            if (o.pct) { const x = o.pct(p); v.push(x == null ? '' : x / 100); }
            v.push(p.note || '', p.supervisor || '', p.done ? 'Xong' : '', (o.alerts ? o.alerts(p) : []).join('; '));
            v.forEach((val, k) => { const c = r.getCell(k + 1); c.value = val; c.border = BOX; c.alignment = { vertical: 'top', wrapText: true, horizontal: typeof val === 'number' ? 'center' : 'left' }; });
            Object.keys(msCells).forEach((ci) => {
                const m = msCells[ci], c = r.getCell(+ci), d = ex(m.date);
                if (d) { c.value = d; c.numFmt = 'dd/mm/yyyy'; } else c.value = m.done ? 'xong' : (m.note || '');
                c.alignment = { vertical: 'top', horizontal: 'center', wrapText: true };
                const col = m.check ? 'FFFFE0B2' : m.done ? 'FFE3F4E8' : m.date && t && m.date < t ? 'FFFDE2E1' : m.date && t && m.date <= addDays(t, 7) ? 'FFFFF4CC' : '';
                if (col) c.fill = fill(col);
                if (m.done && d) c.font = { color: { argb: 'FF1B7F3B' } };
                if (m.note && d) c.note = m.note;
            });
            if (o.pct) r.getCell(cols.findIndex(c => c[0] === '% HT') + 1).numFmt = '0%';
            if (p.done) r.getCell(2).font = { color: { argb: 'FF667085' } };
        });
        ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4 + list.length, column: N } };
        const lg = 6 + list.length;
        [['FFE3F4E8', 'đã xong'], ['FFFDE2E1', 'quá hạn'], ['FFFFF4CC', 'trong 7 ngày'], ['FFFFE0B2', 'cần kiểm tra ngày']].forEach(([c, s], i) => { const x = ws.getCell(lg, 2 + i * 2); x.value = s; x.fill = fill(c); x.border = BOX; });
        return wb;
    }

    function buildWorkbook(ExcelJS, data, opts) {
        const o = opts || {};
        const wb = new ExcelJS.Workbook();
        wb.creator = 'Bộ công cụ dự án — Quản lý dự án';
        const byId = {}; data.projects.forEach(p => { byId[p.id] = p; });

        // ---- Nhân sự ----
        const ws = wb.addWorksheet('Nhân sự', { views: [{ state: 'frozen', xSplit: 2, ySplit: 2 }] });
        const rg = o.from && o.to ? { from: o.from, to: o.to } : allocRange(data);
        const days = rg ? daysBetween(rg.from, rg.to) : [];
        ws.getColumn(1).width = 4; ws.getColumn(2).width = 14;
        days.forEach((d, i) => { ws.getColumn(3 + i).width = 11; });
        const r1 = ws.getRow(1), r2 = ws.getRow(2);
        r2.getCell(2).value = 'Tên';
        days.forEach((d, i) => {
            const c = 3 + i, a = ws.getRow(2).getCell(c).address;
            r1.getCell(c).value = { formula: WEEKDAY_FORMULA(a), result: VN_WEEKDAY(d) };
            r2.getCell(c).value = isoToUTCDate(d);
            r2.getCell(c).numFmt = 'dd/mm/yy';
            const sun = isoToUTCDate(d).getUTCDay() === 0;
            [r1.getCell(c), r2.getCell(c)].forEach(x => { x.alignment = { horizontal: 'center' }; x.font = { bold: true, color: { argb: sun ? 'FFC00000' : 'FF000000' } }; x.border = border; });
        });
        [r1.getCell(2), r2.getCell(2)].forEach(x => { x.font = { bold: true }; x.border = border; });
        data.fitters.forEach((f, fi) => {
            const r = 3 + fi, row = ws.getRow(r);
            row.getCell(1).value = fi + 1; row.getCell(2).value = f.name;
            row.getCell(2).font = { bold: true };
            for (let c = 1; c <= 2 + days.length; c++) row.getCell(c).border = border;
            const m = (data.alloc || {})[f.id] || {};
            // gom các ngày liền nhau cùng dự án + cùng trạng thái → 1 ô gộp có tên dự án
            let i = 0;
            while (i < days.length) {
                const v = m[days[i]];
                if (!v || !byId[v.p]) { i++; continue; }
                let j = i;
                while (j + 1 < days.length && m[days[j + 1]] && m[days[j + 1]].p === v.p && !!m[days[j + 1]].t === !!v.t) j++;
                const p = byId[v.p];
                const fill = v.t ? TENTATIVE_FILL : String(p.color || '#' + PALETTE[0]).replace('#', '').toUpperCase();
                for (let k = i; k <= j; k++) {
                    const cell = row.getCell(3 + k);
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + fill } };
                }
                const first = row.getCell(3 + i);
                first.value = p.name;
                first.alignment = { horizontal: 'center', vertical: 'middle', shrinkToFit: true };
                first.font = { bold: true };
                if (j > i) ws.mergeCells(r, 3 + i, r, 3 + j);
                i = j + 1;
            }
        });

        // ---- Plan ----
        const wp = wb.addWorksheet('Plan', { views: [{ state: 'frozen', ySplit: 1 }] });
        PLAN_COLUMNS.forEach((c, i) => { wp.getColumn(i + 1).width = c.w; });
        const hrow = wp.getRow(1);
        PLAN_COLUMNS.forEach((c, i) => {
            const x = hrow.getCell(i + 1); x.value = c.h;
            x.font = { bold: true, color: { argb: 'FFFFFFFF' } };
            x.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
            x.alignment = { wrapText: true, vertical: 'middle', horizontal: 'center' }; x.border = border;
        });
        hrow.height = 42;
        data.projects.filter(p => !p.task).forEach((p, pi) => {
            const row = wp.getRow(2 + pi);
            PLAN_COLUMNS.forEach((c, i) => {
                const x = row.getCell(i + 1);
                let v;
                if (!c.k) v = pi + 1;
                else if (c.t === 'ms') v = msOut(p[c.k]);
                else if (c.t === 'mode') v = MODES[p[c.k]] || null;
                else if (c.t === 'yesno') v = p[c.k] === true ? (c.k === 'done' ? 'Rồi' : 'có') : p[c.k] === false ? (c.k === 'done' ? 'Chưa' : 'không') : null;
                else if (c.k === 'load') v = p.load === '' || p.load == null ? null : (typeof p.load === 'number' ? `${p.load}kg` : p.load);
                else v = p[c.k] === '' || p[c.k] == null ? null : p[c.k];
                x.value = v;
                if (v instanceof Date) x.numFmt = 'dd/mm/yyyy';
                x.alignment = { vertical: 'top', wrapText: c.k === 'note' || c.k === 'address' || c.k === 'name' };
                x.border = border;
                if (c.k === 'name' && p.color) { x.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + p.color.replace('#', '').toUpperCase() } }; x.font = { bold: true }; }
            });
        });
        wp.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: PLAN_COLUMNS.length } };
        return wb;
    }

    // ---------------- GỘP THAY ĐỔI (nhiều người cùng sửa) ----------------
    // Gộp 3 chiều: base = bản chung lúc máy này đồng bộ lần cuối, local = bản trên máy, remote = bản chung mới nhất.
    // Từng dự án / fitter / ô phân công (fitter + ngày): bên nào đổi so với base thì lấy bên đó; cả hai cùng đổi
    // khác nhau → `prefer` thắng (mặc định: máy đang lưu). base = null (lần đầu kết nối): gộp theo tên.
    const stable = (v) => (v && typeof v === 'object' ? (Array.isArray(v) ? '[' + v.map(stable).join(',') + ']'
        : '{' + Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}') : JSON.stringify(v));
    const same = (a, b) => stable(a) === stable(b);
    function threeWay(b, l, r, prefer, stat) {
        const keys = new Set([...Object.keys(b), ...Object.keys(l), ...Object.keys(r)]);
        const out = {};
        keys.forEach(k => {
            const lc = !same(b[k], l[k]), rc = !same(b[k], r[k]);
            let v;
            if (!lc) v = r[k];
            else if (!rc || same(l[k], r[k])) v = l[k];
            else { v = prefer === 'remote' ? r[k] : l[k]; stat.conflicts++; }
            if (v !== undefined) out[k] = v;
        });
        return out;
    }
    const byIdMap = (arr) => { const m = {}; (arr || []).forEach(x => { m[x.id] = x; }); return m; };
    const flatAlloc = (alloc) => { const m = {}; Object.keys(alloc || {}).forEach(f => Object.keys(alloc[f] || {}).forEach(d => { m[f + '|' + d] = alloc[f][d]; })); return m; };
    // lần đầu kết nối: fitter / dự án trùng tên với bản chung → dùng id của bản chung (tránh nhân đôi)
    function remapByName(local, remote) {
        const L = JSON.parse(JSON.stringify(local)), idmap = {};
        [['fitters', 'f'], ['projects', 'p']].forEach(([k]) => {
            const rn = {}; (remote[k] || []).forEach(x => { rn[plain(x.name)] = x.id; });
            (L[k] || []).forEach(x => { const id = rn[plain(x.name)]; if (id && id !== x.id) { idmap[x.id] = id; x.id = id; } });
        });
        const alloc = {};
        Object.keys(L.alloc || {}).forEach(f => {
            const nf = idmap[f] || f; alloc[nf] = alloc[nf] || {};
            Object.keys(L.alloc[f]).forEach(d => { const v = Object.assign({}, L.alloc[f][d]); v.p = idmap[v.p] || v.p; alloc[nf][d] = v; });
        });
        L.alloc = alloc;
        return L;
    }
    function merge(base, local, remote, prefer) {
        const stat = { conflicts: 0 };
        remote = remote || emptyData();
        if (!base) { local = remapByName(local || emptyData(), remote); base = emptyData(); prefer = prefer || 'remote'; }
        local = local || emptyData();
        const order = (k, m) => {
            const ids = [];
            (remote[k] || []).forEach(x => { if (m[x.id] && !ids.includes(x.id)) ids.push(x.id); });
            (local[k] || []).forEach(x => { if (m[x.id] && !ids.includes(x.id)) ids.push(x.id); });
            return ids.map(id => m[id]);
        };
        const fm = threeWay(byIdMap(base.fitters), byIdMap(local.fitters), byIdMap(remote.fitters), prefer, stat);
        const pm = threeWay(byIdMap(base.projects), byIdMap(local.projects), byIdMap(remote.projects), prefer, stat);
        const am = threeWay(flatAlloc(base.alloc), flatAlloc(local.alloc), flatAlloc(remote.alloc), prefer, stat);
        const out = emptyData();
        out.fitters = order('fitters', fm);
        out.projects = order('projects', pm);
        out.fitters.forEach(f => { out.alloc[f.id] = {}; });
        Object.keys(am).forEach(k => {
            const i = k.indexOf('|'), f = k.slice(0, i), d = k.slice(i + 1);
            if (out.alloc[f] && pm[am[k].p]) out.alloc[f][d] = am[k]; // bỏ ô của fitter / dự án đã bị xoá
        });
        // baseline + danh sách subcon + RFQ nhà thầu phụ: gộp theo id (bên nào thêm / sửa / xoá thì lấy bên đó)
        ['baselines', 'subcons', 'rfqs'].forEach(k => {
            const m = threeWay(byIdMap(base[k]), byIdMap(local[k]), byIdMap(remote[k]), prefer, stat);
            out[k] = order(k, m);
        });
        out.updatedAt = new Date().toISOString();
        return { data: out, conflicts: stat.conflicts };
    }


    // ---------------- NHẬP CÓ CHỌN LỌC ----------------
    // Gộp dữ liệu đọc từ file (imp) vào dữ liệu hiện có (cur).
    //   opts.plan / opts.grid : nhập sheet Plan (dự án) / sheet Nhân sự (fitter + phân công)
    //   opts.mode : 'merge'     — bổ sung: thêm dự án / fitter mới, chỉ điền ô còn trống, không đổi dữ liệu đã có
    //               'overwrite' — ghi đè dữ liệu trùng: dự án trùng (WBS / tên) lấy theo file; fitter có trong file
    //                             được thay lịch đúng như file trong khoảng ngày của file
    //               'replace'   — thay toàn bộ phần đã chọn bằng dữ liệu file
    function applyImport(cur, imp, opts) {
        const o = Object.assign({ plan: true, grid: true, mode: 'merge' }, opts || {});
        const cp = (x) => JSON.parse(JSON.stringify(x));
        const S = { pAdd: 0, pUpd: 0, pDel: 0, pKept: 0, pGrid: 0, fAdd: 0, fDel: 0, cells: 0, cellsSkip: 0, cellsDel: 0 };
        if (o.mode === 'replace' && o.plan && o.grid) {
            const d = cp(imp);
            (d.projects || []).forEach(np => {   // giữ baseline đã chốt của dự án trùng WBS / tên
                const ex = (cur.projects || []).find(x => (plain(np.wbs) && plain(x.wbs) === plain(np.wbs)) || plain(x.name) === plain(np.name));
                if (ex) ['bl', 'prog', 'pre', 'log', 'cm'].forEach(k => { if (ex[k] && (Array.isArray(ex[k]) ? ex[k].length : Object.keys(ex[k]).length)) np[k] = cp(ex[k]); });
            });
            if ((cur.subcons || []).length) d.subcons = cp(cur.subcons);
            d.fitters.forEach(f => { const ex = (cur.fitters || []).find(x => x.sub && plain(x.name) === plain(f.name)); if (ex) { f.sub = true; if (ex.company) f.company = ex.company; } });
            return { data: d, summary: Object.assign(S, { all: true, pAdd: d.projects.length, fAdd: d.fitters.length, cells: Object.values(d.alloc).reduce((n, m) => n + Object.keys(m).length, 0) }) };
        }
        const out = cp(cur);
        const isEmpty = (v) => v === '' || v == null || (typeof v === 'object' && !Array.isArray(v) && !v.date && !v.note && !v.done);
        const W = (p) => plain(p.wbs);
        const findP = (ip, list) => (W(ip) && list.find(p => W(p) === W(ip))) ||
            list.find(p => plain(p.name) === plain(ip.name) || (p.aliases || []).some(a => plain(a) === plain(ip.name))) ||
            (ip.fromGrid ? matchProject(ip.name, list).project : null);
        const SKIP = new Set(['id', 'color', 'fromGrid', 'aliases', 'bl', 'prog', 'pre', 'log', 'cm']);   // dữ liệu chỉ có trong app — file Excel không ghi đè
        const pmap = {}, seen = new Set();
        // ---- Plan ----
        if (o.plan) {
            imp.projects.filter(p => !p.fromGrid).forEach(ip => {
                const ex = findP(ip, out.projects);
                if (!ex) { const np = cp(ip); out.projects.push(np); pmap[ip.id] = np.id; seen.add(np.id); S.pAdd++; return; }
                pmap[ip.id] = ex.id; seen.add(ex.id);
                let ch = false;
                Object.keys(ip).forEach(k => {
                    if (SKIP.has(k)) return;
                    const v = ip[k];
                    if (isEmpty(v) || same(ex[k], v)) return;
                    if (o.mode === 'merge' && !isEmpty(ex[k])) return;
                    ex[k] = cp(v); ch = true;
                });
                if (ex.fromGrid) delete ex.fromGrid;   // đã có trong Plan của file — không tính là cập nhật
                if (ex.task) { delete ex.task; ch = true; }   // công việc riêng của điều phối nay có trong Plan → thành dự án của Lịch trình
                if (ch) S.pUpd++;
            });
        }
        // ---- Nhân sự ----
        if (o.grid) {
            const resolveP = (ipid) => {
                if (pmap[ipid]) return pmap[ipid];
                const ip = imp.projects.find(p => p.id === ipid); if (!ip) return null;
                const ex = findP(ip, out.projects);
                if (ex) return (pmap[ipid] = ex.id);
                const np = cp(ip); out.projects.push(np); S.pGrid++; seen.add(np.id);
                return (pmap[ipid] = np.id);
            };
            const wasSub = {}; out.fitters.forEach(f => { if (f.sub) wasSub[plain(f.name)] = f; });
            if (o.mode === 'replace') { S.fDel = out.fitters.length; out.fitters = []; out.alloc = {}; }
            const r = allocRange(imp);
            imp.fitters.forEach(f => {
                let ex = out.fitters.find(x => (f.empId && x.empId && plain(x.empId) === plain(f.empId)) || plain(x.name) === plain(f.name));
                if (!ex) { ex = cp(f); const w = wasSub[plain(f.name)]; if (w) { ex.sub = true; if (w.company) ex.company = w.company; } out.fitters.push(ex); S.fAdd++; }
                else if (!ex.empId && f.empId) ex.empId = f.empId;
                const dst = out.alloc[ex.id] || (out.alloc[ex.id] = {}), src = imp.alloc[f.id] || {};
                if (o.mode === 'overwrite' && r) Object.keys(dst).forEach(d => { if (d >= r.from && d <= r.to && !src[d]) { delete dst[d]; S.cellsDel++; } });
                Object.keys(src).forEach(d => {
                    const pid = resolveP(src[d].p); if (!pid) return;
                    const v = src[d].t ? { p: pid, t: 1 } : { p: pid };
                    if (same(dst[d], v)) return;
                    if (dst[d] && o.mode === 'merge') { S.cellsSkip++; return; }
                    dst[d] = v; S.cells++;
                });
            });
        }
        // ---- Plan "thay toàn bộ": bỏ dự án không có trong file (dự án còn phân công thì giữ) ----
        if (o.plan && o.mode === 'replace') {
            const used = new Set(); Object.values(out.alloc).forEach(m => Object.values(m).forEach(v => used.add(v.p)));
            out.projects = out.projects.filter(p => {
                if (seen.has(p.id) || p.task) return true;   // công việc riêng của điều phối không thuộc Plan
                if (used.has(p.id)) { S.pKept++; return true; }
                S.pDel++; return false;
            });
        }
        assignColors(out.projects);
        out.updatedAt = new Date().toISOString();
        return { data: out, summary: S };
    }


    // ---------------- BASELINE & SAI LỆCH ----------------
    // Baseline = ảnh chụp kế hoạch lúc chốt: ngày các mốc của từng dự án + khoảng phân công (ngày đầu, ngày cuối, số ngày công).
    //   { id, name, at (ISO), by, note, ms: { projectId: { mốc: 'YYYY-MM-DD' } }, al: { projectId: { from, to, days } } }
    function allocByProject(data) {
        const out = {};
        Object.keys(data.alloc || {}).forEach(f => Object.keys(data.alloc[f] || {}).forEach(d => {
            const v = data.alloc[f][d]; if (!v || v.t) return;                 // chỉ tính phân công chính thức
            const o = out[v.p] || (out[v.p] = { from: d, to: d, days: 0 });
            if (d < o.from) o.from = d; if (d > o.to) o.to = d; o.days++;
        }));
        return out;
    }
    // Baseline của MỘT dự án (mỗi dự án chốt riêng, vào lúc kế hoạch của dự án đó được duyệt; chốt lại → thêm bản mới BL1, BL2…)
    //   { id, name: 'BL0', at (ISO), by, note, ms: { mốc: 'YYYY-MM-DD' }, al: { from, to, days } | null }
    function snapshotProject(data, p, info) {
        const i = info || {}, ms = {};
        MILESTONES.forEach(m => { const v = p[m.key]; if (v && v.date) ms[m.key] = v.date; });
        return { id: uid('b'), name: i.name || 'BL' + ((p.bl || []).length), at: i.at || new Date().toISOString(), by: i.by || '', note: i.note || '', ms, al: allocByProject(data)[p.id] || null };
    }
    const dayDiff = (a, b) => Math.round((isoToUTCDate(b) - isoToUTCDate(a)) / 864e5);
    // baseline dùng để so của một dự án: which = 'last' (bản mới nhất, mặc định) | 'first' (bản đầu tiên — kế hoạch gốc)
    const baselineOf = (p, which) => { const l = (p.bl || []); return l.length ? (which === 'first' ? l[0] : l[l.length - 1]) : null; };
    // So kế hoạch hiện tại với baseline của TỪNG dự án. Mỗi dự án: { p, bl, inBase, ms: { mốc: { base, cur, done, diff } }, al: { base, cur }, slip, slipKey }
    //   diff = số ngày lệch (dương = trễ hơn baseline); slip = lệch của mốc quan trọng nhất còn so được (bàn giao → sẵn sàng test → xong cơ khí → nhận hố)
    function variance(data, which) {
        const cur = allocByProject(data), SLIP = ['handover', 'inspect', 'sais', 'testReady', 'mechDone', 'teamStart'];
        return (data.projects || []).map(p => {
            const bl = baselineOf(p, which), b = bl ? bl.ms || {} : null, ms = {};
            MILESTONES.forEach(m => {
                const c = p[m.key] || {}, base = b ? b[m.key] || '' : '';
                ms[m.key] = { base, cur: c.date || '', done: !!c.done, diff: base && c.date ? dayDiff(base, c.date) : null };
            });
            const k = SLIP.find(x => ms[x].diff != null);
            return { p, bl, inBase: !!bl, ms, al: { base: bl ? bl.al || null : null, cur: cur[p.id] || null }, slip: k ? ms[k].diff : null, slipKey: k || '' };
        });
    }
    // Tên công ty subcon từ sheet "Subcon" của file HRMS: cột Position Title dạng "Sub_<Tên công ty>_Fitter"
    function subconNames(rows) {
        const seen = {}, out = [];
        (rows || []).forEach(r => (r || []).forEach(v => {
            const m = /^\s*Sub_(.+?)_Fitter\s*$/i.exec(String(v == null ? '' : v));
            if (!m) return;
            const name = m[1].replace(/\s+/g, ' ').trim(), k = plain(name);
            if (name && !seen[k]) { seen[k] = 1; out.push(name); }
        }));
        return out.sort((a, b) => a.localeCompare(b, 'vi'));
    }

    const api = { buildPlanTable, PLAN_TABLE_MS, merge, same, applyImport, fix, MODES, MS_CONDS, msMatch, periodOptions, periodRange, msDateIn, PHASES, phaseSpan, parseMode, snapshotProject, baselineOf, variance, allocByProject, subconNames, dayDiff, assignColors, MILESTONES, PLAN_COLUMNS, TENTATIVE_FILL, PALETTE, newProject, emptyData, emptyMs, parseWorkbook, buildWorkbook, matchProject,
        parseMilestone, plain, uid, iso, isISO, addDays, daysBetween, fmtVN, serialToISO, isoToUTCDate, allocRange, isGray };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.PMIO = api;
})(typeof window !== 'undefined' ? window : globalThis);
