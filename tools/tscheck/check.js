// Kiểm tra bảng công (trang công khai, KHÔNG cần đăng nhập, KHÔNG lưu gì lên máy chủ).
// Logic thuần — dùng chung cho trang tools/tscheck/ và kiểm thử node (test/client/tscheck.test.mjs).
// Đọc file mẫu Schindler bằng TsExcel.parseTimesheet (giống "Nhập bảng công từ Excel" của Admin / giám sát),
// kiểm tra theo định dạng + quy tắc tính giờ (LaborVN) và gợi ý sửa; file chuẩn hoá xuất bằng TsExcel.buildTimesheet
// (giống "Xuất Excel" của Timesheet cá nhân). Không có danh sách nhân viên / dự án (không đăng nhập) nên không đối chiếu
// mã NV với EE Data hay WBS với danh sách dự án — phần đó do người nhập / Admin kiểm tra khi nộp.
(function (root) {
  'use strict';
  const node = typeof require === 'function' && typeof module !== 'undefined';
  const LaborVN = node ? require('../timesheet/labor.js') : root.LaborVN;
  const TS = node ? require('../timesheet/tsexcel.js') : root.TsExcel;

  const HR_WBS = ['PAID LEAVE', 'UNPAID LEAVE', 'TRAINING-NI', 'TRAINING-EI', 'MEETINGS'];
  const LEAVE_WBS = { '6010': 'PAID LEAVE', '6090': 'UNPAID LEAVE' };
  const MAX_SHIFT = 16;
  const pad = (n) => String(n).padStart(2, '0');
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/, TIME_RE = /^\d{1,2}:\d{2}$/;
  const realDate = (d) => DATE_RE.test(d || '') && new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10))).getUTCDate() === +d.slice(8, 10);
  const dmy = (d) => d.split('-').reverse().join('/');
  const fmtH = (h) => String(Math.round(h * 100) / 100).replace('.', ',');
  const plain = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();
  const top = (arr) => { const m = new Map(); arr.filter(Boolean).forEach(x => m.set(x, (m.get(x) || 0) + 1)); return [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || ''; };
  // kỳ lương "tháng M" = 16 tháng trước → 15 tháng M
  const rangeOf = (p) => { const [y, m] = p.split('-').map(Number); const py = m === 1 ? y - 1 : y, pm = m === 1 ? 12 : m - 1; return { start: `${py}-${pad(pm)}-16`, end: `${y}-${pad(m)}-15` }; };
  const periodOfDate = (d) => { let y = +d.slice(0, 4), m = +d.slice(5, 7); if (+d.slice(8, 10) >= 16) { m++; if (m > 12) { m = 1; y++; } } return `${y}-${pad(m)}`; };
  const addDays = (d, n) => { const t = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10) + n)); return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`; };
  const weekday = (d) => new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10))).getUTCDay();
  const hm = (s) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '')); return m ? +m[1] + +m[2] / 60 : null; };
  const span = (e) => { const a = hm(e.startTime), b = hm(e.endTime); if (a === null || b === null) return 0; let d = b - a; if (d < 0) d += 24; return d; };
  const hoursOf = (e) => Math.max(0, span(e) - (parseFloat(e.breakTime) || 0));
  const cellVal = (v) => (v && typeof v === 'object' && !(v instanceof Date) ? ('result' in v ? v.result : Array.isArray(v.richText) ? v.richText.map(t => t.text).join('') : 'text' in v ? v.text : null) : v);
  const meta = (code) => TS.ACT_META.find(a => a.id === String(code));
  const codeLabel = (code) => { const m = meta(code); return m ? m.desc.split(' (')[0] : String(code); };

  // ---------- đọc ----------
  // sheet: worksheet ExcelJS (hoặc giả lập) → bảng công để kiểm tra
  function readSheet(sheet, file) {
    const p = TS.parseTimesheet(sheet);
    const L = TS.layoutOf(sheet);
    const isX = (r, c) => String(cellVal(sheet.getRow(r).getCell(c).value) == null ? '' : cellVal(sheet.getRow(r).getCell(c).value)).trim().toLowerCase() === 'x';
    const rows = p.entries.map((e, i) => {
      const r = { date: e.date, startTime: e.startTime, endTime: e.endTime, breakTime: e.breakTime, activityCode: e.activityCode, projectName: e.projectName,
        workNumber: e.workNumber, remarks: e.remarks, dutyHour: e.dutyHour || '', excel: e.excel, row: e.row, id: i + 1, marks: [] };
      if (L) r.marks = [...new Set(Object.keys(L.acts).filter(c => isX(e.row, +c)).map(c => L.acts[c]))];
      return r;
    });
    // dòng có giờ / dấu x nhưng KHÔNG đọc được ngày → bị bỏ qua khi đọc (chỉ đọc được khi nhận ra bố cục theo tiêu đề)
    const skipped = [];
    if (L) {
      const have = new Set(p.entries.map(e => e.row));
      for (let r = 10; r <= (sheet.rowCount || 200); r++) {
        if (have.has(r)) continue;
        const v = (c) => cellVal(sheet.getRow(r).getCell(c).value);
        if ([1, 2, 3, 4, 5, 6].some(c => /^total/i.test(String(v(c) || '').trim()))) break;      // hết bảng (dòng Total, chữ ký)
        const t = (c) => { const x = v(c); return x != null && x !== '' && x !== 0; };
        if (t(L.from) || t(L.to) || Object.keys(L.acts).some(c => isX(r, +c))) skipped.push({ row: r, date: String(v(L.date) == null ? '' : v(L.date)) });
      }
    }
    return { file: file || '', name: p.name, empId: p.empId, position: p.position, dept: p.dept, period: p.period, layout: p.layout,
      sch: LaborVN.DEFAULT_SCHEDULE, rows, del: new Set(), skipped };
  }
  const liveRows = (doc) => doc.rows.filter(r => !doc.del.has(r.id));
  const entryOf = (r) => ({ ...r, otMode: 'auto', otType: 'NORMAL' });

  // ---------- kiểm tra ----------
  // → { file: [{lv: 'err'|'warn'|'info', t, fix?}], per: Map id → {issues[], warns[], bd}, totals: {normal, ot}, nErr, nWarn }
  // fix = { t: nội dung gợi ý, apply(), manual?: chỉ áp dụng khi bấm từng gợi ý (không nằm trong "Sửa tất cả") }
  function analyse(doc) {
    const file = [];
    const F = (lv, t, fix) => file.push({ lv, t, fix });
    const rows = liveRows(doc);
    const dated = rows.filter(r => realDate(r.date));
    const byDates = top(dated.map(r => periodOfDate(r.date)));

    if (!String(doc.name || '').trim()) F('err', 'Thiếu họ tên nhân viên (ô E3)');
    if (!String(doc.empId || '').trim()) F('err', 'Thiếu mã nhân viên (ô E4)');
    else if (!/^\d{4,10}$/.test(String(doc.empId).trim())) F('warn', `Mã nhân viên "${doc.empId}" không phải dãy số — kiểm tra lại ô E4`);
    if (!String(doc.position || '').trim()) F('warn', 'Chưa ghi chức danh (Position)');
    if (!doc.period) F('err', 'Không đọc được tháng của bảng công (ô MONTH)', byDates ? { t: `Dùng kỳ lương tháng ${byDates.slice(5)}/${byDates.slice(0, 4)} (theo ngày trong file)`, apply: () => { doc.period = byDates; } } : null);
    const range = doc.period ? rangeOf(doc.period) : null;
    if (range && byDates && byDates !== doc.period) {
      const out = dated.filter(r => r.date < range.start || r.date > range.end).length;
      if (out * 2 > dated.length) F('err', `Ô MONTH ghi tháng ${doc.period.slice(5)}/${doc.period.slice(0, 4)} nhưng phần lớn ngày chấm công thuộc kỳ tháng ${byDates.slice(5)}/${byDates.slice(0, 4)} (kỳ lương tính từ ngày 16 tháng trước đến ngày 15 tháng này)`,
        { t: `Đổi tháng thành ${byDates.slice(5)}/${byDates.slice(0, 4)}`, apply: () => { doc.period = byDates; } });
    }
    if (doc.layout !== '2026') F('warn', 'File dùng mẫu bảng công cũ (chưa có cột "Số giờ trực Standby") — tải file đã chuẩn hoá để có mẫu 2026');
    (doc.skipped || []).forEach(s => F('err', `Dòng Excel ${s.row} có giờ / dấu x nhưng ngày${s.date ? ` "${s.date}"` : ''} không đọc được — dòng này bị bỏ qua; ghi ngày dạng ngày (dd/mm/yyyy)`));
    if (!rows.length) F('err', 'Không có dòng chấm công nào (dữ liệu bắt đầu từ dòng 10)');

    const bds = LaborVN.breakdownAll(rows.map(entryOf), doc.sch, hoursOf);
    const byDay = new Map();
    rows.forEach(r => { if (!byDay.has(r.date)) byDay.set(r.date, []); byDay.get(r.date).push(r); });
    const wbsOf = (r) => String(r.workNumber || '').trim();
    const projRows = rows.filter(r => { const m = meta(r.activityCode); return m && m.cat !== 'HR' && wbsOf(r); });
    // tên dự án hay dùng nhất của mỗi WBS trong file
    const nameOfWbs = new Map();
    [...new Set(projRows.map(wbsOf))].forEach(w => nameOfWbs.set(w.toUpperCase(), top(projRows.filter(r => wbsOf(r).toUpperCase() === w.toUpperCase()).map(r => String(r.projectName || '').trim()))));
    const seen = new Map();
    const per = new Map();
    let normal = 0, ot = 0;

    rows.forEach(r => {
      const issues = [], warns = [];
      const I = (t, fix) => issues.push({ t, fix }), W = (t, fix) => warns.push({ t, fix });
      const code = String(r.activityCode || ''), m = meta(code), leave = LaborVN.LEAVE_CODES.includes(code), unpaid = code === '6090';
      const delRow = { t: 'Bỏ dòng này', manual: true, apply: () => { doc.del.add(r.id); } };
      const wbs = wbsOf(r);

      if (!DATE_RE.test(r.date || '')) I('Chưa có ngày');
      else if (!realDate(r.date)) I(`Ngày ${dmy(r.date)} không có thật — kiểm tra lại ngày`);
      else if (range && (r.date < range.start || r.date > range.end)) I(`Ngày ${dmy(r.date)} ngoài kỳ lương ${dmy(range.start)} – ${dmy(range.end)}`, delRow);

      const hasTimes = TIME_RE.test(r.startTime || '') && TIME_RE.test(r.endTime || '');
      if (!unpaid && !hasTimes) I('Thiếu giờ vào / giờ ra');
      else if (!unpaid && r.startTime === r.endTime) I('Giờ vào trùng giờ ra', delRow);
      const brk = parseFloat(r.breakTime) || 0;
      if (hasTimes && brk < 0) I('Giờ nghỉ âm', { t: 'Đặt giờ nghỉ = 0', apply: () => { r.breakTime = '0'; r.excel = null; } });
      else if (hasTimes && r.startTime !== r.endTime && brk >= span(r)) I(`Giờ nghỉ (${fmtH(brk)}h) không nhỏ hơn thời gian vào – ra (${fmtH(span(r))}h)`);
      if (!unpaid && hasTimes && hoursOf(r) > MAX_SHIFT) I(`Ca dài ${fmtH(hoursOf(r))} giờ (quá ${MAX_SHIFT} giờ) — kiểm tra giờ vào / ra`);

      // mã công việc: đúng một dấu "x" ở các cột mã công việc
      if ((r.marks || []).length > 1) {
        I(`Đánh dấu "x" ở ${r.marks.length} mã công việc (${r.marks.join(', ')}) — mỗi dòng chỉ một mã; tách thành nhiều dòng nếu làm nhiều việc`,
          { t: `Giữ mã ${codeLabel(r.marks[0])}`, manual: true, apply: () => { r.activityCode = r.marks[0]; r.marks = [r.marks[0]]; } });
      } else if (!m) {
        const ok = (x) => meta(x.activityCode) && !LaborVN.LEAVE_CODES.includes(String(x.activityCode));
        const sug = top(rows.filter(x => x !== r && ok(x) && wbs && wbsOf(x) === wbs).map(x => String(x.activityCode))) || top(rows.filter(x => x !== r && ok(x)).map(x => String(x.activityCode)));
        I('Chưa đánh dấu "x" mã công việc (cột Activities)', sug ? { t: `Mã ${codeLabel(sug)}`, apply: () => { r.activityCode = sug; r.marks = [sug]; } } : null);
      }

      // dự án / WBS
      if (leave) {
        const want = LEAVE_WBS[code];
        if (want && !wbs) W(`Dòng nghỉ (${code}) nên ghi Work Number "${want}"`, { t: `Ghi ${want}`, apply: () => { r.workNumber = want; } });
      } else if (m && m.cat === 'HR') {
        if (!wbs) W('Hoạt động ngoài dự án (họp, huấn luyện, việc khác) nên ghi Work Number: ' + HR_WBS.slice(2).join(' / '));
      } else if (m) {
        if (!wbs) {
          const sug = top((byDay.get(r.date) || []).filter(x => x !== r && meta(x.activityCode) && meta(x.activityCode).cat !== 'HR').map(wbsOf))
            || [...nameOfWbs.entries()].filter(([, n]) => n && plain(n) === plain(r.projectName)).map(([w]) => w)[0]
            || top(projRows.map(wbsOf));
          I('Thiếu Work Number (WBS / mã dự án)', sug ? { t: `WBS ${sug}${nameOfWbs.get(sug.toUpperCase()) ? ' — ' + nameOfWbs.get(sug.toUpperCase()) : ''}`, apply: () => { r.workNumber = sug; if (!String(r.projectName || '').trim()) r.projectName = nameOfWbs.get(sug.toUpperCase()) || ''; } } : null);
        } else {
          const nm = nameOfWbs.get(wbs.toUpperCase()) || '';
          if (!String(r.projectName || '').trim()) W('Thiếu tên dự án (Project Name)', nm ? { t: `Ghi "${nm}"`, apply: () => { r.projectName = nm; } } : null);
          else if (nm && plain(nm) !== plain(r.projectName)) W(`Cùng WBS ${wbs} nhưng tên dự án khác các dòng còn lại ("${nm}")`, { t: `Dùng "${nm}"`, apply: () => { r.projectName = nm; } });
          if (/\s/.test(wbs)) W('Work Number có khoảng trắng', { t: `Ghi ${wbs.replace(/\s+/g, '')}`, apply: () => { r.workNumber = wbs.replace(/\s+/g, ''); } });
        }
      }

      // ca đi qua trọn giờ trưa mà không trừ nghỉ (gợi ý như form chấm công của Timesheet)
      if (!leave && hasTimes && brk === 0 && LaborVN.coversLunch(r.startTime, r.endTime) && hoursOf(r) > 5)
        W('Ca đi qua giờ nghỉ trưa 12:00–13:00 nhưng giờ nghỉ = 0 — thường ghi Nghỉ 1 giờ', { t: 'Ghi nghỉ 1 giờ', manual: true, apply: () => { r.breakTime = '1'; r.excel = null; } });

      // trùng giờ / trùng dòng trong cùng ngày
      (byDay.get(r.date) || []).forEach(o => {
        if (o === r || o.id > r.id || unpaid || String(o.activityCode) === '6090' || !hasTimes || !TIME_RE.test(o.startTime || '') || !TIME_RE.test(o.endTime || '')) return;
        const s1 = hm(r.startTime), e1 = s1 + span(r), s2 = hm(o.startTime), e2 = s2 + span(o);
        if (s1 < e2 && s2 < e1) W(`Trùng giờ với dòng ${o.startTime}–${o.endTime} phía trên (cùng ngày)`);
      });
      const key = [r.date, r.startTime, r.endTime, code, wbs.toUpperCase()].join('|');
      if (seen.has(key)) W('Dòng lặp lại (giống hệt một dòng phía trên)', delRow); else seen.set(key, r.id);

      // giờ thường / OT ghi trong Excel so với quy tắc (Bộ luật Lao động, lịch làm việc đã chọn)
      const bd = bds.get(r.id) || {};
      const n = bd.NORMAL || 0, o = Object.keys(bd).filter(k => k !== 'NORMAL').reduce((a, k) => a + bd[k], 0);
      normal += n; ot += o;
      if (r.excel && (r.excel.normal || Object.keys(r.excel.ot || {}).length)) {
        const xo = Object.values(r.excel.ot || {}).reduce((a, v) => a + v, 0);
        const okN = Math.abs(r.excel.normal - n) <= 0.26, okO = Math.abs(xo - o) <= 0.26;
        const cats = Object.keys(bd).filter(k => k !== 'NORMAL'), xcats = Object.keys(r.excel.ot || {});
        if (!okN || !okO) W(`Excel ghi ${fmtH(r.excel.normal)}h thường + ${fmtH(xo)}h OT; theo quy tắc là ${fmtH(n)}h thường + ${fmtH(o)}h OT${cats.length ? ' (' + cats.map(k => `${k} ${fmtH(bd[k])}h`).join(', ') + ')' : ''} — file chuẩn hoá tính lại theo quy tắc`);
        else if (o > 0 && cats.join() !== xcats.sort().join()) W(`Loại OT trong Excel (${xcats.join(', ') || '—'}) khác quy tắc (${cats.join(', ')}) — file chuẩn hoá tính lại theo quy tắc`);
      }
      per.set(r.id, { issues, warns, bd });
    });

    // ngày làm việc trong kỳ chưa có dòng nào (chỉ nhắc — có thể là ngày nghỉ thật)
    if (range && rows.length) {
      const miss = [];
      for (let d = range.start; d <= range.end; d = addDays(d, 1)) {
        if (byDay.has(d) || LaborVN.isRestDay(d, doc.sch) || LaborVN.isHoliday(d, doc.sch)) continue;
        miss.push(d);
      }
      if (miss.length) F('info', `${miss.length} ngày làm việc trong kỳ chưa có dòng chấm công: ${miss.slice(0, 12).map(d => d.slice(8) + '/' + d.slice(5, 7)).join(', ')}${miss.length > 12 ? '…' : ''} — nghỉ thì chấm dòng nghỉ (6010 / 6020 / 6090)`);
      const hol = LaborVN.holidaysBetween(range.start, range.end, doc.sch).filter(h => !byDay.has(h.date) && !LaborVN.isRestDay(h.date, doc.sch));
      if (hol.length) F('info', `Ngày lễ trong kỳ chưa chấm: ${hol.map(h => `${dmy(h.date).slice(0, 5)} (${h.name})`).join(', ')} — chấm mã 6010, Work Number PAID LEAVE`);
    }

    const nErr = file.filter(x => x.lv === 'err').length + [...per.values()].reduce((a, x) => a + x.issues.length, 0);
    const nWarn = file.filter(x => x.lv === 'warn').length + [...per.values()].reduce((a, x) => a + x.warns.length, 0);
    return { file, per, totals: { normal, ot }, nErr, nWarn };
  }

  // các gợi ý tự áp dụng được (không gồm gợi ý "manual" như bỏ dòng, chọn 1 trong nhiều mã)
  function autoFixes(doc, a) {
    a = a || analyse(doc);
    return [...a.file.filter(x => x.fix && !x.fix.manual).map(x => x.fix),
      ...[...a.per.values()].flatMap(x => [...x.issues, ...x.warns].filter(i => i.fix && !i.fix.manual).map(i => i.fix))];
  }
  // áp dụng mọi gợi ý tự động, nhiều lượt (sửa xong tháng / WBS có thể lộ ra gợi ý khác) → số gợi ý đã áp dụng
  function applyAll(doc) {
    let n = 0;
    for (let pass = 0; pass < 4; pass++) {
      const list = autoFixes(doc);
      if (!list.length) break;
      list.forEach(f => { f.apply(); n++; });
    }
    return n;
  }

  // dữ liệu cho TsExcel.buildTimesheet: các dòng (tự phân loại giờ theo quy tắc) + bdOf
  function exportData(doc) {
    const entries = liveRows(doc).filter(r => realDate(r.date)).map(r => ({
      id: r.id, date: r.date, startTime: TIME_RE.test(r.startTime || '') ? r.startTime : '', endTime: TIME_RE.test(r.endTime || '') ? r.endTime : '',
      breakTime: String(parseFloat(r.breakTime) || 0), activityCode: String(r.activityCode || ''), projectName: r.projectName || '', workNumber: String(r.workNumber || '').trim(),
      remarks: r.remarks || '', dutyHour: r.dutyHour || '0', otMode: 'auto', otType: 'NORMAL' }));
    const bds = LaborVN.breakdownAll(entries.map(e => ({ ...e })), doc.sch, hoursOf);
    const month = doc.period || (entries[0] ? periodOfDate(entries[0].date) : '');
    return { entries, bdOf: (e) => bds.get(e.id) || {}, month, profile: { name: doc.name || '', empId: doc.empId || '', position: doc.position || '', dept: doc.dept || '' } };
  }

  const api = { readSheet, analyse, autoFixes, applyAll, exportData, rangeOf, periodOfDate, hoursOf, liveRows, HR_WBS };
  if (node && module.exports) module.exports = api; else root.TsCheck = api;
})(typeof window !== 'undefined' ? window : globalThis);
