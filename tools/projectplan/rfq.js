// Subcon RFQ — yêu cầu báo giá lắp đặt gửi nhà thầu phụ (Quản lý dự án).
// Bộ hồ sơ theo mẫu "RFQ Submission Template" + "Cost allocation":
//   • File gửi nhà thầu phụ (RFQ): bảng giá dự thầu (A: nhân công lắp đặt theo thang, B: vật tư phát sinh, C: chi phí công tác tỉnh,
//     VAT, tổng), ghi chú / chi phí đã gồm, danh sách nhân công; phạm vi công việc (SOW); bảng giá vật tư; dụng cụ lắp đặt.
//     Ô NTP nhập (vàng) để trống, ô QLDA nhập (xanh) điền sẵn từ dữ liệu dự án — KHÔNG chứa giá nội bộ.
//   • File nội bộ (Cost allocation): giá ước tính SED (SHAPE) và đề xuất NI theo điểm dừng / thang, mã chi phí.
//   • So sánh báo giá nhận về của các nhà thầu phụ với đề xuất NI.
// Chạy trong trình duyệt (window.RFQ) và Node (kiểm thử).
(function (root) {
  'use strict';
  const plain = (s) => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();
  const uid = (p) => (p || 'r') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const num = (v) => { if (v === '' || v == null) return 0; if (typeof v === 'number') return isFinite(v) ? v : 0; const s = String(v).replace(/\s/g, ''); const t = /^\d{1,3}([.,]\d{3})+$/.test(s) ? s.replace(/[.,]/g, '') : s.replace(/,/g, '.'); const n = parseFloat(t); return isFinite(n) ? n : 0; };

  const CODE_INSTALL = '41210110', CODE_VARIANT = '41210960';
  const METHODS = ['INEX', 'Giàn giáo / Scaffolding', 'Không giàn giáo / Scaffoldless', 'SLIM', 'Thang cuốn / Escalator', 'Băng tải / Moving walk'];
  const ESC_RE = /9300|9500|escalator|moving ?walk|thang cuon|bang tai|bang chuyen/;
  const isEsc = (u) => !!u && (u.esc === true || ESC_RE.test(plain((u.line || '') + ' ' + (u.method || ''))));

  // ---------- thang (đơn vị lắp đặt) ----------
  function newUnit(over) {
    return Object.assign({ id: uid('u'), bld: '', name: '', line: '', method: 'INEX', qty: 1, uom: 'thang', load: '', stops: '', bypass: 0, speed: '', hq: '', travel: '', sides: 1, doors: '', spec: '', esc: false,
      sed: '', ni: '', code: CODE_INSTALL }, over || {});
  }
  const doorsOf = (u) => (u.doors === '' || u.doors == null ? num(u.stops) : num(u.doors));
  const entrances = (u) => doorsOf(u) * Math.max(1, num(u.sides) || 1);

  // thông số của một dòng dự án chung (cột thông số đặt theo từ khoá)
  function specsOf(r) {
    const out = {}, sp = (r && r.specs) || {};
    Object.keys(sp).forEach((k) => {
      const key = plain(k), v = sp[k]; if (v === '' || v == null) return;
      if (out.stops === undefined && /(^| )(number of stops|stops?|landings?|so diem dung|diem dung)( |$)/.test(key)) out.stops = num(String(v).match(/\d+/) || 0) || '';
      else if (out.load === undefined && /(^| )(load|capacity|tai trong|rated load|kg)( |$)/.test(key)) out.load = String(v).trim();
      else if (out.travel === undefined && /(^| )(travel|rise|hanh trinh|travel height)( |$)/.test(key)) out.travel = String(v).trim();
      else if (out.speed === undefined && /(^| )(speed|velocity|toc do|van toc)( |$)/.test(key)) out.speed = String(v).trim();
    });
    return out;
  }
  // mã thang trong tên dòng dự án chung ("PL1 - Toà A" → "PL1"); phần còn lại là tên toà / hạng mục
  const LIFT_RE = /(?:^|[\s(\-–,])((?:[A-Z]{1,2}L|ES|EV|TM|TC|PCCC|[PE])\s?-?\s?\d{1,3}[A-Z]?)(?=$|[\s),\-–])/i;
  function liftCode(name) { const m = LIFT_RE.exec(String(name || '')); return m ? m[1].replace(/\s+/g, '').toUpperCase() : ''; }
  function joinCodes(codes) {
    const c = codes.filter(Boolean); if (!c.length) return '';
    if (c.length === 1) return c[0];
    const m = c.map((x) => /^([A-Z]+)-?(\d+)$/.exec(x));
    if (m.every((x) => x && x[1] === m[0][1])) {
      const ns = m.map((x) => +x[2]).sort((a, b) => a - b);
      if (ns.every((n, i) => !i || n === ns[i - 1] + 1)) return m[0][1] + ns[0] + '-' + m[0][1] + ns[ns.length - 1];
    }
    return c.join(', ');
  }
  // các dòng dự án chung (mỗi dòng một thang / WBS) → bảng thang: gộp thang cùng toà, dòng sản phẩm, tải trọng, điểm dừng, hành trình
  function unitsFromShared(rows, cleanName) {
    const cn = cleanName || ((s) => String(s || '').trim());
    const groups = [];
    (rows || []).forEach((r) => {
      const sp = specsOf(r), line = String(r.productLine || '').trim(), code = liftCode(r.projectName);
      const bld = cn(r.projectName);
      const esc = ESC_RE.test(plain(line + ' ' + r.projectName));
      const key = [plain(bld), plain(line), sp.load || '', sp.stops || '', sp.travel || '', sp.speed || ''].join('|');
      let g = groups.find((x) => x.key === key);
      if (!g) { g = { key, codes: [], wbs: [], u: newUnit({ bld, line, load: sp.load || '', stops: sp.stops || '', travel: sp.travel || '', speed: sp.speed || '', esc, method: esc ? 'Thang cuốn / Escalator' : 'INEX', qty: 0 }) }; groups.push(g); }
      g.codes.push(code); g.wbs.push(r.wbs); g.u.qty += 1;
    });
    return groups.map((g) => Object.assign(g.u, { name: joinCodes(g.codes), wbs: g.wbs.filter(Boolean) }));
  }
  // dự án của Lịch trình (không có dòng dự án chung) → 1 dòng thang
  function unitsFromProject(p) {
    if (!p) return [newUnit()];
    const esc = ESC_RE.test(plain(p.liftType));
    return [newUnit({ bld: p.name || '', line: p.liftType || '', qty: num(p.liftCount) || 1, load: p.load || '', stops: p.stops || '', travel: p.travel || '', esc, method: esc ? 'Thang cuốn / Escalator' : 'INEX' })];
  }

  // ---------- RFQ ----------
  // p: dự án (Lịch trình), shared: các dòng dự án chung cùng Project Number, opts: { cleanName, pm, phone, today }
  function newRfq(p, shared, opts) {
    const o = opts || {}, rows = shared || [];
    const units = rows.length ? unitsFromShared(rows, o.cleanName) : unitsFromProject(p);
    const site = (o.siteName || (p && p.name) || (rows[0] && o.cleanName ? o.cleanName(rows[0].projectName) : '') || '').trim();
    return {
      id: uid('q'), pid: p ? p.id : '', pn: rows[0] ? String(rows[0].projectNumber || '') : '', title: site, created: o.today || '', by: o.pm || '', status: 'draft',
      no: '', subcon: (p && p.subcon) || '', frame: '', bu: 'NI', currency: 'VND', site, address: (p && p.address) || '', customer: (rows[0] && rows[0].customer) || '',
      docs: rows.length ? [...new Set(rows.map((r) => r.wbs).filter(Boolean))].map((w) => ({ wbs: w, name: '' })) : (p && p.wbs ? [{ wbs: p.wbs, name: '' }] : []),
      from: '', to: '', arrive: '', deadline: '', deadlineHour: '17:00',
      pmName: o.pm || '', pmPhone: o.phone || '', supName: (p && p.supervisor) || '', supPhone: '',
      units, materials: [], up: { basis: '', amount: '' }, vat: 0.1, variants: [], others: [], sow: {}, tools: {}, quotes: [], note: '',
    };
  }
  function fixRfq(q) {
    const d = newRfq(null, [], {});
    Object.keys(d).forEach((k) => { if (q[k] == null) q[k] = d[k]; });
    ['docs', 'units', 'materials', 'variants', 'others', 'quotes'].forEach((k) => { if (!Array.isArray(q[k])) q[k] = []; });
    ['sow', 'tools', 'up'].forEach((k) => { if (!q[k] || typeof q[k] !== 'object' || Array.isArray(q[k])) q[k] = k === 'up' ? { basis: '', amount: '' } : {}; });
    q.units.forEach((u) => { const n = newUnit(); Object.keys(n).forEach((k) => { if (u[k] == null) u[k] = k === 'id' ? uid('u') : n[k]; }); });
    return q;
  }

  // ---------- chi phí ----------
  // giá theo thang: thang máy = đơn giá × số điểm dừng (SED: theo điểm dừng; NI: theo số cửa tầng × số phía) × số lượng; thang cuốn = đơn giá / thang × số lượng
  function unitCost(u, rate, kind) {
    const r = num(rate), q = num(u.qty);
    if (isEsc(u)) return { perUnit: r, sub: r * q };
    const n = kind === 'sed' ? num(u.stops) : entrances(u);
    return { perUnit: r * n, sub: r * n * q };
  }
  function totals(q) {
    const A = q.units.map((u) => ({ id: u.id, sed: unitCost(u, u.sed, 'sed'), ni: unitCost(u, u.ni, 'ni') }));
    const sumA = (k) => A.reduce((s, x) => s + x[k].sub, 0);
    const vSub = (v) => num(v.qty) * num(v.rate);
    const B = (q.variants || []).reduce((s, v) => s + vSub(v), 0), C = (q.others || []).reduce((s, v) => s + vSub(v), 0);
    const sedA = sumA('sed'), niA = sumA('ni');
    return { A, sedA, niA, B, C, sed: sedA, ni: niA + B + C, diff: niA - sedA, qty: q.units.reduce((s, u) => s + num(u.qty), 0), stops: q.units.reduce((s, u) => s + (isEsc(u) ? 0 : num(u.stops) * num(u.qty)), 0) };
  }
  // báo giá nhà thầu phụ: rates[unitId] = đơn giá / điểm dừng (thang máy, × cửa tầng × số phía như bảng RFQ) hoặc / thang (thang cuốn)
  function quoteTotal(q, qt) {
    const rows = q.units.map((u) => { const r = num((qt.rates || {})[u.id]), o = num((qt.other || {})[u.id]); const per = isEsc(u) ? r : r * entrances(u); return { id: u.id, perUnit: per, sub: (per + o) * num(u.qty) }; });
    const a = rows.reduce((s, x) => s + x.sub, 0), b = num(qt.material), c = num(qt.upcountry), net = a + b + c;
    return { rows, a, b, c, net, vat: net * num(q.vat), total: net * (1 + num(q.vat)) };
  }
  function compare(q) {
    const t = totals(q);
    const list = (q.quotes || []).map((qt) => { const x = quoteTotal(q, qt); return { id: qt.id, subcon: qt.subcon, a: x.a, net: x.net, total: x.total, vsNi: t.niA ? (x.a - t.niA) / t.niA : null, vsSed: t.sedA ? (x.a - t.sedA) / t.sedA : null }; })
      .filter((x) => x.a > 0 || x.net > 0);
    const best = list.length ? list.reduce((m, x) => (x.net < m.net ? x : m)) : null;
    return { list, best: best ? best.id : null, t };
  }

  // ---------- nội dung chuẩn (song ngữ) ----------
  // phạm vi công việc: N = Nhà thầu phụ, S = Schindler, X = không áp dụng (mặc định; QLDA đổi được theo dự án)
  const SOW = [
    { g: 'TIẾP NHẬN, LƯU KHO, BẢO QUẢN VẬT TƯ & DỤNG CỤ / RECEIVING, STORAGE AND PROTECTION OF MATERIALS & TOOLS', items: [
      ['m1', 'Tiếp nhận vật tư thiết bị thang và phối hợp với Schindler nghiệm thu vật tư với Tư vấn giám sát / Nhà thầu chính / Khách hàng', 'Receive lift / escalator materials and coordinate with Schindler for material acceptance with the Consultant / Main contractor / Client'],
      ['m2', 'Lưu kho và bảo quản tốt vật tư thiết bị đến khi lắp đặt xong và bàn giao', 'Store and protect the materials in good condition until installation is completed and handed over'],
      ['m3', 'Cung cấp lưới / rào chắn, gờ chắn nước bảo vệ kho vật tư khi Schindler yêu cầu', 'Provide nets / barricades and water barriers to protect the material store upon Schindler request'],
      ['m4', 'Báo ngay cho Schindler khi phát hiện vật tư thiếu, hư hỏng hoặc sai khác bản vẽ', 'Promptly notify Schindler of missing, damaged materials or deviations from drawings'],
      ['m5', 'Bố trí thiết bị phòng cháy chữa cháy tại kho, văn phòng công trường theo quy định công trường và Schindler', 'Arrange fire-fighting equipment at the store and site office as required by the site and Schindler'],
      ['m6', 'Vệ sinh, dọn dẹp hằng ngày khu vực làm việc và kho', 'Daily cleaning and housekeeping of the work area and store'],
      ['m7', 'Thu lại và trả đủ cho Schindler chứng chỉ / hồ sơ kèm trong thùng vật tư', 'Collect and return to Schindler all certificates / documents packed with the materials'],
      ['m8', 'Chi phí vận chuyển 2 chiều dụng cụ mượn của Schindler (kho Schindler ↔ công trình); sử dụng, bảo quản tốt', 'Two-way transport of tools borrowed from Schindler (Schindler store ↔ site); proper use and care'],
      ['m9', 'Bồi thường vật tư / dụng cụ bị mất, hư hỏng do lỗi bảo quản của nhà thầu phụ', 'Compensate for materials / tools lost or damaged due to the subcontractor\'s improper storage'],
      ['m10', 'Trả lại dụng cụ đã mượn và vật tư thừa sau khi lắp đặt xong', 'Return borrowed tools and surplus materials after installation'],
    ] },
    { g: 'BẢO HIỂM – AN TOÀN – KIỂM TRA – KIỂM ĐỊNH / INSURANCE – SAFETY – COMMISSIONING – INSPECTION', items: [
      ['s1', 'Mua bảo hiểm theo quy định pháp luật và của Schindler', 'Provide insurance as required by law and by Schindler'],
      ['s2', 'Chi phí kiểm định thiết bị thi công (False car / Tirak / Dualift / giàn giáo / INEX)', 'Inspection cost of installation equipment (False car / Tirak / Dualift / scaffolding / INEX)'],
      ['s3', 'Tự cung cấp, kiểm định giàn giáo, tủ điện, dụng cụ cầm tay, máy khoan… phục vụ lắp đặt', 'Supply and inspect scaffolding, power boxes, hand tools, drills… for installation at own cost'],
      ['s4', 'Cung cấp và kiểm định điểm neo / móc an toàn tại cửa tầng', 'Supply and inspect anchor points / hooks at landings'],
      ['s5', 'Kiểm tra thiết bị nâng trước và trong khi sử dụng theo quy định', 'Inspect lifting equipment before and during use as required'],
      ['s6', 'Tự trang bị đồ bảo hộ, dụng cụ an toàn theo quy định pháp luật và của Schindler', 'Provide personal protective and safety equipment as required by law and by Schindler'],
    ] },
    { g: 'PHỐI HỢP THI CÔNG, KIỂM ĐỊNH, BÀN GIAO / COOPERATION DURING INSTALLATION, INSPECTION, HANDOVER', items: [
      ['c1', 'Không thoả thuận riêng với đơn vị khác tại công trường của Schindler', 'No separate arrangements with other parties at Schindler\'s job site'],
      ['c2', 'Chỉ dùng thợ lắp đặt / giám sát đã được Schindler huấn luyện', 'Use only fitters / supervisors trained by Schindler'],
      ['c3', 'Phối hợp khảo sát hố thang, báo cáo kết quả cho Schindler', 'Coordinate the lift shaft survey and report results to Schindler'],
      ['c4', 'Sửa sai số nhỏ của vách thang, lỗ chờ cửa tầng / hộp gọi tầng / hiển thị (sai số < 30 mm so với bản vẽ Schindler)', 'Minor corrections of shaft walls, landing door / fixture openings (deviation < 30 mm from Schindler drawings)'],
      ['c5', 'Trám trét lại tường / vách thang như hiện trạng sau khi lắp đặt', 'Re-plaster shaft walls to their original condition after installation'],
      ['c6', 'Tham gia đầy đủ huấn luyện an toàn, sản phẩm và họp kế hoạch hằng ngày với Schindler', 'Attend all safety / product training and daily planning meetings with Schindler'],
      ['c7', 'Vệ sinh lần cuối thang trước khi bàn giao cho Khách hàng', 'Final cleaning of the lift before handover to the Client'],
      ['c8', 'Phối hợp với Nhà thầu chính, Tư vấn giám sát, Khách hàng trong thi công, nghiệm thu, bàn giao', 'Coordinate with the Main contractor, Consultant and Client during installation, acceptance and handover'],
      ['c9', 'Cung cấp rào chắn an toàn lỗ cửa tầng theo tiêu chuẩn Schindler', 'Provide landing opening safety barriers to Schindler standard'],
      ['c10', 'Ghi nhật ký thi công, kế hoạch an toàn hằng ngày', 'Keep the daily site diary and safety plan'],
      ['c11', 'Thời gian lắp đặt đã gồm Chủ nhật và ngày lễ', 'Installation time includes Sundays and public holidays'],
      ['c12', 'Chịu các khoản phạt do vi phạm quy định công trường', 'Bear penalties for breaching site regulations'],
      ['c13', 'Chi phí điện, nước, vận thăng, gửi xe, vệ sinh tại công trường', 'Site costs for electricity, water, hoist, parking and cleaning'],
      ['c14', 'Không tính phát sinh khi công trường kéo dài / tạm dừng tiến độ', 'No additional cost if the site is delayed / suspended'],
      ['c15', 'Cung cấp sơ đồ tổ chức, danh sách nhân sự đủ năng lực theo quy định Schindler', 'Provide the organisation chart and list of qualified personnel per Schindler requirements'],
      ['c16', 'Giám sát an toàn có mặt thường xuyên tại công trường', 'Safety supervisor present on site at all times'],
    ] },
    { g: 'VẬT TƯ PHỤ / SUPPLIES & ACCESSORIES', items: [
      ['a1', 'Cung cấp đủ vật tư phụ phục vụ thi công (đèn, dây điện, ổ cắm…)', 'Supply sufficient consumables for installation (lights, wires, sockets…)'],
      ['a2', 'Vật tư cho văn phòng công trường và kho thi công', 'Supplies for the site office and installation store'],
      ['a3', 'Bảng thông tin an toàn, nhãn, biển cảnh báo, hồ sơ an toàn', 'Safety notice boards, labels, warning signs and safety documents'],
      ['a4', 'Chiếu sáng tạm khu vực thi công', 'Temporary lighting of the installation area'],
    ] },
  ];
  // dụng cụ lắp đặt: N = nhà thầu phụ cung cấp, S = Schindler cung cấp, X = không áp dụng
  const TOOLS = [
    ['t1', 'Kẹp cáp / Rope grip', 'S'], ['t2', 'Dầm chữ T / T-beams', 'S'], ['t3', 'Rào chắn cửa tầng / Landing safety barricade', 'N'], ['t4', 'Tấm che puli máy kéo / Machine sheave cover', 'S'],
    ['t5', 'Máy phát điện / Power genset', 'X'], ['t6', 'Pa lăng xích / Chain block', 'N'], ['t7', 'Cáp nguồn điện / Power roll cable', 'N'], ['t8', 'Kẹp ống / Hose clamp', 'S'],
    ['t9', 'Bộ cần lực / Torque wrench set', 'N'], ['t10', 'Khung mẫu thả chì / Plumbing template', 'S'], ['t11', 'Dụng cụ INEX / SLIM, xe thang giả / INEX / SLIM tools, false car', 'S'], ['t12', 'Máy căng cáp / Rope tensioning tool', 'S'],
    ['t13', 'Máy hút bụi công nghiệp / Industrial vacuum cleaner', 'N'], ['t14', 'Bát thử tải / Load testing plate', 'S'],
  ];
  // báo giá hạng mục tiêu chuẩn phải bao gồm
  const INCLUDES = [
    ['Nhân công lắp đặt trọn gói (gồm bảo hiểm), chi phí công tác an toàn và đồ bảo hộ theo tiêu chuẩn Schindler', 'Package labour cost for installation (incl. insurance), safety work and PPE to Schindler standards'],
    ['Nhận hàng, đưa hàng vào công trình / hố thang, sắp xếp, lưu kho bảo quản vật tư thang', 'Receiving goods, moving them to the site / lift shafts, arranging and storing the lift materials'],
    ['Sửa chữa nhỏ giếng thang (nếu có) theo Hợp đồng nguyên tắc', 'Minor repair of lift shafts (if any) per the Frame agreement'],
    ['Giàn giáo, nhân công làm thêm giờ khi Chủ đầu tư yêu cầu đẩy tiến độ', 'Scaffolding and overtime labour if required by the Employer to accelerate progress'],
    ['Vật tư phụ phục vụ lắp đặt (đèn, dây điện, ổ cắm…)', 'Consumables for installation (lights, wires, sockets…)'],
    ['Vệ sinh thang phục vụ bàn giao; bao che thang trong thời gian chờ bàn giao', 'Cleaning for handover; covering the lift while waiting for handover'],
    ['Chi phí phục vụ kiểm tra vận hành (T&C) và sửa chữa / hoàn thiện do lỗi lắp đặt khi kiểm tra SAIS', 'T&C service costs and rework found at SAIS inspection due to installation faults'],
    ['Thuê, lắp dựng giàn giáo (phương án không giàn giáo: Schindler cung cấp dụng cụ)', 'Rental and erection of scaffolding (scaffoldless option: tools provided by Schindler)'],
    ['Hỗ trợ chạy thử: lắp đặt điện theo bản vẽ, đi dây tín hiệu trong giếng thang, lắp hộp âm tường của thiết bị cửa tầng', 'Commissioning assistance: electrical installation per drawings, signal wiring in the shaft, back boxes of landing fixtures'],
  ];

  // ---------- Excel ----------
  const C_SUB = 'FFFFF2CC', C_PM = 'FFDDEBF7', C_HEAD = 'FFD9E1F2', C_SEC = 'FFEDEDED', NAVY = 'FF1F3864';
  const thin = { style: 'thin', color: { argb: 'FF808080' } }, BOX = { top: thin, left: thin, bottom: thin, right: thin };
  const fill = (c) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: c } });
  const MONEY = '#,##0;[Red]-#,##0;"-"';
  const dmy = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso || ''); };
  const numOr = (v) => { if (v === '' || v == null) return null; const n = num(v); return String(v).trim() === String(n) || /^\d+([.,]\d+)?$/.test(String(v).trim()) ? n : String(v); };
  function sheetHelpers(ws) {
    const put = (addr, v, st) => { const c = ws.getCell(addr); c.value = v; if (st) Object.keys(st).forEach((k) => { c[k] = st[k]; }); return c; };
    const merge = (a, b, v, st) => { ws.mergeCells(a + ':' + b); return put(a, v, st); };
    return { put, merge };
  }
  const WRAP = { vertical: 'middle', wrapText: true }, CEN = { vertical: 'middle', horizontal: 'center', wrapText: true }, RIGHT = { vertical: 'middle', horizontal: 'right' };

  function buildRfqWorkbook(ExcelJS, q) {
    fixRfq(q);
    const wb = new ExcelJS.Workbook(); wb.creator = 'Bộ công cụ dự án NI';
    const ws = wb.addWorksheet('Proposal Pricing', { pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.3, right: 0.3, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 } }, views: [{ showGridLines: false }] });
    const W = [5, 16, 11, 15, 14, 7, 7, 10, 7, 9, 7, 7, 9, 8, 8, 14, 15, 14, 16, 28];
    ws.columns = W.map((w) => ({ width: w }));
    const { put, merge } = sheetHelpers(ws);
    const L = 'T';
    merge('A1', L + '1', 'Standard Price Bidding worksheet of Lifts Installation Work\nBảng giá dự thầu tiêu chuẩn cho công tác lắp đặt thang máy', { font: { bold: true, size: 14, color: { argb: NAVY } }, alignment: CEN });
    ws.getRow(1).height = 38;
    merge('A2', L + '2', 'WBS: ' + q.docs.map((d) => d.wbs).filter(Boolean).join(', '), { font: { bold: true }, alignment: RIGHT });
    merge('A3', 'O3', 'Re: Construction and installation of Schindler brand elevators, escalators and moving walks\nV/v: Thi công lắp đặt thang máy, thang cuốn và băng tải thương hiệu Schindler', { alignment: WRAP, font: { bold: true } });
    ws.getRow(3).height = 32;
    merge('P3', 'Q3', 'Ô NTP nhập / Subcon input', { fill: fill(C_SUB), border: BOX, alignment: CEN, font: { size: 9 } });
    merge('R3', 'T3', 'Ô QLDA đã điền / filled by Project Manager', { fill: fill(C_PM), border: BOX, alignment: CEN, font: { size: 9 } });
    merge('A4', 'O4', 'To: Subcontractors / Kính gửi: Nhà thầu phụ' + (q.subcon ? ' — ' + q.subcon : ''), { font: { bold: true } });
    merge('P4', 'Q4', 'Quotation No / Số báo giá', {}); merge('R4', 'T4', q.no || '', { fill: fill(C_PM), border: BOX });
    merge('A5', 'O5', 'We, Schindler Vietnam, are in need of project construction with detailed requirements as follows:\nSchindler Việt Nam có nhu cầu thi công lắp đặt với yêu cầu chi tiết như sau:', { alignment: WRAP });
    ws.getRow(5).height = 30;
    merge('P5', 'Q5', 'Currency / Tiền tệ', {}); merge('R5', 'T5', q.currency || 'VND', { fill: fill(C_PM), border: BOX });
    merge('P6', 'Q6', 'Business Unit', {}); merge('R6', 'T6', q.bu || '', { fill: fill(C_PM), border: BOX });
    let r = 7;
    const info = (label, val, input) => { merge('A' + r, 'D' + r, label, { alignment: WRAP, border: BOX, font: { bold: true } }); merge('E' + r, 'O' + r, val, { alignment: WRAP, border: BOX, fill: fill(input ? C_SUB : C_PM) }); ws.getRow(r).height = 20; r++; };
    info('Subcontractor name / Tên nhà thầu phụ', q.subcon || '', !q.subcon);
    (q.docs.length ? q.docs : [{ wbs: '', name: '' }]).forEach((d, i) => info('Sales Document No ' + (i + 1) + ' / Số WBS', [d.wbs, d.name].filter(Boolean).join(' – '), false));
    info('Subcontractor framework agreement no / Số Hợp đồng khung', q.frame || '', !q.frame);
    info('Construction site / Tên công trình', q.site || '', false);
    if (q.address) info('Site address / Địa chỉ công trình', q.address, false);
    info('Estimated construction time / Thời gian dự kiến thi công', [q.from ? 'Từ / From: ' + dmy(q.from) : '', q.to ? 'Đến / To: ' + dmy(q.to) : '', q.arrive ? 'Hàng về / Material arrival: ' + dmy(q.arrive) : ''].filter(Boolean).join('   ·   '), false);
    info('Deadline for submitting bid quotations / Thời hạn gửi báo giá', q.deadline ? 'Trước / Prior to: ' + (q.deadlineHour ? q.deadlineHour + ', ' : '') + dmy(q.deadline) : '', false);
    r++;
    // ----- A -----
    merge('A' + r, L + r, 'Table A: Installation and labour costs / Bảng A: Chi phí lắp đặt và nhân công', { font: { bold: true, size: 12, color: { argb: NAVY } } }); r++;
    merge('A' + r, 'O' + r, 'Project Manager input / QLDA nhập thông tin', { fill: fill(C_PM), alignment: CEN, border: BOX, font: { bold: true } });
    merge('P' + r, 'S' + r, 'Subcontractor input / NTP nhập thông tin', { fill: fill(C_SUB), alignment: CEN, border: BOX, font: { bold: true } });
    put('T' + r, 'Note / Ghi chú', { fill: fill(C_HEAD), alignment: CEN, border: BOX, font: { bold: true } }); r++;
    const H = ['STT\nNo', 'Hạng mục / toà\nDetails', 'Tên thang\nUnit name', 'Dòng sản phẩm\nProduct line', 'Biện pháp lắp đặt\nInstallation method', 'Số lượng\nQty', 'ĐVT\nUoM', 'Tải trọng (kg)\nRated load', 'Số điểm dừng\nStops', 'Số tầng không dừng\nBy-pass stops', 'Tốc độ (m/s)\nSpeed', 'HQ (m)', 'Hành trình (m)\nTravel', 'Số phía cửa\nAccess sides', 'Số lỗ mở cửa\nDoor openings',
      'Đơn giá theo điểm dừng (VND)\nRate per stop', 'Đơn giá theo thang (VND)\nRate per unit', 'Chi phí khác (VND) — ghi rõ ở Ghi chú\nOther costs', 'Thành tiền (VND)\nSub total', 'Thông số kỹ thuật / ghi chú\nSpecifications (machine room, shaft, steel beam…)'];
    H.forEach((h, i) => put(ws.getRow(r).getCell(i + 1).address, h, { font: { bold: true, size: 9 }, alignment: CEN, border: BOX, fill: fill(i >= 15 && i <= 18 ? C_SUB : C_HEAD) }));
    ws.getRow(r).height = 62; r++;
    merge('A' + r, L + r, 'A – Standard installation work (mechanical, electrical installation and commissioning assistance), excluding material costs / Lắp đặt tiêu chuẩn (cơ khí, điện, hỗ trợ chạy thử), không gồm vật tư', { fill: fill(C_SEC), font: { bold: true, size: 9 }, alignment: WRAP }); r++;
    const a0 = r;
    q.units.forEach((u, i) => {
      const esc = isEsc(u), row = ws.getRow(r);
      const vals = [i + 1, u.bld, u.name, u.line, u.method, numOr(u.qty), u.uom || 'thang', numOr(u.load), esc ? null : numOr(u.stops), esc ? null : numOr(u.bypass), numOr(u.speed), numOr(u.hq), numOr(u.travel), numOr(u.sides), esc ? null : doorsOf(u) || null];
      vals.forEach((v, k) => { const c = row.getCell(k + 1); c.value = v; c.border = BOX; c.alignment = k === 1 || k === 3 || k === 4 ? WRAP : CEN; c.fill = fill(C_PM); });
      const P_ = 'P' + r, Q_ = 'Q' + r, R_ = 'R' + r, S_ = 'S' + r;
      put(P_, esc ? 'n/a' : null, { fill: fill(esc ? C_SEC : C_SUB), border: BOX, numFmt: MONEY, alignment: esc ? CEN : RIGHT });
      put(Q_, esc ? null : { formula: `IF(P${r}="","",P${r}*O${r}*MAX(1,N${r}))` }, { fill: fill(esc ? C_SUB : 'FFFFFFFF'), border: BOX, numFmt: MONEY });
      put(R_, null, { fill: fill(C_SUB), border: BOX, numFmt: MONEY });
      put(S_, { formula: `IF(AND(Q${r}="",R${r}=""),"",(N(Q${r})+N(R${r}))*F${r})` }, { border: BOX, numFmt: MONEY, font: { bold: true } });
      put('T' + r, u.spec || '', { border: BOX, alignment: WRAP, fill: fill(C_PM) });
      row.height = 30; r++;
    });
    const a1 = r - 1;
    put('A' + r, 'Note: labour fees as per local standard guideline / Subcontract frame agreement — Chi phí nhân công theo quy định địa phương hoặc Hợp đồng khung', { font: { italic: true, size: 9 } }); ws.mergeCells('A' + r + ':R' + r); r++;
    merge('A' + r, 'R' + r, 'Sub total A / Tổng cộng A', { font: { bold: true }, alignment: RIGHT, border: BOX });
    const sA = 'S' + r; put(sA, { formula: `SUM(S${a0}:S${a1})` }, { font: { bold: true }, numFmt: MONEY, border: BOX }); r += 2;
    // ----- B -----
    merge('A' + r, L + r, 'Table B: Material pricing summary (fill in sheet "Material list Pricing") / Bảng B: Vật tư phát sinh (điền ở sheet "Material list Pricing")', { font: { bold: true, size: 12, color: { argb: NAVY } } }); r++;
    ['STT\nNo', 'Vật tư\nMaterial', 'Tiêu chuẩn kỹ thuật\nSpecification', 'Số lượng\nQty', 'ĐVT\nUoM', 'Thành tiền (VND)\nSub total'].forEach((h, i) => {
      const cols = [['A', 'A'], ['B', 'E'], ['F', 'L'], ['M', 'N'], ['O', 'P'], ['Q', 'S']][i];
      merge(cols[0] + r, cols[1] + r, h, { font: { bold: true, size: 9 }, alignment: CEN, border: BOX, fill: fill(C_HEAD) });
    });
    ws.getRow(r).height = 30; r++;
    const mats = q.materials.length ? q.materials : [];
    const b0 = r;
    mats.forEach((m, i) => {
      const mr = 7 + i;
      put('A' + r, i + 1, { border: BOX, alignment: CEN });
      merge('B' + r, 'E' + r, { formula: `'Material list Pricing'!B${mr}` }, { border: BOX, alignment: WRAP });
      merge('F' + r, 'L' + r, { formula: `'Material list Pricing'!C${mr}` }, { border: BOX, alignment: WRAP });
      merge('M' + r, 'N' + r, { formula: `'Material list Pricing'!E${mr}` }, { border: BOX, alignment: CEN });
      merge('O' + r, 'P' + r, { formula: `'Material list Pricing'!F${mr}` }, { border: BOX, alignment: CEN });
      merge('Q' + r, 'S' + r, { formula: `'Material list Pricing'!J${mr}` }, { border: BOX, numFmt: MONEY });
      r++;
    });
    if (!mats.length) { merge('A' + r, 'S' + r, 'Không có vật tư phát sinh / No additional materials', { border: BOX, alignment: CEN, font: { italic: true } }); r++; }
    merge('A' + r, 'P' + r, 'Sub total B / Tổng cộng B', { font: { bold: true }, alignment: RIGHT, border: BOX });
    merge('Q' + r, 'S' + r, mats.length ? { formula: `'Material list Pricing'!J${7 + mats.length}` } : 0, { font: { bold: true }, numFmt: MONEY, border: BOX });
    const sB = 'Q' + r; r += 2; void b0;
    // ----- C -----
    merge('A' + r, L + r, 'Table C: Misc. up-country costs (only for subcontractors based in another region) / Bảng C: Chi phí công tác tỉnh (chỉ áp dụng cho NTP ở vùng khác)', { font: { bold: true, size: 12, color: { argb: NAVY } } }); r++;
    merge('A' + r, 'E' + r, 'Hạng mục / Details', { font: { bold: true }, border: BOX, fill: fill(C_HEAD), alignment: CEN });
    merge('F' + r, 'P' + r, 'Cách tính / Basis (lump sum or fixed % of installation value)', { font: { bold: true }, border: BOX, fill: fill(C_HEAD), alignment: CEN });
    merge('Q' + r, 'S' + r, 'Thành tiền (VND) / Sub total', { font: { bold: true }, border: BOX, fill: fill(C_HEAD), alignment: CEN }); r++;
    merge('A' + r, 'E' + r, 'Chi phí công tác tỉnh / Up-country costs', { border: BOX, alignment: WRAP });
    merge('F' + r, 'P' + r, q.up.basis || '', { border: BOX, fill: fill(C_SUB), alignment: WRAP });
    merge('Q' + r, 'S' + r, null, { border: BOX, fill: fill(C_SUB), numFmt: MONEY });
    const cIn = 'Q' + r; r++;
    merge('A' + r, 'P' + r, 'Sub total C / Tổng cộng C', { font: { bold: true }, alignment: RIGHT, border: BOX });
    merge('Q' + r, 'S' + r, { formula: `N(${cIn})` }, { font: { bold: true }, numFmt: MONEY, border: BOX });
    const sC = 'Q' + r; r += 2;
    // ----- tổng -----
    merge('A' + r, 'P' + r, 'Total A, B & C / Tổng A, B & C', { font: { bold: true }, alignment: RIGHT, border: BOX });
    merge('Q' + r, 'S' + r, { formula: `N(${sA})+N(${sB})+N(${sC})` }, { font: { bold: true }, numFmt: MONEY, border: BOX }); const tot = 'Q' + r; r++;
    merge('A' + r, 'O' + r, 'VAT / Thuế GTGT', { font: { bold: true }, alignment: RIGHT, border: BOX });
    put('P' + r, num(q.vat), { numFmt: '0%', border: BOX, alignment: CEN });
    merge('Q' + r, 'S' + r, { formula: `${tot}*P${r}` }, { numFmt: MONEY, border: BOX }); const vat = 'Q' + r; r++;
    merge('A' + r, 'P' + r, 'TOTAL / TỔNG CHI PHÍ', { font: { bold: true, size: 12 }, alignment: RIGHT, border: BOX, fill: fill(C_HEAD) });
    merge('Q' + r, 'S' + r, { formula: `${tot}+${vat}` }, { font: { bold: true, size: 12 }, numFmt: MONEY, border: BOX, fill: fill(C_HEAD) }); r += 2;
    // ----- ghi chú -----
    put('A' + r, 'Note / Ghi chú', { font: { bold: true, size: 12 } }); r++;
    const line = (t, st) => { merge('A' + r, L + r, t, Object.assign({ alignment: WRAP }, st || {})); ws.getRow(r).height = Math.max(16, 15 * Math.ceil(String(t).length / 190) + (String(t).includes('\n') ? 14 : 0)); r++; };
    line('1. Nhà thầu liên hệ đại diện của chúng tôi để khảo sát công trường và được hướng dẫn kỹ thuật / Contractors contact our representatives to conduct the site survey and technical advice:');
    line('    – Quản lý dự án / Project Manager: ' + (q.pmName || '…………………') + '    Điện thoại / Phone: ' + (q.pmPhone || '…………………'));
    line('    – Giám sát / Site Supervisor: ' + (q.supName || '…………………') + '    Điện thoại / Phone: ' + (q.supPhone || '…………………'));
    line('2. Báo giá hạng mục tiêu chuẩn phải bao gồm các chi phí sau / Quotations for standard items must include the following costs:');
    INCLUDES.forEach((x, i) => line('    ' + String.fromCharCode(97 + i) + '. ' + x[0] + ' / ' + x[1]));
    line('3. Phạm vi công việc theo sheet "Scope of Work"; dụng cụ lắp đặt theo sheet "Installation Tool" / Scope of work per sheet "Scope of Work"; installation tools per sheet "Installation Tool".');
    line('4. Nhà thầu phải tuân thủ các điều kiện & điều khoản của Hợp đồng nguyên tắc / The contractor must comply with the terms & conditions of the Frame agreement.');
    if (q.note) line('5. ' + q.note);
    r++;
    put('A' + r, 'Ước tính số lượng và tên nhân công / Estimated number of workers and worker names', { font: { bold: true } }); r++;
    [['A', 'A', 'STT'], ['B', 'E', 'Tên / Name (local language)'], ['F', 'J', 'Tên / Name (English)'], ['K', 'N', 'Số huấn luyện an toàn Schindler / Safety training no.'], ['O', 'Q', 'Số đăng ký thợ / Worker registration no.'], ['R', 'T', 'Số thẻ an toàn / Safety card no.']].forEach(([a, b, h]) => merge(a + r, b + r, h, { font: { bold: true, size: 9 }, border: BOX, fill: fill(C_HEAD), alignment: CEN }));
    ws.getRow(r).height = 28; r++;
    for (let i = 1; i <= 5; i++) { [['A', 'A'], ['B', 'E'], ['F', 'J'], ['K', 'N'], ['O', 'Q'], ['R', 'T']].forEach(([a, b], k) => merge(a + r, b + r, k ? null : i, { border: BOX, fill: fill(k ? C_SUB : 'FFFFFFFF'), alignment: CEN })); r++; }
    r++;
    put('A' + r, 'Best regards, / Trân trọng,'); r++;
    put('A' + r, q.pmName ? q.pmName + ' — Project Manager / Quản lý dự án' : 'Project Manager / Quản lý dự án', { font: { bold: true } });
    ws.views = [{ state: 'frozen', ySplit: 0, showGridLines: false }];

    // ----- Scope of Work -----
    const so = wb.addWorksheet('Scope of Work', { pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }, views: [{ showGridLines: false }] });
    so.columns = [{ width: 6 }, { width: 78 }, { width: 11 }, { width: 13 }, { width: 11 }, { width: 22 }];
    const sh = sheetHelpers(so);
    sh.merge('A1', 'F1', 'Dự án / Project: ' + (q.site || ''), { font: { bold: true } });
    sh.merge('A2', 'F2', 'Địa điểm / Place: ' + (q.address || ''), {});
    sh.merge('A3', 'F3', 'PHÂN CÔNG PHẠM VI CÔNG VIỆC / SCOPE OF WORK', { font: { bold: true, size: 13, color: { argb: NAVY } }, alignment: CEN });
    sh.merge('A5', 'A6', 'STT\nNo.', { font: { bold: true }, alignment: CEN, border: BOX, fill: fill(C_HEAD) });
    sh.merge('B5', 'B6', 'Mô tả công việc / Job description', { font: { bold: true }, alignment: CEN, border: BOX, fill: fill(C_HEAD) });
    sh.merge('C5', 'E5', 'Chịu trách nhiệm / Responsibility', { font: { bold: true }, alignment: CEN, border: BOX, fill: fill(C_HEAD) });
    ['Schindler', 'Thầu phụ / Subcon', 'Không áp dụng / N/A'].forEach((h, i) => sh.put(String.fromCharCode(67 + i) + '6', h, { font: { bold: true, size: 9 }, alignment: CEN, border: BOX, fill: fill(C_HEAD) }));
    sh.merge('F5', 'F6', 'Ghi chú / Remark', { font: { bold: true }, alignment: CEN, border: BOX, fill: fill(C_HEAD) });
    so.getRow(6).height = 28;
    let sr = 7;
    SOW.forEach((g) => {
      sh.merge('A' + sr, 'F' + sr, g.g, { font: { bold: true }, fill: fill(C_SEC), border: BOX, alignment: WRAP }); sr++;
      g.items.forEach((it, i) => {
        const who = (q.sow || {})[it[0]] || 'N';
        sh.put('A' + sr, i + 1, { border: BOX, alignment: CEN });
        sh.put('B' + sr, it[1] + '\n' + it[2], { border: BOX, alignment: WRAP });
        ['S', 'N', 'X'].forEach((k, j) => sh.put(String.fromCharCode(67 + j) + sr, who === k ? '✓' : '', { border: BOX, alignment: CEN, font: { bold: true, size: 12 } }));
        sh.put('F' + sr, '', { border: BOX });
        so.getRow(sr).height = 15 * Math.max(2, Math.ceil(it[1].length / 85) + Math.ceil(it[2].length / 85)); sr++;
      });
    });

    // ----- Material list Pricing -----
    const ml = wb.addWorksheet('Material list Pricing', { views: [{ showGridLines: false }] });
    ml.columns = [{ width: 6 }, { width: 34 }, { width: 30 }, { width: 14 }, { width: 8 }, { width: 8 }, { width: 16 }, { width: 16 }, { width: 13 }, { width: 16 }, { width: 22 }];
    const mh = sheetHelpers(ml);
    mh.merge('B2', 'K2', 'Vật tư phát sinh theo phạm vi công việc / Materials for subcon as per SOW', { font: { bold: true, size: 13, color: { argb: NAVY } } });
    mh.put('B4', 'Dự án / Project'); mh.merge('C4', 'H4', q.site || '', { font: { bold: true } }); mh.put('I4', 'Tiền tệ'); mh.put('J4', q.currency || 'VND', { font: { bold: true } });
    ['STT\nNo', 'Vật tư (QLDA nhập)\nMaterial (PM input)', 'Tiêu chuẩn kỹ thuật\nSpecification', 'Đơn giá\nUnit price', 'Số lượng\nQty', 'ĐVT\nUoM', 'Chi phí vật tư\nMaterial cost', 'Chi phí gia công (nếu có)\nFabrication cost', '% nhân công lắp đặt\n% installation labour', 'Tổng chi phí\nTotal cost', 'Ghi chú\nRemarks']
      .forEach((h, i) => mh.put(String.fromCharCode(65 + i) + '6', h, { font: { bold: true, size: 9 }, alignment: CEN, border: BOX, fill: fill(i === 3 || i === 7 || i === 8 ? C_SUB : C_HEAD) }));
    ml.getRow(6).height = 44;
    mats.forEach((m, i) => {
      const rr = 7 + i;
      mh.put('A' + rr, i + 1, { border: BOX, alignment: CEN });
      mh.put('B' + rr, m.name || '', { border: BOX, alignment: WRAP, fill: fill(C_PM) });
      mh.put('C' + rr, m.spec || '', { border: BOX, alignment: WRAP, fill: fill(C_PM) });
      mh.put('D' + rr, null, { border: BOX, fill: fill(C_SUB), numFmt: MONEY });
      mh.put('E' + rr, numOr(m.qty), { border: BOX, alignment: CEN, fill: fill(C_PM) });
      mh.put('F' + rr, m.uom || '', { border: BOX, alignment: CEN, fill: fill(C_PM) });
      mh.put('G' + rr, { formula: `N(D${rr})*N(E${rr})` }, { border: BOX, numFmt: MONEY });
      mh.put('H' + rr, null, { border: BOX, fill: fill(C_SUB), numFmt: MONEY });
      mh.put('I' + rr, null, { border: BOX, fill: fill(C_SUB), numFmt: '0%' });
      mh.put('J' + rr, { formula: `G${rr}+N(H${rr})+N(I${rr})*G${rr}` }, { border: BOX, numFmt: MONEY, font: { bold: true } });
      mh.put('K' + rr, m.note || '', { border: BOX, alignment: WRAP });
      ml.getRow(rr).height = 30;
    });
    const mt = 7 + mats.length;
    mh.merge('A' + mt, 'I' + mt, 'TOTAL COST / TỔNG CHI PHÍ', { font: { bold: true }, alignment: RIGHT, border: BOX });
    mh.put('J' + mt, mats.length ? { formula: `SUM(J7:J${mt - 1})` } : 0, { font: { bold: true }, numFmt: MONEY, border: BOX });

    // ----- Installation Tool -----
    const tl = wb.addWorksheet('Installation Tool', { views: [{ showGridLines: false }] });
    tl.columns = [{ width: 6 }, { width: 52 }, { width: 18 }, { width: 18 }];
    const th = sheetHelpers(tl);
    th.merge('A2', 'D2', 'Dụng cụ lắp đặt do bên nào cung cấp / Installation tools provided by', { font: { bold: true, size: 13, color: { argb: NAVY } } });
    ['STT\nNo', 'Dụng cụ / Item', 'Thầu phụ / Subcon', 'Schindler'].forEach((h, i) => th.put(String.fromCharCode(65 + i) + '4', h, { font: { bold: true }, alignment: CEN, border: BOX, fill: fill(C_HEAD) }));
    tl.getRow(4).height = 30;
    TOOLS.forEach((t, i) => {
      const rr = 5 + i, who = (q.tools || {})[t[0]] || t[2];
      th.put('A' + rr, i + 1, { border: BOX, alignment: CEN }); th.put('B' + rr, t[1], { border: BOX, alignment: WRAP });
      th.put('C' + rr, who === 'X' ? 'n/a' : who === 'N' ? 'Cung cấp / Provide' : 'Kiểm tra / Check', { border: BOX, alignment: CEN, font: { bold: who === 'N' } });
      th.put('D' + rr, who === 'X' ? 'n/a' : who === 'S' ? 'Cung cấp / Provide' : 'Kiểm tra / Check', { border: BOX, alignment: CEN, font: { bold: who === 'S' } });
    });
    return wb;
  }

  // file nội bộ: phân bổ chi phí (ước tính SED theo SHAPE ↔ đề xuất NI), mã chi phí
  function buildCostWorkbook(ExcelJS, q) {
    fixRfq(q);
    const wb = new ExcelJS.Workbook(); wb.creator = 'Bộ công cụ dự án NI';
    const ws = wb.addWorksheet('Cost allocation', { pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }, views: [{ showGridLines: false }] });
    ws.columns = [6, 30, 9, 11, 12, 8, 10, 15, 16, 17, 15, 16, 17, 12].map((w) => ({ width: w }));
    const { put, merge } = sheetHelpers(ws);
    merge('A1', 'N1', 'COST ALLOCATION', { font: { bold: true, size: 14, color: { argb: NAVY } }, alignment: CEN });
    merge('A2', 'B2', 'Project name:', { font: { bold: true } }); merge('C2', 'N2', q.site || '', { font: { bold: true } });
    merge('A3', 'B3', 'WBS:', { font: { bold: true } }); merge('C3', 'N3', q.docs.map((d) => d.wbs).filter(Boolean).join(', '), {});
    const H1 = [['A', 'No.'], ['B', 'Detail'], ['C', 'Quantity'], ['D', 'Unit'], ['E', 'Load'], ['F', 'Stop'], ['G', 'Stop entrances']];
    H1.forEach(([c, h]) => merge(c + '4', c + '5', h, { font: { bold: true }, alignment: CEN, border: BOX, fill: fill(C_HEAD) }));
    merge('H4', 'J4', 'SED estimate in SHAPE', { font: { bold: true }, alignment: CEN, border: BOX, fill: fill(C_HEAD) });
    merge('K4', 'M4', 'NI proposal', { font: { bold: true }, alignment: CEN, border: BOX, fill: fill(C_HEAD) });
    merge('N4', 'N5', 'Cost Code', { font: { bold: true }, alignment: CEN, border: BOX, fill: fill(C_HEAD) });
    ['Rate per stop', 'Rate per unit', 'Sub Total', 'Rate per stop', 'Rate per unit', 'Sub Total'].forEach((h, i) => put(String.fromCharCode(72 + i) + '5', h, { font: { bold: true }, alignment: CEN, border: BOX, fill: fill(C_HEAD) }));
    let r = 6;
    const sec = (t) => { merge('A' + r, 'N' + r, t, { font: { bold: true }, fill: fill(C_SEC), border: BOX }); r++; };
    const cells = (row, st) => { for (let c = 1; c <= 14; c++) { const x = ws.getRow(row).getCell(c); x.border = BOX; if (c >= 8 && c <= 13) x.numFmt = MONEY; if (!x.alignment) x.alignment = c === 2 ? WRAP : CEN; if (st) Object.assign(x, st); } };
    sec('A- Installation');
    const a0 = r;
    q.units.forEach((u, i) => {
      const esc = isEsc(u), row = ws.getRow(r);
      row.getCell(1).value = i + 1; row.getCell(2).value = [u.bld, u.name].filter(Boolean).join(' ');
      row.getCell(3).value = num(u.qty); row.getCell(4).value = esc ? 'Escalator' : 'Elevator'; row.getCell(5).value = numOr(u.load);
      row.getCell(6).value = esc ? null : num(u.stops); row.getCell(7).value = esc ? null : entrances(u);
      if (esc) { row.getCell(9).value = numOr(u.sed); row.getCell(10).value = { formula: `C${r}*N(I${r})` }; row.getCell(12).value = numOr(u.ni); row.getCell(13).value = { formula: `C${r}*N(L${r})` }; }
      else {
        row.getCell(8).value = numOr(u.sed); row.getCell(9).value = { formula: `N(H${r})*F${r}` }; row.getCell(10).value = { formula: `I${r}*C${r}` };
        row.getCell(11).value = numOr(u.ni); row.getCell(12).value = { formula: `N(K${r})*G${r}` }; row.getCell(13).value = { formula: `L${r}*C${r}` };
      }
      row.getCell(14).value = u.code || CODE_INSTALL;
      cells(r); r++;
    });
    const a1 = r - 1;
    merge('A' + r, 'I' + r, 'Sub Total A', { font: { bold: true }, alignment: RIGHT }); put('J' + r, { formula: `SUM(J${a0}:J${a1})` }); put('M' + r, { formula: `SUM(M${a0}:M${a1})` }); cells(r, { font: { bold: true } }); const sA = r; r++;
    const block = (title, list, code, label) => {
      sec(title); const b0 = r;
      (list.length ? list : [{}]).forEach((v, i) => {
        const row = ws.getRow(r); row.getCell(1).value = i + 1; row.getCell(2).value = v.name || null; row.getCell(3).value = v.qty === '' || v.qty == null ? null : num(v.qty); row.getCell(4).value = v.uom || null;
        row.getCell(12).value = v.rate === '' || v.rate == null ? null : num(v.rate); row.getCell(13).value = { formula: `N(C${r})*N(L${r})` }; row.getCell(14).value = v.code || code || null; cells(r); r++;
      });
      merge('A' + r, 'L' + r, label, { font: { bold: true }, alignment: RIGHT }); put('M' + r, { formula: `SUM(M${b0}:M${r - 1})` }); cells(r, { font: { bold: true } }); return r++;
    };
    const sB = block('B- Variant', q.variants, CODE_VARIANT, 'Sub Total B');
    const sC = block('C- Others', q.others, '', 'Sub total C');
    merge('A' + r, 'I' + r, 'TOTAL A, B & C', { font: { bold: true }, alignment: RIGHT }); put('J' + r, { formula: `J${sA}` }); put('M' + r, { formula: `M${sA}+M${sB}+M${sC}` }); cells(r, { font: { bold: true, size: 12 }, fill: fill(C_HEAD) });
    return wb;
  }
  const safe = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^\w.-]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').slice(0, 60);
  const fileName = (q, kind) => (kind === 'cost' ? 'COST_ALLOCATION_' : 'RFQ_Subcon_') + safe(q.site || q.title || 'du_an') + (kind !== 'cost' && q.subcon ? '_' + safe(q.subcon) : '') + '.xlsx';

  const api = { newRfq, fixRfq, newUnit, unitsFromShared, unitsFromProject, liftCode, joinCodes, specsOf, isEsc, entrances, doorsOf, unitCost, totals, quoteTotal, compare,
    buildRfqWorkbook, buildCostWorkbook, fileName, num, SOW, TOOLS, INCLUDES, METHODS, CODE_INSTALL, CODE_VARIANT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RFQ = api;
})(typeof window !== 'undefined' ? window : globalThis);
