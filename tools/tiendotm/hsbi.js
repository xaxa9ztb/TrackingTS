// Song ngữ Việt – Anh cho mọi văn bản của Hồ sơ Dự án (công văn, biên bản, hồ sơ chất lượng, nhật ký, email, tiến độ).
// Cách làm: BỘ NHỚ DỊCH (hsbi-tm.js) gồm các câu mẫu tiếng Việt → tiếng Anh. Câu mẫu có thể chứa chỗ trống:
//   {{TOKEN}}  — ô điền của file mẫu Word (giá trị điền vào được giữ nguyên trong câu tiếng Anh)
//   {*}        — phần thay đổi bất kỳ (tên, số, ngày…), tiếng Anh dùng lại theo thứ tự {1}, {2}…
// apply(xml): mỗi đoạn văn (w:p) có câu dịch → thêm dòng tiếng Anh in nghiêng ngay dưới (đoạn ngắn: “VN / EN” cùng dòng),
// rồi thu nhỏ cỡ chữ một chút để bản song ngữ không tràn trang. Đoạn không có trong bộ nhớ dịch giữ nguyên tiếng Việt.
// Sửa tay: suggest(vn) đề xuất bản dịch (khớp bộ nhớ dịch → khớp gần đúng → dịch theo thuật ngữ), người dùng sửa lại được;
// bản dịch người dùng chốt truyền vào apply(xml, { user: { 'câu VN': 'EN' } }).
(function (root) {
  'use strict';
  const TMSRC = (typeof module !== 'undefined' && module.exports) ? require('./hsbi-tm.js') : (root.HsBiTM || { TM: [], TERMS: [] });
  const norm = (s) => String(s == null ? '' : s).normalize('NFC').replace(/[ \s]+/g, ' ').trim();   // NFC: chữ trong file Word mẫu có thể ở dạng dấu tổ hợp (NFD)
  const fold = (s) => norm(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const xesc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const unx = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  const HAS_VI = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;

  // ---------- biên dịch bộ nhớ dịch ----------
  let COMPILED = null;
  function compile(list) {
    const exact = new Map(), pats = [], labels = new Map();   // labels: "Nhãn:" → nhãn tiếng Anh (từ mẫu "Nhãn: {*}")
    (list || []).forEach(([vi, en]) => {
      const k = norm(vi);
      if (!k || en == null) return;
      if (!/\{\{[A-Z0-9_]+\}\}|\{\*\}/.test(k)) { if (!exact.has(k)) exact.set(k, en); return; }
      const lm = /^([^{}:]{2,45}?)\s*:\s*(\{\*\}|\{\{[A-Z0-9_]+\}\})$/.exec(k), le = lm && /^(.*?)\s*:?\s*(\{1\}|\{\{[A-Z0-9_]+\}\})$/.exec(String(en));
      if (lm && le && !labels.has(norm(lm[1]) + ':')) labels.set(norm(lm[1]) + ':', le[1]);
      const names = []; let src = '';
      k.split(/(\{\{[A-Z0-9_]+\}\}|\{\*\})/).forEach((part) => {
        if (!part) return;
        if (part === '{*}') { names.push('*'); src += '(.*?)'; }
        else if (/^\{\{[A-Z0-9_]+\}\}$/.test(part)) { names.push(part); src += '(.*?)'; }
        else src += escRe(part);
      });
      const lit = k.replace(/\{\{[A-Z0-9_]+\}\}|\{\*\}/g, '\u0001');
      pats.push({ re: new RegExp('^' + src + '$'), names, en, score: lit.replace(/\u0001/g, '').length, lead: /^(\{\*\}|\{\{)/.test(k) });
    });
    pats.sort((a, b) => b.score - a.score);     // mẫu cụ thể (nhiều chữ cố định) ưu tiên trước
    return { exact, pats, labels };
  }
  function tm() { return COMPILED || (COMPILED = compile(TMSRC.TM)); }
  // phần thay đổi trong câu mẫu (chức vụ, tên công ty, địa danh, "ngày … tháng … năm") — dịch luôn nếu bộ nhớ dịch có câu y hệt
  // cụm hay gặp trong giá trị điền vào (điều khoản, ngày tháng, tên Schindler…)
  const FRAG = [
    [/(^|[\s(“"])Điều\s+(\d[\w.()]*)/g, '$1Article $2'], [/(^|[\s(“"])điều\s+(\d[\w.()]*)/g, '$1article $2'], [/Schindler Việt Nam/g, 'Schindler Vietnam'],
    [/(^|\s)ngày\s+(\d{1,2}\/\d{1,2}\/\d{2,4})/g, '$1dated $2'], [/^(\d+)\s+thang\s+/i, '$1 lifts '], [/^(\d+)\s+Bộ\s+(?=\S)/, '$1 set(s) of '], [/^(\d+)\s+Bộ$/, '$1 set(s)'], [/^Tối đa\s+/i, 'Max. '], [/(^|\s)số\s+(?=\S*\d)/g, '$1No. '],
    [/\bngày\s+(\S+)\s+tháng\s+(\S+)\s+năm\s+(\S+)/gi, '$1/$2/$3'], [/\s+thuộc dự án\s+/g, ' of the project '], [/(\s[–-]\s)công trình\s+/g, '$1construction works '], [/^Đợt\s+(\d+)$/i, 'Instalment $1'], [/^Lần\s+(\d+)/i, 'Submission $1'],
  ];
  function exactCi(k) {
    const T = tm(); let e = T.exact.get(k); if (e) return e;
    if (k === k.toUpperCase()) { e = T.exact.get(k.charAt(0) + k.slice(1).toLowerCase()); if (e) return e.toUpperCase(); }
    const c0 = k.charAt(0), alt = c0 === c0.toLowerCase() ? c0.toUpperCase() + k.slice(1) : c0.toLowerCase() + k.slice(1);
    e = T.exact.get(alt); if (e) return c0 === c0.toLowerCase() ? e.charAt(0).toLowerCase() + e.slice(1) : e.charAt(0).toUpperCase() + e.slice(1);
    return '';
  }

  // ---------- chức vụ (VD "Trưởng phòng Dịch vụ Kỹ thuật Nhà máy" → "Head of Factory Technical Service Department") ----------
  // tiếng Việt: vai trò + phần bổ nghĩa (đứng sau, cụm sau bổ nghĩa cho cụm trước) → tiếng Anh: phần bổ nghĩa (đảo thứ tự cụm) + vai trò
  const JOB_FULL = {
    'tổng giám đốc': 'General Director', 'phó tổng giám đốc': 'Deputy General Director', 'giám đốc điều hành': 'Chief Executive Officer',
    'giám đốc': 'Director', 'phó giám đốc': 'Deputy Director', 'giám sát trưởng': 'Chief Supervisor', 'kỹ sư trưởng': 'Chief Engineer',
    'kế toán trưởng': 'Chief Accountant', 'chỉ huy trưởng': 'Site Manager', 'chỉ huy trưởng công trường': 'Site Manager', 'chỉ huy trưởng công trình': 'Site Manager', 'chỉ huy công trường': 'Site Manager', 'chỉ huy phó': 'Deputy Site Manager', 'chủ tịch': 'Chairman',
    'phó chủ tịch': 'Vice Chairman', 'chủ nhiệm dự án': 'Project Manager', 'chủ trì thiết kế': 'Lead Designer', 'kỹ thuật viên': 'Technician',
    'thủ kho': 'Storekeeper', 'kế toán': 'Accountant', 'thư ký': 'Secretary', 'tổ trưởng': 'Team Leader', 'đội trưởng': 'Team Leader',
    'trưởng nhóm': 'Team Leader', 'nhóm trưởng': 'Team Leader', 'bảo vệ': 'Security Guard', 'thợ lắp đặt': 'Installer', 'thợ điện': 'Electrician',
    'đại diện': 'Representative', 'trưởng ban quản lý dự án': 'Head of Project Management Board', 'trưởng ban qlda': 'Head of PMB',
    'phó ban quản lý dự án': 'Deputy Head of Project Management Board', 'phó ban qlda': 'Deputy Head of PMB',
  };
  // vai trò đứng đầu: [tiếng Việt, tiếng Anh, kiểu ghép] — 'pre': "X Engineer"; 'dept': "Head of X Department"; 'of': "Head of X"
  const JOB_HEAD = [
    ['phó tổng giám đốc', 'Deputy General Director', 'pre'], ['tổng giám đốc', 'General Director', 'pre'], ['phó giám đốc', 'Deputy Director', 'pre'], ['giám đốc', 'Director', 'pre'],
    ['trưởng phòng', 'Head of', 'dept'], ['phó phòng', 'Deputy Head of', 'dept'], ['trưởng bộ phận', 'Head of', 'dept'], ['trưởng ban', 'Head of', 'board'], ['phó ban', 'Deputy Head of', 'board'],
    ['trưởng nhóm', 'Team Leader', 'pre'], ['trưởng đội', 'Team Leader', 'pre'], ['đội trưởng', 'Team Leader', 'pre'], ['tổ trưởng', 'Team Leader', 'pre'], ['trưởng', 'Head of', 'of'],
    ['kỹ sư', 'Engineer', 'pre'], ['kĩ sư', 'Engineer', 'pre'], ['giám sát', 'Supervisor', 'pre'], ['quản lý', 'Manager', 'pre'], ['chỉ huy', 'Manager', 'pre'],
    ['chuyên viên', 'Specialist', 'pre'], ['chuyên gia', 'Expert', 'pre'], ['nhân viên', 'Staff', 'pre'], ['cán bộ', 'Officer', 'pre'], ['trợ lý', 'Assistant', 'pre'],
    ['điều phối viên', 'Coordinator', 'pre'], ['kỹ thuật viên', 'Technician', 'pre'], ['tư vấn', 'Consultant', 'pre'], ['thiết kế', 'Designer', 'pre'], ['kế toán', 'Accountant', 'pre'],
    ['thợ', 'Technician', 'pre'],
  ];
  const JOB_MOD = {
    'dịch vụ kỹ thuật': 'Technical Service', 'dịch vụ khách hàng': 'Customer Service', 'quản lý dự án': 'Project Management', 'quản lý chất lượng': 'Quality Management',
    'an toàn lao động': 'HSE', 'phòng cháy chữa cháy': 'Fire Protection', 'kinh doanh': 'Sales', 'xây dựng': 'Construction', 'hành chính': 'Administration',
    'hành chính nhân sự': 'HR & Administration', 'nhân sự': 'Human Resources', 'tài chính': 'Finance', 'kế toán': 'Accounting', 'kế hoạch': 'Planning', 'vật tư': 'Materials',
    'mua hàng': 'Purchasing', 'cung ứng': 'Procurement', 'thiết kế': 'Design', 'kỹ thuật': 'Technical', 'kĩ thuật': 'Technical', 'dịch vụ': 'Service', 'khách hàng': 'Customer',
    'dự án': 'Project', 'nhà máy': 'Factory', 'tòa nhà': 'Building', 'toà nhà': 'Building', 'cơ điện': 'M&E', 'điện': 'Electrical', 'nước': 'Plumbing', 'cơ khí': 'Mechanical',
    'kết cấu': 'Structural', 'kiến trúc': 'Architectural', 'hạ tầng': 'Infrastructure', 'bảo trì': 'Maintenance', 'bảo dưỡng': 'Maintenance', 'sửa chữa': 'Repair',
    'lắp đặt': 'Installation', 'thi công': 'Construction', 'vận hành': 'Operations', 'an toàn': 'Safety', 'chất lượng': 'Quality', 'giám sát': 'Supervision',
    'công trường': 'Site', 'hiện trường': 'Site', 'thang máy': 'Lift', 'thang cuốn': 'Escalator', 'pccc': 'Fire Protection', 'qlda': 'Project Management', 'm&e': 'M&E', 'mep': 'MEP',
    'chi nhánh': 'Branch', 'văn phòng': 'Office', 'khu vực': 'Area', 'miền bắc': 'Northern', 'miền nam': 'Southern', 'miền trung': 'Central', 'tư vấn': 'Consulting',
    'điều hành': 'Executive', 'đầu tư': 'Investment', 'pháp chế': 'Legal', 'pháp lý': 'Legal', 'tổng hợp': 'General', 'kho': 'Warehouse', 'hệ thống': 'Systems',
    'công nghệ thông tin': 'IT', 'cntt': 'IT', 'marketing': 'Marketing', 'nội thất': 'Interior', 'ban quản lý': 'Management Board', 'ban': 'Board', 'phòng': 'Department',
    'chủ đầu tư': "Employer's", 'nhà thầu': "Contractor's", 'tổng thầu': 'Main Contractor', 'cao cấp': 'Senior', 'chính': 'Lead', 'phụ trách': 'in charge',
  };
  const JOB_MOD_KEYS = Object.keys(JOB_MOD).sort((a, b) => b.split(' ').length - a.split(' ').length || b.length - a.length);
  function jobMods(rest) {
    const w = rest.split(' '), out = [];
    for (let i = 0; i < w.length;) {
      let hit = null;
      for (const k of JOB_MOD_KEYS) { const n = k.split(' ').length; if (w.slice(i, i + n).join(' ') === k) { hit = [k, n]; break; } }
      if (!hit) { if (/^[a-z0-9&.\-]+$/i.test(w[i]) && !HAS_VI.test(w[i])) { out.push(w[i].toUpperCase() === w[i] ? w[i] : w[i].charAt(0).toUpperCase() + w[i].slice(1)); i++; continue; } return null; }
      out.push(JOB_MOD[hit[0]]); i += hit[1];
    }
    return out.reverse().join(' ');
  }
  function jobEn(v) {
    const s = norm(v).replace(/[.,;:]+$/, ''); if (!s || s.length > 70 || !HAS_VI.test(s)) return null;
    const k = s.toLowerCase().replace(/\s*[-–]\s*/g, ' ').replace(/\s+/g, ' ');
    if (JOB_FULL[k]) return JOB_FULL[k];
    // "X trưởng" (Giám sát trưởng, Kỹ sư trưởng điện…) → "Chief …"
    let m = /^(kỹ sư|kĩ sư|giám sát|kế toán|kiến trúc sư) trưởng(?: (.+))?$/.exec(k);
    if (m) { const h = JOB_HEAD.find((x) => x[0] === m[1]); const base = h ? h[1] : m[1] === 'kiến trúc sư' ? 'Architect' : null; const md = m[2] ? jobMods(m[2]) : ''; if (base && md != null) return 'Chief ' + (md ? md + ' ' : '') + base; }
    for (const [vi, en, kind] of JOB_HEAD) {
      if (k !== vi && !k.startsWith(vi + ' ')) continue;
      let rest = k.slice(vi.length).trim();
      if (!rest) return kind === 'pre' ? en : null;
      if ((kind === 'dept' || kind === 'board') && /^(phòng|ban|bộ phận) /.test(rest)) rest = rest.replace(/^(phòng|ban|bộ phận) /, '');
      const md = jobMods(rest); if (md == null) continue;
      if (kind === 'pre') return /^Deputy /.test(en) ? 'Deputy ' + md + ' ' + en.slice(7) : md + ' ' + en;
      if (kind === 'dept') return en + ' ' + md + (/Department$/.test(md) ? '' : ' Department');
      if (kind === 'board') return en + ' ' + md + (/Board$/.test(md) ? '' : ' Board');
      return en + ' ' + md;
    }
    return null;
  }

  // ---------- địa chỉ (VD "Số 1 Đường Mẫu, Quận Mẫu, Hà Nội" → "No 1, Mau Street, Mau District, Ha Noi City") ----------
  // tên riêng bỏ dấu; từ chỉ đơn vị hành chính / đường phố dịch và đặt sau tên ("Quận Mẫu" → "Mau District"), tên là số thì đặt trước ("Quận 1" → "District 1")
  const ADDR_KW = [
    ['khu đô thị', 'Urban Area'], ['khu công nghiệp', 'Industrial Park'], ['khu phố', 'Quarter'], ['thành phố', 'City'], ['thị xã', 'Town'], ['thị trấn', 'Township'],
    ['tòa nhà', 'Building'], ['toà nhà', 'Building'], ['cao ốc', 'Building'], ['chung cư', 'Apartment'], ['đại lộ', 'Avenue'], ['quốc lộ', 'National Road'], ['tỉnh lộ', 'Provincial Road'],
    ['đường', 'Street'], ['phố', 'Street'], ['ngõ', 'Lane'], ['ngách', 'Alley'], ['hẻm', 'Alley'], ['kiệt', 'Alley'], ['phường', 'Ward'], ['xã', 'Commune'],
    ['quận', 'District'], ['huyện', 'District'], ['tỉnh', 'Province'], ['thôn', 'Hamlet'], ['ấp', 'Hamlet'], ['bản', 'Village'], ['tổ', 'Group'], ['tầng', 'Floor'], ['lầu', 'Floor'],
    ['lô', 'Lot'], ['kcn', 'Industrial Park'], ['kđt', 'Urban Area'], ['khu', 'Zone'], ['cụm', 'Cluster'], ['tp.', 'City'], ['tp', 'City'], ['p.', 'Ward'], ['q.', 'District'], ['số', 'No'],
  ];
  const ADDR_ADMIN = /^(đường|phố|ngõ|ngách|hẻm|kiệt|phường|xã|quận|huyện|tỉnh|thành phố|tp\.?|thị xã|thị trấn|p\.|q\.|kcn|khu công nghiệp|đại lộ|quốc lộ)$/i;
  const CITY5 = { 'hà nội': 'Ha Noi', 'hồ chí minh': 'Ho Chi Minh', 'hcm': 'Ho Chi Minh', 'đà nẵng': 'Da Nang', 'hải phòng': 'Hai Phong', 'cần thơ': 'Can Tho', 'huế': 'Hue' };
  const COUNTRY = { 'việt nam': 'Vietnam' };
  const deacc = (t) => norm(t).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/Đ/g, 'D').replace(/đ/g, 'd');
  const ADDR_RE = new RegExp('(^|\\s)(' + ADDR_KW.map(([k]) => escRe(k)).join('|') + ')(?=\\s|$|\\d)', 'gi');
  function addrPart(part) {
    const p = norm(part).replace(/[.;]$/, '');
    if (!p) return { en: '', admin: false };
    const lo = p.toLowerCase();
    if (CITY5[lo]) return { en: CITY5[lo] + ' City', admin: true, city: true };
    if (COUNTRY[lo]) return { en: COUNTRY[lo], admin: true };
    // tách theo từ khoá: [tên không từ khoá?] [từ khoá tên]…
    const segs = []; let last = 0, m, admin = false; ADDR_RE.lastIndex = 0;
    const hits = [];
    while ((m = ADDR_RE.exec(p))) hits.push({ i: m.index + m[1].length, k: m[2] });
    if (!hits.length) {
      // tên riêng không từ khoá (VD "Melinh Point", "Mẫu B"): mọi từ viết hoa / số
      if (!p.split(' ').every((w) => /^[\p{Lu}\d(]/u.test(w))) return null;
      return { en: deacc(p), admin: false };
    }
    if (hits[0].i > 0) { const head = p.slice(0, hits[0].i).trim(); if (!head.split(' ').every((w) => /^[\p{Lu}\d(]/u.test(w))) return null; segs.push(deacc(head)); }
    for (let j = 0; j < hits.length; j++) {
      const h = hits[j], end = j + 1 < hits.length ? hits[j + 1].i : p.length;
      const kwl = h.k.toLowerCase(), kw = ADDR_KW.find(([k]) => k === kwl)[1];
      const name = p.slice(h.i + h.k.length, end).trim();
      if (ADDR_ADMIN.test(kwl)) admin = true;
      if (!name) return null;
      if (!name.split(' ').every((w) => /^[\p{Lu}\d(]/u.test(w) || /^[\d\w/-]+$/.test(w))) return null;   // "đường X" phải là tên riêng
      const nl = name.toLowerCase();
      if (kw === 'City' && CITY5[nl]) { segs.push(CITY5[nl] + ' City'); continue; }
      if (kw === 'No' || /^[\d]/.test(name) || /^[A-Z]{0,2}\d/.test(name)) segs.push(kw + ' ' + deacc(name));
      else segs.push(deacc(name) + ' ' + kw);
    }
    return { en: segs.join(', '), admin };
  }
  let ADDR_OFF = false;
  function addrEn(v) {
    if (ADDR_OFF) return null;
    const s = norm(v).replace(/[.;]$/, ''); if (!s || s.length > 200 || !HAS_VI.test(s) || /:/.test(s)) return null;
    const parts = s.split(/\s*,\s*/).filter(Boolean);
    const out = parts.map(addrPart); if (out.some((x) => !x)) return null;
    const admin = out.some((x) => x.admin);
    if (!admin || (parts.length < 2 && !/^số\s/i.test(s))) return null;
    const en = out.map((x) => x.en).filter(Boolean).join(', ');
    return HAS_VI.test(en) ? null : en;
  }
  let capDepth = 0;
  function capEn(v) {
    if (!v || !HAS_VI.test(v)) return v;
    const k = norm(v); let e = exactCi(k); if (e) return e;
    e = jobEn(k); if (e) return e;
    e = addrEn(k); if (e) return e;
    if (capDepth < 3) { capDepth++; try { e = tr(k); } finally { capDepth--; } if (e && !HAS_VI.test(e)) return e; }
    let x = k; FRAG.forEach(([re, to]) => { x = x.replace(re, to); }); if (!HAS_VI.test(x)) return x;
    // "Tên – Chức vụ", "A, B": dịch từng phần
    const parts = x.split(/(\s[–-]\s|;\s*)/); if (parts.length > 1) x = parts.map((s2, i) => (i % 2 ? s2 : (exactCi(norm(s2)) || s2))).join('');
    if (!HAS_VI.test(x)) return x;
    // cụm đầu / cuối có trong bộ nhớ dịch (VD "Quản lý dự án NGUYỄN VĂN A", "ĐẠI DIỆN NHÀ THẦU (Ký và ghi rõ họ tên)")
    const w = x.split(' ');
    const ok = (r) => !HAS_VI.test(r) || isData(r);
    for (let i = w.length - 1; i >= 2; i--) { const e2 = exactCi(w.slice(0, i).join(' ')); if (e2) { const rest = w.slice(i).join(' '), re2 = isData(rest) ? rest : capEn(rest); if (ok(re2)) return e2 + ' ' + re2; } }
    for (let i = 1; i <= w.length - 2; i++) { const e2 = exactCi(w.slice(i).join(' ')); if (e2) { const head = w.slice(0, i).join(' '), he = isData(head) ? head : capEn(head); if (ok(he)) return he + ' ' + e2; } }
    const t = byTerms(x); if (!HAS_VI.test(t)) return t;
    return x;
  }
  function fillEn(p, m) {
    let star = 0; const byTok = {}, stars = [];
    p.names.forEach((n, i) => { const v = capEn(m[i + 1]); if (n === '*') stars.push(v); else byTok[n] = v; });
    return p.en.replace(/\{\{[A-Z0-9_]+\}\}/g, (t) => (byTok[t] != null ? byTok[t] : t)).replace(/\{(\d+)\}/g, (t, n) => (stars[+n - 1] != null ? stars[+n - 1] : t)).replace(/\{\*\}/g, () => stars[star++] || '');
  }
  // văn bản có cả dòng "Dự án" và "Công trình" (dự án nhiều công trình): nhãn "Công trình" dịch là "Construction works" (không trùng "Project")
  let CT_WORKS = false;
  function tr(vi, user) {
    const e = tr0(vi, user);
    if (!CT_WORKS || e == null) return e;
    const k = norm(vi);
    if (!/^[-–•\s\d.]*công trình\s*:?/i.test(k) || /dự án/i.test(k.split(":")[0])) return e;
    return e.replace(/^([-–•\s\d.]*)(Project|PROJECT)(?=\s*:|$)/, (m, pre, w) => pre + (w === 'PROJECT' ? 'CONSTRUCTION WORKS' : 'Construction works'));
  }
  // dịch một câu tiếng Việt theo bộ nhớ dịch; không có → null
  function tr0(vi, user) {
    const k = norm(vi); if (!k) return null;
    if (user && user[k] != null) return user[k];
    const mw = moneyWords(k); if (mw) return mw;
    const T = tm();
    if (T.exact.has(k)) return T.exact.get(k);
    for (const p of T.pats) {
      const m = p.re.exec(k); if (!m) continue;
      // mẫu ít chữ cố định (VD "{*} ngày {*}") không được "nuốt" cả một câu dài: phần thay đổi phải ngắn so với phần cố định
      // mẫu bắt đầu bằng chỗ trống (VD "{*} ngày {*}", "{{SO_HD}} ngày {{NGAY_HD}}") chỉ áp cho đoạn ngắn — không "nuốt" một câu dài
      // mẫu ngắn (VD "Thang máy {*}", "PHẦN {*}") chỉ nhận phần thay đổi ngắn (tên thang, số hiệu)
      if (p.lead) { const cap = m.slice(1).reduce((a, x) => a + (x || '').length, 0); if (cap > Math.max(40, p.score * 1.5)) continue; }
      else if (p.score < 20 && m.slice(1).some((x) => (x || '').length > Math.max(30, p.score) && !/^[.…\s]+$/.test(x))) continue;   // chỗ trống "……" dài vẫn nhận
      return fillEn(p, m);
    }
    // chữ IN HOA không có trong bộ nhớ dịch: thử dạng thường rồi in hoa bản dịch
    if (k === k.toUpperCase() && HAS_VI.test(k) && !/:/.test(k)) { const c = k.charAt(0) + k.slice(1).toLowerCase(); const e = c !== k ? tr(c, user) : null; if (e) return e.toUpperCase(); }
    // "<hạng mục> – công trình <tên>" (nhật ký, dự án nhiều công trình)
    const hc = /^(.+?)\s+[–-]\s+công trình\s+(.+)$/.exec(k);
    if (hc && capDepth < 3) { const e1 = tr(hc[1], user); if (e1 && !HAS_VI.test(e1)) return e1 + ' – construction works ' + hc[2]; }
    return listEn(k, user) || labelValue(k, user) || jobEn(k) || addrEn(k);
  }
  // danh sách ngăn cách "; " (VD "(Thang máy P1 – …; Thang máy P2 – …)", "04 thang …; 2 Bộ đà thép …"): dịch từng mục, đủ hết mới nhận
  function listEn(k, user) {
    if (!/;\s/.test(k) || k.length > 600) return null;
    const m = /^(\(?)([\s\S]*?)(\)?)([.;]?)$/.exec(k), inner = m[1] && m[3] ? m[2] : k.replace(/[.;]$/, ''), tail = m[1] && m[3] ? m[4] : (/[.;]$/.exec(k) || [''])[0];
    const parts = inner.split(/;\s+/), out = parts.map((x) => { x = norm(x); if (!HAS_VI.test(x) || isData(x)) return x; const e = capDepth < 3 ? capEn(x) : null; return e && e !== x && (!HAS_VI.test(e) || isData(e)) ? e : null; });
    if (out.some((x) => x == null)) return null;
    return (m[1] && m[3] ? '(' + out.join('; ') + ')' : out.join('; ')) + tail;
  }
  // số tiền bằng chữ tiếng Việt → số → chữ tiếng Anh ("Bằng chữ: Năm mươi bảy triệu … đồng." → "In words: Fifty-seven million … Vietnam dong.")
  const VD = { 'không': 0, 'một': 1, 'mốt': 1, 'hai': 2, 'ba': 3, 'bốn': 4, 'tư': 4, 'năm': 5, 'lăm': 5, 'sáu': 6, 'bảy': 7, 'tám': 8, 'chín': 9, 'mười': 10 };
  const VS = { 'nghìn': 1e3, 'ngàn': 1e3, 'triệu': 1e6, 'tỷ': 1e9, 'tỉ': 1e9 };
  function viWordsToNum(t) {
    const w = norm(t).toLowerCase().replace(/[.,;]/g, ' ').split(/\s+/).filter(Boolean);
    let total = 0, group = 0, cur = null, any = false;
    for (let i = 0; i < w.length; i++) {
      const x = w[i];
      if (x === 'linh' || x === 'lẻ' || x === 'và') continue;
      if (x === 'mươi') { cur = (cur == null ? 1 : cur) * 10; any = true; continue; }
      if (x === 'trăm') { group += (cur == null ? 1 : cur) * 100; cur = null; any = true; continue; }
      if (VS[x]) { const g = group + (cur || 0); if (VS[x] === 1e9) { total = (total + g) * 1e9; } else total += g * VS[x]; group = 0; cur = null; any = true; continue; }
      if (x in VD) { cur = x === 'mười' ? (cur || 0) + 10 : cur != null && cur >= 10 && cur % 10 === 0 ? cur + VD[x] : VD[x]; any = true; continue; }
      return null;
    }
    return any ? total + group + (cur || 0) : null;
  }
  const EN1 = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const EN10 = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  function en3(n) { const h = Math.floor(n / 100), r = n % 100; const t = r < 20 ? EN1[r] : EN10[Math.floor(r / 10)] + (r % 10 ? '-' + EN1[r % 10] : ''); return [h ? EN1[h] + ' hundred' : '', t].filter(Boolean).join(' and '); }
  function numToEn(n) {
    if (!n) return 'zero'; const parts = []; const sc = [[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand'], [1, '']];
    for (const [v, nm] of sc) { const q = Math.floor(n / v) % 1000; if (q) parts.push(en3(q) + (nm ? ' ' + nm : '')); }
    return parts.join(' ');
  }
  function moneyWords(k) {
    const m = /^(.*?)(Bằng chữ|Viết bằng chữ|Số tiền bằng chữ)\s*:\s*(.+?)\s*(đồng|VNĐ|VND)?\s*(chẵn)?\s*\.?\s*([)\]]?)$/i.exec(k); if (!m) return null;
    const n = viWordsToNum(m[3]); if (n == null) return null;
    const w = numToEn(n); return (m[1] ? m[1] : '') + 'In words: ' + w.charAt(0).toUpperCase() + w.slice(1) + ' Vietnam dong' + '.' + m[6];
  }
  // "Nhãn: giá trị" (VD "Địa chỉ: Số 1…", "- Chủ đầu tư: Công ty…") — dịch nhãn theo bộ nhớ dịch, giữ nguyên giá trị (tên, số, địa chỉ)
  // hoặc dịch cả giá trị nếu bộ nhớ dịch có; tiền tố gạch đầu dòng / "a." / "1." giữ nguyên
  function labelValue(k, user) {
    const m = /^((?:[-–•+□]\s*|[a-zđ]\.\s+|\d{1,2}\.\s+)?)([^:]{2,45}?)\s*:\s*(.*)$/i.exec(k);
    if (!m || !HAS_VI.test(m[2])) return null;
    const T = tm(), lab = norm(m[2]);
    const up = lab === lab.toUpperCase(), cap = up ? lab.charAt(0) + lab.slice(1).toLowerCase() : lab;
    const SAL = { 'ông': 'Mr.', 'bà': 'Ms.', 'ông/bà': 'Mr./Ms.', 'ông (bà)': 'Mr./Ms.' };
    let le = SAL[lab.toLowerCase()] || [lab + ':', lab, m[1] + lab + ':', norm(m[1] + lab), cap + ':', cap].map((x) => T.exact.get(x) || T.labels.get(x)).find((x) => x);
    if (!le) return null;
    if (up) le = le.toUpperCase();
    le = le.replace(/^[-–•+□]\s*/, '').replace(/\s*:\s*$/, '');
    const v = m[3].replace(/^(Ông|Bà)\s*[:.]?\s+(?=\S)/i, (x, g) => (/^ô/i.test(g) ? 'Mr. ' : 'Ms. '));
    let ve = v ? (HAS_VI.test(v) && !/:/.test(v) ? (tr(v, user) || v) : v) : '';
    if (ve && HAS_VI.test(ve) && /^(Position|Title|Job title)$/i.test(le)) ve = jobEn(ve) || ve;   // "Chức vụ: Trưởng phòng …"
    return m[1] + le + ':' + (ve ? ' ' + ve : '');
  }

  // ---------- đề xuất dịch cho đoạn sửa tay ----------
  const words = (s) => fold(s).replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter(Boolean);
  function similar(a, b) {
    const A = words(a), B = new Set(words(b)); if (!A.length || !B.size) return 0;
    const hit = A.filter((w) => B.has(w)).length; return (2 * hit) / (A.length + B.size);
  }
  // dịch thô theo thuật ngữ (cụm dài trước): phần không có trong bảng thuật ngữ giữ nguyên
  function byTerms(vi) {
    let s = ' ' + norm(vi) + ' ';
    const terms = (TMSRC.TERMS || []).slice().sort((a, b) => b[0].length - a[0].length);
    terms.forEach(([v, e]) => { s = s.replace(new RegExp('(^|[\\s(“"\'/,;:.\\-])' + escRe(v) + '(?=[\\s)”"\'/,;:.\\-]|$)', 'gi'), (m0, pre) => pre + e); });
    s = norm(s);
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  // { en, how: 'exact' | 'near' | 'terms', base } — base: câu mẫu gần nhất (để người dùng đối chiếu)
  function suggest(vi, opts) {
    const k = norm(vi); if (!k) return { en: '', how: 'exact' };
    const ex = tr(k, opts && opts.user); if (ex != null) return { en: ex, how: 'exact' };
    // gần đúng: đoạn gốc (trước khi sửa) hoặc câu mẫu giống nhất
    const cands = [];
    if (opts && opts.orig) { const oe = tr(opts.orig); if (oe != null) cands.push({ vi: opts.orig, en: oe, s: similar(k, opts.orig) }); }
    const T = tm();
    if (!cands.length || cands[0].s < 0.85) T.exact.forEach((en, v) => { if (v.length > 12) { const s = similar(k, v); if (s >= 0.6) cands.push({ vi: v, en, s }); } });
    cands.sort((a, b) => b.s - a.s);
    const terms = byTerms(k);
    if (cands.length && cands[0].s >= 0.6) return { en: cands[0].en, how: 'near', base: cands[0].vi, terms };
    return { en: terms, how: 'terms' };
  }

  // ---------- chèn tiếng Anh vào file Word ----------
  const P_RE = /<w:p(?=[\s>])[^>]*>[\s\S]*?<\/w:p>/g;
  const T_RE = /<w:t(?=[\s>])[^>]*>([\s\S]*?)<\/w:t>|<w:tab\/>|<w:br\/>/g;
  function paraText(px, lines) {
    let s = '', m; T_RE.lastIndex = 0;
    while ((m = T_RE.exec(px))) s += m[1] != null ? unx(m[1]) : (lines && m[0] === '<w:br/>' ? '\n' : lines && m[0] === '<w:tab/>' ? '\t' : ' ');
    return s;
  }
  // dòng tiếng Anh sẵn có (không dấu tiếng Việt, có ≥ 2 từ tiếng Anh) — mẫu vốn đã song ngữ
  // số thứ tự đầu đoạn ("1.", "1.2.", "a.", "b)", "I.", "(1)", "(i)"): đã có ở dòng tiếng Việt — dòng tiếng Anh chỉ dịch nội dung
  const NUM_RE = /^\s*((?:\d{1,2}(?:\.\d{1,2})*|[a-zđ]|[IVXLC]{1,5})[.)]|\d{1,2}(?:\.\d{1,2})+|\((?:\d{1,2}|[a-z]|[ivx]{1,4})\))\s+/i;
  function dropNum(vi, en) {
    const v = norm(vi), m = NUM_RE.exec(v); if (!m || !en) return en;
    // "3.1 CÔNG TÁC…" là số mục; "1.5 tấn…" là số đo — số không có dấu chấm cuối chỉ tính khi chữ sau viết hoa
    if (!/[.)]$/.test(m[1]) && !/^\(/.test(m[1])) { const c = v.charAt(m[0].length); if (!c || c === c.toLowerCase()) return en; }
    const e = String(en), n = NUM_RE.exec(e);
    return n && n[1].toLowerCase() === m[1].toLowerCase() ? e.slice(n[0].length).replace(/^./, (c) => c.toUpperCase()) : e;
  }
  // dữ liệu thuần (tên người / công ty / công trình, địa chỉ, số hiệu) — giữ nguyên, không cần dòng tiếng Anh
  const DATA_RE = /^(?:(?:ông|bà|anh|chị)\s+)?[A-ZĐÀ-Ỹ][\wÀ-ỹ.'’-]*(?:\s+[A-ZĐÀ-Ỹ0-9][\wÀ-ỹ.'’-]*){0,9}$/u;
  const ORG_RE = /^(chi nhánh\s+)?(công ty|tổng công ty|ban quản lý|toà nhà|tòa nhà|trung tâm|tập đoàn)(?=\s|$)[^.;:]{0,90}$/i;
  const isData = (t) => { t = norm(t); if (/;/.test(t)) return t.split(';').every((x) => !norm(x) || isData(x)); return !!t && (/^[A-Z0-9ĐƯ\/\-.: ]+$/.test(t) && /\d/.test(t) || /^(số|sđt|tel)?\s*[\d\s().,+\/-]{3,}$/i.test(t) || ORG_RE.test(t) || (t.split(' ').length <= 6 && DATA_RE.test(t) && t === t.replace(/(^|\s)\p{Ll}/gu, '') ) || /^số \d+.*(hà nội|tp|quận|phường|đường)/i.test(t)); };
  // phải có chữ thường (≥ 2 từ tiếng Anh thật) — mã hồ sơ in hoa như "SCH/YCNT/HTHM/01" không phải dòng tiếng Anh
  const isEnLine = (t) => { t = norm(t); return !!t && !HAS_VI.test(t) && /[A-Za-z]{2,}\W+[A-Za-z]{2,}/.test(t) && /[a-z]{2,}/.test(t) && !/\{\{|\{\*\}/.test(t); };
  function runProps(px) {
    const r = /<w:r(?=[\s>])[^>]*>\s*(<w:rPr>[\s\S]*?<\/w:rPr>)?\s*<w:t/.exec(px);
    const rp = r && r[1] ? r[1] : '';
    const sz = (/<w:sz w:val="(\d+)"/.exec(rp) || [])[1];
    const font = (/<w:rFonts [^>]*\/>/.exec(rp) || [''])[0];
    return { sz: sz ? +sz : 0, bold: /<w:b\/>|<w:b w:val="(1|true)"\/>/.test(rp), caps: /<w:caps\/>/.test(rp), font };
  }
  function enRuns(en, pr, inline) {
    const sz = pr.sz ? Math.max(16, pr.sz - 2) : 0;
    const rp = `<w:rPr>${pr.font}${pr.bold ? '<w:b/>' : ''}<w:i/><w:iCs/><w:color w:val="404040"/>${sz ? `<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/>` : ''}</w:rPr>`;
    const lines = String(en).split('\n');
    const body = lines.map((l, i) => (i ? '<w:br/>' : '') + `<w:t xml:space="preserve">${xesc(l).replace(/\t/g, '</w:t><w:tab/><w:t xml:space="preserve">')}</w:t>`).join('');
    return inline ? `<w:r>${rp}<w:t xml:space="preserve"> / </w:t></w:r><w:r>${rp}${body}</w:r>` : `<w:r>${rp}<w:br/>${body}</w:r>`;
  }
  // khối ký (ĐẠI DIỆN…, (Ký, ghi rõ họ tên), chức vụ): tiếng Anh luôn xuống dòng riêng, không ghép "VN / EN" cùng dòng
  const SIGN_RE = /(ĐẠI DIỆN|Đại diện|\bKý\b|\bký\b|họ tên|XÁC NHẬN|Người lập|NGƯỜI LẬP|CÁN BỘ|BÊN (MUA|BÁN)|Bên (Mua|Bán)|CHỦ ĐẦU TƯ|TƯ VẤN GIÁM SÁT|NHÀ THẦU|TỔNG THẦU|THỦ TRƯỞNG|Ngày\s*:)/;
  const JOBS = new Set(['Quản lý dự án', 'Phó Giám đốc', 'Giám đốc', 'Tổng Giám đốc', 'Phó Tổng Giám đốc', 'Kỹ sư giám sát', 'Chỉ huy trưởng', 'Giám sát lắp đặt', 'Cán bộ giám sát', 'Giám sát thi công', 'Trưởng ban', 'Phó ban', 'Kỹ sư', 'Giám đốc dự án', 'Phó Giám đốc dự án', 'Trưởng phòng', 'Kỹ thuật viên', 'Đội trưởng', 'Thủ kho']);
  const isSignPara = (px, vi) => /<w:jc w:val="center"\/>/.test(px) && (SIGN_RE.test(vi) || JOBS.has(vi));
  // dòng có ô tích ("☐ Đồng ý ☐ Ý kiến khác:"): dịch từng lựa chọn, giữ ô tích ở dòng tiếng Anh
  function trBox(v, user) {
    if (!/[☐☒□]/.test(v)) return tr(v, user);
    const parts = v.split(/\s*([☐☒□])\s*/), out = [];
    for (let i = 0; i < parts.length; i++) {
      const q = norm(parts[i]); if (!q) continue;
      if (/^[☐☒□]$/.test(q)) { out.push(q); continue; }
      const e = !HAS_VI.test(q) || isData(q) ? q : tr(q, user); if (e == null) return null;
      out.push(e + '   ');
    }
    return out.join(' ').replace(/\s+$/, '').replace(/([☐☒□]) /g, '$1 ');
  }
  // đoạn nhiều dòng (xuống dòng mềm): chèn dòng tiếng Anh NGAY DƯỚI từng dòng tiếng Việt có bản dịch (khối ký: tiêu đề → EN, chức vụ → EN, tên giữ nguyên)
  function interleave(px, raw, pr, user) {
    const lines = raw.split('\n');
    const ens = lines.map((l) => { const v = norm(l); if (!v || !HAS_VI.test(v)) return null; const e = trBox(v, user); return e && norm(e) !== v ? dropNum(v, e) : null; });
    if (!ens.some(Boolean)) return null;
    const full = lines.every((l, i) => { const v = norm(l); return !v || !HAS_VI.test(v) || isData(v) || ens[i]; });
    // tách run tại mỗi <w:br/> để chỗ xuống dòng luôn là đầu một run
    let x = px.replace(/<w:r(?=[\s>])([^>]*)>(\s*<w:rPr>(?:(?!<\/w:rPr>)[\s\S])*<\/w:rPr>)?((?:(?!<\/w:r>)[\s\S])*)<\/w:r>/g, (r, at, rp, c) => {
      const parts = c.split('<w:br/>'); if (parts.length === 1) return r;
      return parts.map((q, i) => (i || q.trim() ? `<w:r${at}>${rp || ''}${i ? '<w:br/>' : ''}${q}</w:r>` : '')).join('');
    });
    const rpEn = enRuns('x', pr, false).match(/<w:rPr>[\s\S]*?<\/w:rPr>/)[0];
    const enRun = (e) => `<w:r>${rpEn}<w:br/><w:t xml:space="preserve">${xesc(e)}</w:t></w:r>`;
    let li = 0;
    x = x.replace(/<w:r(?=[\s>])[^>]*>(\s*<w:rPr>(?:(?!<\/w:rPr>)[\s\S])*<\/w:rPr>)?\s*<w:br\/>/g, (m) => { const add = ens[li] ? enRun(ens[li]) : ''; li++; return add + m; });
    if (ens[li]) x = x.replace(/<\/w:p>$/, enRun(ens[li]) + '</w:p>');
    return { x, full };
  }
  // dòng ngày tháng ("Hà Nội, ngày … tháng … năm 2026"): song ngữ ngay trong dòng — "ngày/date … tháng/month … năm/year …", địa danh giữ nguyên
  const DATE_RE = /^([^,:]{0,40},\s*)?ngày\s+\S.*?\s+tháng\s+\S.*?\s+năm\s+\S+\.?$/i;
  const isDateLine = (vi) => vi.length <= 90 && DATE_RE.test(vi) && !/\/(date|month|year)\b/i.test(vi);
  // dòng điền giờ / ngày ("Bắt đầu: ….. giờ ….. ngày ….. tháng ….. năm 2026", "- Kết thúc: vào lúc … giờ … phút, ngày …"):
  // song ngữ ngay trong dòng — "Bắt đầu/Start: ….. giờ/hour ….. ngày/date …"
  const TIME_KW = { 'vào lúc': 'at', 'giờ': 'hour', 'phút': 'min', 'ngày': 'date', 'tháng': 'month', 'năm': 'year', 'đến': 'to', 'từ': 'from' };
  const TIME_LAB = { 'bắt đầu': 'Start', 'kết thúc': 'End', 'thời gian': 'Time', 'thời gian huấn luyện': 'Training time', 'thời gian bắt đầu': 'Start time', 'thời gian kết thúc': 'End time', 'thời gian bàn giao': 'Handover time', 'thời gian nghiệm thu': 'Acceptance time', 'thời gian kiểm tra': 'Inspection time' };
  function timeLabel(vi) {
    if (vi.length > 140 || /\/(date|hour|month|year)\b/i.test(vi)) return null;
    const m = /^((?:[-–•+]\s*)?)([^:]{2,40}):\s*(.+)$/.exec(vi) || [vi, '', '', vi];
    const rest = m[3].replace(/vào lúc/gi, ' '), toks = rest.split(/[\s,]+|(?<=[.…])(?=[^\s.…\d])|(?<=[^\s.…\d])(?=[.…])/u).filter(Boolean);
    if (!toks.some((t) => /^(ngày|giờ)$/i.test(t))) return null;
    if (!toks.every((t) => TIME_KW[t.toLowerCase()] || /^[.…\d\/h:–-]*\.?$/i.test(t))) return null;
    if (!m[2]) return /[.…]/.test(vi) ? ['', ''] : null;   // ô chỉ có chỗ điền ("….. giờ …..")
    const lab = norm(m[2]), T = tm();
    let le = TIME_LAB[lab.toLowerCase()] || exactCi(lab + ':') || T.labels.get(lab + ':') || exactCi(lab);
    if (!le || HAS_VI.test(le)) return null;
    return [lab, le.replace(/\s*:\s*$/, '')];
  }
  function timeInline(px, lab, le) {
    const done = {}; let labDone = false;
    return px.replace(/(<w:t(?=[\s>])[^>]*>)([^<]*)<\/w:t>/g, (m, o, t) => {
      t = t.normalize('NFC');
      if (lab && !labDone && t.includes(lab)) { t = t.replace(lab, lab + '/' + le); labDone = true; }
      t = t.replace(/(^|[\s,.…\d])(vào lúc|giờ|phút|ngày|tháng|năm|đến|từ)(?=[\s,.…\d]|$)/gi, (w, pre, k) => {
        const key = k.toLowerCase(); if (done[key]) return w; done[key] = 1;
        return pre + k + '/' + TIME_KW[key];
      });
      return o + t + '</w:t>';
    });
  }
  function dateInline(px) {
    const done = {};
    return px.replace(/(<w:t(?=[\s>])[^>]*>)([^<]*)<\/w:t>/g, (m, o, t) => o + t.normalize('NFC').replace(/(^|[\s,])(ngày|tháng|năm)(?=\s|$)/gi, (w, pre, k) => {
      const key = k.toLowerCase(); if (done[key]) return w; done[key] = 1;
      return pre + k + '/' + ({ 'ngày': 'date', 'tháng': 'month', 'năm': 'year' })[key];
    }) + '</w:t>');
  }
  // xml: phần văn bản Word (document / header / footer); opts.user: bản dịch người dùng chốt cho các đoạn sửa tay
  function apply(xml, opts) {
    const o = opts || {};
    const addrPrev = ADDR_OFF; ADDR_OFF = /header|footer/.test(o.part || '');
    const ctPrev = CT_WORKS; CT_WORKS = o.ctWorks != null ? !!o.ctWorks : /<w:t(?=[\s>])[^>]*>\s*(?:[-–•]\s*)?(?:Dự án|DỰ ÁN|THUỘC DỰ ÁN)\s*:?\s*</.test(String(xml)) || /<w:t(?=[\s>])[^>]*>\s*(?:[-–•]\s*)?Dự án:\s*\S/.test(String(xml));
    let n = 0, miss = [];
    const src = String(xml), paras = [];
    let mm; P_RE.lastIndex = 0;
    while ((mm = P_RE.exec(src))) paras.push(mm[0]);
    let pi = -1;
    const out = src.replace(P_RE, (px) => {
      pi++;
      if (/w:color w:val="404040"/.test(px) && /<w:i\/>/.test(px)) return px;   // đã chèn tiếng Anh
      const raw = paraText(px, true);
      // mẫu vốn song ngữ: đoạn có sẵn dòng tiếng Anh, hoặc đoạn kế tiếp là tiếng Anh → giữ nguyên
      if (HAS_VI.test(raw) && raw.split('\n').some(isEnLine)) return px;
      const next = paras[pi + 1] ? norm(paraText(paras[pi + 1])) : '';
      if (next && isEnLine(next) && HAS_VI.test(raw)) return px;
      const vi = norm(raw);
      if (!vi || !/[A-Za-zÀ-ỹ]/.test(vi)) return px;
      if (!/\n/.test(raw) && isDateLine(vi)) { n++; return dateInline(px); }
      if (/(ngày|tháng|năm)\/(date|month|year)\b/i.test(vi)) return px;   // đã ghi song ngữ trong dòng
      if (!/\n/.test(raw)) { const tl = timeLabel(vi); if (tl) { n++; return timeInline(px, tl[0], tl[1]); } }
      // ô / đoạn nhiều dòng: dịch được hết từng dòng → tiếng Anh nằm ngay dưới từng dòng (khối ký, ô xác nhận của khách)
      const il0 = /\n/.test(raw) ? interleave(px, raw, runProps(px), o.user) : null;
      if (il0 && il0.full) { n++; return il0.x; }
      let en = tr(vi, o.user);
      // đoạn nhiều dòng (xuống dòng mềm): dịch từng dòng — dòng chỉ là dữ liệu (tên công ty, số hiệu) không cần tiếng Anh
      if (en == null && /\n/.test(raw)) {
        const ls = raw.split('\n').map(norm).filter(Boolean);
        ls.forEach((l) => { if (HAS_VI.test(l) && !isData(l) && tr(l, o.user) == null) miss.push(l); });
        if (il0) { n++; return il0.x; }
      }
      // đoạn có tab (VD "Đại diện Chủ đầu tư ⇥ Đại diện Nhà thầu"): dịch từng cột, dòng tiếng Anh giữ tab
      if (/\t/.test(raw) && !/\n/.test(raw)) {
        const segs = raw.split('\t'), es = segs.map((g) => { const v = norm(g); return !v ? '' : !HAS_VI.test(v) || isData(v) ? v : tr(v, o.user); });
        if (es.every((e) => e != null) && es.some((e, i) => e && e !== norm(segs[i])) && segs.filter((g) => norm(g)).length > 1) en = (raw.match(/^[ \u00a0]*/) || [''])[0] + es.join('\t');
      }
      if (en == null && isData(vi)) return px;
      // câu ngắn người dùng nhập (VD ô bảng "Lắp ray, cửa tầng"): dịch theo thuật ngữ khi phủ được toàn bộ chữ
      if (en == null && vi.length <= 80 && HAS_VI.test(vi)) { const t = byTerms(vi); if (!HAS_VI.test(t) && norm(t).toLowerCase() !== vi.toLowerCase()) en = t; }
      if (en == null) { if (HAS_VI.test(vi)) miss.push(vi); return px; }
      if (!en || norm(en).toLowerCase() === vi.toLowerCase()) return px;
      en = /\n/.test(raw) && /\n/.test(en) ? en.split('\n').map((l, i) => dropNum(raw.split('\n').map(norm).filter(Boolean)[i] || '', l)).join('\n') : dropNum(vi, en);
      if (!en) return px;
      const pr = runProps(px);
      n++;
      // đoạn có trường tự động (số trang PAGE / SECTIONPAGES…): dòng tiếng Anh dùng lại chính các trường đó, không chép cứng số
      const fb = px.search(/<w:r(?=[\s>])(?:(?!<\/w:r>)[\s\S])*?<w:fldChar w:fldCharType="begin"|<w:fldSimple\b/);
      if (fb > 0) {
        const seg = px.slice(fb, px.lastIndexOf('</w:p>')).replace(/<w:pPr>[\s\S]*?<\/w:pPr>/, '');
        const segTxt = norm(paraText(seg.replace(/<w:instrText[^>]*>[\s\S]*?<\/w:instrText>/g, '')));
        const e2 = norm(en);
        if (segTxt && e2.endsWith(segTxt)) {
          const rp = enRuns('x', pr, false).match(/<w:rPr>[\s\S]*?<\/w:rPr>/)[0];
          const segEn = seg.replace(/<w:rPr>[\s\S]*?<\/w:rPr>/g, '').replace(/<w:r(?=[\s>])([^>]*)>/g, '<w:r$1>' + rp);
          return px.replace(/<\/w:p>$/, enRuns(e2.slice(0, e2.length - segTxt.length).replace(/\s+$/, ' '), pr, false) + segEn + '</w:p>');
        }
      }
      const inline = vi.length + en.length <= (o.inlineMax || 46) && !/[\n\t]/.test(en) && !isSignPara(px, vi);
      // thụt treo bằng cả lề trái (VD "Địa chỉ: ⇥ …" với left = hanging = 7200): dòng tiếng Anh xuống dòng sẽ bị đẩy sang phải → bỏ thụt
      const px2 = inline ? px : px.replace(/<w:ind w:left="(\d+)" w:hanging="\1"\/>/, (m, v) => (+v >= 1440 ? '' : m));
      return px2.replace(/<\/w:p>$/, enRuns(en, pr, inline) + '</w:p>');
    });
    if (o.report) o.report({ translated: n, missing: [...new Set(miss)] });
    ADDR_OFF = addrPrev;
    CT_WORKS = ctPrev;
    return dateOut(out);
  }
  // dòng ngày song ngữ dài hơn: nằm một mình trong ô hẹp (VD đầu công văn "Số … | Hà Nội, ngày …") → không đủ chỗ cho 1 dòng
  // → chuyển xuống thành đoạn căn phải ngay dưới bảng (ô giữ đoạn trống), để "ngày/date … năm/year …" vẫn nằm trên 1 dòng
  function dateOut(xml) {
    return xml.replace(/<w:tbl>(?:(?!<w:tbl>|<\/w:tbl>)[\s\S])*<\/w:tbl>/g, (tb) => {
      let moved = '';
      const t2 = tb.replace(/(<w:tc>(?:(?!<\/w:tc>)[\s\S])*?<w:tcW w:w="(\d+)"(?:(?!<\/w:tc>)[\s\S])*?<\/w:tcPr>)\s*(<w:p(?=[\s>])[^>]*>(?:(?!<\/w:p>)[\s\S])*<\/w:p>)\s*<\/w:tc>/g, (m, head, w, px) => {
        if (moved || !/(ngày|tháng|năm)\/(date|month|year)/i.test(px)) return m;
        const txt = paraText(px), sz = +((px.match(/<w:sz w:val="(\d+)"/) || [])[1] || 22);
        if (txt.length * sz * 5 <= +w - 200) return m;
        moved = px.replace(/<w:spacing\b[^>]*\/>/, '').replace(/(<w:pPr>)/, '$1<w:spacing w:before="40" w:after="0"/>');
        if (!/<w:pPr>/.test(moved)) moved = moved.replace(/^(<w:p(?=[\s>])[^>]*>)/, '$1<w:pPr><w:spacing w:before="40" w:after="0"/><w:jc w:val="right"/></w:pPr>');
        return head + (px.match(/^<w:p(?=[\s>])[^>]*>(<w:pPr>[\s\S]*?<\/w:pPr>)?/) || ['<w:p>'])[0] + '</w:p></w:tc>';
      });
      return moved ? t2 + moved : tb;
    });
  }
  // thu nhỏ cả văn bản: cỡ chữ w:sz / w:szCs × f, khoảng cách đoạn × f, giãn dòng (auto) × lf
  function shrink(xml, f, lf) {
    const k = f || 0.9, L = lf || 1;
    return String(xml)
      .replace(/<w:(sz|szCs) w:val="(\d+)"\/>/g, (m, t, v) => `<w:${t} w:val="${Math.max(14, Math.round(+v * k))}"/>`)
      .replace(/<w:spacing\b[^>]*\/>/g, (tag) => {
        let t = tag.replace(/w:(before|after)="(\d+)"/g, (m, a, v) => `w:${a}="${Math.round(+v * k)}"`);
        if (/w:lineRule="(exact|atLeast)"/.test(t)) t = t.replace(/w:line="(\d+)"/, (m, v) => `w:line="${Math.max(160, Math.round(+v * k))}"`);   // dòng cao cố định: theo cỡ chữ
        else if (L < 1) t = t.replace(/w:line="(\d+)"/, (m, v) => `w:line="${Math.max(240, Math.round(+v * L))}"`);
        return t;
      });
  }
  // văn bản thuần (email, tiến độ): dòng tiếng Anh ngay sau từng dòng tiếng Việt
  function text(vi, user) { const en = tr(vi, user); return en == null ? null : en; }
  const both = (vi, sep, user) => { const en = tr(vi, user); return en && norm(en) !== norm(vi) ? vi + (sep || ' / ') + en : vi; };

  // ---------- ước lượng chiều cao nội dung (để chọn cỡ chữ cho bản song ngữ không thêm trang) ----------
  // đơn vị twip (1/20 pt). Mô hình thô: số ký tự / số ký tự mỗi dòng × chiều cao dòng + khoảng cách đoạn; bảng: hàng = ô cao nhất.
  const attr = (x, n) => { const m = new RegExp('w:' + n + '="(-?\\d+)"').exec(x || ''); return m ? +m[1] : null; };
  const szOf = (x) => { const m = /<w:sz w:val="(\d+)"/.exec(x || ''); return m ? +m[1] : 0; };
  function paraH(px, width, dsz, cw) {
    const ppr = (/<w:pPr>([\s\S]*?)<\/w:pPr>/.exec(px) || [])[1] || '';
    const sp = (/<w:spacing\b[^>]*\/>/.exec(ppr) || [''])[0];
    const before = attr(sp, 'before') || 0, after = attr(sp, 'after') != null ? attr(sp, 'after') : 0;
    const line = attr(sp, 'line') || 240, rule = (/w:lineRule="(\w+)"/.exec(sp) || [])[1] || 'auto';
    const ind = (/<w:ind\b[^>]*\/>/.exec(ppr) || [''])[0];
    let w = width - (attr(ind, 'left') || attr(ind, 'start') || 0) - (attr(ind, 'right') || attr(ind, 'end') || 0);
    if (/<w:numPr>/.test(ppr) && !attr(ind, 'left')) w -= 720;
    w = Math.max(1200, w);
    // các đoạn chữ (tách theo w:br) với cỡ chữ của run
    let h = 0, lineLen = 0, lineSz = 0, any = false;
    const flush = () => { if (!any && !lineLen) return; const sz = lineSz || dsz, lh = rule === 'auto' ? sz * 10 * 1.17 * line / 240 : rule === 'exact' ? line : Math.max(line, sz * 11.7); h += Math.max(1, Math.ceil(lineLen * sz * 10 * cw / w)) * lh; lineLen = 0; lineSz = 0; any = false; };
    const RR = /<w:r(?=[\s>])[^>]*>([\s\S]*?)<\/w:r>/g; let r;
    while ((r = RR.exec(px))) {
      const sz = szOf((/<w:rPr>[\s\S]*?<\/w:rPr>/.exec(r[1]) || [''])[0]) || dsz;
      const TT = /<w:t(?=[\s>])[^>]*>([\s\S]*?)<\/w:t>|<w:br\/>|<w:tab\/>/g; let t;
      while ((t = TT.exec(r[1]))) {
        if (t[0] === '<w:br/>') { any = true; if (!lineSz) lineSz = sz; flush(); any = true; continue; }
        const n = t[1] != null ? unx(t[1]).length : 4; lineLen += n; lineSz = Math.max(lineSz, sz); any = true;
      }
    }
    if (lineLen || any) flush(); else { const lh = rule === 'auto' ? dsz * 10 * 1.17 * line / 240 : line; h += lh; }
    return h + before + after;
  }
  // chunks (chỉ ở thân văn bản): chiều cao từng phần giữa các ngắt trang (ngắt trang cứng / ngắt section)
  function blockH(xml, width, dsz, cw, chunks) {
    // bảng: lấy bảng ngoài cùng theo cặp thẻ (bảng lồng tính trong ô)
    let h = 0, i = 0, c0 = 0; const s = xml;
    const cut = () => { if (chunks) { chunks.push(h - c0); c0 = h; } };
    while (i < s.length) {
      const pt = s.indexOf('<w:tbl>', i), pp = s.slice(i).search(/<w:p[\s>]/); const ppAbs = pp < 0 ? -1 : i + pp;
      if (pt < 0 && ppAbs < 0) break;
      if (pt >= 0 && (ppAbs < 0 || pt < ppAbs)) {
        let depth = 0, j = pt; const TB = /<w:tbl>|<\/w:tbl>/g; TB.lastIndex = pt; let t;
        while ((t = TB.exec(s))) { depth += t[0] === '<w:tbl>' ? 1 : -1; if (!depth) { j = TB.lastIndex; break; } }
        h += tableH(s.slice(pt, j), width, dsz, cw); i = j;
      } else {
        const e = s.indexOf('</w:p>', ppAbs); if (e < 0) break;
        const px = s.slice(ppAbs, e + 6);
        if (/<w:pageBreakBefore\/>/.test(px) && h > c0) cut();
        h += paraH(px, width, dsz, cw); i = e + 6;
        if (/<w:br w:type="page"\/>|<w:pPr>[\s\S]*<w:sectPr\b/.test(px)) cut();
      }
    }
    if (chunks && h > c0) chunks.push(h - c0);
    return h;
  }
  function tableH(tbl, width, dsz, cw) {
    const grid = []; const G = /<w:gridCol w:w="(\d+)"/g; let g; while ((g = G.exec(tbl))) grid.push(+g[1]);
    const cm = (/<w:tblCellMar>([\s\S]*?)<\/w:tblCellMar>/.exec(tbl) || [])[1] || '';
    const vpad = (attr((/<w:top [^>]*\/>/.exec(cm) || [''])[0], 'w') || 0) + (attr((/<w:bottom [^>]*\/>/.exec(cm) || [''])[0], 'w') || 0);
    let h = 0; const TR = /<w:tr(?=[\s>])[^>]*>([\s\S]*?)<\/w:tr>/g; let r;
    while ((r = TR.exec(tbl))) {
      let rh = 0, col = 0; const TC = /<w:tc>([\s\S]*?)<\/w:tc>/g; let c;
      while ((c = TC.exec(r[1]))) {
        const span = attr((/<w:gridSpan [^>]*\/>/.exec(c[1]) || [''])[0], 'val') || 1;
        let w = attr((/<w:tcW [^>]*\/>/.exec(c[1]) || [''])[0], 'w') || grid.slice(col, col + span).reduce((a, b) => a + b, 0) || width / 2;
        col += span;
        rh = Math.max(rh, blockH(c[1], Math.max(600, w - 216), dsz, cw));
      }
      const fix = attr((/<w:trHeight [^>]*\/>/.exec(r[1]) || [''])[0], 'val') || 0;
      h += Math.max(rh + vpad, fix);
    }
    return h;
  }
  // { h: chiều cao nội dung, page: chiều cao vùng chữ một trang, pages: số trang ước lượng }
  function estimate(docXml, stylesXml, opts) {
    const o = opts || {}, cw = o.cw || 0.5;
    const sect = (/<w:sectPr[\s\S]*?<\/w:sectPr>(?![\s\S]*<w:sectPr)/.exec(docXml) || [''])[0];
    const pg = (/<w:pgSz [^>]*\/>/.exec(sect) || [''])[0], mar = (/<w:pgMar [^>]*\/>/.exec(sect) || [''])[0];
    const W = (attr(pg, 'w') || 11906) - (attr(mar, 'left') || 1440) - (attr(mar, 'right') || 1440);
    const H = (attr(pg, 'h') || 16838) - Math.max(attr(mar, 'top') || 1440, o.headerH || 0) - (attr(mar, 'bottom') || 1440);
    const dsz = szOf((/<w:rPrDefault>[\s\S]*?<\/w:rPrDefault>/.exec(stylesXml || '') || [''])[0]) || 22;
    const body = (/<w:body>([\s\S]*)<\/w:body>/.exec(docXml) || [, docXml])[1];
    const chunks = [], h = blockH(body, W, dsz, cw, chunks);
    return { h, page: H, pages: h / H, chunks: chunks.map((c) => c / H) };
  }

  // thêm <w:doNotExpandShiftReturn/> vào <w:compat> đúng thứ tự lược đồ Word (sau các phần tử đứng trước nó); không có <w:compat> thì để nguyên
  const COMPAT_BEFORE = ['useSingleBorderforContiguousCells', 'wpJustification', 'noTabHangInd', 'noLeading', 'spaceForUL', 'noColumnBalance', 'balanceSingleByteDoubleByteWidth', 'noExtraLineSpacing', 'doNotLeaveBackslashAlone', 'ulTrailSpace'];
  function compatFix(x) {
    if (/doNotExpandShiftReturn/.test(x)) return x;
    const m = /<w:compat>([\s\S]*?)<\/w:compat>/.exec(x); if (!m) return x;
    let body = m[1], at = 0;
    COMPAT_BEFORE.forEach((t) => { const r = new RegExp('<w:' + t + '\\b[^>]*\\/>').exec(body); if (r) at = Math.max(at, r.index + r[0].length); });
    body = body.slice(0, at) + '<w:doNotExpandShiftReturn/>' + body.slice(at);
    return x.slice(0, m.index) + '<w:compat>' + body + '</w:compat>' + x.slice(m.index + m[0].length);
  }
  // mức thu gọn cho bản song ngữ: [cỡ chữ, giãn dòng] — chọn mức nhẹ nhất mà không thêm trang so với bản tiếng Việt
  const LEVELS = [[1, 1], [0.96, 1], [0.94, 0.94], [0.92, 0.9], [0.9, 0.87], [0.88, 0.87], [0.86, 0.87], [0.84, 0.87], [0.82, 0.87]];
  // Mỗi phần giữa hai ngắt trang: bản song ngữ được cao bằng bản tiếng Việt, hoặc lấp phần trống còn lại của trang cuối.
  // calib: hệ số quy đổi ước lượng → trang thực (< 1: mẫu đã đo, chỉ xét trang thực; mặc định 1.3: mẫu chưa đo, coi như trang có thể đầy hơn ước tính)
  function caps(e, calib) { return e.chunks.map((c) => Math.max(calib < 1 ? 0 : c * 1.02, Math.max(1, Math.ceil(c * calib - 0.02)) / calib * 0.92)); }
  function fitLevel(vnDoc, biDoc, styles, o) {
    const cap = caps(estimate(vnDoc, styles, o), o.calib || 1.3);
    const tries = LEVELS.map(([k, lf]) => {
      const e = estimate(shrink(biDoc, k, lf), shrink(styles, k, lf), o);
      const cal = o.calib || 1.3;
      return { k, lf, over: e.chunks.reduce((a, c, i) => a + (c > (cap[i] || cap[cap.length - 1]) ? 1 : 0), 0), pages: e.chunks.reduce((a, c) => a + Math.max(1, Math.ceil(c * cal - 0.02)), 0) };
    });
    const ok = tries.find((t) => !t.over);
    if (ok) return ok;
    // không vừa hết: mức có tổng số trang ít nhất; cùng số trang thì lấy mức chữ lớn nhất (dễ đọc)
    const best = Math.min(...tries.map((t) => t.pages));
    return tries.find((t) => t.pages === best);
  }
  // bản tiếng Việt (không song ngữ): văn bản chỉ dôi sang trang mới một chút (VD vài dòng nơi nhận / người liên hệ sau khối ký)
  // → thu nhẹ cỡ chữ / giãn dòng (tối đa còn 88%) để giữ trọn trang; dôi nhiều thì để nguyên
  async function fitVn(z, opts) {
    const o = opts || {}, cal = o.calib || 0.95, f = z.file('word/document.xml'); if (!f) return z;
    const st = z.file('word/styles.xml'), styles = st ? await st.async('string') : '', doc = await f.async('string');
    const eo = { headerH: o.headerH || 0 }, e = estimate(doc, styles, eo);
    // ước lượng có sai số ~5%: trang đầy từ 90% trở lên coi như "sát mép", dôi dưới 22% trang thì kéo về
    const M = 0.08, tgt = e.chunks.map((c) => { const p = c * cal, fl = Math.floor(p + 0.1); return fl >= 1 && p - fl < 0.22 ? fl : Math.max(1, Math.ceil(p - 0.02)); });
    if (!e.chunks.some((c, i) => c * cal > tgt[i] - M)) return z;
    const lv = LEVELS.filter(([k]) => k >= 0.88 && k < 1).find(([k, lf]) => estimate(shrink(doc, k, lf), shrink(styles, k, lf), eo).chunks.every((c, i) => c * cal <= tgt[i] - M));
    if (!lv) return z;
    z.file('word/document.xml', shrink(doc, lv[0], lv[1])); if (st) z.file('word/styles.xml', shrink(styles, lv[0], lv[1]));
    z._vnLevel = lv;
    return z;
  }
  // cả file Word: chèn tiếng Anh (document + header/footer), tự chọn cỡ chữ / giãn dòng để không thêm trang so với bản tiếng Việt
  // o.shrink: cố định hệ số cỡ chữ (bỏ qua tự chọn); o.fit === false: không thu gọn; o.headerH: chiều cao đầu trang (twip); o.calib: xem caps()
  async function zip(z, opts) {
    const o = opts || {};
    const parts = Object.keys(z.files).filter((n) => /^word\/(document|header\w*|footer\w*)\.xml$/.test(n));
    const st = z.file('word/styles.xml'), styles = st ? await st.async('string') : '';
    let vnDoc = '', biDoc = '';
    for (const n of parts) {
      const x = await z.file(n).async('string'), y = apply(x, Object.assign({}, o, { part: n }));
      if (n === 'word/document.xml') { vnDoc = x; biDoc = y; } else z.file(n, y);
    }
    let lv = { k: 1, lf: 1 };
    if (o.fit !== false && vnDoc) lv = o.shrink ? { k: o.shrink, lf: 0.94 } : fitLevel(vnDoc, biDoc, styles, { headerH: o.headerH || 0, calib: o.calib });
    if (vnDoc) z.file('word/document.xml', lv.k < 1 || lv.lf < 1 ? shrink(biDoc, lv.k, lv.lf) : biDoc);
    if (st && (lv.k < 1 || lv.lf < 1)) z.file('word/styles.xml', shrink(styles, lv.k, lv.lf));
    // dòng kết thúc bằng xuống dòng mềm trong đoạn căn đều: không giãn chữ (Word / LibreOffice)
    const se = z.file('word/settings.xml');
    if (se) { const x = await se.async('string'), y = compatFix(x); if (y !== x) z.file('word/settings.xml', y); }
    z._biLevel = lv;
    return z;
  }

  // ---------- bản xem trước (trình duyệt): dòng tiếng Anh dưới từng đoạn; đoạn sửa tay / chưa có bản dịch → ô gợi ý để sửa ----------
  // o.user: { 'câu VN': 'EN' } đã chốt; o.onSet(vi, en) lưu; o.readOnly
  function decorate(page, o) {
    o = o || {};
    if (!page || typeof document === 'undefined') return;
    page.querySelectorAll('.pv-en').forEach((x) => x.remove());
    const user = o.user || {};
    page.querySelectorAll('.pv-p').forEach((el) => {
      const vi = norm(el.innerText || el.textContent);
      if (!vi || !/[A-Za-zÀ-ỹ]/.test(vi)) return;
      if (isDateLine(vi) || timeLabel(vi) || /(ngày|tháng|năm|giờ)\/(date|month|year|hour)\b/i.test(vi)) return;   // ngày tháng: tiếng Anh ghi ngay trong dòng khi xuất (ngày/date …)
      const edited = el.classList.contains('ed'), mine = user[vi] != null;
      const en = tr(vi, user);
      const box = document.createElement('div'); box.className = 'pv-en'; box.contentEditable = 'false';
      // đoạn sửa tay mà bản dịch tự động còn lẫn tiếng Việt (VD chỉ dịch được nhãn "Đánh giá:") → ô gợi ý để người dùng chốt
      const partial = edited && !mine && en != null && HAS_VI.test(en);
      if (en != null && !partial && (!edited || mine || tr(vi) != null)) {
        if (!en || norm(en) === vi) return;
        box.textContent = dropNum(vi, en);
        if (mine && !o.readOnly) { box.classList.add('own'); box.title = 'Bản dịch bạn đã chốt — bấm để sửa'; box.dataset.envi = vi; }
      } else if (HAS_VI.test(vi) || edited) {
        if (o.readOnly || (!edited && isData(vi))) return;   // tên người / công ty / địa chỉ: không cần tiếng Anh
        const s = partial ? { en, how: 'label' } : suggest(vi, { orig: el.dataset.o, user });
        box.classList.add(edited ? 'need' : 'add'); box.dataset.envi = vi; box.dataset.ensug = s.en;
        const why = s.how === 'near' ? 'gợi ý theo câu mẫu gần nhất — sửa cho khớp' : s.how === 'label' ? 'mới dịch được một phần — dịch nốt phần tiếng Việt' : 'dịch thô theo thuật ngữ — cần kiểm tra';
        box.innerHTML = edited
          ? `<span class="pv-en-l">EN cho đoạn sửa tay (${why}):</span><textarea rows="2" aria-label="Bản dịch tiếng Anh"></textarea><span class="pv-en-a"><button type="button" data-enok>✓ Dùng bản dịch</button></span>`
          : `<button type="button" class="pv-en-add" data-enopen>＋ Thêm tiếng Anh cho đoạn này</button>`;
        const ta = box.querySelector('textarea'); if (ta) ta.value = s.en;
      } else return;
      el.after(box);
    });
    if (!page._enWired) {
      page._enWired = true;
      page.addEventListener('click', (e) => {
        const b = e.target.closest && e.target.closest('.pv-en'); if (!b || !b.dataset.envi) return;
        e.stopPropagation();
        if (e.target.closest('[data-enok]')) { const v = norm(b.querySelector('textarea').value); if (page._enSet) page._enSet(b.dataset.envi, v); return; }
        if (e.target.closest('[data-enopen]') || b.classList.contains('own')) {
          const cur = b.classList.contains('own') ? b.textContent : (b.dataset.ensug || '');
          b.className = 'pv-en need'; b.innerHTML = `<span class="pv-en-l">EN cho đoạn này:</span><textarea rows="2" aria-label="Bản dịch tiếng Anh"></textarea><span class="pv-en-a"><button type="button" data-enok>✓ Dùng bản dịch</button>${user[b.dataset.envi] != null ? '<button type="button" data-enclear>Bỏ</button>' : ''}</span>`;
          b.querySelector('textarea').value = cur; b.querySelector('textarea').focus();
        }
        if (e.target.closest('[data-enclear]') && page._enSet) page._enSet(b.dataset.envi, null);
      });
      ['keydown', 'input', 'focusin', 'focusout', 'paste'].forEach((t) => page.addEventListener(t, (e) => { if (e.target.closest && e.target.closest('.pv-en')) e.stopPropagation(); }, true));
    }
    page._enSet = (vi, en) => { if (o.onSet) o.onSet(vi, en); };
  }

  const api = { addrEn, fitVn, dropNum, _compat: compatFix, _viNum: viWordsToNum, _enNum: numToEn, isData, estimate, tr, suggest, apply, shrink, zip, decorate, text, both, norm, byTerms, _compile: compile, _reset: () => { COMPILED = null; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HsBi = api;
})(typeof self !== 'undefined' ? self : this);
