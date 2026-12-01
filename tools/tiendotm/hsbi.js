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
  const norm = (s) => String(s == null ? '' : s).replace(/[ \s]+/g, ' ').trim();
  const fold = (s) => norm(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const xesc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const unx = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  const HAS_VI = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;

  // ---------- biên dịch bộ nhớ dịch ----------
  let COMPILED = null;
  function compile(list) {
    const exact = new Map(), pats = [];
    (list || []).forEach(([vi, en]) => {
      const k = norm(vi);
      if (!k || en == null) return;
      if (!/\{\{[A-Z0-9_]+\}\}|\{\*\}/.test(k)) { if (!exact.has(k)) exact.set(k, en); return; }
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
    return { exact, pats };
  }
  function tm() { return COMPILED || (COMPILED = compile(TMSRC.TM)); }
  function fillEn(p, m) {
    let star = 0; const byTok = {}, stars = [];
    p.names.forEach((n, i) => { if (n === '*') stars.push(m[i + 1]); else byTok[n] = m[i + 1]; });
    return p.en.replace(/\{\{[A-Z0-9_]+\}\}/g, (t) => (byTok[t] != null ? byTok[t] : t)).replace(/\{(\d+)\}/g, (t, n) => (stars[+n - 1] != null ? stars[+n - 1] : t)).replace(/\{\*\}/g, () => stars[star++] || '');
  }
  // dịch một câu tiếng Việt theo bộ nhớ dịch; không có → null
  function tr(vi, user) {
    const k = norm(vi); if (!k) return null;
    if (user && user[k] != null) return user[k];
    const T = tm();
    if (T.exact.has(k)) return T.exact.get(k);
    for (const p of T.pats) {
      const m = p.re.exec(k); if (!m) continue;
      // mẫu ít chữ cố định (VD "{*} ngày {*}") không được "nuốt" cả một câu dài: phần thay đổi phải ngắn so với phần cố định
      // mẫu bắt đầu bằng chỗ trống (VD "{*} ngày {*}", "{{SO_HD}} ngày {{NGAY_HD}}") chỉ áp cho đoạn ngắn — không "nuốt" một câu dài
      if (p.lead) { const cap = m.slice(1).reduce((a, x) => a + (x || '').length, 0); if (cap > Math.max(40, p.score * 1.5)) continue; }
      return fillEn(p, m);
    }
    return null;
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
    while ((m = T_RE.exec(px))) s += m[1] != null ? unx(m[1]) : (lines && m[0] === '<w:br/>' ? '\n' : ' ');
    return s;
  }
  // dòng tiếng Anh sẵn có (không dấu tiếng Việt, có ≥ 2 từ tiếng Anh) — mẫu vốn đã song ngữ
  const isEnLine = (t) => { t = norm(t); return !!t && !HAS_VI.test(t) && /[A-Za-z]{2,}\W+[A-Za-z]{2,}/.test(t) && !/\{\{|\{\*\}/.test(t); };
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
    const body = lines.map((l, i) => (i ? '<w:br/>' : '') + `<w:t xml:space="preserve">${xesc(l)}</w:t>`).join('');
    return inline ? `<w:r>${rp}<w:t xml:space="preserve"> / </w:t></w:r><w:r>${rp}${body}</w:r>` : `<w:r>${rp}<w:br/>${body}</w:r>`;
  }
  // xml: phần văn bản Word (document / header / footer); opts.user: bản dịch người dùng chốt cho các đoạn sửa tay
  function apply(xml, opts) {
    const o = opts || {};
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
      const en = tr(vi, o.user);
      if (en == null) { if (HAS_VI.test(vi)) miss.push(vi); return px; }
      if (!en || norm(en) === vi) return px;
      const pr = runProps(px), inline = vi.length + en.length <= (o.inlineMax || 46) && !/\n/.test(en);
      n++;
      return px.replace(/<\/w:p>$/, enRuns(en, pr, inline) + '</w:p>');
    });
    if (o.report) o.report({ translated: n, missing: [...new Set(miss)] });
    return out;
  }
  // thu nhỏ cỡ chữ cả văn bản (song ngữ dài hơn ~40%): w:sz / w:szCs × f, khoảng cách đoạn × f
  function shrink(xml, f) {
    const k = f || 0.9;
    return String(xml)
      .replace(/<w:(sz|szCs) w:val="(\d+)"\/>/g, (m, t, v) => `<w:${t} w:val="${Math.max(14, Math.round(+v * k))}"/>`)
      .replace(/<w:spacing\b[^>]*\/>/g, (tag) => tag.replace(/w:(before|after)="(\d+)"/g, (m, t, v) => `w:${t}="${Math.round(+v * k)}"`));
  }
  // văn bản thuần (email, tiến độ): dòng tiếng Anh ngay sau từng dòng tiếng Việt
  function text(vi, user) { const en = tr(vi, user); return en == null ? null : en; }
  const both = (vi, sep, user) => { const en = tr(vi, user); return en && norm(en) !== norm(vi) ? vi + (sep || ' / ') + en : vi; };

  // cả file Word: chèn tiếng Anh (document + header/footer) và thu nhỏ cỡ chữ (document + styles) để không tràn trang
  async function zip(z, opts) {
    const o = opts || {}, k = o.shrink || 0.92;
    const parts = Object.keys(z.files).filter((n) => /^word\/(document|header\d*|footer\d*)\.xml$/.test(n));
    for (const n of parts) {
      let x = await z.file(n).async('string');
      x = apply(x, o);
      if (n === 'word/document.xml' && k < 1) x = shrink(x, k);
      z.file(n, x);
    }
    const st = z.file('word/styles.xml');
    if (st && k < 1) z.file('word/styles.xml', shrink(await st.async('string'), k));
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
      const edited = el.classList.contains('ed'), mine = user[vi] != null;
      const en = tr(vi, user);
      const box = document.createElement('div'); box.className = 'pv-en'; box.contentEditable = 'false';
      if (en != null && (!edited || mine || tr(vi) != null)) {
        if (!en || norm(en) === vi) return;
        box.textContent = en;
        if (mine && !o.readOnly) { box.classList.add('own'); box.title = 'Bản dịch bạn đã chốt — bấm để sửa'; box.dataset.envi = vi; }
      } else if (HAS_VI.test(vi) || edited) {
        if (o.readOnly) return;
        const s = suggest(vi, { orig: el.dataset.o, user });
        box.classList.add(edited ? 'need' : 'add'); box.dataset.envi = vi; box.dataset.ensug = s.en;
        const why = s.how === 'near' ? 'gợi ý theo câu mẫu gần nhất — sửa cho khớp' : 'dịch thô theo thuật ngữ — cần kiểm tra';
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

  const api = { tr, suggest, apply, shrink, zip, decorate, text, both, norm, byTerms, _compile: compile, _reset: () => { COMPILED = null; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HsBi = api;
})(typeof self !== 'undefined' ? self : this);
