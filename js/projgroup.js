// Gom dự án theo PROJECT NUMBER: mỗi thang thường là một dòng (một WBS) trong dữ liệu dự án chung; các dòng cùng
// Project Number là MỘT dự án. Dùng ở trang Quản trị / Thống kê (bảng Dự án: dòng gộp + nút ＋ xem từng thang) và
// Quản lý dự án (Lịch trình: tên dự án + tóm tắt nhanh: Project Number, số thang, điểm dừng, loại thang, tải trọng).
// Chạy trong trình duyệt (window.ProjGroup) và Node (kiểm thử).
(function (root) {
  'use strict';
  const plain = (s) => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();
  const pnOf = (r) => String((r && r.projectNumber) || '').trim();
  const num = (v) => { const m = String(v == null ? '' : v).replace(/,/g, '.').match(/\d+(\.\d+)?/); return m ? Number(m[0]) : ''; };

  // thông số thang của một dòng (cột thông số đặt tên theo file Yan_COM → nhận theo từ khoá)
  function specs(r) {
    const out = {}, sp = (r && r.specs) || {};
    Object.keys(sp).forEach((k) => {
      const key = plain(k), v = sp[k];
      if (v === '' || v == null) return;
      if (out.stops === undefined && /(^| )(number of stops|stops?|landings?|so diem dung|diem dung)( |$)/.test(key)) { const n = num(v); if (n !== '') out.stops = n; }
      else if (out.load === undefined && /(^| )(load|capacity|tai trong|rated load|kg)( |$)/.test(key)) { const n = num(v); if (n !== '') out.load = n; }
      else if (out.travel === undefined && /(^| )(travel|rise|hanh trinh|travel height)( |$)/.test(key)) out.travel = String(v).trim();
    });
    if (r && r.productLine) out.type = String(r.productLine).trim();
    return out;
  }

  // danh sách dòng → nhóm theo thứ tự xuất hiện: { key, pn, rows } (Project Number trống hoặc chỉ 1 dòng → nhóm 1 dòng)
  function groups(list) {
    const by = new Map(), out = [];
    (list || []).forEach((r) => {
      const pn = pnOf(r), k = pn ? 'pn:' + pn.toLowerCase() : 'wbs:' + String(r.wbs || out.length);
      let g = by.get(k);
      if (!g || !pn) { g = { key: k, pn, rows: [] }; if (pn) by.set(k, g); out.push(g); }
      g.rows.push(r);
    });
    return out;
  }

  // các dòng cùng Project Number với dòng có WBS w (không có PN → chỉ dòng đó)
  function siblings(list, w) {
    const W = plain(w), r = (list || []).find((x) => plain(x.wbs) === W);
    if (!r) return [];
    const pn = pnOf(r).toLowerCase();
    return pn ? list.filter((x) => pnOf(x).toLowerCase() === pn) : [r];
  }
  const byNumber = (list, pn) => { const k = String(pn || '').trim().toLowerCase(); return k ? (list || []).filter((x) => pnOf(x).toLowerCase() === k) : []; };

  // mã thang đứng đầu / cuối tên dự án (VD "PL1 - Toà A", "Toà A FL1", "Toà A (PL1, PL2)") — không phải tên dự án → bỏ khi gộp
  const LIFT = '(?:[A-Z]{1,2}L|ES|EV|TM|TC|PCCC)\\s?-?\\s?\\d{1,3}[A-Z]?';
  const LIFTS = LIFT + '(?:\\s*(?:[,&+/;]|và|and|-|–)\\s*' + LIFT + ')*';
  const HEAD_RE = new RegExp('^\\s*\\(?\\s*' + LIFTS + '\\s*\\)?\\s*(?:[-–—:_|.]\\s*)?(?=\\S)', 'i');
  const TAIL_RE = new RegExp('(?:\\s*[-–—:_|,]\\s*|\\s+)\\(?\\s*' + LIFTS + '\\s*\\)?\\s*$', 'i');
  function cleanName(n) {
    let s = String(n == null ? '' : n).trim(), prev;
    do { prev = s; s = s.replace(HEAD_RE, '').replace(TAIL_RE, '').trim(); } while (s !== prev && s);
    return s || String(n == null ? '' : n).trim();
  }
  // tên chung của dự án: tên (đã bỏ mã thang) xuất hiện nhiều nhất trong các dòng
  function name(rows) {
    const c = new Map(); (rows || []).forEach((r) => { const n = cleanName(r.projectName); if (n) c.set(n, (c.get(n) || 0) + 1); });
    // tên các thang khác nhau ở phần đuôi (VD "Toà A - THANG CUON 1" / "Toà A - THANG CUON 2"): lấy phần đầu chung (≥ 2 từ)
    if (c.size > 1) {
      const ws = [...c.keys()].map((n) => n.split(/\s+/)); let k = 0;
      while (ws.every((w) => k < w.length && plain(w[k]) === plain(ws[0][k]))) k++;
      const pre = ws[0].slice(0, k).join(' ').replace(/[\s\-–—:_|,(]+(thang cuon|thang cuốn|thang may|thang máy|thang|lift|elevator|escalator)?[\s\-–—:_|,(]*$/i, '').trim();
      // chỉ khi phần đuôi khác nhau là số hiệu thang (có chữ số / "thang", "lift"…), tránh gộp nhầm "Dự án X" / "Dự án Y"
      const tailOk = ws.every((w) => { const t = plain(w.slice(k).join(' ')); return !t || /\d/.test(t) || /\b(thang|lift|elevator|escalator)\b/.test(t); });
      if (tailOk && pre.split(/\s+/).length >= 2 && pre.length >= 4) return pre;
    }
    return [...c.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] || '';
  }
  const uniq = (a) => [...new Set(a.filter((x) => x !== '' && x != null))];

  // tóm tắt nhanh một dự án (nhiều thang)
  function summary(rows) {
    rows = rows || [];
    const sp = rows.map(specs);
    return {
      pn: uniq(rows.map(pnOf)).join(', '), name: name(rows), lifts: rows.length, wbs: rows.map((r) => r.wbs),
      stops: uniq(sp.map((s) => s.stops)), types: uniq(sp.map((s) => s.type)), loads: uniq(sp.map((s) => s.load)),
      supervisors: uniq(rows.map((r) => String(r.supervisor || '').trim())),
    };
  }
  const listTxt = (a, unit) => (a.length ? a.join(' / ') + (unit || '') : '');
  function text(s) {
    if (!s || !s.lifts) return '';
    return [s.pn ? 'PN ' + s.pn : '', s.lifts + ' thang', s.stops.length ? listTxt(s.stops) + ' điểm dừng' : '', listTxt(s.types), s.loads.length ? listTxt(s.loads, ' kg') : ''].filter(Boolean).join(' · ');
  }

  const api = { cleanName, groups, siblings, byNumber, summary, text, specs, name, plain };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ProjGroup = api;
})(typeof self !== 'undefined' ? self : this);
