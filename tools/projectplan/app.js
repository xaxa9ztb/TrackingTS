// Quản lý dự án — điều phối fitter + lịch trình dự án.
// Dữ liệu lưu trên trình duyệt (localStorage); chia sẻ bằng Xuất / Nhập Excel (pmio.js).
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const P = window.PMIO;
  const KEY = 'pm_data_v1', UI_KEY = 'pm_ui_v1';
  const EXCELJS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js';
  const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // chữ trắng trên nền đậm, chữ đen trên nền nhạt (độ sáng tương đối WCAG)
  const textOn = (hex) => {
    const c = safeColor(hex).slice(1), lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    const L = 0.2126 * lin(parseInt(c.slice(0, 2), 16)) + 0.7152 * lin(parseInt(c.slice(2, 4), 16)) + 0.0722 * lin(parseInt(c.slice(4, 6), 16));
    return L < 0.22 ? '#fff' : '#111827';
  };
  const safeColor = (c) => (/^#[0-9a-f]{6}$/i.test(String(c || '')) ? c : '#cbd5e1');
  const pad = (n) => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const wd = (s) => P.isoToUTCDate(s).getUTCDay();
  const dm = (s) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}` : '');
  const mondayOf = (s) => P.addDays(s, -((wd(s) + 6) % 7));
  const holiday = (s) => (window.LaborVN ? LaborVN.holidayInfo(s) : null);
  const offDay = (s) => wd(s) === 0 || !!holiday(s);

  // ---------------- dữ liệu ----------------
  function load() {
    try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.version === 1) return d; } catch (e) { /* hỏng → bắt đầu lại */ }
    return P.emptyData();
  }
  let data = P.fix(load());
  const IN = window.PMInsights;      // Đợt 2 + 3: tải nguồn lực, cảnh báo, 3 tuần + PPC, subcon, báo cáo tuần (insights.js)
  let ui = (() => { try { return JSON.parse(localStorage.getItem(UI_KEY)) || {}; } catch (e) { return {}; } })();
  ui.weeks = ui.weeks || (window.innerWidth < 700 ? 2 : 4);
  ui.tab = ui.tab || 'alloc';
  let viewStart = mondayOf(today());
  const saveUI = () => { try { localStorage.setItem(UI_KEY, JSON.stringify({ tab: ui.tab, weeks: ui.weeks, started: ui.started, planView: ui.planView, sheet1: ui.sheet1, insView: ui.insView, actMode: ui.actMode, blWhich: ui.blWhich, rfq: ui.rfq })); } catch (e) { /* bỏ qua */ } };
  function save() {
    data.updatedAt = new Date().toISOString();
    try { localStorage.setItem(KEY, JSON.stringify(data)); }
    catch (e) { toast('Không lưu được trên máy này (bộ nhớ trình duyệt đầy hoặc bị chặn). Hãy Xuất Excel để giữ dữ liệu.'); }
    if (STORE_URL) scheduleSave();
  }

  // ================= KHO DỮ LIỆU CHUNG (Google Drive qua Apps Script) =================
  // Mọi Quản lý dự án / Site Sup cùng xem & sửa một bộ dữ liệu: tự tải khi mở, tự lưu sau mỗi thay đổi,
  // có người lưu trước → gộp thay đổi (PMIO.merge) rồi lưu lại. Mất mạng → giữ trên máy, có mạng lại thì lưu.
  const STORE_URL = (window.CONFIG && CONFIG.PM_SYNC_URL) || '';
  const STORE_NAME = (window.CONFIG && CONFIG.SERVER) ? 'máy chủ' : 'Drive';   // bản Cloudflare lưu trên máy chủ, bản github.io lưu trên Drive (Apps Script)
  const BASE_KEY = 'pm_base_v1', META_KEY = 'pm_store_meta_v1';
  const readJSON = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  let base = readJSON(BASE_KEY);                                   // bản chung lúc đồng bộ lần cuối
  let meta = readJSON(META_KEY) || { version: null, updatedAt: '', updatedBy: '' };
  let st = { phase: 'idle', msg: '' };
  let saving = false, saveTimer = null, lastPull = 0;
  const core = (d) => ({ fitters: d.fitters || [], projects: d.projects || [], alloc: d.alloc || {}, baselines: d.baselines || [], subcons: d.subcons || [], rfqs: d.rfqs || [] });
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const dirty = () => !!STORE_URL && (!base ? !!(data.fitters.length || data.projects.length) : !P.same(core(data), core(base)));
  const keepMeta = () => { try { localStorage.setItem(BASE_KEY, JSON.stringify(base)); localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (e) { /* bỏ qua */ } };
  function who() {
    const s = typeof Session !== 'undefined' ? Session.current() : null;
    if (!s) return null;
    if (s.admin) { let k = ''; try { k = sessionStorage.getItem('pmStoreKey') || ''; } catch (e) { /* bỏ qua */ } return { admin: k || 'none' }; }
    return { name: s.name, empId: s.empId };
  }
  async function call(action, extra) {
    // Apps Script (khác tên miền) buộc dùng text/plain để khỏi bị chặn CORS; máy chủ Cloudflare cùng tên miền nên gửi JSON
    const same = STORE_URL.startsWith('/');
    const res = await fetch(STORE_URL, { method: 'POST', credentials: 'same-origin', redirect: same ? 'manual' : 'follow',
      headers: { 'Content-Type': same ? 'application/json' : 'text/plain;charset=utf-8' },
      body: JSON.stringify(Object.assign({ action, user: who() }, extra || {})) });
    if (res.type === 'opaqueredirect' || (res.status >= 300 && res.status < 400) || res.status === 401) throw new Error('Phiên đăng nhập đã hết hạn — tải lại trang (F5)');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }
  function scheduleSave(ms) { if (!STORE_URL) return; clearTimeout(saveTimer); saveTimer = setTimeout(() => push(), ms == null ? 1500 : ms); renderStore(); }
  // nhận bản chung mới nhất
  function applyRemote(r) {
    const remote = r.data ? core(r.data) : core(P.emptyData());
    let conflicts = 0;
    if (meta.version === r.version && base) { /* không có gì mới */ }
    else if (!dirty()) { data = Object.assign(P.emptyData(), clone(remote)); }
    else {
      const remoteEmpty = !remote.fitters.length && !remote.projects.length;
      if (!(remoteEmpty && !base)) { const m = P.merge(base ? core(base) : null, core(data), remote); data = Object.assign(P.emptyData(), m.data); conflicts = m.conflicts; }
    }
    base = clone(remote); meta = { version: r.version, updatedAt: r.updatedAt || '', updatedBy: r.updatedBy || '' };
    keepMeta();
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* bỏ qua */ }
    if (conflicts) toast(`Đã gộp với thay đổi của ${meta.updatedBy || 'người khác'} — ${conflicts} mục cả hai cùng sửa, giữ bản của bạn.`);
    if (dirty()) scheduleSave(300);
  }
  async function pull() {
    if (!STORE_URL || saving) return;
    if (navigator.onLine === false) { st = { phase: 'offline' }; renderStore(); return; }
    st = { phase: 'loading' }; renderStore();
    try {
      const r = await call('load');
      lastPull = Date.now();
      if (r.denied) st = { phase: 'denied', msg: r.error };
      else if (!r.ok) throw new Error(r.error || 'lỗi không rõ');
      else { applyRemote(r); st = { phase: 'idle' }; }
    } catch (e) { st = { phase: 'error', msg: e.message }; }
    render();
  }
  async function push() {
    if (!STORE_URL || saving || !dirty()) { renderStore(); return; }
    if (navigator.onLine === false) { st = { phase: 'offline' }; renderStore(); return; }
    if (meta.version === null) return pull(); // chưa tải bản chung lần nào → tải & gộp trước
    saving = true; st = { phase: 'saving' }; renderStore();
    try {
      for (let i = 0; i < 4; i++) {
        const sent = clone(core(data));
        const r = await call('save', { baseVersion: meta.version || 0, data: sent });
        if (r.ok) { base = sent; meta = { version: r.version, updatedAt: r.updatedAt, updatedBy: r.updatedBy }; keepMeta(); st = { phase: 'idle' }; break; }
        if (r.denied) { st = { phase: 'denied', msg: r.error }; break; }
        if (!r.conflict) throw new Error(r.error || 'lỗi không rõ');
        // có người lưu trước: gộp rồi thử lại
        const remote = r.data ? core(r.data) : core(P.emptyData());
        const m = P.merge(base ? core(base) : null, core(data), remote);
        data = Object.assign(P.emptyData(), m.data); base = clone(remote);
        meta = { version: r.version, updatedAt: r.updatedAt || '', updatedBy: r.updatedBy || '' }; keepMeta();
        try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* bỏ qua */ }
        if (m.conflicts) toast(`${meta.updatedBy || 'Người khác'} vừa lưu — đã gộp, ${m.conflicts} mục cả hai cùng sửa: giữ bản của bạn.`);
      }
    } catch (e) { st = { phase: 'error', msg: e.message }; }
    saving = false;
    render();
    if (st.phase === 'idle' && dirty()) scheduleSave(800); // có sửa thêm trong lúc đang lưu
  }
  const fmtWhen = (iso) => {
    const d = new Date(iso); if (!iso || isNaN(d)) return '';
    const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    return d.toDateString() === new Date().toDateString() ? `${hm} hôm nay` : `${hm} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
  };
  function renderStore() {
    const bar = $('storeBar');
    $('btnSave').hidden = !STORE_URL;
    $('btnSave').querySelector('span').textContent = 'Lưu lên ' + STORE_NAME;
    $('miReload').textContent = 'Tải lại dữ liệu chung từ ' + STORE_NAME;
    $('miReload').hidden = !STORE_URL;
    $('miSample').hidden = !!STORE_URL;
    $('miClear').textContent = STORE_URL ? 'Bỏ dữ liệu trên máy, tải lại từ ' + STORE_NAME : 'Xóa toàn bộ dữ liệu trên máy';
    if (!STORE_URL) {
      bar.innerHTML = '<span class="dot warn"></span><span><b>Chỉ lưu trên máy này</b> — chưa kết nối kho dữ liệu chung trên Drive (quản trị viên: xem hướng dẫn). Chia sẻ tạm bằng Xuất / Nhập Excel trong menu ⋯.</span>';
      return;
    }
    const d = dirty(), ph = st.phase;
    $('btnSave').disabled = saving || !d || ph === 'denied';
    let dot = 'ok', txt, act = '';
    if (ph === 'loading') { dot = 'busy'; txt = 'Đang tải dữ liệu chung…'; }
    else if (ph === 'saving') { dot = 'busy'; txt = 'Đang lưu lên ' + STORE_NAME + '…'; }
    else if (ph === 'denied') { dot = 'err'; txt = `<b>Không dùng được kho dữ liệu chung:</b> ${esc(st.msg)}`; }
    else if (ph === 'error') { dot = 'err'; txt = `<b>Chưa kết nối được kho dữ liệu chung</b> (${esc(st.msg)}) — thay đổi vẫn giữ trên máy.`; act = '<button type="button" class="lnk" data-act="retry">Thử lại</button>'; }
    else if (ph === 'offline') { dot = 'warn'; txt = `<b>Ngoại tuyến</b> — thay đổi giữ trên máy, tự lưu lên ${STORE_NAME} khi có mạng.`; }
    else if (d) { dot = 'warn'; txt = `<b>Có thay đổi chưa lưu</b> — đang tự lưu lên ${STORE_NAME}…`; }
    else if (meta.version) { txt = `<b>Đã lưu trên ${STORE_NAME}</b> · ${esc(fmtWhen(meta.updatedAt))}${meta.updatedBy ? ' · bởi ' + esc(meta.updatedBy) : ''} · phiên bản ${meta.version}`; act = '<button type="button" class="lnk" data-act="reload">Tải lại</button>'; }
    else { txt = `<b>Kho dữ liệu chung đang trống</b> — dữ liệu bạn nhập sẽ được lưu lên ${STORE_NAME} cho cả nhóm.`; }
    bar.innerHTML = `<span class="dot ${dot}"></span><span>${txt}</span>${act}`;
  }

  // ================= DỮ LIỆU DÙNG CHUNG (EE Data + Dự án, như Thống kê giờ công) =================
  let EE = [], SHARED = [];
  const FITTER_RE = /fitter|lap dat|installer|technician|ky thuat|tho/;
  async function loadShared() {
    if (typeof DB === 'undefined') return;
    try { [EE, SHARED] = await Promise.all([DB.getAll('employees'), DB.getAll('projects')]); EE = EE || []; SHARED = SHARED || []; } catch (e) { EE = []; SHARED = []; }
    $('eeNames').innerHTML = EE.filter(e => FITTER_RE.test(P.plain(e.position)))
      .map(e => `<option value="${esc(e.fullName + ' · ' + e.empId)}">${esc(e.position)}</option>`).join('');
    // dự án nhiều thang (cùng Project Number) có thêm 1 lựa chọn "PN … — tên (n thang)" để liên kết cả dự án
    const grp = PG ? PG.groups(SHARED).filter(g => g.rows.length > 1) : [];
    $('sharedProjects').innerHTML = grp.slice(0, 1500).map(g => `<option value="${esc('PN ' + g.pn + ' — ' + PG.name(g.rows) + ' (' + g.rows.length + ' thang)')}">`).join('') +
      SHARED.slice(0, 3000).map(x => `<option value="${esc(x.wbs + ' — ' + x.projectName)}">`).join('');
  }
  // ---- gom theo Project Number (js/projgroup.js): các thang (WBS) cùng Project Number là một dự án ----
  const PG = window.ProjGroup;
  const grpRows = (p) => (PG && p && p.wbs ? PG.siblings(SHARED, p.wbs) : []);
  const grpText = (p) => { const r = grpRows(p); return r.length ? PG.text(PG.summary(r)) : ''; };
  const grpHtml = (p) => { const t = grpText(p); return t ? `<div class="pg-sum" title="Tóm tắt từ dữ liệu dự án chung (các thang cùng Project Number)">${esc(t)}</div>` : ''; };
  const eeById = (id) => EE.find(e => P.plain(e.empId) === P.plain(id));
  function renderShared() {
    const ok = typeof Cloud !== 'undefined' && Cloud.configured();
    const at = ok && Cloud.getLastSyncedAt ? Cloud.getLastSyncedAt() : '';
    $('sharedBar').innerHTML = `<span class="dot ${at ? 'ok' : 'warn'}"></span><span>Dữ liệu dùng chung: <b>${EE.length}</b> nhân viên · <b>${SHARED.length}</b> dự án` +
      (at ? ` · đồng bộ ${esc(fmtWhen(at))}` : ' · chưa đồng bộ trên máy này') + '</span>' +
      (ok ? `<button type="button" class="lnk" id="btnShared"${navigator.onLine === false ? ' disabled' : ''}>Đồng bộ</button>` : '');
  }
  $('sharedBar').addEventListener('click', async (e) => {
    const b = e.target.closest('#btnShared'); if (!b) return;
    b.disabled = true; b.textContent = 'Đang đồng bộ…';
    try { const d = await Cloud.loadFromDrive(); await loadShared(); toast(`Đã cập nhật dữ liệu chung: ${(d.employees || []).length} nhân viên, ${(d.projects || []).length} dự án.`); }
    catch (err) { toast(/QUOTA/.test(err.message) ? 'Google Drive đang giới hạn lượt tải hôm nay — dùng dữ liệu đã có trên máy.' : 'Chưa đồng bộ được: ' + err.message); }
    renderShared(); render();
  });
  $('storeBar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'retry') { if (meta.version === null || !dirty()) pull(); else push(); }
    if (b.dataset.act === 'reload') pull();
  });
  $('btnSave').addEventListener('click', () => { clearTimeout(saveTimer); push(); });
  const byId = () => { const m = {}; data.projects.forEach(p => { m[p.id] = p; }); return m; };
  // Lịch trình dự án chỉ gồm DỰ ÁN; "công việc riêng" (task) tạo ở Điều phối nhân sự không tự vào lịch trình
  const plans = () => data.projects.filter(p => !p.task);
  // thay đổi có Hoàn tác (lastSnap: để thông báo riêng sau đó vẫn hoàn tác được)
  let lastSnap = null;
  function commit(msg, mutate) {
    const snap = lastSnap = JSON.stringify(data);
    mutate();
    save(); render();
    if (msg) toast(msg, { label: 'Hoàn tác', run: () => { data = JSON.parse(snap); save(); render(); toast('Đã hoàn tác.'); } });
  }

  // đoạn liền nhau cùng dự án + cùng trạng thái chứa ngày d (kể cả ngoài khung đang xem)
  function blockAt(fid, d) {
    const m = data.alloc[fid] || {}, v = m[d];
    if (!v) return null;
    const same = (x) => x && x.p === v.p && !!x.t === !!v.t;
    let a = d, b = d;
    while (same(m[P.addDays(a, -1)])) a = P.addDays(a, -1);
    while (same(m[P.addDays(b, 1)])) b = P.addDays(b, 1);
    return { p: v.p, t: !!v.t, from: a, to: b };
  }
  // các đoạn phân công của một dự án (theo fitter)
  function projectRuns(pid, from, to) {
    const out = [];
    data.fitters.forEach(f => {
      const m = data.alloc[f.id] || {};
      const ds = Object.keys(m).filter(d => m[d].p === pid && (!from || d >= from) && (!to || d <= to)).sort();
      let cur = null;
      ds.forEach(d => {
        if (cur && P.addDays(cur.to, 1) === d && !!m[d].t === cur.t) cur.to = d;
        else { cur = { f, from: d, to: d, t: !!m[d].t }; out.push(cur); }
      });
    });
    return out;
  }

  // ---------------- khung chung ----------------
  const inhouse = () => data.fitters.filter(f => !f.sub);          // fitter công ty (điều phối từng người, có chấm công)
  const subTeams = () => data.fitters.filter(f => f.sub);          // dòng "đội subcon" (theo công ty, không chấm công)
  function render() {
    P.fix(data);
    renderStore(); renderShared(); fillSubconList();
    const empty = !data.fitters.length && !data.projects.length && !ui.started;
    $('viewEmpty').hidden = !empty;
    const firstLoad = STORE_URL && meta.version === null && st.phase === 'loading';
    $('viewEmpty').querySelector('h2').textContent = firstLoad ? 'Đang tải dữ liệu chung…' : 'Chưa có dữ liệu';
    $('viewEmpty').querySelector('.pp-empty-actions').hidden = firstLoad;
    document.querySelector('.pp-tabs').hidden = empty;
    $('viewAlloc').hidden = empty || ui.tab !== 'alloc';
    $('viewPlan').hidden = empty || ui.tab !== 'plan';
    $('viewActual').hidden = empty || ui.tab !== 'actual';
    $('viewInsight').hidden = empty || ui.tab !== 'insight';
    $('viewRfq').hidden = empty || ui.tab !== 'rfq';
    $('tabRfq').setAttribute('aria-selected', String(ui.tab === 'rfq'));
    $('tabInsight').setAttribute('aria-selected', String(ui.tab === 'insight'));
    $('tabAlloc').setAttribute('aria-selected', String(ui.tab === 'alloc'));
    $('tabPlan').setAttribute('aria-selected', String(ui.tab === 'plan'));
    $('tabActual').setAttribute('aria-selected', String(ui.tab === 'actual'));
    $('btnExport').disabled = empty;
    if (empty) return;
    if (ui.tab === 'alloc') renderAlloc(); else if (ui.tab === 'plan') renderPlan(); else if (ui.tab === 'insight') renderInsight(); else if (ui.tab === 'rfq') renderRfq(); else renderActual();
  }
  function setTab(t) { ui.tab = t; saveUI(); render(); }

  // ================= ĐIỀU PHỐI NHÂN SỰ =================
  function renderAlloc() {
    $('weeks').value = String(ui.weeks);
    const days = P.daysBetween(viewStart, P.addDays(viewStart, ui.weeks * 7 - 1));
    const t = today(), pm = byId();
    $('rangeLabel').textContent = `${P.fmtVN(days[0])} – ${P.fmtVN(days[days.length - 1])}`;

    // dự án để làm nổi
    const hiSel = $('hiProject'), hi = hiSel.value;
    const used = new Set(); Object.values(data.alloc).forEach(m => Object.values(m).forEach(v => used.add(v.p)));
    hiSel.innerHTML = '<option value="">Tất cả dự án</option>' + data.projects.filter(p => used.has(p.id))
      .sort((a, b) => a.name.localeCompare(b.name, 'vi')).map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
    hiSel.value = pm[hi] ? hi : '';

    const dayCls = (d) => [wd(d) === 0 ? 'sun' : '', holiday(d) ? 'hol' : '', d === t ? 'today' : ''].filter(Boolean).join(' ');
    // dòng tháng
    const months = []; days.forEach(d => { const k = d.slice(0, 7); const last = months[months.length - 1]; if (last && last.k === k) last.n++; else months.push({ k, n: 1 }); });
    const nameW = window.innerWidth < 600 ? 112 : 160;
    $('alTable').style.width = (nameW + days.length * 36) + 'px';
    alGeo = { nameW, start: days[0], n: days.length };
    let h = `<colgroup><col style="width:${nameW}px">${days.map(() => '<col style="width:36px">').join('')}</colgroup><thead><tr><th class="name"></th>${months.map(m => `<th colspan="${m.n}">Tháng ${Number(m.k.slice(5))}/${m.k.slice(0, 4)}</th>`).join('')}</tr>`;
    h += `<tr><th class="name" scope="col">Fitter (${inhouse().length})</th>${days.map(d => {
      const hol = holiday(d);
      return `<th class="day ${dayCls(d)}" scope="col" title="${esc(`${WD[wd(d)]} ${P.fmtVN(d)}${hol ? ' — ' + hol.name : ''}`)}"><span class="dw">${WD[wd(d)]}</span><span class="dd">${Number(d.slice(8))}</span></th>`;
    }).join('')}</tr></thead><tbody>`;

    const idle = days.map(() => 0);
    const subs = subTeams();
    [...inhouse(), ...subs].forEach(f => {
      const m = data.alloc[f.id] || {};
      let work = 0, tent = 0;
      if (f.sub && f === subs[0]) h += `<tr class="grp-sub"><td class="name">Subcon (${subs.length} đội)</td><td colspan="${days.length}">Điều phối theo đội — không theo từng người, không chấm công lắp đặt</td></tr>`;
      days.forEach((d, i) => { if (m[d] && pm[m[d].p]) { work++; if (m[d].t) tent++; } else if (!offDay(d) && !f.sub) idle[i]++; });
      const link = !f.empId ? '' : (EE.length && !eeById(f.empId) ? ` · <span class="warn" title="Mã NV không còn trong dữ liệu nhân sự">${esc(f.empId)} ⚠</span>` : ` · ${esc(f.empId)}`);
      h += `<tr${f.sub ? ' class="sub-row"' : ''}><td class="name" data-f="${esc(f.id)}" tabindex="0" role="button" aria-label="${esc('Sửa ' + (f.sub ? 'đội subcon ' : 'fitter ') + f.name)}"><span class="nm">${esc(f.name)}</span><span class="nd">${f.sub ? 'đội subcon · ' : ''}${work} ngày có việc${tent ? ` · ${tent} dự kiến` : ''}${link}</span></td>`;
      for (let i = 0; i < days.length;) {
        const d = days[i], v = m[d];
        if (!v || !pm[v.p]) { h += `<td class="cell ${dayCls(d)}" data-f="${esc(f.id)}" data-d="${d}"></td>`; i++; continue; }
        let j = i; while (j + 1 < days.length && m[days[j + 1]] && m[days[j + 1]].p === v.p && !!m[days[j + 1]].t === !!v.t) j++;
        const p = pm[v.p], blk = blockAt(f.id, d);
        const title = `${p.name}${v.t ? ' (dự kiến)' : ''} · ${f.name} · ${P.fmtVN(blk.from)} – ${P.fmtVN(blk.to)}`;
        h += `<td class="bar${v.t ? ' tent' : ''}${hi && hi !== v.p ? ' dim' : ''}" colspan="${j - i + 1}" data-f="${esc(f.id)}" data-d="${d}" tabindex="0" role="button" title="${esc(title)}" aria-label="${esc(title)}">${d === blk.from ? '<i class="rz l" data-e="l"></i>' : ''}${days[j] === blk.to ? '<i class="rz r" data-e="r"></i>' : ''}<span style="background:${safeColor(p.color)};color:${textOn(p.color)}">${esc(p.name)}</span></td>`;
        i = j + 1;
      }
      h += '</tr>';
    });
    h += `</tbody><tfoot><tr><td class="name" title="Số fitter chưa có việc trong ngày làm việc">Chưa có việc</td>${days.map((d, i) => `<td class="${idle[i] && !offDay(d) ? 'idle' : ''} ${dayCls(d)}">${offDay(d) ? '' : idle[i] || ''}</td>`).join('')}</tr></tfoot>`;
    $('alTable').innerHTML = h;

    // hôm nay
    const working = (f) => (data.alloc[f.id] || {})[t] && pm[data.alloc[f.id][t].p];
    const on = inhouse().filter(working);
    const free = inhouse().filter(f => !on.includes(f));
    const subOn = subs.filter(working);
    const tentT = on.filter(f => data.alloc[f.id][t].t).length;
    const projT = new Set(on.map(f => data.alloc[f.id][t].p)).size;
    $('todayStats').innerHTML = `<span class="chip">Hôm nay ${P.fmtVN(t)}: <b>${on.length}/${inhouse().length}</b> fitter có việc · <b>${projT}</b> dự án</span>` +
      (subs.length ? `<span class="chip">Subcon đang thi công: <b>${subOn.length}/${subs.length}</b> đội</span>` : '') +
      (tentT ? `<span class="chip">${tentT} phân công dự kiến</span>` : '') +
      (free.length && !offDay(t) ? `<span class="chip warn">Chưa có việc hôm nay: ${free.map(f => esc(f.name)).join(', ')}</span>` : '');
  }

  let alGeo = null;
  // chọn khoảng ngày bằng kéo chuột trên một dòng
  let drag = null;
  function markSel() {
    document.querySelectorAll('#alTable td.sel').forEach(x => x.classList.remove('sel'));
    if (!drag) return;
    const [a, b] = drag.a <= drag.b ? [drag.a, drag.b] : [drag.b, drag.a];
    document.querySelectorAll(`#alTable td.cell[data-f="${CSS.escape(drag.f)}"]`).forEach(x => { if (x.dataset.d >= a && x.dataset.d <= b) x.classList.add('sel'); });
  }
  $('alTable').addEventListener('pointerdown', (e) => {
    const c = e.target.closest('td.cell'); if (!c || e.button > 0) return;
    drag = { f: c.dataset.f, a: c.dataset.d, b: c.dataset.d }; markSel();
    try { c.releasePointerCapture(e.pointerId); } catch (_) { /* cảm ứng */ }
  });
  $('alTable').addEventListener('pointerover', (e) => {
    if (!drag) return; const c = e.target.closest('td.cell');
    if (c && c.dataset.f === drag.f) { drag.b = c.dataset.d; markSel(); }
  });
  document.addEventListener('pointerup', () => {
    if (!drag) return;
    const d = drag; drag = null;
    const [a, b] = d.a <= d.b ? [d.a, d.b] : [d.b, d.a];
    openAssign({ f: d.f, from: a, to: b });
    markSel();
  });
  $('alTable').addEventListener('click', (e) => {
    if (suppressClick) { suppressClick = false; return; }
    const bar = e.target.closest('td.bar'), nm = e.target.closest('td.name[data-f]');
    if (bar) { const blk = blockAt(bar.dataset.f, bar.dataset.d); openAssign({ f: bar.dataset.f, from: blk.from, to: blk.to, edit: blk }); }
    else if (nm) openFitter(nm.dataset.f);
  });
  $('alTable').addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('td[tabindex]')) { e.preventDefault(); e.target.click(); } });


  // ---------- kéo thả đoạn phân công (chuột trên máy tính) ----------
  // Kéo cả đoạn sang fitter / ngày khác (chuyển), kéo mép trái / phải để rút ngắn / kéo dài. Mọi thay đổi có Hoàn tác.
  let mv = null, suppressClick = false;
  const COLW = 36;
  const dayDiff = (a, b) => Math.round((P.isoToUTCDate(b) - P.isoToUTCDate(a)) / 864e5);
  function cellAtPoint(x, y) {
    const el = document.elementFromPoint(x, y);
    const td = el && el.closest ? el.closest('#alTable td[data-f][data-d]') : null;
    if (!td) return null;
    let d = td.dataset.d;
    if (td.classList.contains('bar')) { const r = td.getBoundingClientRect(); d = P.addDays(d, Math.max(0, Math.min(td.colSpan - 1, Math.floor((x - r.left) / COLW)))); }
    return { f: td.dataset.f, d, row: td.parentElement };
  }
  function ghostFor(row, from, to, bad) {
    let g = $('alGhost');
    if (!g) { g = document.createElement('div'); g.id = 'alGhost'; g.className = 'al-ghost'; $('alScroll').appendChild(g); }
    const box = $('alScroll').getBoundingClientRect(), tb = $('alTable').getBoundingClientRect(), rr = row.getBoundingClientRect();
    const a = Math.max(0, dayDiff(alGeo.start, from)), b = Math.min(alGeo.n - 1, dayDiff(alGeo.start, to));
    if (b < a) { g.hidden = true; return; }
    g.hidden = false;
    g.style.left = (tb.left - box.left + $('alScroll').scrollLeft + alGeo.nameW + a * COLW + 1) + 'px';
    g.style.width = ((b - a + 1) * COLW - 2) + 'px';
    g.style.top = (rr.top - box.top + $('alScroll').scrollTop + 2) + 'px';
    g.style.height = (rr.height - 4) + 'px';
    g.classList.toggle('bad', !!bad);
  }
  const clearGhost = () => { const g = $('alGhost'); if (g) g.remove(); document.querySelectorAll('#alTable td.moving').forEach(x => x.classList.remove('moving')); };
  // vị trí mới của đoạn theo con trỏ → { f, from, to } (hoặc null nếu chưa hợp lệ)
  function mvTarget(e) {
    const c = cellAtPoint(e.clientX, e.clientY); if (!c) return null;
    const b = mv.blk;
    if (mv.mode === 'move') { const dd = dayDiff(mv.grab, c.d); return { f: c.f, row: c.row, from: P.addDays(b.from, dd), to: P.addDays(b.to, dd) }; }
    if (c.f !== mv.f) return null;
    if (mv.mode === 'rl') return { f: mv.f, row: c.row, from: c.d > b.to ? b.to : c.d, to: b.to };
    return { f: mv.f, row: c.row, from: b.from, to: c.d < b.from ? b.from : c.d };
  }
  $('alTable').addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const bar = e.target.closest('td.bar'); if (!bar) return;
    const rz = e.target.closest('.rz'), c = cellAtPoint(e.clientX, e.clientY), blk = blockAt(bar.dataset.f, bar.dataset.d);
    if (!c || !blk) return;
    mv = { mode: rz ? (rz.dataset.e === 'l' ? 'rl' : 'rr') : 'move', f: bar.dataset.f, blk, grab: c.d, x0: e.clientX, y0: e.clientY, moved: false, target: null };
  });
  document.addEventListener('pointermove', (e) => {
    if (!mv) return;
    if (!mv.moved) { if (Math.hypot(e.clientX - mv.x0, e.clientY - mv.y0) < 5) return; mv.moved = true; document.querySelectorAll(`#alTable td.bar[data-f="${CSS.escape(mv.f)}"]`).forEach(td => { const b = blockAt(td.dataset.f, td.dataset.d); if (b && b.from === mv.blk.from) td.classList.add('moving'); }); }
    const t = mvTarget(e); mv.target = t;
    if (!t) { const g = $('alGhost'); if (g) g.hidden = true; return; }
    const m = data.alloc[t.f] || {}, own = new Set(t.f === mv.f ? P.daysBetween(mv.blk.from, mv.blk.to) : []);
    const clash = P.daysBetween(t.from, t.to).some(d => m[d] && !own.has(d));
    ghostFor(t.row, t.from, t.to, clash);
  });
  document.addEventListener('pointerup', () => {
    if (!mv) return;
    const m0 = mv; mv = null;
    clearGhost();
    if (!m0.moved) return;
    suppressClick = true; setTimeout(() => { suppressClick = false; }, 0);
    const t = m0.target; if (!t) return;
    const b = m0.blk;
    if (t.f === m0.f && t.from === b.from && t.to === b.to) return;
    applyBlockMove(b, m0.f, t);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && mv) { mv = null; clearGhost(); } });
  function applyBlockMove(b, fromF, t) {
    const oldDays = P.daysBetween(b.from, b.to);
    const resize = t.f === fromF && (t.from !== b.from || t.to !== b.to) && (t.from === b.from || t.to === b.to);
    const newDays = P.daysBetween(t.from, t.to);
    const tm = data.alloc[t.f] || {}, own = new Set(t.f === fromF ? oldDays : []);
    const clash = newDays.filter(d => tm[d] && !own.has(d));
    const fn = (id) => (data.fitters.find(f => f.id === id) || {}).name || '';
    if (clash.length && !confirm(`Vị trí mới đè lên ${clash.length} ngày đã có phân công của ${fn(t.f)}. Vẫn thực hiện?`)) return;
    commit(null, () => {
      const src = data.alloc[fromF] || (data.alloc[fromF] = {});
      oldDays.forEach(d => { delete src[d]; });
      const dst = data.alloc[t.f] || (data.alloc[t.f] = {});
      newDays.forEach(d => { dst[d] = b.t ? { p: b.p, t: 1 } : { p: b.p }; });
    });
    const pn = (byId()[b.p] || {}).name || '';
    toastUndoLast(resize ? `Đã đổi thời gian ${pn}: ${dm(t.from)} – ${dm(t.to)}.` : `Đã chuyển ${pn} → ${fn(t.f)} (${dm(t.from)} – ${dm(t.to)}).`);
  }

  // ---------- hộp thoại phân công ----------
  let asCtx = null;
  // ô "Đưa vào Lịch trình": chỉ hiện khi đang chọn công việc riêng / tạo công việc mới
  function promoteUi() { const v = $('asProject').value, p = byId()[v]; $('asPromoteWrap').hidden = !(v === '__new' || v === '__shared' || (p && p.task)); }
  function projectOptions(sel) {
    const byName = (a, b) => a.name.localeCompare(b.name, 'vi');
    const open = plans().filter(p => !p.done || p.id === sel).sort(byName);
    const tasks = data.projects.filter(p => p.task && (!p.done || p.id === sel)).sort(byName);
    const label = (p) => esc(p.name) + (p.wbs ? ' · ' + esc(p.wbs) : '');
    return '<option value="">— chọn dự án / công việc —</option>' +
      (open.length ? `<optgroup label="Dự án trong Lịch trình (liên kết)">${open.map(p => `<option value="${esc(p.id)}">${label(p)}</option>`).join('')}</optgroup>` : '') +
      (tasks.length ? `<optgroup label="Công việc riêng của điều phối">${tasks.map(p => `<option value="${esc(p.id)}">${label(p)}</option>`).join('')}</optgroup>` : '') +
      (SHARED.length ? `<option value="__shared">🔎 Từ dữ liệu dự án chung (${SHARED.length})… — tạo công việc riêng</option>` : '') +
      '<option value="__new">＋ Công việc mới (nhập tay, không đưa vào Lịch trình)…</option>';
  }
  // dự án chung (Thống kê giờ công) chọn trong ô tìm kiếm: "WBS — Tên"
  function pickedShared() {
    const v = $('asShared').value.trim(); if (!v) return null;
    return sharedByWbs(v.split(' — ')[0].trim()) || SHARED.find(x => P.plain(x.projectName) === P.plain(v)) || null;
  }
  function asSharedHint() {
    const v = $('asShared').value.trim(), x = pickedShared();
    const has = x && data.projects.find(p => p.wbs && P.plain(p.wbs) === P.plain(x.wbs));
    $('asSharedHint').textContent = !v ? 'Chọn dự án có sẵn trong dữ liệu chung — tên, WBS, loại thang, giám sát được điền sẵn.'
      : !x ? 'Không thấy dự án này trong dữ liệu chung.'
      : has ? `Đã có trong danh sách theo dõi: ${has.name}.` : `${x.wbs} — ${x.projectName}${x.customer ? ' · ' + x.customer : ''} (sẽ thêm vào danh sách dự án).`;
  }
  function openAssign(ctx) {
    if (!data.fitters.length) { toast('Hãy thêm fitter trước.'); openFitter(null); return; }
    asCtx = ctx;
    $('asTitle').textContent = ctx.edit ? 'Sửa phân công' : 'Phân công';
    $('asFitter').innerHTML = data.fitters.map(f => `<option value="${esc(f.id)}">${esc(f.name)}</option>`).join('');
    $('asFitter').value = ctx.f || data.fitters[0].id;
    $('asProject').innerHTML = projectOptions(ctx.edit && ctx.edit.p);
    $('asProject').value = ctx.edit ? ctx.edit.p : (ui.lastProject && byId()[ui.lastProject] ? ui.lastProject : '');
    $('asNewWrap').hidden = true; $('asNewName').value = ''; $('asPromote').checked = false; promoteUi();
    $('asSharedWrap').hidden = true; $('asShared').value = ''; $('asSharedHint').textContent = '';
    $('asFrom').value = ctx.from; $('asTo').value = ctx.to;
    renderCal();
    document.querySelector(`input[name=asStatus][value="${ctx.edit && ctx.edit.t ? 1 : 0}"]`).checked = true;
    $('asSkipSun').checked = false;
    $('asClear').hidden = !ctx.edit && !rangeHasAlloc();
    assignWarn(); renderSuggest();
    if (leaves === null) loadLeaves(false).then(() => { if ($('dlgAssign').open) renderSuggest(); });
    $('dlgAssign').showModal();
    (ctx.edit ? $('asCal').querySelector('.rcx-d.a') || $('asProject') : $('asProject')).focus();
  }
  // ---------- lịch chọn khoảng ngày (1 bảng: chạm ngày bắt đầu, chạm ngày kết thúc) — js/rangecal.js ----------
  let cal = null;
  function renderCal() {
    const busy = data.alloc[$('asFitter').value] || {}, own = asCtx && asCtx.edit ? new Set(P.daysBetween(asCtx.edit.from, asCtx.edit.to)) : new Set();
    const cfg = { from: $('asFrom').value, to: $('asTo').value, reset: true, off: (d) => wd(d) === 0 ? 'Chủ nhật' : (holiday(d) ? (holiday(d).name || 'Ngày lễ') : false),
      mark: (d) => busy[d] && !own.has(d) ? 'đã có phân công' : null,
      onChange: (a, b) => { $('asFrom').value = a; $('asTo').value = b; assignWarn(); renderSuggest(); } };
    if (!cal) cal = RangeCal.create($('asCal'), cfg); else cal.update(cfg);
  }
  $('asFitter').addEventListener('change', () => { if (cal) renderCal(); });
  function rangeHasAlloc() {
    const m = data.alloc[$('asFitter').value] || {};
    const a = $('asFrom').value, b = $('asTo').value; if (!a || !b) return false;
    return P.daysBetween(a <= b ? a : b, a <= b ? b : a).some(d => m[d]);
  }
  function assignWarn() {
    const fid = $('asFitter').value, m = data.alloc[fid] || {}, pm = byId();
    let a = $('asFrom').value, b = $('asTo').value, msg = '';
    if (a && b) {
      if (a > b) [a, b] = [b, a];
      const n = P.daysBetween(a, b).length;
      if (n > 366) msg = 'Khoảng ngày quá dài (tối đa 1 năm).';
      else {
        const pid = $('asProject').value, t = document.querySelector('input[name=asStatus]:checked').value === '1';
        const own = asCtx && asCtx.edit && fid === asCtx.f ? new Set(P.daysBetween(asCtx.edit.from, asCtx.edit.to)) : new Set();
        const over = {};
        P.daysBetween(a, b).forEach(d => { const v = m[d]; if (v && !own.has(d) && !(v.p === pid && !!v.t === t) && pm[v.p]) over[pm[v.p].name] = (over[pm[v.p].name] || 0) + 1; });
        const k = Object.keys(over);
        if (k.length) msg = `Sẽ thay phân công đang có: ${k.map(x => `${x} (${over[x]} ngày)`).join(', ')}.`;
      }
    }
    $('asWarn').textContent = msg;
    $('asClear').hidden = !(asCtx && asCtx.edit) && !rangeHasAlloc();
  }
  ['asFitter', 'asFrom', 'asTo', 'asProject'].forEach(id => $(id).addEventListener('change', assignWarn));
  document.querySelectorAll('input[name=asStatus]').forEach(r => r.addEventListener('change', assignWarn));
  $('asProject').addEventListener('change', () => {
    const v = $('asProject').value, n = v === '__new', sh = v === '__shared';
    $('asNewWrap').hidden = !n; $('asSharedWrap').hidden = !sh; promoteUi();
    if (n) $('asNewName').focus();
    if (sh) { asSharedHint(); $('asShared').focus(); }
  });
  $('asShared').addEventListener('input', asSharedHint);
  // ---------- gợi ý fitter: người rảnh trong khoảng ngày, kinh nghiệm cùng loại thang / dự án tỉnh (theo chấm công), trừ ngày nghỉ phép ----------
  let expCache = { rows: null, v: {} };
  function experienceNow() {
    if (!act.rows || !act.rows.length) return {};
    if (expCache.rows !== act.rows) {
      const prov = new Set(data.projects.filter(p => p.province && p.wbs).map(p => P.plain(p.wbs)));
      expCache = { rows: act.rows, v: IN.experience(act.rows, (w) => sharedByWbs(w), (w) => prov.has(P.plain(w))) };
    }
    return expCache.v;
  }
  function renderSuggest() {
    const box = $('asSuggest'), pid = $('asProject').value, p = byId()[pid];
    let a = $('asFrom').value, b = $('asTo').value;
    const fCur = data.fitters.find(f => f.id === $('asFitter').value);
    if (!p || !a || !b || (fCur && fCur.sub) || !inhouse().length) { box.hidden = true; return; }
    if (a > b) [a, b] = [b, a];
    if (P.daysBetween(a, b).length > 120) { box.hidden = true; return; }
    const list = IN.suggestFitters({ data, project: p, from: a, to: b, offDay, leaves: leaves || [], exp: experienceNow() }).slice(0, 4);
    box.hidden = !list.length;
    box.innerHTML = `<span class="hint">💡 Gợi ý fitter cho ${esc(p.name)}:</span>` + list.map(x => `<button type="button" class="sug${x.f.id === $('asFitter').value ? ' on' : ''}" data-f="${esc(x.f.id)}" title="${esc(x.why.join(' · '))}"><b>${esc(x.f.name)}</b> <small>trống ${x.free}/${x.total} ngày${x.why.length ? ' · ' + esc(x.why.filter(w => !/^bận|^nghỉ/.test(w)).join(' · ')) : ''}${x.leave ? ' · nghỉ phép ' + x.leave + ' ngày' : ''}</small></button>`).join('');
  }
  $('asSuggest').addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (!b) return; $('asFitter').value = b.dataset.f; renderCal(); assignWarn(); renderSuggest(); });
  ['asFitter', 'asProject'].forEach(id => $(id).addEventListener('change', renderSuggest));
  $('asCancel').addEventListener('click', () => $('dlgAssign').close());
  $('formAssign').addEventListener('submit', (e) => {
    e.preventDefault();
    const fid = $('asFitter').value;
    let a = $('asFrom').value, b = $('asTo').value;
    if (!a || !b) { $('asWarn').textContent = 'Chọn ngày bắt đầu và kết thúc.'; return; }
    if (a > b) [a, b] = [b, a];
    if (P.daysBetween(a, b).length > 366) { $('asWarn').textContent = 'Khoảng ngày quá dài (tối đa 1 năm).'; return; }
    let pid = $('asProject').value;
    const newName = $('asNewName').value.trim();
    if (!pid || (pid === '__new' && !newName)) { $('asWarn').textContent = pid === '__new' ? 'Nhập tên công việc mới.' : 'Chọn dự án hoặc công việc.'; (pid === '__new' ? $('asNewName') : $('asProject')).focus(); return; }
    const sx = pid === '__shared' ? pickedShared() : null;
    if (pid === '__shared' && !sx) { $('asWarn').textContent = 'Chọn một dự án trong danh sách gợi ý (gõ WBS hoặc tên).'; $('asShared').focus(); return; }
    const t = document.querySelector('input[name=asStatus]:checked').value === '1';
    const skip = $('asSkipSun').checked;
    const fname = data.fitters.find(f => f.id === fid).name;
    commit(null, () => {
      if (pid === '__new') { const p = P.newProject({ name: newName, task: true }); data.projects.push(p); P.assignColors(data.projects); pid = p.id; }
      if (sx) {   // dự án từ dữ liệu chung: dùng dự án đã theo dõi cùng WBS, chưa có thì thêm mới (điền sẵn tên, WBS, thông số thang)
        let p = data.projects.find(x => x.wbs && P.plain(x.wbs) === P.plain(sx.wbs));
        if (!p) { p = P.newProject({ name: sx.projectName || sx.wbs, wbs: sx.wbs, task: true }); fillProject(p, sx, false); data.projects.push(p); P.assignColors(data.projects); }
        else if (p.done) p.done = false;
        pid = p.id;
      }
      if (!$('asPromoteWrap').hidden && $('asPromote').checked) {   // người dùng chủ động đưa vào Lịch trình
        const pp = byId()[pid]; if (pp && pp.task) delete pp.task;
      }
      const m = data.alloc[fid] || (data.alloc[fid] = {});
      if (asCtx.edit) { const om = data.alloc[asCtx.f] || {}; P.daysBetween(asCtx.edit.from, asCtx.edit.to).forEach(d => { delete om[d]; }); }
      P.daysBetween(a, b).forEach(d => { if (skip && offDay(d)) { delete m[d]; return; } m[d] = t ? { p: pid, t: 1 } : { p: pid }; });
      const ff = data.fitters.find(f => f.id === fid), pp = data.projects.find(p => p.id === pid);
      if (ff && pp) {   // tự ghi hình thức thi công theo loại nguồn lực được phân công (chỉ khi chưa ghi / cần đổi sang Kết hợp)
        const hasIn = inhouse().some(f => Object.values(data.alloc[f.id] || {}).some(v => v.p === pid && !v.t));   // đã có fitter công ty được phân công chính thức
        if (ff.sub) { if (!pp.mode) pp.mode = hasIn ? 'mix' : 'sub'; else if (pp.mode === 'in') pp.mode = 'mix'; if (!pp.subcon && ff.company) pp.subcon = ff.company; }
        else if (pp.mode === 'sub' && !t) pp.mode = 'mix';
      }
    });
    ui.lastProject = pid;
    $('dlgAssign').close();
    const pname = byId()[pid].name;
    toastUndoLast(`Đã phân công ${fname} → ${pname} (${dm(a)} – ${dm(b)}${t ? ', dự kiến' : ''}).`);
  });
  $('asClear').addEventListener('click', () => {
    const fid = $('asFitter').value;
    let a = $('asFrom').value, b = $('asTo').value; if (a > b) [a, b] = [b, a];
    const ed = asCtx.edit;
    const fname = data.fitters.find(f => f.id === fid).name;
    commit(null, () => {
      const m = data.alloc[fid] || {};
      if (ed) { const om = data.alloc[asCtx.f] || {}; P.daysBetween(ed.from, ed.to).forEach(d => { delete om[d]; }); }
      else P.daysBetween(a, b).forEach(d => { delete m[d]; });
    });
    $('dlgAssign').close();
    toastUndoLast(`Đã bỏ trống ${fname} ${ed ? `${dm(ed.from)} – ${dm(ed.to)}` : `${dm(a)} – ${dm(b)}`}.`);
  });
  // commit(null, …) không hiện thông báo → hiện thông báo riêng nhưng vẫn hoàn tác được thay đổi vừa rồi
  function toastUndoLast(msg) {
    const snap = lastSnap;
    toast(msg, { label: 'Hoàn tác', run: () => { data = JSON.parse(snap); save(); render(); toast('Đã hoàn tác.'); } });
  }

  // ---------- fitter ----------
  let ftId = null;
  function linkText() {
    const id = $('ftEmp').value, e = id ? eeById(id) : null;
    if (e) return `Đã liên kết: ${e.fullName} · ${e.empId} · ${e.position}`;
    if (id) return EE.length ? `Mã ${id} không còn trong dữ liệu nhân sự (đã nghỉ / đổi mã?).` : `Mã NV ${id}.`;
    const n = P.plain($('ftName').value);
    const cand = n ? EE.filter(x => FITTER_RE.test(P.plain(x.position)) && (' ' + P.plain(x.fullName) + ' ').endsWith(' ' + n + ' ')) : [];
    return cand.length === 1 ? `SUGGEST:${cand[0].empId}` : 'Chưa liên kết với dữ liệu nhân sự (không bắt buộc).';
  }
  function showLink() {
    const t = linkText();
    if (t.startsWith('SUGGEST:')) {
      const e = eeById(t.slice(8));
      $('ftLink').innerHTML = `Có thể là <b>${esc(e.fullName)}</b> (${esc(e.empId)}) — <button type="button" class="lnk" id="ftUse">Liên kết</button>`;
    } else $('ftLink').textContent = t;
  }
  let ftSub = false;
  function openFitter(id, sub) {
    ftId = id;
    const f = data.fitters.find(x => x.id === id);
    ftSub = f ? !!f.sub : !!sub;
    $('ftTitle').textContent = ftSub ? (f ? 'Sửa đội subcon' : 'Thêm đội subcon') : (f ? 'Sửa fitter' : 'Thêm fitter');
    $('ftNameLbl').textContent = ftSub ? 'Tên dòng trên lưới (vd. Gia Khang – tổ 1)' : 'Tên hiển thị';
    $('ftCompanyWrap').hidden = !ftSub; $('ftEEWrap').hidden = ftSub; $('ftLink').hidden = ftSub;
    $('ftCompany').value = f && f.company ? f.company : '';
    $('ftDelete').textContent = ftSub ? 'Xóa đội' : 'Xóa fitter';
    $('ftName').value = f ? f.name : ''; $('ftEmp').value = f ? f.empId || '' : '';
    const e = f && f.empId ? eeById(f.empId) : null;
    $('ftEE').value = e ? `${e.fullName} · ${e.empId}` : (f && f.empId ? f.empId : '');
    $('ftDelete').hidden = $('ftUp').hidden = $('ftDown').hidden = !f;
    const n = f ? Object.keys(data.alloc[f.id] || {}).length : 0;
    $('ftStats').textContent = f ? `${n} ngày đã phân công.` : '';
    showLink();
    $('dlgFitter').showModal(); (ftSub && !f ? $('ftCompany') : $('ftName')).focus();
  }
  $('ftCompany').addEventListener('change', () => { if (!$('ftName').value.trim()) $('ftName').value = $('ftCompany').value.trim(); });
  $('addSubTeam').addEventListener('click', () => openFitter(null, true));
  $('ftEE').addEventListener('input', () => {
    const v = $('ftEE').value.trim(), m = v.match(/·\s*([^·]+)$/);
    const e = m ? eeById(m[1].trim()) : (eeById(v) || null);
    $('ftEmp').value = e ? e.empId : (v ? v : '');
    if (e && !$('ftName').value.trim()) $('ftName').value = e.fullName;
    showLink();
  });
  $('ftName').addEventListener('input', showLink);
  $('ftLink').addEventListener('click', (ev) => {
    if (!ev.target.closest('#ftUse')) return;
    const e = eeById(linkText().slice(8)); if (!e) return;
    $('ftEmp').value = e.empId; $('ftEE').value = `${e.fullName} · ${e.empId}`; showLink();
  });

  // ---------- thêm fitter từ dữ liệu nhân sự ----------
  function renderEEList() {
    const q = P.plain($('eeSearch').value), all = $('eeAll').checked;
    const used = new Set(data.fitters.map(f => P.plain(f.empId)).filter(Boolean));
    const list = EE.filter(e => (all || FITTER_RE.test(P.plain(e.position))) && !used.has(P.plain(e.empId)) &&
      (!q || P.plain(`${e.fullName} ${e.empId} ${e.position} ${e.supervisor || ''}`).includes(q)))
      .sort((a, b) => String(a.fullName).localeCompare(String(b.fullName), 'vi')).slice(0, 300);
    $('eeList').innerHTML = list.length ? list.map(e => `<label class="ee-row"><input type="checkbox" value="${esc(e.empId)}"><span>${esc(e.fullName)}</span><span class="sub">${esc(e.empId)} · ${esc(e.position)}</span></label>`).join('')
      : `<p class="hint" style="padding:10px">${EE.length ? 'Không có nhân viên phù hợp (hoặc đã có trong danh sách).' : 'Máy chưa có dữ liệu nhân sự — bấm “Đồng bộ” ở dòng Dữ liệu dùng chung.'}</p>`;
    $('eeHint').textContent = `${list.length} nhân viên${list.length === 300 ? ' (gõ để lọc thêm)' : ''}.`;
  }
  $('addFromEE').addEventListener('click', () => { $('eeSearch').value = ''; renderEEList(); $('dlgEE').showModal(); $('eeSearch').focus(); });
  ['eeSearch', 'eeAll'].forEach(id => $(id).addEventListener('input', renderEEList));
  $('eeCancel').addEventListener('click', () => $('dlgEE').close());
  $('formEE').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const ids = [...document.querySelectorAll('#eeList input:checked')].map(x => x.value);
    if (!ids.length) { $('eeHint').textContent = 'Chọn ít nhất một nhân viên.'; return; }
    commit(`Đã thêm ${ids.length} fitter từ dữ liệu nhân sự.`, () => {
      ids.forEach(id => { const e = eeById(id); if (!e) return; const nf = { id: P.uid('f'), name: e.fullName, empId: e.empId }; data.fitters.push(nf); data.alloc[nf.id] = {}; });
    });
    $('dlgEE').close();
  });
  $('ftCancel').addEventListener('click', () => $('dlgFitter').close());
  $('formFitter').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('ftName').value.trim(); if (!name) return;
    const emp = !ftSub && $('ftEE').value.trim() ? $('ftEmp').value.trim() : '';
    const company = ftSub ? $('ftCompany').value.replace(/\s+/g, ' ').trim() : '';
    commit(ftSub ? (ftId ? 'Đã lưu đội subcon.' : `Đã thêm đội subcon ${name}.`) : (ftId ? 'Đã lưu fitter.' : `Đã thêm fitter ${name}.`), () => {
      const f = data.fitters.find(x => x.id === ftId);
      if (f) { f.name = name; f.empId = emp; if (ftSub) f.company = company; }
      else { const nf = { id: P.uid('f'), name, empId: emp }; if (ftSub) { nf.sub = true; nf.company = company; } data.fitters.push(nf); data.alloc[nf.id] = {}; }
      if (company) addSubcon(company);
    });
    $('dlgFitter').close();
  });
  $('ftDelete').addEventListener('click', () => {
    const f = data.fitters.find(x => x.id === ftId); if (!f) return;
    const n = Object.keys(data.alloc[f.id] || {}).length;
    if (n && !confirm(`Xóa ${f.name} và ${n} ngày đã phân công?`)) return;
    commit(`Đã xóa fitter ${f.name}.`, () => { data.fitters = data.fitters.filter(x => x.id !== f.id); delete data.alloc[f.id]; });
    $('dlgFitter').close();
  });
  const move = (dir) => {
    const i = data.fitters.findIndex(x => x.id === ftId), j = i + dir;
    if (i < 0 || j < 0 || j >= data.fitters.length) return;
    commit(null, () => { const a = data.fitters; [a[i], a[j]] = [a[j], a[i]]; });
  };
  $('ftUp').addEventListener('click', () => move(-1));
  $('ftDown').addEventListener('click', () => move(1));

  // ================= LỊCH TRÌNH DỰ ÁN =================
  const LATE_KEYS = ['factory', 'port', 'arrival', 'shaftReady', 'ownerStart', 'teamStart'];
  function alertsOf(p, t) {
    const out = [];
    P.MILESTONES.forEach(m => { if (p[m.key].check) out.push({ c: 'bad', s: `Kiểm tra ngày ${m.short}` }); });
    if (p.done) return out;
    const late = LATE_KEYS.filter(k => p[k].date && !p[k].done && p[k].date < t).map(k => P.MILESTONES.find(m => m.key === k).short);
    if (late.length) out.push({ c: 'warn', s: `Đã qua ngày, chưa xác nhận: ${late.join(', ')}` });
    const ts = p.teamStart.date, sr = p.shaftReady.date, ar = p.arrival.date;
    if (ts && !p.teamStart.done && ts >= P.addDays(t, -7) && ts <= P.addDays(t, 14) && !projectRuns(p.id, P.addDays(ts, -3), P.addDays(ts, 14)).length)
      out.push({ c: 'bad', s: `Chưa phân công fitter cho ngày nhận hố ${dm(ts)}` });
    if (ts && sr && ts < sr) out.push({ c: 'warn', s: `Nhận hố (${dm(ts)}) trước khi XD giao hố (${dm(sr)})` });
    if (ts && ar && !p.arrival.done && ar > ts) out.push({ c: 'warn', s: `Hàng về (${dm(ar)}) sau ngày nhận hố (${dm(ts)})` });
    const sa = p.sais.date, ki = p.inspect.date, hv = p.handover.date;
    if (sa && ki && !p.inspect.done && sa > ki) out.push({ c: 'warn', s: `SAIS (${dm(sa)}) sau ngày kiểm định (${dm(ki)})` });
    if (ki && hv && !p.handover.done && ki > hv) out.push({ c: 'warn', s: `Kiểm định (${dm(ki)}) sau ngày bàn giao (${dm(hv)})` });
    return out;
  }
  function msCell(m, t) {
    if (!m) return '<dd>—</dd>';
    if (m.check) return `<dd class="chk" title="Ngày có thể nhập nhầm định dạng">⚠ ${P.fmtVN(m.date)}</dd>`;
    if (m.done) return `<dd class="done">✓ ${m.date ? dm(m.date) : 'xong'}${m.note && !m.date ? '' : ''}</dd>`;
    if (m.date) { const c = m.date < t ? 'late' : m.date <= P.addDays(t, 7) ? 'soon' : ''; return `<dd class="${c}">${P.fmtVN(m.date)}${m.note ? ` <span class="sub">· ${esc(m.note)}</span>` : ''}</dd>`; }
    if (m.note) return `<dd class="note">${esc(m.note)}</dd>`;
    return '<dd>—</dd>';
  }
  const msDl = (p, keys, t) => `<dl class="ms">${keys.map(k => { const m = P.MILESTONES.find(x => x.key === k); return `<dt>${m.short}</dt>${msCell(p[k], t)}`; }).join('')}</dl>`;
  function nextDate(p, t) { const ds = P.MILESTONES.map(m => p[m.key]).filter(m => m.date && !m.done).map(m => m.date).sort(); return ds.find(d => d >= t) || ds[0] || '9999'; }
  function fittersOf(p, t) {
    const runs = projectRuns(p.id, P.addDays(t, -14), P.addDays(t, 60));
    const by = {}; runs.forEach(r => { (by[r.f.id] = by[r.f.id] || { f: r.f, from: r.from, to: r.to, t: r.t }); by[r.f.id].to = r.to; });
    return Object.values(by).map(x => `<span class="fit" title="${esc(`${P.fmtVN(x.from)} – ${P.fmtVN(x.to)}`)}">${esc(x.f.name)} ${dm(x.from)}–${dm(x.to)}${x.t ? ' (dk)' : ''}</span>`).join('');
  }

  const modeBadge = (p) => !p.mode ? '' : `<span class="badge mode-${p.mode}">${P.MODES[p.mode]}${p.mode !== 'in' && p.subcon ? ': ' + esc(p.subcon) : ''}</span>`;
  function renderPlan() {
    const t = today(), q = P.plain($('planSearch').value), st = $('planStatus').value, sup = $('planSup').value;
    const sups = [...new Set(plans().map(p => (p.supervisor || '').trim()).filter(Boolean).map(s => s.replace(/\s+/g, ' ')))];
    const supKey = (s) => P.plain(s);
    const uniq = []; sups.forEach(s => { if (!uniq.some(u => supKey(u) === supKey(s))) uniq.push(s); });
    $('planSup').innerHTML = '<option value="">Tất cả</option>' + uniq.sort((a, b) => a.localeCompare(b, 'vi')).map(s => `<option value="${esc(supKey(s))}">${esc(s)}</option>`).join('');
    $('planSup').value = uniq.some(s => supKey(s) === sup) ? sup : '';
    const msKey = $('planMs').value, msCond = $('planMsCond').value;
    // khoảng thời gian của mốc (Quý 1/2027…) + sắp xếp theo ngày mốc
    const per = $('planPeriod').value; $('planRange').hidden = per !== 'custom';
    const range = P.periodRange(per, t, $('planFrom').value, $('planTo').value);
    let sort = $('planSort').value; if (sort === 'auto' && range) sort = 'asc';          // lọc theo khoảng → mặc định xếp theo ngày mốc, sớm trước
    const msD = (p) => P.msDateIn(p, msKey, range);
    const byMs = (a, b) => { const x = msD(a), y = msD(b); return (!x) - (!y) || (sort === 'desc' ? y.localeCompare(x) : x.localeCompare(y)); };
    const list = plans().filter(p => (st === 'all' || (st === 'done' ? p.done : !p.done)) && P.msMatch(p, msKey, msCond, t) && (!range || msD(p)) &&
      (!$('planSup').value || supKey(p.supervisor) === $('planSup').value) &&
      (!q || P.plain([p.name, p.address, p.supervisor, p.teamPlan, p.note, p.wbs, (p.aliases || []).join(' ')].join(' ')).includes(q)))
      .sort((a, b) => (a.fromGrid - b.fromGrid) || (sort === 'name' ? a.name.localeCompare(b.name, 'vi') : sort === 'asc' || sort === 'desc' ? byMs(a, b) || a.name.localeCompare(b.name, 'vi') : nextDate(a, t).localeCompare(nextDate(b, t)) || a.name.localeCompare(b.name, 'vi')));
    planSortInfo = { msKey, range, sort, per, n: list.length };
    planLast = list;

    // sắp tới 14 ngày + đã qua chưa xác nhận
    const ev = [];
    plans().filter(p => !p.done).forEach(p => P.MILESTONES.filter(m => !msKey || m.key === msKey).forEach(m => {
      const v = p[m.key];
      if (v.date && !v.done && v.date <= P.addDays(t, 14) && (v.date >= t || LATE_KEYS.includes(m.key))) ev.push({ p, m, d: v.date, late: v.date < t });
    }));
    ev.sort((a, b) => (b.late - a.late) || a.d.localeCompare(b.d));
    const lateN = ev.filter(e => e.late).length;
    $('upcoming').innerHTML = `<h2>Sắp tới 14 ngày${lateN ? ` · <span class="badge warn">${lateN} mốc đã qua chưa xác nhận</span>` : ''}</h2>` +
      (ev.length ? `<ul class="up-list">${ev.slice(0, 16).map(e => `<li class="${e.late ? 'late' : ''}"><span class="ud">${dm(e.d)}</span><span><span class="up-p" data-p="${esc(e.p.id)}">${esc(e.p.name)}</span> · ${e.m.short}</span></li>`).join('')}</ul>` +
        (ev.length > 16 ? `<p class="sub">… và ${ev.length - 16} mốc khác</p>` : '') : '<p class="sub">Không có mốc nào trong 14 ngày tới.</p>');

    const liftInfo = (p) => [p.travel, p.load !== '' && p.load != null ? (typeof p.load === 'number' ? p.load + 'kg' : p.load) : '', p.stops ? p.stops + ' điểm dừng' : ''].filter(Boolean).join(' · ');
    const badges = (p) => modeBadge(p) + (p.province ? '<span class="badge">Tỉnh</span>' : '') + (p.fromGrid ? '<span class="badge" title="Tên ngắn trong sheet Nhân sự, chưa có trong Plan">Chỉ có trong lưới nhân sự</span>' : '') + (p.done ? '<span class="badge ok">Hoàn thành</span>' : '');
    const alertHtml = (p) => alertsOf(p, t).map(a => `<span class="badge ${a.c}">${esc(a.s)}</span>`).join('');
    planShown = list.filter(p => !p.fromGrid || p.wbs || P.MILESTONES.some(m => p[m.key].date));
    const gv = ui.planView === 'gantt', vv = ui.planView === 'var', sv = ui.planView === 'sheet';
    $('planViewSheet').setAttribute('aria-pressed', String(sv));
    $('planViewList').setAttribute('aria-pressed', String(!gv && !vv && !sv)); $('planViewGantt').setAttribute('aria-pressed', String(gv)); $('planViewVar').setAttribute('aria-pressed', String(vv));
    $('planList').hidden = gv || vv; $('planGantt').hidden = !gv; $('planVar').hidden = !vv; $('upcoming').hidden = gv || vv || sv;
    $('blBar').hidden = !gv && !vv; renderBlBar();
    if (vv) { renderVar(list.filter(p => !p.fromGrid || p.wbs || P.MILESTONES.some(m => p[m.key].date))); return; }
    $('planMine').hidden = !plans().some(isMine);
    if (gv) { if (list.length) renderGantt(list.filter(p => !p.fromGrid || p.wbs || P.MILESTONES.some(m => p[m.key].date))); else $('planGantt').innerHTML = '<p class="pp-empty">Không có dự án phù hợp.</p>'; return; }
    if (!list.length) { $('planList').innerHTML = sortSummary() + '<p class="pp-empty">Không có dự án phù hợp.</p>'; return; }
    if (ui.planView === 'sheet') { renderSheet(list, t); return; }
    let h = `<table class="pl"><thead><tr><th>Dự án</th><th>Thang</th><th>Hàng</th><th>Lắp đặt</th><th>Nhân sự</th><th>Giám sát · cảnh báo</th></tr></thead><tbody>`;
    const gridOnly = list.filter(p => p.fromGrid).length;
    const grpRow = `<tr class="grp"><td colspan="6"><b>Tên chỉ có trong lưới nhân sự (${gridOnly})</b> — chưa có trong sheet Plan: bấm để bổ sung thông tin, hoặc gộp vào dự án đúng.</td></tr>`;
    list.forEach((p, i) => {
      if (p.fromGrid && (i === 0 || !list[i - 1].fromGrid)) h += grpRow;
      h += `<tr class="row" data-p="${esc(p.id)}" tabindex="0">
        <td><div class="pn"><i class="sw" style="background:${safeColor(p.color)}"></i>${esc(p.name)}</div>${grpHtml(p)}<div class="sub">${esc(p.address)}${p.wbs ? ` · <span class="${SHARED.length && !sharedByWbs(p.wbs) ? 'badge warn' : ''}" title="${SHARED.length && !sharedByWbs(p.wbs) ? 'WBS không có trong danh sách dự án chung' : 'WBS'}">${esc(p.wbs)}</span>` : ''}</div>${badges(p)}</td>
        <td>${p.liftCount ? `<b>${esc(p.liftCount)} × ${esc(p.liftType)}</b>` : esc(p.liftType)}<div class="sub">${esc(liftInfo(p))}</div></td>
        <td>${msDl(p, ['factory', 'port', 'arrival'], t)}${p.transport ? `<div class="sub">${esc(p.transport)}</div>` : ''}</td>
        <td>${msDl(p, ['shaftReady', 'ownerStart', 'teamStart', 'mechDone', 'testReady', 'sais', 'inspect', 'handover'].filter(k => !['mechDone', 'testReady', 'sais', 'inspect'].includes(k) || p[k].date || p[k].done), t)}</td>
        <td>${modeBadge(p)}${p.teamPlan ? `<div>${esc(p.teamPlan)}</div>` : ''}${fittersOf(p, t)}</td>
        <td>${esc(p.supervisor)}<div class="alerts">${alertHtml(p)}</div></td></tr>`;
    });
    h += '</tbody></table><div class="pl-cards">';
    list.forEach((p, i) => {
      if (p.fromGrid && (i === 0 || !list[i - 1].fromGrid)) h += `<p class="grp-card"><b>Tên chỉ có trong lưới nhân sự (${gridOnly})</b> — bấm để bổ sung thông tin hoặc gộp.</p>`;
      h += `<div class="pl-card" data-p="${esc(p.id)}" tabindex="0" role="button"><div class="pn"><i class="sw" style="background:${safeColor(p.color)}"></i>${esc(p.name)}</div>${grpHtml(p)}
        <div class="sub">${esc(p.address)}${p.supervisor ? ' · GS: ' + esc(p.supervisor) : ''}</div>${badges(p)}
        <div class="sub">${p.liftCount ? esc(p.liftCount) + ' × ' + esc(p.liftType) + ' · ' : ''}${esc(liftInfo(p))}</div>
        ${msDl(p, ['arrival', 'shaftReady', 'teamStart', 'handover'], t)}
        <div>${p.teamPlan ? esc(p.teamPlan) + ' ' : ''}${fittersOf(p, t)}</div><div class="alerts">${alertHtml(p)}</div></div>`;
    });
    $('planList').innerHTML = h + '</div>';
  }

  // ---------- lịch trình dạng bảng Excel: đúng thứ tự cột sheet "Plan", mỗi mốc 1 cột ----------
  const dmy2 = (d) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(2, 4)}` : '');
  function sheetMs(m, t) {
    if (!m) return '<td class="c-ms"></td>';
    if (m.check) return `<td class="c-ms xchk" title="Ngày có thể nhập nhầm định dạng — mở dự án để kiểm tra">⚠ ${dmy2(m.date)}</td>`;
    if (m.done) return `<td class="c-ms done" title="${esc(m.note || 'Đã xong')}">✓ ${m.date ? dmy2(m.date) : 'xong'}</td>`;
    if (m.date) { const c = m.date < t ? 'late' : m.date <= P.addDays(t, 7) ? 'soon' : ''; return `<td class="c-ms ${c}"${m.note ? ` title="${esc(m.note)}"` : ''}>${dmy2(m.date)}${m.note ? '<i class="nt">•</i>' : ''}</td>`; }
    if (m.note) return `<td class="c-ms note" title="${esc(m.note)}">${esc(m.note)}</td>`;
    return '<td class="c-ms"></td>';
  }
  let planSortInfo = {};
  let planLast = [];
  // ---- xuất bảng Lịch trình đang xem ra Excel: đúng bộ lọc + thứ tự hiện tại ----
  function planFilterText() {
    const sel = (id) => { const el = $(id); return el && el.value ? (el.selectedOptions[0] || {}).textContent || '' : ''; };
    const parts = [];
    if ($('planSearch').value.trim()) parts.push('Tìm: “' + $('planSearch').value.trim() + '”');
    parts.push('Trạng thái: ' + (sel('planStatus') || 'Tất cả'));
    if ($('planSup').value) parts.push('Giám sát: ' + sel('planSup'));
    if ($('planMs').value) parts.push('Mốc: ' + sel('planMs') + ($('planMsCond').value ? ' – ' + sel('planMsCond') : ''));
    const per = $('planPeriod').value;
    if (per && per !== 'all') parts.push('Thời gian: ' + (per === 'custom' ? P.fmtVN($('planFrom').value) + ' – ' + P.fmtVN($('planTo').value) : sel('planPeriod')));
    parts.push('Sắp xếp: ' + sel('planSort'));
    return parts.join(' · ');
  }
  $('planXls').addEventListener('click', async () => {
    const t = today(), list = planLast.length ? planLast : plans();
    if (!list.length) { toast('Không có dự án nào trong bảng để xuất.'); return; }
    const b = $('planXls'); b.disabled = true;
    try {
      await ensureExcelJS();
      const team = (p) => { const runs = projectRuns(p.id, P.addDays(t, -14), P.addDays(t, 60)), by = {};
        runs.forEach(r => { const x = by[r.f.id] || (by[r.f.id] = { f: r.f, from: r.from, to: r.to, t: r.t }); x.to = r.to; });
        return [p.teamPlan || '', ...Object.values(by).map(x => `${x.f.name} ${P.fmtVN(x.from).slice(0, 5)}–${P.fmtVN(x.to).slice(0, 5)}${x.t ? ' (dk)' : ''}`)].filter(Boolean).join('; '); };
      const I = window.PMInsights;
      const wb = P.buildPlanTable(ExcelJS, list, { today: t, title: 'LỊCH TRÌNH DỰ ÁN', filter: planFilterText(), msKey: planSortInfo.msKey, team,
        pct: I ? (p) => I.progressPct(p) : null, alerts: (p) => alertsOf(p, t).map(a => a.s) });
      const blob = new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `Lich_trinh_du_an_${t}.xlsx`;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast(`Đã xuất Excel ${list.length} dự án (đúng bộ lọc, thứ tự đang xem).`);
    } catch (err) { toast('Không xuất được Excel: ' + err.message); }
    finally { b.disabled = false; }
  });
  // dòng tóm tắt bộ lọc thời gian: "12 dự án có Team nhận hố trong Quý 1/2027 · xếp theo ngày, sớm trước"
  function sortSummary() {
    const S = planSortInfo; if (!S.range && S.sort !== 'asc' && S.sort !== 'desc') return '';
    const m = P.MILESTONES.find(x => x.key === S.msKey) || P.PHASES.find(x => x.key === S.msKey), opt = P.periodOptions(today()).find(o => o[0] === S.per);
    const isPh = /^ph:/.test(S.msKey || '');
    const per = !S.range ? '' : S.per === 'custom' ? ` từ ${P.fmtVN(S.range[0])} đến ${P.fmtVN(S.range[1])}` : ` trong ${opt ? opt[1].replace(/^Tự chọn.*/, '') : ''}`;
    return `<p class="pp-sortsum"><b>${S.n}</b> dự án${S.range ? (isPh ? ` có <b>${esc(m.label)}</b> diễn ra${esc(per)}` : ` có <b>${esc(m ? m.short : 'mốc bất kỳ')}</b>${esc(per)}`) : ''} · ${S.sort === 'desc' ? (isPh ? 'xếp theo ngày bắt đầu giai đoạn, muộn trước' : 'xếp theo ngày ' + esc(m ? m.short : 'mốc') + ', muộn trước') : S.sort === 'name' ? 'xếp theo tên' : (isPh ? 'xếp theo ngày bắt đầu giai đoạn, sớm trước' : 'xếp theo ngày ' + esc(m ? m.short : 'mốc') + ', sớm trước')}${m ? '' : ' (mốc sớm nhất của từng dự án)'}</p>`;
  }
  function renderSheet(list, t) {
    const I = window.PMInsights, ms = (k) => P.MILESTONES.find(m => m.key === k);
    const msKeys = ['factory', 'port', 'arrival', 'shaftReady', 'ownerStart', 'teamStart', 'mechDone', 'testReady', 'sais', 'inspect', 'handover'];
    const cols = [['STT', 'c-no'], ['Tên dự án', 'c-name'], ['Địa chỉ', 'c-addr'], ['Tỉnh', 'c-s'], ['SL', 'c-s'], ['Loại thang', 'c-m'], ['Hành trình', 'c-m'], ['Tải trọng', 'c-m'], ['Điểm dừng', 'c-s']];
    const head = cols.map(([h, c]) => `<th class="${c}">${h}</th>`).join('') +
      msKeys.map((k, i) => { const on = planSortInfo.msKey === k, arr = on && (planSortInfo.sort === 'asc' || planSortInfo.sort === 'desc') ? (planSortInfo.sort === 'desc' ? ' ↓' : ' ↑') : '';
        return `<th class="c-ms sortable${on ? ' ms-sel' : ''}" data-sortms="${k}" title="${esc(ms(k).label)} — bấm để sắp xếp theo mốc này"${on ? ' aria-sort="' + (planSortInfo.sort === 'desc' ? 'descending' : 'ascending') + '"' : ''}>${esc(ms(k).short)}${arr}</th>${i === 0 ? '<th class="c-m">PT vận chuyển</th>' : ''}`; }).join('') +
      `<th class="c-m">Hình thức</th><th class="c-team">Nhân sự</th>${I ? '<th class="c-s" title="% hoàn thành theo công đoạn">% HT</th>' : ''}<th class="c-note">Ghi chú</th><th class="c-m">Giám sát</th><th class="c-s">Xong</th><th class="c-alert">Cảnh báo</th>`;
    const ncol = cols.length + msKeys.length + 7 + (I ? 1 : 0);
    const gridOnly = list.filter(p => p.fromGrid).length;
    let n = 0;
    const body = list.map((p, i) => {
      const grp = p.fromGrid && (i === 0 || !list[i - 1].fromGrid) ? `<tr class="grp"><td colspan="${ncol}"><b>Tên chỉ có trong lưới nhân sự (${gridOnly})</b> — chưa có trong sheet Plan: bấm để bổ sung thông tin, hoặc gộp vào dự án đúng.</td></tr>` : '';
      const load = p.load !== '' && p.load != null ? (typeof p.load === 'number' ? p.load + 'kg' : p.load) : '';
      const pct = I ? I.progressPct(p) : null;
      const alerts = alertsOf(p, t);
      const team = [p.teamPlan ? esc(p.teamPlan) : '', fittersOf(p, t)].filter(Boolean).join(' ');
      return grp + `<tr class="row${p.done ? ' is-done' : ''}" data-p="${esc(p.id)}" tabindex="0">
        <td class="c-no">${++n}</td>
        <td class="c-name"><div class="pn"><i class="sw" style="background:${safeColor(p.color)}"></i><span>${esc(p.name)}</span></div>${p.wbs ? `<div class="sub">${esc(p.wbs)}</div>` : ''}${grpHtml(p)}${p.fromGrid ? '<span class="badge" title="Tên ngắn trong sheet Nhân sự, chưa có trong Plan">Chỉ có trong lưới nhân sự</span>' : ''}</td>
        <td class="c-addr" title="${esc(p.address)}">${esc(p.address)}</td>
        <td class="c-s">${p.province === true ? 'Có' : p.province === false ? 'Không' : ''}</td>
        <td class="c-s">${esc(p.liftCount)}</td><td class="c-m">${esc(p.liftType)}</td><td class="c-m">${esc(p.travel)}</td><td class="c-m">${esc(load)}</td><td class="c-s">${esc(p.stops)}</td>
        ${msKeys.map((k, j) => (planSortInfo.msKey === k ? sheetMs(p[k], t).replace(/^<td class="/, '<td class="ms-sel ') : sheetMs(p[k], t)) + (j === 0 ? `<td class="c-m">${esc(p.transport)}</td>` : '')).join('')}
        <td class="c-m">${p.mode ? esc(P.MODES[p.mode]) + (p.mode !== 'in' && p.subcon ? `<div class="sub">${esc(p.subcon)}</div>` : '') : ''}</td>
        <td class="c-team">${team}</td>
        ${I ? `<td class="c-s">${pct == null ? '' : `<span class="pctbar" style="--v:${pct}%">${pct}%</span>`}</td>` : ''}
        <td class="c-note" title="${esc(p.note)}">${esc(p.note)}</td>
        <td class="c-m">${esc(p.supervisor)}</td>
        <td class="c-s">${p.done ? '<span class="badge ok">Xong</span>' : ''}</td>
        <td class="c-alert">${alerts.map(a => `<span class="badge ${a.c}">${esc(a.s)}</span>`).join('')}</td></tr>`;
    }).join('');
    $('planList').innerHTML = sortSummary() + `<div class="xs-legend"><span class="lg done">✓ đã xong</span><span class="lg late">quá hạn</span><span class="lg soon">trong 7 ngày</span><span class="lg xchk">⚠ cần kiểm tra ngày</span><span>• có ghi chú (rê chuột / mở dự án)</span><span class="hint">Bấm một dòng để sửa dự án.</span></div>
      <div class="xs-wrap"><table class="xs"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
  }

  // ---------- lịch trình dạng Gantt (giám sát xem lại nhanh) ----------
  if (!ui.sheet1) { ui.sheet1 = 1; if (!ui.planView || ui.planView === 'list') ui.planView = 'sheet'; }
  ui.planView = ui.planView || 'sheet';
  // khung thời gian Gantt: mặc định 30 ngày trước → 150 ngày sau hôm nay; lọc theo khoảng (VD Quý 2/2027) → đúng khoảng đó ± 2 tuần
  const ganttSpan = () => {
    const r = planSortInfo.range;
    if (r && r[0] > '1000' && r[1] < '9000') { const from = P.addDays(r[0], -14), to = P.addDays(r[1], 14); return { from, to: P.daysBetween(from, to).length > 900 ? P.addDays(from, 900) : to, band: r }; }
    return { from: P.addDays(today(), -30), to: P.addDays(today(), 150) };
  };
  function renderGantt(list) {
    const t = today(), sp = ganttSpan(), days = P.daysBetween(sp.from, sp.to), PX = days.length > 400 ? 3 : days.length > 250 ? 4 : 6;      // px / ngày (khung dài thì thu nhỏ)
    const idx = (d) => dayDiff(sp.from, d) * PX;
    const W = days.length * PX, nameW = window.innerWidth < 600 ? 130 : 220;
    const months = []; days.forEach(d => { const k = d.slice(0, 7), l = months[months.length - 1]; if (l && l.k === k) l.n++; else months.push({ k, n: 1 }); });
    const pmv = (p, k) => (p[k] && p[k].date) || '';
    const clip = (a, b) => (!a || !b || b < sp.from || a > sp.to) ? null : { a: a > sp.from ? a : sp.from, b: b < sp.to ? b : sp.to };
    let h = `<div class="gt-legend"><span><i style="background:#94a3b8"></i>Hàng (xuất xưởng → hàng về)</span><span><i style="background:var(--blue)"></i>Lắp đặt (nhận hố → bàn giao)</span><span><i style="background:#059669"></i>Fitter được phân công</span>${list.some(p => (p.bl || []).length) ? '<span><i class="lg-base"></i>Baseline của dự án (lắp đặt theo kế hoạch đã chốt)</span>' : ''}<span>◇ mốc (đặc = đã xong, đỏ = quá hạn chưa xác nhận)</span><span style="color:var(--red)">| hôm nay</span></div>`;
    h += `<div class="gt-scroll"><table class="gt" style="width:${nameW + W}px"><colgroup><col style="width:${nameW}px"><col style="width:${W}px"></colgroup><thead><tr><th class="name">Dự án (${list.length})</th><th><div style="display:flex">${months.map(m => `<span style="width:${m.n * PX}px;overflow:hidden;white-space:nowrap;border-left:1px solid #e5e7eb;padding-left:3px">${Number(m.k.slice(5))}/${m.k.slice(2, 4)}</span>`).join('')}</div></th></tr></thead><tbody>`;
    list.forEach(p => {
      const goodsA = pmv(p, 'factory') || pmv(p, 'port') || pmv(p, 'arrival'), goodsB = pmv(p, 'arrival') || pmv(p, 'port') || pmv(p, 'factory');
      const instA = pmv(p, 'teamStart') || pmv(p, 'ownerStart') || pmv(p, 'shaftReady'), instB = pmv(p, 'handover') || (instA ? P.addDays(instA, 30) : '');
      const segs = [];
      const g = clip(goodsA, goodsB < goodsA ? goodsA : goodsB), ins = clip(instA, instB < instA ? instA : instB);
      if (g) segs.push(`<span class="seg goods" style="left:${idx(g.a)}px;width:${Math.max(PX, idx(g.b) - idx(g.a) + PX)}px"></span>`);
      if (ins) segs.push(`<span class="seg inst" style="left:${idx(ins.a)}px;width:${Math.max(PX, idx(ins.b) - idx(ins.a) + PX)}px;background:${safeColor(p.color)}"></span>`);
      const pbl = P.baselineOf(p, ui.blWhich), bm = pbl && pbl.ms;
      if (bm) {
        const bA = bm.teamStart || bm.ownerStart || bm.shaftReady || '', bB = bm.handover || (bA ? P.addDays(bA, 30) : '');
        const bc = clip(bA, bB < bA ? bA : bB);
        if (bc) segs.push(`<span class="seg base" style="left:${idx(bc.a)}px;width:${Math.max(PX, idx(bc.b) - idx(bc.a) + PX)}px" title="${esc(`Baseline ${pbl.name}: lắp đặt ${P.fmtVN(bA)} – ${P.fmtVN(bB)}`)}"></span>`);
      }
      const runs = projectRuns(p.id, sp.from, sp.to);
      if (runs.length) { const a = runs.reduce((m, r) => (r.from < m ? r.from : m), runs[0].from), b = runs.reduce((m, r) => (r.to > m ? r.to : m), runs[0].to); segs.push(`<span class="seg crew" style="left:${idx(a)}px;width:${idx(b) - idx(a) + PX}px" title="Fitter: ${esc([...new Set(runs.map(r => r.f.name))].join(', '))}"></span>`); }
      P.MILESTONES.forEach(m => {
        const v = p[m.key]; if (!v || !v.date || v.date < sp.from || v.date > sp.to) return;
        const late = !v.done && v.date < t && LATE_KEYS.includes(m.key);
        segs.push(`<span class="mk${v.done ? ' done' : ''}${late ? ' late' : ''}" style="left:${idx(v.date) + PX / 2}px" title="${esc(`${m.label}: ${P.fmtVN(v.date)}${v.done ? ' (đã xong)' : ''}`)}"></span>`);
      });
      h += `<tr data-p="${esc(p.id)}"><td class="name" tabindex="0" data-p="${esc(p.id)}"><b>${esc(p.name)}</b><small>${esc([p.supervisor, p.liftCount ? p.liftCount + ' × ' + (p.liftType || 'thang') : p.liftType].filter(Boolean).join(' · '))}</small></td><td><div class="tl">${segs.join('')}</div></td></tr>`;
    });
    h += `</tbody></table></div>`;
    const focus = { 'ph:goods': 'goods', 'ph:install': 'inst' }[planSortInfo.msKey] || '';
    $('planGantt').innerHTML = (sp.band ? sortSummary() : '') + h;
    if (focus) $('planGantt').querySelector('.gt').classList.add('gt-focus-' + focus);   // làm mờ thanh của giai đoạn không xét
    const tbl = $('planGantt').querySelector('.gt'), line = document.createElement('div');
    line.className = 'today-line'; line.style.left = (nameW + idx(t) + PX / 2) + 'px'; line.style.top = '0'; line.style.height = tbl.offsetHeight + 'px';
    tbl.appendChild(line);
    if (sp.band) {                                                                         // tô nền khoảng thời gian đang lọc
      const a = sp.band[0] > sp.from ? sp.band[0] : sp.from, b = sp.band[1] < sp.to ? sp.band[1] : sp.to, band = document.createElement('div');
      band.className = 'gt-band'; band.style.left = (nameW + idx(a)) + 'px'; band.style.width = (idx(b) - idx(a) + PX) + 'px'; band.style.top = '0'; band.style.height = tbl.offsetHeight + 'px';
      tbl.appendChild(band);
      if (t < sp.from || t > sp.to) line.remove();
    }
    const sc = $('planGantt').querySelector('.gt-scroll'); sc.scrollLeft = sp.band ? 0 : Math.max(0, idx(t) - 160);
  }
  function setPlanView(v) { ui.planView = v; saveUI(); render(); }
  $('planViewSheet').addEventListener('click', () => setPlanView('sheet'));
  $('planViewList').addEventListener('click', () => setPlanView('list'));
  $('planViewGantt').addEventListener('click', () => setPlanView('gantt'));
  $('planViewVar').addEventListener('click', () => setPlanView('var'));
  $('planVar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-bl]');
    if (b) { const p = byId()[b.dataset.bl]; if (p) openBaseline({ one: p }); return; }
    const r = e.target.closest('[data-p]'); if (r) openProject(r.dataset.p);
  });
  $('planGantt').addEventListener('click', (e) => { const r = e.target.closest('td.name[data-p]'); if (r) openProject(r.dataset.p); });
  // Site Sup: mặc định xem dự án mình giám sát
  const myName = () => { const s = typeof Session !== 'undefined' ? Session.current() : null; return s && s.name ? P.plain(s.name) : ''; };
  const isMine = (p) => { const n = myName(); return !!n && !!p.supervisor && (P.plain(p.supervisor) === n || n.endsWith(' ' + P.plain(p.supervisor)) || P.plain(p.supervisor).endsWith(' ' + n)); };
  $('planMine').addEventListener('click', () => {
    const mine = plans().find(isMine); if (!mine) { toast('Không thấy dự án nào ghi giám sát là tên của bạn.'); return; }
    $('planSup').value = P.plain(mine.supervisor); renderPlan();
  });

  $('planList').addEventListener('click', (e) => { const r = e.target.closest('[data-p]'); if (r) openProject(r.dataset.p); });
  $('planList').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-p]')) openProject(e.target.dataset.p); });
  $('upcoming').addEventListener('click', (e) => { const r = e.target.closest('[data-p]'); if (r) openProject(r.dataset.p); });
  $('planMs').innerHTML = '<option value="">Tất cả mốc</option><optgroup label="Mốc">' + P.MILESTONES.map(m => `<option value="${m.key}">${esc(m.short)}</option>`).join('') +
    '</optgroup><optgroup label="Giai đoạn (lọc theo khoảng thời gian giao nhau)">' + P.PHASES.map(m => `<option value="${m.key}" title="${esc(m.label)}">${esc(m.short)}</option>`).join('') + '</optgroup>';
  $('planMsCond').innerHTML = '<option value="">— tình trạng —</option>' + P.MS_CONDS.filter(c => c[0]).map(c => `<option value="${c[0]}">${esc(c[1])}</option>`).join('');
  $('planPeriod').innerHTML = P.periodOptions(today()).map(o => `<option value="${o[0]}">${esc(o[1])}</option>`).join('');
  ['planSearch', 'planStatus', 'planSup', 'planMs', 'planMsCond', 'planPeriod', 'planFrom', 'planTo', 'planSort'].forEach(id => $(id).addEventListener('input', renderPlan));
  // bấm tiêu đề cột mốc trong Bảng: sắp xếp theo mốc đó (bấm lần nữa: đảo chiều)
  $('planList').addEventListener('click', (e) => {
    const th = e.target.closest('th[data-sortms]'); if (!th) return;
    const k = th.dataset.sortms, cur = planSortInfo.sort;   // sắp xếp đang áp dụng (kể cả "tự động" = sớm trước khi lọc theo khoảng)
    $('planSort').value = $('planMs').value === k && cur === 'asc' ? 'desc' : 'asc'; $('planMs').value = k; renderPlan();
  });


  // ================= THỰC TẾ & BÁM KẾ HOẠCH =================
  // Đối chiếu lưới điều phối với bảng "Theo dõi giờ công" (cùng dữ liệu của Thống kê giờ công; bản Cloudflare gồm cả
  // bảng công nhân viên tự nộp sau khi được duyệt). Mỗi fitter phải được liên kết mã NV (EE Data) và mỗi dự án có WBS.
  const A = window.PlanActual;
  let act = { month: today().slice(0, 7), rows: null, loadedMonth: '', tried: false };
  ui.actMode = ui.actMode || 'compare';
  const monthDays = (m) => { const a = m + '-01'; let b = a; while (P.addDays(b, 1).slice(0, 7) === m) b = P.addDays(b, 1); return P.daysBetween(a, b); };
  const shiftMonth = (m, n) => { const [y, mo] = m.split('-').map(Number); const d = new Date(Date.UTC(y, mo - 1 + n, 1)); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1); };
  const pctCls = (v) => (v == null ? '' : v >= 90 ? 'g' : v >= 70 ? 'a' : 'r');
  const pctTxt = (v) => (v == null ? '—' : String(v).replace('.', ',') + '%');
  // WBS → dự án: dự án liên kết 1 thang thì cả các thang cùng Project Number cũng tính vào dự án đó
  const wbsMap = () => { const m = {}; data.projects.forEach(p => { if (!p.wbs) return; grpRows(p).forEach(r => { if (r.wbs && !m[A.norm(r.wbs)]) m[A.norm(r.wbs)] = p; }); }); data.projects.forEach(p => { if (p.wbs) m[A.norm(p.wbs)] = p; }); return m; };

  async function loadActualRows(force) {
    if (typeof DB === 'undefined') { act.rows = []; return; }
    if (force && typeof Cloud !== 'undefined' && Cloud.configured() && navigator.onLine !== false) {
      try { await Cloud.loadFromDrive({ timesheets: true }); } catch (e) { toast('Chưa tải được bảng công mới nhất: ' + e.message); }
    }
    try { act.rows = await DB.getAll('timesheets'); } catch (e) { act.rows = []; }
    act.loadedMonth = act.month;
  }
  async function renderActual() {
    const myMonth = act.month;
    if (act.rows === null) { $('actInfo').innerHTML = '<span class="dot busy"></span><span>Đang đọc bảng công trên máy…</span>'; await loadActualRows(false); if (myMonth !== act.month) return; }
    const days = monthDays(act.month), from = days[0], to = days[days.length - 1];
    $('actMode').value = ui.actMode;
    $('actLabel').textContent = `Tháng ${Number(act.month.slice(5))}/${act.month.slice(0, 4)}`;
    const inMonth = act.rows.filter(r => r.date >= from && r.date <= to).length;
    const linked = inhouse().filter(f => f.empId).length;
    const hours = A.hoursByDay(act.rows, from, to);
    const res = A.compare({ data: Object.assign({}, data, { fitters: inhouse() }), hours, days, offDay });   // đội subcon không chấm công → không đối chiếu
    const T = res.totals, t = today();
    $('actInfo').innerHTML = `<span class="dot ${inMonth ? 'ok' : 'warn'}"></span><span>Bảng công trên máy: <b>${act.rows.length.toLocaleString('vi-VN')}</b> dòng · tháng này <b>${inMonth.toLocaleString('vi-VN')}</b> dòng · fitter đã liên kết mã NV: <b>${linked}/${data.fitters.length}</b></span>`;
    if (!inhouse().length) { $('actSummary').innerHTML = ''; $('actTable').innerHTML = ''; $('actTables').innerHTML = '<p class="pp-empty">Chưa có fitter nào.</p>'; return; }
    $('actSummary').innerHTML = (T.n
      ? `<span class="chip">Bám kế hoạch: <b class="pct ${pctCls(T.pct)}">${pctTxt(T.pct)}</b> (${T.ok}/${T.n} ngày công theo kế hoạch)</span>` +
        `<span class="chip">Làm đúng dự án: <b>${T.ok}</b></span><span class="chip">Làm dự án khác: <b>${T.diff}</b></span><span class="chip ${T.miss ? 'warn' : ''}">Không chấm công: <b>${T.miss}</b></span>` +
        `<span class="chip">Ngoài kế hoạch: <b>${T.extra}</b> ngày</span><span class="chip">Giờ đúng kế hoạch: <b>${pctTxt(T.util)}</b></span>`
      : `<span class="chip warn">Chưa đối chiếu được: ${!inMonth ? 'tháng này chưa có dữ liệu chấm công (bấm “Tải bảng công mới nhất”)' : !linked ? 'chưa có fitter nào liên kết mã nhân viên' : 'chưa có phân công chính thức gắn WBS trong tháng này'}.</span>`)
      + (T.nolink ? `<span class="chip warn" title="Dự án trong kế hoạch chưa có WBS nên không đối chiếu được">${T.nolink} ngày thuộc dự án chưa có WBS</span>` : '');
    const wm = wbsMap(), nameW = window.innerWidth < 600 ? 112 : 170, CW = 30;
    $('actTable').style.width = (nameW + days.length * CW) + 'px';
    const dcls = (d) => [wd(d) === 0 ? 'sun' : '', holiday(d) ? 'hol' : '', d === t ? 'today' : ''].filter(Boolean).join(' ');
    let h = `<colgroup><col style="width:${nameW}px">${days.map(() => `<col style="width:${CW}px">`).join('')}</colgroup><thead><tr><th class="name" scope="col">Fitter (${inhouse().length})</th>${days.map(d => {
      const hol = holiday(d);
      return `<th class="day ${dcls(d)}" scope="col" title="${esc(`${WD[wd(d)]} ${P.fmtVN(d)}${hol ? ' — ' + hol.name : ''}`)}"><span class="dw">${WD[wd(d)]}</span><span class="dd">${Number(d.slice(8))}</span></th>`;
    }).join('')}</tr></thead><tbody>`;
    const pm = byId();
    res.fitters.forEach(r => {
      const sub = !r.linked ? '<span class="warn">chưa liên kết mã NV</span>' : `${r.actualHours ? Math.round(r.actualHours) + 'h thực tế' : 'chưa có chấm công'}${r.pct != null ? ` · <b class="pct ${pctCls(r.pct)}">${pctTxt(r.pct)}</b>` : ''}`;
      h += `<tr><td class="name"><span class="nm">${esc(r.name)}</span><span class="nd">${sub}</span></td>`;
      if (ui.actMode === 'gantt') {
        const runs = A.actualRuns(r, days, wm).map(x => ({ x, p: x.project }));
        for (let i = 0; i < days.length;) {
          const run = runs.find(z => z.x.startIdx === i);
          if (!run) { h += `<td class="${dcls(days[i])}"></td>`; i++; continue; }
          const n = run.x.endIdx - run.x.startIdx + 1, p = run.p, col = p ? p.color : '#cbd5e1';
          const title = `${p ? p.name : 'WBS ' + run.x.wbs} · ${r.name} · ${P.fmtVN(days[run.x.startIdx])} – ${P.fmtVN(days[run.x.endIdx])} · ${Math.round(run.x.hours * 10) / 10}h`;
          h += `<td class="act" colspan="${n}" title="${esc(title)}"><span style="background:${safeColor(col)};color:${textOn(col)}">${n > 1 ? esc(p ? p.name : run.x.wbs) : ''}</span></td>`;
          i += n;
        }
      } else {
        days.forEach(d => {
          const c = r.days[d], plan = c.plan && pm[c.plan.p], mark = { ok: '✓', diff: '≠', miss: '✗', extra: '+', tent: '·', nolink: '?' }[c.st] || '';
          const actTxt = c.act ? Object.keys(c.act.byWbs).map(w => `${(wm[w] ? wm[w].name : 'WBS ' + w)} ${Math.round(c.act.byWbs[w] * 10) / 10}h`).join(', ') : 'không chấm công';
          const title = `${P.fmtVN(d)} · ${r.name}\nKế hoạch: ${plan ? plan.name + (c.plan.t ? ' (dự kiến)' : '') : '—'}\nThực tế: ${actTxt}`;
          h += `<td class="cmp ${c.st} ${dcls(d)}" title="${esc(title)}">${mark}${plan ? `<i style="background:${safeColor(plan.color)}"></i>` : ''}</td>`;
        });
      }
      h += '</tr>';
    });
    $('actTable').innerHTML = h + '</tbody>';
    $('actLegend').innerHTML = ui.actMode === 'gantt'
      ? 'Mỗi dải = số ngày liên tiếp fitter chấm công cho cùng một dự án (theo WBS trong bảng công). Dải xám = WBS chưa có trong danh sách dự án của kế hoạch.'
      : '<b>✓</b> đúng dự án theo kế hoạch · <b>≠</b> làm dự án khác · <b>✗</b> kế hoạch có nhưng không chấm công · <b>+</b> làm ngoài kế hoạch · <b>·</b> kế hoạch dự kiến (không tính %) · <b>?</b> dự án chưa có WBS. Gạch màu dưới ô = dự án trong kế hoạch.';

    const row = (r, nameCol) => `<tr><td>${esc(nameCol)}</td><td>${r.n}</td><td>${r.ok}</td><td>${r.diff}</td><td>${r.miss}</td><td><b class="pct ${pctCls(r.pct)}">${pctTxt(r.pct)}</b></td><td>${pctTxt(r.util)}</td></tr>`;
    const head = (first) => `<thead><tr><th>${first}</th><th>Ngày KH</th><th>Đúng</th><th>Khác DA</th><th>Vắng</th><th>% bám KH</th><th>% giờ</th></tr></thead>`;
    const fitRows = res.fitters.filter(r => r.linked).map(r => ({ ...r, n: r.ok + r.diff + r.miss, util: r.util })).sort((a, b) => (a.pct == null) - (b.pct == null) || a.pct - b.pct);
    $('actTables').innerHTML =
      `<p class="act-note">% bám kế hoạch = ngày chấm công đúng dự án ÷ ngày có phân công chính thức (gắn WBS) ở các ngày làm việc. % giờ = giờ thực tế trên dự án đúng kế hoạch ÷ (8 giờ × ngày kế hoạch). Phân công dự kiến và ngày nghỉ không có người đi làm không bị tính.</p>` +
      `<table class="act-tbl"><caption>Đánh giá theo giám sát (hiệu quả bám kế hoạch)</caption>${head('Giám sát')}<tbody>${res.bySupervisor.map(r => row(r, r.label)).join('') || '<tr><td colspan="7">Chưa có dữ liệu đối chiếu.</td></tr>'}</tbody></table>` +
      `<table class="act-tbl"><caption>Theo dự án</caption>${head('Dự án')}<tbody>${res.byProject.map(r => row(r, r.label)).join('') || '<tr><td colspan="7">Chưa có dữ liệu đối chiếu.</td></tr>'}</tbody></table>` +
      `<table class="act-tbl"><caption>Theo fitter</caption>${head('Fitter')}<tbody>${fitRows.map(r => row(r, r.name)).join('') || '<tr><td colspan="7">Chưa có fitter liên kết mã NV.</td></tr>'}</tbody></table>`;
  }
  const actGo = (m) => { act.month = m; render(); };
  $('actPrev').addEventListener('click', () => actGo(shiftMonth(act.month, -1)));
  $('actNext').addEventListener('click', () => actGo(shiftMonth(act.month, 1)));
  $('actNow').addEventListener('click', () => actGo(today().slice(0, 7)));
  $('actMode').addEventListener('change', () => { ui.actMode = $('actMode').value; saveUI(); render(); });
  $('actLoad').addEventListener('click', async () => {
    const b = $('actLoad'); b.disabled = true; b.textContent = 'Đang tải…';
    await loadActualRows(true);
    b.disabled = false; b.textContent = '⟳ Tải bảng công mới nhất';
    toast(`Đã đọc ${act.rows.length.toLocaleString('vi-VN')} dòng bảng công.`);
    render();
  });

  // ---------- hộp thoại dự án ----------
  let pjId = null;
  function renderPjBl(p) {
    const l = (p && p.bl) || [];
    $('pjBlList').innerHTML = l.length ? l.map((b, i) => `<div class="blv"><b>${esc(b.name)}</b> · chốt ${dmy(b.at)}${b.by ? ' · ' + esc(b.by) : ''}${b.note ? ' — ' + esc(b.note) : ''}
      <span class="sub">${['teamStart', 'handover'].filter(k => b.ms && b.ms[k]).map(k => `${P.MILESTONES.find(m => m.key === k).short} ${dm(b.ms[k])}`).join(' · ')}${b.al ? ` · ${b.al.days} ngày công` : ''}</span>
      <button type="button" class="lnk" data-blx="${i}" aria-label="${esc('Xoá baseline ' + b.name)}">Xoá</button></div>`).join('')
      : '<p class="hint">Chưa chốt. Khi kế hoạch của dự án đã được duyệt, bấm <b>Lưu &amp; chốt baseline</b> — sau này mục Sai lệch sẽ so với bản đã chốt.</p>';
  }
  let pjThenBl = false;
  $('pjBlNew').addEventListener('click', () => { pjThenBl = true; $('formProject').requestSubmit(); });
  $('pjBlList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-blx]'); if (!b) return;
    const p = data.projects.find(x => x.id === pjId); if (!p) return;
    const x = p.bl[+b.dataset.blx]; if (!x || !confirm(`Xoá baseline ${x.name} của dự án này? (Kế hoạch hiện tại không đổi.)`)) return;
    commit(null, () => { p.bl.splice(+b.dataset.blx, 1); });
    renderPjBl(data.projects.find(q => q.id === pjId));
  });
  const pjModeUI = () => { $('pjSubconWrap').hidden = $('pj_mode').value === 'in'; };
  $('pj_mode').addEventListener('change', pjModeUI);
  const PJ_TEXT = ['name', 'address', 'wbs', 'liftType', 'travel', 'transport', 'teamPlan', 'supervisor', 'note'];
  function openProject(id) {
    pjId = id;
    const p = data.projects.find(x => x.id === id) || P.newProject();
    $('pjTitle').textContent = id ? 'Dự án' : 'Thêm dự án';
    PJ_TEXT.forEach(k => { $('pj_' + k).value = p[k] || ''; });
    $('pj_liftCount').value = p.liftCount === '' || p.liftCount == null ? '' : p.liftCount;
    $('pj_stops').value = p.stops === '' || p.stops == null ? '' : p.stops;
    $('pj_load').value = p.load === '' || p.load == null ? '' : p.load;
    $('pj_province').value = p.province === true ? '1' : p.province === false ? '0' : '';
    $('pj_color').value = safeColor(p.color || '#66ccff');
    $('pj_done').checked = !!p.done;
    $('pj_mode').value = p.mode || ''; $('pj_subcon').value = p.subcon || ''; pjModeUI();
    $('pjMilestones').innerHTML = P.MILESTONES.map(m => {
      const v = p[m.key] || P.emptyMs();
      return `<div class="msr" data-k="${m.key}"><span class="msl">${m.label}</span>
        <input type="date" class="msd" value="${esc(v.date)}" aria-label="${esc(m.label + ' — ngày')}">
        <label class="chk"><input type="checkbox" class="msx"${v.done ? ' checked' : ''}> Đã xong</label>
        <input type="text" class="msn" value="${esc(v.note)}" placeholder="Ghi chú (vd. theo lịch hàng về)" aria-label="${esc(m.label + ' — ghi chú')}">
        <select class="msr-r" data-old="${esc(v.date)}" hidden aria-label="${esc('Lý do dời ' + m.label)}"><option value="">— lý do dời mốc —</option>${IN.REASONS.map(r => `<option value="${r.k}">${esc(r.label)}</option>`).join('')}</select>
        ${v.check ? `<span class="msc">⚠ Excel hiển thị khác ngày đang lưu — có thể là ${P.fmtVN(v.check)}. <button type="button" data-use="${esc(v.check)}">Dùng ${P.fmtVN(v.check)}</button> · <button type="button" data-keep="1">Giữ ${P.fmtVN(v.date)}</button></span>` : ''}</div>`;
    }).join('');
    renderPjProg(p);
    const runs = id ? projectRuns(id) : [];
    $('pjAllocated').textContent = runs.length ? 'Đã phân công: ' + runs.map(r => `${r.f.name} ${dm(r.from)}–${dm(r.to)}${r.t ? ' (dự kiến)' : ''}`).join(', ') : 'Chưa phân công fitter (phân công ở tab Điều phối nhân sự).';
    $('pjDelete').hidden = !id;
    $('pjBlWrap').hidden = !id; renderPjBl(p);
    $('pjMergeWrap').hidden = !id;
    $('pjMergeTo').innerHTML = '<option value="">— chọn dự án —</option>' + data.projects.filter(x => x.id !== id).sort((a, b) => a.name.localeCompare(b.name, 'vi')).map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('');
    const sups = [...new Set(data.projects.map(x => x.supervisor).filter(Boolean))];
    $('supList').innerHTML = sups.map(s => `<option value="${esc(s)}">`).join('');
    $('pjShared').value = ''; sharedHint(p.wbs); pjAssist();
    $('dlgProject').showModal();
    $('pj_name').focus();
  }
  const sharedByWbs = (w) => SHARED.find(x => P.plain(x.wbs) === P.plain(w));
  function sharedHint(w) {
    const x = w ? sharedByWbs(w) : null;
    $('pjSharedHint').textContent = !w ? (SHARED.length ? 'Liên kết với dự án trong dữ liệu chung để điền sẵn tên, WBS, loại thang.' : '')
      : x ? `Đã liên kết: ${x.wbs} — ${x.projectName}${x.customer ? ' · ' + x.customer : ''}${grpText({ wbs: x.wbs }) ? ' · ' + grpText({ wbs: x.wbs }) : ''}` : (SHARED.length ? `WBS ${w} không có trong danh sách dự án chung.` : '');
  }
  $('pjShared').addEventListener('change', () => {
    const v = $('pjShared').value, head = v.split(' — ')[0].trim();
    const gr = PG && /^PN /.test(head) ? PG.byNumber(SHARED, head.slice(3)) : [];
    const x = gr.length ? gr[0] : sharedByWbs(head);
    if (!x) return;
    $('pj_wbs').value = x.wbs;
    const rows = grpRows(x), gname = rows.length > 1 ? PG.name(rows) : x.projectName;   // tên dự án = tên chung của các thang cùng Project Number
    if (!$('pj_name').value.trim() || (data.projects.find(p => p.id === pjId) || {}).task) $('pj_name').value = gname;
    if (rows.length > 1 && !$('pj_liftCount').value.trim()) $('pj_liftCount').value = rows.length;
    if (!$('pj_liftType').value.trim() && x.productLine) $('pj_liftType').value = x.productLine;
    if (!$('pj_supervisor').value.trim() && x.supervisor) $('pj_supervisor').value = x.supervisor;
    fillDialog(x, false);
    sharedHint(x.wbs); pjAssist();
  });
  $('pj_wbs').addEventListener('input', () => sharedHint($('pj_wbs').value.trim()));

  // ---------- tự điền thông số thang từ dữ liệu dự án chung (Thống kê giờ công) ----------
  // Cột thông số của dự án chung đặt tên theo file Yan_COM nên nhận theo TỪ KHOÁ, không theo tên cố định.
  const specNum = (v) => { const m = String(v == null ? '' : v).replace(/,/g, '.').match(/\d+(\.\d+)?/); return m ? Number(m[0]) : ''; };
  function specsOf(x) {
    const out = {}, sp = x.specs || {};
    Object.keys(sp).forEach(k => {
      const key = P.plain(k), v = sp[k];
      if (v === '' || v == null) return;
      if (out.stops === undefined && /(^| )(stops?|landings?|floors?|so diem dung|diem dung|so tang)( |$)/.test(key)) { const n = specNum(v); if (n !== '') out.stops = n; }
      else if (out.load === undefined && /(^| )(load|capacity|tai trong|rated load|kg)( |$)/.test(key)) { const n = specNum(v); if (n !== '') out.load = n; }
      else if (out.travel === undefined && /(^| )(travel|rise|hanh trinh|lift height|travel height)( |$)/.test(key)) out.travel = String(v).trim();
      else if (out.liftCount === undefined && /(^| )(qty|quantity|so luong|units?|no of lifts?|lifts?)( |$)/.test(key)) { const n = specNum(v); if (n !== '' && n > 0 && n < 100) out.liftCount = n; }
    });
    if (x.productLine) out.liftType = x.productLine;
    if (x.supervisor) out.supervisor = x.supervisor;
    return out;
  }
  const isEmptyVal = (v) => v === '' || v == null;
  // điền vào các trường CÒN TRỐNG của dự án p; trả về danh sách trường đã điền
  function fillProject(p, x, overwrite) {
    const sp = specsOf(x), done = [];
    ['liftType', 'stops', 'load', 'travel', 'liftCount', 'supervisor'].forEach(k => {
      if (sp[k] !== undefined && (overwrite || isEmptyVal(p[k]))) { if (p[k] !== sp[k]) { p[k] = sp[k]; done.push(k); } }
    });
    return done;
  }
  const FIELD_VN = { liftType: 'loại thang', stops: 'số điểm dừng', load: 'tải trọng', travel: 'hành trình', liftCount: 'số lượng', supervisor: 'giám sát' };
  function autofillAll(announce) {
    const todo = plans().map(p => ({ p, x: p.wbs ? sharedByWbs(p.wbs) : null })).filter(o => o.x && Object.keys(specsOf(o.x)).some(k => isEmptyVal(o.p[k]) && specsOf(o.x)[k] !== undefined));
    if (!todo.length) { if (announce) toast('Mọi dự án đã liên kết WBS đều đủ thông số thang.'); return 0; }
    commit(`Đã tự điền thông số thang cho ${todo.length} dự án từ dữ liệu dự án chung.`, () => { todo.forEach(o => fillProject(o.p, o.x, false)); });
    return todo.length;
  }
  $('miAutofill').addEventListener('click', () => { closeMenu(); autofillAll(true); });
  // gợi ý WBS cho dự án chưa liên kết: khớp tên (bỏ dấu) với dự án chung, chỉ khi duy nhất
  function suggestShared(name) {
    const n = P.plain(name); if (n.length < 4) return null;
    const hits = SHARED.filter(x => { const m = P.plain(x.projectName); return m && (m === n || m.includes(n) || (m.length >= 6 && n.includes(m))); });
    return hits.length === 1 ? hits[0] : null;
  }
  function pjAssist() {
    const w = $('pj_wbs').value.trim(), x = w ? sharedByWbs(w) : null;
    const can = x && Object.keys(specsOf(x)).length > 0;
    $('pjFill').hidden = !can;
    if (can) $('pjFill').textContent = '↻ Điền thông số thang từ dự án chung (' + [specsOf(x).liftType, specsOf(x).stops ? specsOf(x).stops + ' điểm dừng' : '', specsOf(x).load ? specsOf(x).load + 'kg' : ''].filter(Boolean).join(' · ') + ')';
    const sg = !w ? suggestShared($('pj_name').value) : null;
    $('pjSuggest').hidden = !sg;
    if (sg) { $('pjSuggest').textContent = `💡 Có phải dự án ${sg.wbs} — ${sg.projectName}? Bấm để liên kết`; $('pjSuggest').dataset.w = sg.wbs; }
  }
  function fillDialog(x, overwrite) {
    const sp = specsOf(x), set = (id, k) => { if (sp[k] !== undefined && (overwrite || !$(id).value.trim())) $(id).value = sp[k]; };
    set('pj_liftType', 'liftType'); set('pj_stops', 'stops'); set('pj_load', 'load'); set('pj_travel', 'travel'); set('pj_liftCount', 'liftCount'); set('pj_supervisor', 'supervisor');
  }
  $('pjFill').addEventListener('click', () => { const x = sharedByWbs($('pj_wbs').value.trim()); if (x) { fillDialog(x, true); toast('Đã điền thông số thang từ dự án chung (kiểm tra rồi bấm Lưu).'); } });
  $('pjSuggest').addEventListener('click', () => { const x = sharedByWbs($('pjSuggest').dataset.w); if (!x) return; $('pj_wbs').value = x.wbs; fillDialog(x, false); sharedHint(x.wbs); pjAssist(); });
  ['pj_wbs', 'pj_name'].forEach(id => $(id).addEventListener('input', pjAssist));

  $('pjMilestones').addEventListener('click', (e) => {
    const use = e.target.closest('[data-use]'), keep = e.target.closest('[data-keep]');
    if (!use && !keep) return;
    const row = e.target.closest('.msr');
    if (use) row.querySelector('.msd').value = use.dataset.use;
    row.dataset.checked = '1';
    e.target.closest('.msc').remove();
  });
  // đổi ngày một mốc đã có → hiện ô chọn lý do dời mốc
  $('pjMilestones').addEventListener('input', (e) => {
    if (!e.target.matches('.msd')) return;
    const r = e.target.closest('.msr'), sel = r.querySelector('.msr-r'), old = sel.dataset.old;
    sel.hidden = !(old && e.target.value && e.target.value !== old);
  });
  function renderPjProg(p) {
    const g = p.prog || {}, pre = p.pre || {};
    $('pjProg').innerHTML = `<div class="prog-h"><b>% hoàn thành theo công đoạn</b> <span class="hint" id="pjProgPct">${IN.progressPct(p) == null ? 'chưa cập nhật' : 'tổng ' + IN.progressPct(p) + '%'}</span></div>
      <div class="prog-grid">${IN.STAGES.map(st => `<label class="fld">${esc(st.label)} <small class="hint">(${st.w}%)</small><input type="number" min="0" max="100" step="5" inputmode="numeric" data-st="${st.k}" value="${g[st.k] == null || g[st.k] === '' ? '' : esc(g[st.k])}" placeholder="0–100"></label>`).join('')}</div>`;
    $('pjPre').innerHTML = `<div class="prog-h"><b>Điều kiện cần trước khi lắp</b> <span class="hint">(dùng cho kế hoạch 3 tuần)</span></div><div class="pre-row">${IN.PREREQ.map(q => {
      const auto = q.ms && p[q.ms] && p[q.ms].done;
      return `<label class="chk"><input type="checkbox" data-pre="${q.k}"${pre[q.k] || auto ? ' checked' : ''}${auto ? ' disabled title="Mốc đã xác nhận xong"' : ''}> ${esc(q.label)}</label>`;
    }).join('')}</div>`;
    const lg = (p.log || []).slice(-6).reverse();
    $('pjLog').innerHTML = lg.length ? `<div class="prog-h"><b>Lịch sử dời mốc</b></div><ul class="pj-log">${lg.map(x => {
      const m = P.MILESTONES.find(y => y.key === x.k);
      return `<li>${esc(P.fmtVN(String(x.at || '').slice(0, 10)))} · <b>${esc(m ? m.short : x.k)}</b> ${esc(P.fmtVN(x.from))} → ${esc(P.fmtVN(x.to))} · ${esc(IN.reasonLabel(x.r))}${x.by ? ' · ' + esc(x.by) : ''}</li>`;
    }).join('')}</ul>` : '';
  }
  $('pjProg').addEventListener('input', () => {
    const g = {}; $('pjProg').querySelectorAll('[data-st]').forEach(i => { if (i.value !== '') g[i.dataset.st] = Math.max(0, Math.min(100, Number(i.value) || 0)); });
    const v = IN.progressPct({ prog: g }); $('pjProgPct').textContent = v == null ? 'chưa cập nhật' : 'tổng ' + v + '%';
  });
  const byName = () => { const w = who(); return w && w.name ? w.name : (w && w.admin ? 'Quản trị viên' : ''); };
  $('pjCancel').addEventListener('click', () => $('dlgProject').close());
  $('formProject').addEventListener('submit', (e) => {
    e.preventDefault();
    const thenBl = pjThenBl; pjThenBl = false;
    const name = $('pj_name').value.trim(); if (!name) { $('pj_name').focus(); return; }
    commit(pjId ? `Đã lưu dự án ${name}.` : `Đã thêm dự án ${name}.`, () => {
      let p = data.projects.find(x => x.id === pjId);
      if (!p) { p = P.newProject(); data.projects.push(p); }
      PJ_TEXT.forEach(k => { p[k] = $('pj_' + k).value.trim(); });
      const num = (v) => (v === '' ? '' : Number(v));
      p.liftCount = num($('pj_liftCount').value); p.stops = num($('pj_stops').value);
      const ld = $('pj_load').value.trim(); p.load = /^\d+([.,]\d+)?$/.test(ld) ? Number(ld.replace(',', '.')) : ld;
      p.province = $('pj_province').value === '' ? null : $('pj_province').value === '1';
      p.color = $('pj_color').value; p.done = $('pj_done').checked;
      p.mode = $('pj_mode').value; p.subcon = p.mode === 'in' ? '' : $('pj_subcon').value.replace(/\s+/g, ' ').trim();
      if (p.subcon) addSubcon(p.subcon);
      const g = {}; $('pjProg').querySelectorAll('[data-st]').forEach(i => { if (i.value !== '') g[i.dataset.st] = Math.max(0, Math.min(100, Number(i.value) || 0)); });
      p.prog = g;
      const pre = {}; $('pjPre').querySelectorAll('[data-pre]').forEach(i => { if (i.checked && !i.disabled) pre[i.dataset.pre] = true; });
      p.pre = pre;
      const nowIso = new Date().toISOString();
      document.querySelectorAll('#pjMilestones .msr').forEach(r => {
        const old = p[r.dataset.k] || {};
        const v = { date: r.querySelector('.msd').value, done: r.querySelector('.msx').checked, note: r.querySelector('.msn').value.trim() };
        if (pjId && old.date && v.date && v.date !== old.date) {   // dời mốc → ghi lịch sử + lý do
          p.log = p.log || [];
          p.log.push({ at: nowIso, by: byName(), k: r.dataset.k, from: old.date, to: v.date, r: r.querySelector('.msr-r').value || 'other' });
          if (p.log.length > 200) p.log = p.log.slice(-200);
        }
        if (old.check && !r.dataset.checked && v.date === old.date) v.check = old.check; // chưa xử lý cảnh báo → giữ
        p[r.dataset.k] = v;
      });
      if (p.fromGrid && (p.address || p.liftType || P.MILESTONES.some(m => p[m.key].date))) delete p.fromGrid;
    });
    $('dlgProject').close();
    if (thenBl && pjId) { const bp = data.projects.find(x => x.id === pjId); if (bp) openBaseline({ one: bp }); }
  });
  $('pjDelete').addEventListener('click', () => {
    const p = data.projects.find(x => x.id === pjId); if (!p) return;
    const n = Object.values(data.alloc).reduce((s, m) => s + Object.values(m).filter(v => v.p === p.id).length, 0);
    if (!confirm(`Xóa dự án “${p.name}”${n ? ` và ${n} ngày phân công` : ''}?`)) return;
    commit(`Đã xóa dự án ${p.name}.`, () => {
      data.projects = data.projects.filter(x => x.id !== p.id);
      Object.values(data.alloc).forEach(m => Object.keys(m).forEach(d => { if (m[d].p === p.id) delete m[d]; }));
    });
    $('dlgProject').close();
  });
  $('pjMerge').addEventListener('click', () => {
    const src = data.projects.find(x => x.id === pjId), dst = data.projects.find(x => x.id === $('pjMergeTo').value);
    if (!src || !dst) { $('pjMergeTo').focus(); return; }
    if (!confirm(`Gộp “${src.name}” vào “${dst.name}”? Toàn bộ phân công chuyển sang “${dst.name}”, dự án “${src.name}” bị xóa.`)) return;
    commit(`Đã gộp ${src.name} vào ${dst.name}.`, () => {
      Object.values(data.alloc).forEach(m => Object.values(m).forEach(v => { if (v.p === src.id) v.p = dst.id; }));
      dst.aliases = [...new Set([...(dst.aliases || []), src.name, ...(src.aliases || [])])];
      P.MILESTONES.forEach(m => { const a = dst[m.key], b = src[m.key]; if (!a.date && !a.done && !a.note && (b.date || b.done || b.note)) dst[m.key] = b; });
      ['address', 'liftType', 'travel', 'transport', 'teamPlan', 'supervisor', 'note', 'wbs'].forEach(k => { if (!dst[k] && src[k]) dst[k] = src[k]; });
      data.projects = data.projects.filter(x => x.id !== src.id);
    });
    $('dlgProject').close();
  });

  // ================= BASELINE & SAI LỆCH =================
  // Baseline chốt RIÊNG cho từng dự án (p.bl = [BL0, BL1…]); so sánh với bản mới nhất hoặc bản đầu tiên
  ui.blWhich = ui.blWhich === 'first' ? 'first' : 'last';
  const dmy = (iso) => (iso ? P.fmtVN(String(iso).slice(0, 10)) : '');
  let planShown = [];                 // các dự án đang hiện ở tab Lịch trình (sau khi lọc) — phạm vi cho nút "Chốt baseline…"
  function renderBlBar() {
    $('blWhich').value = ui.blWhich;
    const has = planShown.filter(p => (p.bl || []).length).length;
    $('blInfo').textContent = planShown.length ? `${has}/${planShown.length} dự án đang hiện đã có baseline.` : '';
    $('blNew').disabled = !planShown.length;
  }
  $('blWhich').addEventListener('change', () => { ui.blWhich = $('blWhich').value; saveUI(); render(); });
  let blCtx = null;                   // { one: project } | { list: [projects] }
  function openBaseline(ctx) {
    blCtx = ctx; $('blNote').value = '';
    const one = ctx.one;
    $('blScopeWrap').hidden = !!one; $('blOne').hidden = !one;
    if (one) {
      $('blTitle').textContent = 'Chốt baseline dự án';
      $('blOne').innerHTML = `Dự án <b>${esc(one.name)}</b> — sẽ lưu bản <b>BL${(one.bl || []).length}</b>${(one.bl || []).length ? ` (đã có ${one.bl.length} bản trước, vẫn giữ)` : ''}.`;
      const ms = P.MILESTONES.filter(m => one[m.key].date).length;
      $('blCount').textContent = ms ? `${ms} mốc có ngày sẽ được lưu.` : '⚠ Dự án chưa có mốc nào có ngày — nên nhập ngày các mốc trước khi chốt.';
    } else {
      const l = ctx.list, fresh = l.filter(p => !(p.bl || []).length);
      $('blTitle').textContent = 'Chốt baseline cho nhiều dự án';
      $('blScopeNew').innerHTML = `<b>Chỉ ${fresh.length} dự án chưa có baseline</b> (trong ${l.length} dự án đang hiện)`;
      $('blScopeAll').innerHTML = `<b>Tất cả ${l.length} dự án đang hiện</b> — dự án đã có baseline sẽ thêm bản mới (BL1, BL2…)`;
      document.querySelector('input[name=blScope][value=new]').disabled = !fresh.length;
      document.querySelector(`input[name=blScope][value=${fresh.length ? 'new' : 'all'}]`).checked = true;
      $('blCount').textContent = 'Muốn chốt cho một dự án: bấm 📌 ở dòng dự án đó trong bảng Sai lệch, hoặc mở dự án.';
    }
    $('dlgBaseline').showModal(); $('blNote').focus();
  }
  $('blNew').addEventListener('click', () => { if (planShown.length) openBaseline({ list: planShown.slice() }); });
  $('blCancel').addEventListener('click', () => $('dlgBaseline').close());
  $('formBaseline').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!blCtx) return;
    const s = typeof Session !== 'undefined' ? Session.current() : null, by = s && s.name ? s.name : '', note = $('blNote').value.trim();
    const scope = (document.querySelector('input[name=blScope]:checked') || {}).value;
    const ids = blCtx.one ? [blCtx.one.id] : blCtx.list.filter(p => scope === 'all' || !(p.bl || []).length).map(p => p.id);
    if (!ids.length) { $('dlgBaseline').close(); return; }
    const at = new Date().toISOString();
    commit(ids.length === 1 ? `Đã chốt baseline cho ${byId()[ids[0]].name}.` : `Đã chốt baseline cho ${ids.length} dự án.`, () => {
      ids.forEach(id => { const p = data.projects.find(x => x.id === id); if (p) { p.bl = p.bl || []; p.bl.push(P.snapshotProject(data, p, { by, note, at })); } });
    });
    $('dlgBaseline').close();
  });

  const TESTER_RE = /(^| )t c( |$)|test|commission/;        // T&C Technician, Testing & Commissioning…
  const testerIds = () => EE.filter(e => TESTER_RE.test(P.plain(e.position))).map(e => e.empId);
  const hrs = (v) => (v ? Math.round(v).toLocaleString('vi-VN') : '0');
  const diffChip = (d) => d == null ? '' : d === 0 ? '<span class="dv ok">đúng</span>' : `<span class="dv ${d > 0 ? 'late' : 'early'}">${d > 0 ? '+' : '−'}${Math.abs(d)} ngày</span>`;
  async function renderVar(list) {
    const box = $('planVar');
    if (act.rows === null) { box.innerHTML = '<p class="pp-empty">Đang đọc bảng công trên máy…</p>'; await loadActualRows(false); if (ui.planView !== 'var' || ui.tab !== 'plan') return; }
    const t = today();
    const ids = new Set(list.map(p => p.id));
    const rows = P.variance(data, ui.blWhich).filter(r => ids.has(r.p.id));
    const anyBl = rows.some(r => r.inBase);
    const actual = A.projectActuals(act.rows, testerIds());
    // ngày công kế hoạch của fitter inhouse (phân công chính thức) theo dự án
    const inDays = {}; inhouse().forEach(f => Object.values(data.alloc[f.id] || {}).forEach(v => { if (!v.t) inDays[v.p] = (inDays[v.p] || 0) + 1; }));
    rows.forEach(r => {
      const p = r.p, sh = p.wbs ? sharedByWbs(p.wbs) : null;
      r.act = p.wbs ? actual[A.norm(p.wbs)] || null : null;
      r.target = sh && Number(sh.targetHour) > 0 ? Number(sh.targetHour) : 0;
      r.planH = (inDays[p.id] || 0) * 8;
      r.used = r.target && r.act ? Math.round(r.act.hours / r.target * 100) : null;
    });
    rows.sort((a, b) => ((b.slip == null ? -1e9 : b.slip) - (a.slip == null ? -1e9 : a.slip)) || a.p.name.localeCompare(b.p.name, 'vi'));
    const late = rows.filter(r => r.slip > 0), okN = rows.filter(r => r.slip != null && r.slip <= 0).length, noBase = rows.filter(r => !r.inBase).length;
    const over = rows.filter(r => r.used != null && r.used >= 100).length, near = rows.filter(r => r.used != null && r.used >= 75 && r.used < 100).length;
    const avg = late.length ? Math.round(late.reduce((s, r) => s + r.slip, 0) / late.length) : 0;
    let h = '<div class="pp-today">' + (anyBl
      ? `<span class="chip ${late.length ? 'warn' : ''}">Trễ so với baseline: <b>${late.length}</b> dự án${late.length ? ` (trung bình +${avg} ngày)` : ''}</span><span class="chip">Đúng / sớm: <b>${okN}</b></span>` +
        (noBase ? `<span class="chip warn" title="Bấm 📌 ở dòng dự án, hoặc “Chốt baseline…” để chốt cho các dự án chưa có">Chưa chốt baseline: <b>${noBase}</b> dự án</span>` : '')
      : '<span class="chip warn">Chưa dự án nào chốt baseline — bấm 📌 ở từng dòng, hoặc “📌 Chốt baseline…” để chốt cho nhiều dự án. Bảng dưới vẫn hiện thực tế theo chấm công và giờ công.</span>') +
      (over ? `<span class="chip warn">Vượt định mức giờ: <b>${over}</b> dự án</span>` : '') + (near ? `<span class="chip">Đã dùng ≥ 75% định mức: <b>${near}</b></span>` : '') + '</div>';
    if (!rows.length) { box.innerHTML = h + '<p class="pp-empty">Không có dự án phù hợp.</p>'; return; }
    const KEYS = ['arrival', 'teamStart', 'mechDone', 'testReady', 'sais', 'inspect', 'handover'];
    const msTd = (r, k) => {
      const m = r.ms[k];
      if (!m.cur && !m.base) return '<td class="vc">—</td>';
      const lateNow = m.cur && !m.done && m.cur < t;
      return `<td class="vc"><div class="${m.done ? 'vdone' : lateNow ? 'vlate' : ''}">${m.done ? '✓ ' : ''}${m.cur ? P.fmtVN(m.cur) : '<span class="sub">chưa có ngày</span>'}</div>` +
        (m.base ? `<div class="sub">BL ${dm(m.base)} ${diffChip(m.diff)}</div>` : '') + '</td>';
    };
    const rng = (o) => (o && o.first ? `${dm(o.first)} – ${dm(o.last)}` : '');
    h += `<div class="gt-scroll"><table class="pl var"><thead><tr><th>Dự án</th>${KEYS.map(k => `<th>${P.MILESTONES.find(m => m.key === k).short}</th>`).join('')}<th>Phân công<br><small>ngày công</small></th><th>Thực tế<br><small>theo chấm công</small></th><th>Giờ công<br><small>định mức · kế hoạch · thực tế</small></th></tr></thead><tbody>`;
    rows.forEach(r => {
      const p = r.p, a = r.act, sub = p.mode === 'sub';
      const al = r.al.cur ? `<div><b>${r.al.cur.days}</b> <span class="sub">${dm(r.al.cur.from)}–${dm(r.al.cur.to)}</span></div>` : '<div class="sub">chưa phân công</div>';
      const alB = r.al.base ? `<div class="sub">BL ${r.al.base.days} ${r.al.cur ? diffChipN(r.al.cur.days - r.al.base.days) : ''}</div>` : '';
      const actTd = !p.wbs ? '<span class="sub">chưa có WBS</span>' : !a ? `<span class="sub">${sub ? 'chưa có chấm công tester' : 'chưa có chấm công'}</span>`
        : (a.inst.hours ? `<div>Lắp: ${rng(a.inst)}</div>` : (sub ? '<div class="sub">Subcon — không chấm công lắp đặt</div>' : '')) + (a.test.hours ? `<div>Test: ${rng(a.test)}</div>` : '') + `<div class="sub">${a.people} người</div>`;
      const uc = r.used == null ? '' : r.used >= 100 ? 'r' : r.used >= 90 ? 'a' : r.used >= 75 ? 'a' : 'g';
      const hTd = `<div>${r.target ? `ĐM <b>${hrs(r.target)}</b>` : '<span class="sub">chưa có định mức</span>'}${sub ? '' : ` · KH ${hrs(r.planH)}`}</div>` +
        `<div>TT <b>${hrs(a ? a.hours : 0)}</b>h${a && a.test.hours ? ` <span class="sub">(tester ${hrs(a.test.hours)}h)</span>` : ''}${r.used != null ? ` <b class="pct ${uc}">${r.used}%</b>` : ''}</div>`;
      h += `<tr class="row" data-p="${esc(p.id)}" tabindex="0"><td><div class="pn"><i class="sw" style="background:${safeColor(p.color)}"></i>${esc(p.name)}</div><div class="sub">${modeBadge(p)}${p.wbs ? esc(p.wbs) : ''}${p.supervisor ? ' · GS: ' + esc(p.supervisor) : ''}</div>` +
        `<div class="sub blrow">${r.bl ? `<b>${esc(r.bl.name)}</b> · chốt ${dmy(r.bl.at)}${r.bl.by ? ' · ' + esc(r.bl.by) : ''}${(p.bl || []).length > 1 ? ` · ${p.bl.length} bản` : ''}` : '<span class="vlate">Chưa chốt baseline</span>'} <button type="button" class="lnk" data-bl="${esc(p.id)}" title="${r.bl ? 'Chốt lại: thêm bản baseline mới cho dự án này' : 'Chốt baseline cho dự án này'}">📌 ${r.bl ? 'Chốt lại' : 'Chốt'}</button></div>` +
        `${r.slip != null ? `<div class="sub">So với ${esc(r.bl.name)} (${P.MILESTONES.find(m => m.key === r.slipKey).short}): ${diffChip(r.slip)}</div>` : ''}</td>` +
        KEYS.map(k => msTd(r, k)).join('') + `<td class="vc">${al}${alB}</td><td class="vc">${actTd}</td><td class="vc">${hTd}</td></tr>`;
    });
    h += '</tbody></table></div><p class="pp-hint">BL = ngày trong baseline của dự án (chốt riêng từng dự án) · <span class="dv late">+n ngày</span> trễ hơn baseline · <span class="dv early">−n ngày</span> sớm hơn · ✓ mốc đã xác nhận xong · ĐM = Target hour của dự án (dữ liệu dự án chung) · KH = ngày công fitter inhouse đã phân công × 8 · TT = giờ đã chấm công theo WBS. Dự án <b>Subcon</b> chỉ có giờ của tester.</p>';
    box.innerHTML = h;
  }
  const diffChipN = (d) => d === 0 ? '' : `<span class="dv ${d > 0 ? 'late' : 'early'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</span>`;

  // ================= CÔNG TY SUBCON =================
  function addSubcon(name) {   // gọi bên trong commit()
    const n = String(name || '').replace(/\s+/g, ' ').trim(); if (!n) return false;
    if ((data.subcons || []).some(x => P.plain(x.name) === P.plain(n))) return false;
    data.subcons.push({ id: P.uid('s'), name: n }); return true;
  }
  function fillSubconList() {
    const el = $('subconList'); if (!el) return;
    el.innerHTML = (data.subcons || []).slice().sort((a, b) => a.name.localeCompare(b.name, 'vi')).map(x => `<option value="${esc(x.name)}">`).join('');
  }
  function renderSubcons() {
    const use = (n) => data.projects.filter(p => P.plain(p.subcon) === P.plain(n)).length + subTeams().filter(f => P.plain(f.company) === P.plain(n)).length;
    const l = (data.subcons || []).slice().sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    $('scList').innerHTML = l.length ? l.map(x => { const u = use(x.name); return `<div class="ee-row"><span>${esc(x.name)}</span><span class="sub">${u ? `đang dùng ở ${u} dự án / đội` : 'chưa dùng'}</span><button type="button" class="lnk" data-del="${esc(x.id)}" aria-label="${esc('Xoá ' + x.name)}">Xoá</button></div>`; }).join('')
      : '<p class="hint" style="padding:10px">Chưa có công ty nào — gõ tên để thêm, hoặc lấy từ file HR.</p>';
  }
  $('miSubcons').addEventListener('click', () => { closeMenu(); $('scNew').value = ''; $('scMsg').textContent = ''; renderSubcons(); $('dlgSubcons').showModal(); $('scNew').focus(); });
  $('scClose').addEventListener('click', () => $('dlgSubcons').close());
  const scAddNow = () => {
    const n = $('scNew').value.trim(); if (!n) return;
    let ok = false; commit(null, () => { ok = addSubcon(n); });
    $('scMsg').textContent = ok ? `Đã thêm ${n}.` : `${n} đã có trong danh sách.`; $('scNew').value = ''; renderSubcons(); $('scNew').focus();
  };
  $('scAdd').addEventListener('click', scAddNow);
  $('scNew').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); scAddNow(); } });
  $('scList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-del]'); if (!b) return;
    const x = data.subcons.find(z => z.id === b.dataset.del); if (!x) return;
    commit(null, () => { data.subcons = data.subcons.filter(z => z.id !== x.id); });
    $('scMsg').textContent = `Đã xoá ${x.name} khỏi danh sách (dự án / đội đang ghi tên này không đổi).`; renderSubcons();
  });
  $('scFromHR').addEventListener('click', () => $('scFile').click());
  $('scFile').addEventListener('change', async (e) => {
    const file = e.target.files[0]; e.target.value = ''; if (!file) return;
    try {
      const wb = XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: 'array' });
      const sheets = wb.SheetNames.filter(n => /subcon|sub con|thau phu/i.test(n));
      const names = P.subconNames((sheets.length ? sheets : wb.SheetNames).flatMap(n => XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: '' })));
      if (!names.length) { $('scMsg').textContent = 'Không thấy chức danh dạng “Sub_<Tên công ty>_Fitter” trong file.'; return; }
      let added = 0; commit(null, () => { names.forEach(n => { if (addSubcon(n)) added++; }); });
      $('scMsg').textContent = `Đọc được ${names.length} công ty — thêm mới ${added}. Chỉ lấy tên công ty, không lấy danh sách người.`;
      renderSubcons();
    } catch (err) { $('scMsg').textContent = 'Không đọc được file: ' + err.message; }
  });

  // ================= NHẬP / XUẤT EXCEL =================
  let pending = null;
  $('fileImport').addEventListener('change', async (e) => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    try {
      const wb = XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: 'array', cellStyles: true });
      pending = P.parseWorkbook(XLSX, wb);
    } catch (err) { toast('Không đọc được file: ' + err.message); return; }
    const s = pending.stats, w = pending.warnings;
    if (!s.fitters && !s.projects) { toast('File không có sheet “Nhân sự” / “Plan” theo mẫu.'); pending = null; return; }
    const has = data.fitters.length || data.projects.length;
    const nPlan = s.projects - s.fromGrid, hasPlan = nPlan > 0, hasGrid = s.fitters > 0;
    const rangeTxt = s.from ? `${dm(s.from)}–${dm(s.to)}` : '';
    $('imBody').innerHTML = `<p>File <b>${esc(file.name)}</b></p>
      <div class="im-stats">
        <div><b>${s.fitters}</b>fitter</div>
        <div><b>${s.cells}</b>ngày phân công${s.tentative ? ` (${s.tentative} dự kiến)` : ''}</div>
        <div><b>${nPlan}</b>dự án trong Plan</div>
        <div><b>${s.fromGrid}</b>tên chỉ có trong lưới nhân sự</div>
        ${s.from ? `<div><b>${rangeTxt}</b>khoảng ngày</div>` : ''}
      </div>
      <fieldset class="im-opt"><legend>Nhập phần nào</legend>
        <label class="chk"><input type="checkbox" id="imPlan" ${hasPlan ? 'checked' : 'disabled'}> <span><b>Dự án</b> — sheet Plan (${nPlan} dự án)${hasPlan ? '' : ' · không có trong file'}</span></label>
        <label class="chk"><input type="checkbox" id="imGrid" ${hasGrid ? 'checked' : 'disabled'}> <span><b>Nhân sự</b> — fitter + phân công (${s.fitters} fitter${rangeTxt ? ', ' + rangeTxt : ''})${hasGrid ? '' : ' · không có trong file'}</span></label>
      </fieldset>
      ${has ? `<fieldset class="im-opt"><legend>Cách nhập (đang có ${data.projects.length} dự án, ${data.fitters.length} fitter)</legend>
        <label class="rad"><input type="radio" name="imMode" value="merge" checked> <span><b>Bổ sung</b> — thêm dự án / fitter mới, chỉ điền ô còn trống; <i>không đổi</i> dữ liệu đã có</span></label>
        <label class="rad"><input type="radio" name="imMode" value="overwrite"> <span><b>Ghi đè dữ liệu trùng</b> — dự án trùng WBS / tên lấy thông tin theo file; lịch của fitter có trong file thay đúng như file${rangeTxt ? ` trong ${rangeTxt}` : ''}. Phần không có trong file giữ nguyên</span></label>
        <label class="rad"><input type="radio" name="imMode" value="replace"> <span><b>Thay toàn bộ</b> phần đã chọn bằng dữ liệu file</span></label>
      </fieldset>` : ''}
      <p class="im-preview" id="imPreview" aria-live="polite"></p>
      ${w.length ? `<details><summary><b>${w.length} điểm cần kiểm tra</b> (đã nhập, có thể sửa trong ứng dụng)</summary><ul class="im-warn">${w.map(x => `<li>${esc(x.msg)}</li>`).join('')}</ul></details>` : '<p class="sub">Không có cảnh báo.</p>'}
      <p class="sub">Ô màu xám trong sheet Nhân sự được hiểu là <b>dự kiến</b>. Dự án khớp theo <b>WBS</b>, rồi theo <b>tên</b>; fitter khớp theo mã NV / tên. Nhập xong vẫn bấm <b>Hoàn tác</b> được.</p>`;
    imPreview();
    $('dlgImport').showModal();
  });
  const imOpts = () => ({ plan: !!($('imPlan') && $('imPlan').checked), grid: !!($('imGrid') && $('imGrid').checked),
    mode: (document.querySelector('input[name=imMode]:checked') || { value: 'replace' }).value });
  function imPreview() {
    if (!pending) return;
    const o = imOpts(), el = $('imPreview');
    $('imApply').disabled = !o.plan && !o.grid;
    if (!o.plan && !o.grid) { el.textContent = 'Chọn ít nhất một phần để nhập.'; return; }
    const has = data.fitters.length || data.projects.length;
    if (!has) o.mode = 'replace';
    const x = P.applyImport(data, pending.data, o).summary, parts = [];
    if (x.all) parts.push(`thay toàn bộ bằng ${x.pAdd} dự án, ${x.fAdd} fitter, ${x.cells} ngày phân công`);
    else {
      if (o.plan) parts.push(`dự án: +${x.pAdd} mới, ${x.pUpd} cập nhật${x.pDel ? `, xoá ${x.pDel}` : ''}${x.pKept ? `, giữ ${x.pKept} (còn phân công)` : ''}`);
      if (o.grid) parts.push(`nhân sự: +${x.fAdd} fitter${x.fDel ? ` (thay ${x.fDel} cũ)` : ''}, ${x.cells} ngày phân công ghi vào${x.cellsDel ? `, ${x.cellsDel} ngày bỏ trống theo file` : ''}${x.cellsSkip ? `, ${x.cellsSkip} ngày giữ nguyên vì đã có phân công khác` : ''}${x.pGrid ? `; thêm ${x.pGrid} dự án có trong lưới mà chưa có trong danh sách` : ''}`);
    }
    el.innerHTML = '<b>Sẽ nhập:</b> ' + esc(parts.join(' · ')) + '.';
    pending.last = { o, x };
  }
  $('imBody').addEventListener('change', imPreview);
  $('imCancel').addEventListener('click', () => { pending = null; $('dlgImport').close(); });
  $('imApply').addEventListener('click', () => {
    if (!pending) return;
    const o = imOpts(); if (!o.plan && !o.grid) return;
    if (!(data.fitters.length || data.projects.length)) o.mode = 'replace';
    const s = pending.stats, imp = pending.data; pending = null;
    $('dlgImport').close();
    const r = P.applyImport(data, imp, o), x = r.summary;
    if (o.grid && s.from) viewStart = mondayOf(today() >= s.from && today() <= s.to ? today() : s.from);
    const msg = x.all ? `Đã nhập (thay toàn bộ): ${s.fitters} fitter, ${s.projects} dự án.`
      : `Đã nhập${o.plan ? ` dự án (+${x.pAdd} mới, ${x.pUpd} cập nhật${x.pDel ? `, xoá ${x.pDel}` : ''})` : ''}${o.plan && o.grid ? ' và' : ''}${o.grid ? ` nhân sự (+${x.fAdd} fitter, ${x.cells} ngày phân công${x.cellsSkip ? `, giữ ${x.cellsSkip} ngày đã có` : ''})` : ''}.`;
    commit(msg, () => { data = r.data; });
  });

  let excelLoading = null;
  const ensureExcelJS = () => {
    if (window.ExcelJS) return Promise.resolve();
    excelLoading = excelLoading || new Promise((res, rej) => {
      const sc = document.createElement('script'); sc.src = EXCELJS_URL; sc.onload = res;
      sc.onerror = () => { excelLoading = null; rej(new Error('không tải được thư viện Excel' + (navigator.onLine === false ? ' (đang ngoại tuyến)' : ''))); };
      document.head.appendChild(sc);
    });
    return excelLoading;
  };
  $('btnExport').addEventListener('click', async () => {
    closeMenu();
    const b = $('btnExport'); b.disabled = true;
    try {
      await ensureExcelJS();
      const wb = P.buildWorkbook(ExcelJS, data);
      const blob = new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `Quan_ly_lap_dat_NI_${today()}.xlsx`;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast('Đã xuất Excel (sheet Nhân sự + Plan).');
    } catch (err) { toast('Không xuất được Excel: ' + err.message); }
    finally { b.disabled = false; }
  });

  // ---------- dữ liệu mẫu (tên giả định) ----------
  function sample() {
    const d = P.emptyData(), t = mondayOf(today());
    const ps = [
      { name: 'Dự án mẫu A — Chung cư', address: 'Quận 1', liftCount: 2, liftType: 'ES5.0', travel: '30m', load: 1000, stops: 11, transport: 'Đi biển', supervisor: 'Giám sát 1',
        factory: { date: '', done: true, note: '' }, port: { date: '', done: true, note: '' }, arrival: { date: P.addDays(t, -10), done: true, note: '' },
        shaftReady: { date: P.addDays(t, -3), done: true, note: '' }, ownerStart: { date: P.addDays(t, 0), done: false, note: '' }, teamStart: { date: P.addDays(t, 0), done: false, note: '' }, teamPlan: '2 fitter' },
      { name: 'Dự án mẫu B — Biệt thự', address: 'Huyện X', province: true, liftCount: 1, liftType: 'ES1', travel: '12m', load: 630, stops: 4, transport: 'Đi tàu hỏa', supervisor: 'Giám sát 2',
        factory: { date: P.addDays(t, -5), done: false, note: '' }, arrival: { date: P.addDays(t, 9), done: false, note: '' }, shaftReady: { date: P.addDays(t, 10), done: false, note: '' },
        teamStart: { date: P.addDays(t, 12), done: false, note: '' }, handover: { date: '', done: false, note: 'Trước Tết' } },
      { name: 'Dự án mẫu C — Nhà xưởng', address: 'KCN Y', province: true, liftCount: 2, liftType: 'XJS', travel: '15m', load: 3000, stops: 3, supervisor: 'Giám sát 1',
        arrival: { date: P.addDays(t, 20), done: false, note: '' }, teamStart: { date: P.addDays(t, 24), done: false, note: '' } },
    ].map((x, i) => { const p = P.newProject(Object.assign({}, x)); P.MILESTONES.forEach(m => { p[m.key] = Object.assign(P.emptyMs(), x[m.key] || {}); }); p.color = '#' + P.PALETTE[i]; return p; });
    d.projects = ps;
    d.fitters = ['Fitter 1', 'Fitter 2', 'Fitter 3', 'Fitter 4', 'Fitter 5'].map(n => ({ id: P.uid('f'), name: n, empId: '' }));
    const put = (fi, pi, a, b, tent) => { const m = d.alloc[d.fitters[fi].id] || (d.alloc[d.fitters[fi].id] = {}); P.daysBetween(P.addDays(t, a), P.addDays(t, b)).forEach(x => { m[x] = tent ? { p: ps[pi].id, t: 1 } : { p: ps[pi].id }; }); };
    put(0, 0, -7, 13); put(1, 0, 0, 13); put(2, 1, 12, 27, true); put(3, 2, -7, 4); put(3, 1, 12, 27, true);
    d.fitters.forEach(f => { d.alloc[f.id] = d.alloc[f.id] || {}; });
    return d;
  }

  // ================= PHÂN TÍCH (Đợt 2 + 3) =================
  // Nghỉ phép (bản máy chủ): đã duyệt + chờ duyệt, chỉ mã NV + ngày — dùng cho tải nguồn lực, cảnh báo xung đột, gợi ý fitter
  let leaves = null, leavesAt = 0;
  async function loadLeaves(force) {
    if (!(window.CONFIG && CONFIG.SERVER)) { leaves = []; return leaves; }
    if (leaves && !force && Date.now() - leavesAt < 10 * 60e3) return leaves;
    const from = P.addDays(today(), -30), to = P.addDays(today(), 150);
    try { const r = await fetch(`/api/ts/leave/calendar?from=${from}&to=${to}`, { credentials: 'same-origin' }); leaves = r.ok ? ((await r.json()).items || []) : []; }
    catch (e) { leaves = []; }
    leavesAt = Date.now(); return leaves;
  }
  ui.insView = ui.insView || 'load';
  const targetOf = (w) => { const sh = w ? sharedByWbs(w) : null; return sh && Number(sh.targetHour) > 0 ? Number(sh.targetHour) : 0; };
  const pName = (id) => (byId()[id] || {}).name || '';
  const pLink = (id) => `<span class="up-p" data-p="${esc(id)}">${esc(pName(id))}</span>`;
  const utilCls = (u) => u == null ? '' : u > 100 ? 'bad' : u >= 85 ? 'warn' : u < 50 ? 'low' : 'ok';
  let insBusy = false;
  async function renderInsight() {
    const v = ui.insView;
    document.querySelectorAll('[data-ins]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.ins === v)));
    const box = $('insBody');
    if (act.rows === null || leaves === null) {
      box.innerHTML = '<p class="pp-empty">Đang đọc bảng công và lịch nghỉ…</p>';
      if (insBusy) return; insBusy = true;
      try { await Promise.all([act.rows === null ? loadActualRows(false) : null, loadLeaves(false)]); } finally { insBusy = false; }
      if (ui.tab !== 'insight') return;
    }
    const t = today(), tst = testerIds();
    $('insInfo').textContent = `Bảng công: ${(act.rows || []).length.toLocaleString('vi-VN')} dòng · ${window.CONFIG && CONFIG.SERVER ? `nghỉ phép: ${(leaves || []).length} đơn (đã duyệt + chờ duyệt)` : 'nghỉ phép: chỉ có ở bản máy chủ'} · tester (T&C): ${tst.length}`;
    if (v === 'load') return renderLoad(box, t, tst);
    if (v === 'warn') return renderWarn(box, t, tst);
    if (v === 'look') return renderLook(box, t);
    if (v === 'sub') return renderSubIns(box);
    return renderReport(box, t, tst);
  }
  function loadRows(t, tst, weeks) { return IN.resourceLoad({ data, from: t, weeks, offDay, leaves, testers: tst }); }
  function conflictsNow(t, tst) {
    const actual = A.projectActuals(act.rows || [], tst);
    return IN.conflicts({ data, today: t, leaves, offDay, testers: tst, target: targetOf, actual: (w) => (actual[A.norm(w)] || {}).hours || 0 });
  }
  function renderLoad(box, t, tst) {
    const wk = Number(ui.insWeeks) || 8, rows = loadRows(t, tst, wk);
    const tr = rows.map(r => `<tr><td><b>${dm(r.w)}</b> – ${dm(P.addDays(r.w, 6))}</td><td class="n">${r.workdays}</td><td class="n">${r.cap}</td><td class="n">${r.booked}</td><td class="n">${r.tent || ''}</td><td class="n">${r.leave || ''}</td>
      <td class="n ${r.free ? '' : 'bad'}">${r.free}</td>
      <td><span class="ubar ${utilCls(r.util)}" style="--v:${Math.min(100, r.util || 0)}%">${r.util == null ? '—' : r.util + '%'}</span></td>
      <td>${r.unstaffed.map(pLink).join(', ') || '<span class="hint">—</span>'}${r.subUnstaffed.length ? `<div class="hint">Subcon chưa có đội: ${r.subUnstaffed.map(pLink).join(', ')}</div>` : ''}</td>
      <td>${r.testDemand.length ? `<b class="${r.testDemand.length > r.testers ? 'bad' : ''}">${r.testDemand.length}</b> dự án · ${r.testers} tester (${r.testerDays} ngày)<div class="hint">${r.testDemand.map(pLink).join(', ')}</div>` : '<span class="hint">—</span>'}</td></tr>`).join('');
    box.innerHTML = `<div class="pp-toolbar"><label class="pp-field-inline">Số tuần <select id="insWeeks">${[4, 8, 12].map(n => `<option${n === wk ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <span class="hint">Công suất = số fitter công ty × ngày làm việc (bỏ Chủ nhật, ngày lễ). Đội subcon không tính công suất (theo công ty).</span></div>
      <div class="ins-scroll"><table class="ins"><thead><tr><th>Tuần</th><th>Ngày LV</th><th title="ngày công">Công suất</th><th>Đã phân công</th><th>Dự kiến</th><th>Nghỉ phép</th><th>Còn trống</th><th>% tải</th><th>Dự án đang lắp chưa có người</th><th>Cần test / tester</th></tr></thead><tbody>${tr}</tbody></table></div>
      <p class="pp-hint"><span class="ubar ok" style="--v:70%">70%</span> bình thường · <span class="ubar warn" style="--v:90%">≥ 85%</span> gần đầy · <span class="ubar bad" style="--v:100%">&gt; 100%</span> quá tải · <span class="ubar low" style="--v:30%">&lt; 50%</span> còn nhiều người trống</p>`;
  }
  const TYPE_VN = { leave: 'Nghỉ phép', early: 'Xếp sớm', hours: 'Giờ công', tester: 'Tester', subcon: 'Subcon', unstaffed: 'Chưa có người' };
  function renderWarn(box, t, tst) {
    const c = conflictsNow(t, tst), bad = c.filter(x => x.lvl === 'bad').length;
    box.innerHTML = `<div class="pp-today"><span class="chip ${bad ? 'warn' : ''}">Nghiêm trọng: <b>${bad}</b></span><span class="chip">Cần chú ý: <b>${c.length - bad}</b></span><span class="hint">6 tuần tới · nghỉ phép trùng phân công, xếp người trước khi hàng về / giao hố, vượt định mức giờ, thiếu tester, subcon nhận quá nhiều dự án, sắp nhận hố chưa có người.</span></div>` +
      (c.length ? `<ul class="ins-warn">${c.map(x => `<li class="${x.lvl}"${x.pid ? ` data-p="${esc(x.pid)}" tabindex="0"` : ''}><span class="badge ${x.lvl}">${TYPE_VN[x.type] || x.type}</span> ${esc(x.msg)}</li>`).join('')}</ul>` : '<p class="pp-empty">✓ Không có xung đột nào trong 6 tuần tới.</p>');
  }
  function renderLook(box, t) {
    const w0 = IN.mondayOf(t), items = IN.lookahead(data, t, 3);
    const pend = plans().some(p => (p.cm || []).some(c => c.ok == null && p[c.k] && p[c.k].done));
    if (pend) setTimeout(() => commit(null, () => IN.autoClose(data, t)), 0);
    const weeks = [0, 1, 2].map(i => P.addDays(w0, i * 7));
    const preChips = (it) => it.pre.map(q => `<button type="button" class="pre ${q.ok ? 'ok' : 'no'}" data-pre="${esc(it.pid)}|${q.k}" title="${q.ok ? 'Đã sẵn sàng' : 'Chưa sẵn sàng — bấm để đánh dấu đã sẵn sàng'}">${q.ok ? '✓' : '✗'} ${esc(q.label)}</button>`).join('');
    let h = `<p class="pp-hint">Kế hoạch 3 tuần (lookahead): các mốc đến hạn, kèm <b>điều kiện cần</b> trước khi lắp. Đầu tuần bấm <b>Cam kết tuần này</b>; cuối tuần đánh dấu đạt / không đạt + lý do → tính <b>PPC</b> (tỉ lệ việc cam kết hoàn thành).</p>`;
    weeks.forEach((w, i) => {
      const l = items.filter(x => x.week === w);
      h += `<div class="lk-week"><div class="lk-h"><b>${i === 0 ? 'Tuần này' : i === 1 ? 'Tuần sau' : 'Tuần thứ 3'}</b> ${dm(w)} – ${dm(P.addDays(w, 6))} · ${l.length} việc${l.filter(x => !x.ready).length ? ` · <span class="bad">${l.filter(x => !x.ready).length} chưa đủ điều kiện</span>` : ''}
        ${i === 0 && l.some(x => !x.committed) ? `<button type="button" class="btn btn-primary" id="lkCommit">✔ Cam kết tuần này (${l.filter(x => !x.committed).length})</button>` : ''}</div>` +
        (l.length ? `<table class="ins lk"><tbody>${l.map(x => `<tr class="${x.ready ? '' : 'notready'}"><td class="n">${x.overdue ? `<span class="bad" title="Quá hạn">${dm(x.date)}</span>` : dm(x.date)}</td><td>${pLink(x.pid)}</td><td>${esc(x.label)}</td><td>${preChips(x) || '<span class="hint">—</span>'}</td><td>${x.committed ? '<span class="badge ok">đã cam kết</span>' : ''}</td></tr>`).join('')}</tbody></table>` : '<p class="hint">Không có mốc nào.</p>') + '</div>';
    });
    // cam kết đang mở + PPC
    const open = [];
    data.projects.forEach(p => (p.cm || []).forEach((c, j) => { if (c.w <= w0 && c.w >= P.addDays(w0, -28)) open.push({ p, c, j }); }));
    open.sort((a, b) => b.c.w.localeCompare(a.c.w) || a.c.d.localeCompare(b.c.d));
    const rOpt = (v) => '<option value="">— lý do —</option>' + IN.REASONS.map(r => `<option value="${r.k}"${r.k === v ? ' selected' : ''}>${esc(r.label)}</option>`).join('');
    h += `<h3 class="ins-h">Cam kết tuần (4 tuần gần nhất)</h3>` + (open.length ? `<table class="ins"><thead><tr><th>Tuần</th><th>Dự án</th><th>Việc</th><th>Hẹn</th><th>Kết quả</th><th>Lý do không đạt</th></tr></thead><tbody>${open.map(o => {
      const m = P.MILESTONES.find(x => x.key === o.c.k), id = `${o.p.id}|${o.j}`;
      return `<tr><td class="n">${dm(o.c.w)}</td><td>${pLink(o.p.id)}</td><td>${esc(m ? m.short : o.c.k)}</td><td class="n">${dm(o.c.d)}</td>
        <td><span class="seg-mini"><button type="button" data-cm="${esc(id)}" data-ok="1" class="${o.c.ok === true ? 'on ok' : ''}">Đạt</button><button type="button" data-cm="${esc(id)}" data-ok="0" class="${o.c.ok === false ? 'on bad' : ''}">Không đạt</button></span></td>
        <td>${o.c.ok === false ? `<select data-cmr="${esc(id)}">${rOpt(o.c.r)}</select>` : ''}</td></tr>`;
    }).join('')}</tbody></table>` : '<p class="hint">Chưa có cam kết nào.</p>');
    const pp = IN.ppc(data).slice(0, 8);
    if (pp.length) h += `<h3 class="ins-h">PPC theo tuần</h3><table class="ins"><thead><tr><th>Tuần</th><th>Cam kết</th><th>Đạt</th><th>Không đạt</th><th>Chưa có kết quả</th><th>PPC</th><th>Lý do chính</th></tr></thead><tbody>${pp.map(x => `<tr><td class="n">${dm(x.w)}</td><td class="n">${x.total}</td><td class="n">${x.done}</td><td class="n">${x.failed}</td><td class="n">${x.open || ''}</td><td><span class="ubar ${x.pct == null ? '' : x.pct >= 80 ? 'ok' : x.pct >= 60 ? 'warn' : 'bad'}" style="--v:${x.pct || 0}%">${x.pct == null ? '—' : x.pct + '%'}</span></td><td>${x.reasons.map(r => `${esc(r.label)} (${r.n})`).join(', ')}</td></tr>`).join('')}</tbody></table>`;
    box.innerHTML = h;
  }
  function renderSubIns(box) {
    const sc = IN.subconScore(data, ui.blWhich || 'last'), rs = IN.reasonStats(data.projects);
    box.innerHTML = `<h3 class="ins-h">Đánh giá subcon</h3><p class="pp-hint">Theo dự án Subcon / Kết hợp: tỉ lệ bàn giao đúng hạn so với baseline của từng dự án, số ngày trễ trung bình, lý do trễ hay gặp.</p>` +
      (sc.length ? `<table class="ins"><thead><tr><th>Công ty</th><th>Dự án</th><th>Đang thi công</th><th>Đã xong</th><th>Đúng hạn</th><th>Trễ</th><th>Trễ TB</th><th>Lý do hay gặp</th></tr></thead><tbody>${sc.map(x => `<tr><td><b>${esc(x.name)}</b></td><td class="n">${x.projects}</td><td class="n">${x.active}</td><td class="n">${x.done}</td>
        <td>${x.onTimePct == null ? '<span class="hint">chưa có baseline</span>' : `<span class="ubar ${x.onTimePct >= 80 ? 'ok' : x.onTimePct >= 60 ? 'warn' : 'bad'}" style="--v:${x.onTimePct}%">${x.onTimePct}%</span> <small class="hint">(${x.onTime}/${x.compared})</small>`}</td>
        <td class="n">${x.late || ''}</td><td class="n">${x.avgLate ? '+' + x.avgLate + ' ngày' : ''}</td><td>${x.reasons.map(r => `${esc(r.label)} (${r.n})`).join(', ') || '<span class="hint">—</span>'}</td></tr>`).join('')}</tbody></table>` : '<p class="hint">Chưa có dự án nào ghi Hình thức Subcon / Kết hợp kèm công ty subcon.</p>') +
      `<h3 class="ins-h">Lý do dời mốc (tất cả dự án)</h3><p class="pp-hint">Ghi khi đổi ngày một mốc trong hộp thoại dự án. Xếp theo tổng số ngày bị dời.</p>` +
      (rs.length ? `<table class="ins"><thead><tr><th>Lý do</th><th>Số lần</th><th>Tổng số ngày dời</th></tr></thead><tbody>${rs.map(r => `<tr><td>${esc(r.label)}</td><td class="n">${r.n}</td><td><span class="ubar warn" style="--v:${Math.min(100, Math.round(r.days / Math.max(1, rs[0].days) * 100))}%">${r.days} ngày</span></td></tr>`).join('')}</tbody></table>` : '<p class="hint">Chưa có lần dời mốc nào được ghi lý do.</p>');
  }
  function renderReport(box, t, tst) {
    const r = IN.weeklyReport({ data, today: t, which: ui.blWhich || 'last', load: loadRows(t, tst, 2), conflicts: conflictsNow(t, tst), subcons: IN.subconScore(data, ui.blWhich || 'last') });
    const msRow = (x) => `<tr><td class="n">${dm(x.d)}</td><td>${esc(x.p.name)}</td><td>${esc(x.m.short)}</td></tr>`;
    const L = r.load[0];
    box.innerHTML = `<div class="pp-toolbar no-print"><button type="button" class="btn btn-primary" id="rpPrint">🖨 In / Lưu PDF</button><span class="hint">Báo cáo tự tổng hợp từ lịch trình, phân công, baseline, chấm công và nghỉ phép.</span></div>
      <article class="rp" id="rpDoc">
        <h2>Báo cáo tiến độ lắp đặt — tuần ${dm(r.week)} – ${dm(r.weekEnd)}/${r.week.slice(0, 4)}</h2>
        <p class="hint">Lập ngày ${P.fmtVN(t)}${byName() ? ' · ' + esc(byName()) : ''}</p>
        <div class="rp-kpi">
          <div><b>${plans().filter(p => !p.done).length}</b><span>dự án đang theo dõi</span></div>
          <div class="${r.late.length ? 'bad' : ''}"><b>${r.late.length}</b><span>trễ so với baseline</span></div>
          <div><b>${r.overdue.length}</b><span>mốc quá hạn chưa xác nhận</span></div>
          <div><b>${L ? (L.util == null ? '—' : L.util + '%') : '—'}</b><span>tải fitter tuần này</span></div>
          <div><b>${r.ppcLast && r.ppcLast.pct != null ? r.ppcLast.pct + '%' : '—'}</b><span>PPC tuần trước</span></div>
        </div>
        <h3>1. Dự án trễ so với baseline</h3>${r.late.length ? `<table class="ins"><thead><tr><th>Dự án</th><th>Trễ</th><th>Giám sát</th><th>Lý do gần nhất</th></tr></thead><tbody>${r.late.slice(0, 15).map(x => { const lg = (x.p.log || []).slice(-1)[0]; return `<tr><td>${esc(x.p.name)}</td><td class="n bad">+${x.slip} ngày</td><td>${esc(x.p.supervisor)}</td><td>${lg ? esc(IN.reasonLabel(lg.r)) : ''}</td></tr>`; }).join('')}</tbody></table>` : '<p>Không có dự án trễ.</p>'}${r.notBl ? `<p class="hint">${r.notBl} dự án chưa chốt baseline.</p>` : ''}
        <h3>2. Mốc tuần này và tuần sau</h3>${r.due.length ? `<table class="ins"><thead><tr><th>Ngày</th><th>Dự án</th><th>Mốc</th></tr></thead><tbody>${r.due.map(msRow).join('')}</tbody></table>` : '<p>Không có.</p>'}
        <h3>3. Mốc đã qua chưa xác nhận</h3>${r.overdue.length ? `<table class="ins"><thead><tr><th>Ngày</th><th>Dự án</th><th>Mốc</th></tr></thead><tbody>${r.overdue.slice(0, 20).map(msRow).join('')}</tbody></table>` : '<p>Không có.</p>'}
        <h3>4. Nguồn lực</h3>${r.load.map(x => `<p>Tuần ${dm(x.w)}: ${x.fitters} fitter · công suất ${x.cap} ngày công · đã phân công ${x.booked}${x.tent ? ` (+${x.tent} dự kiến)` : ''} · nghỉ phép ${x.leave} · còn trống <b>${x.free}</b>${x.unstaffed.length ? ` · chưa có người: ${x.unstaffed.map(pName).map(esc).join(', ')}` : ''}${x.testDemand.length ? ` · cần test ${x.testDemand.length} dự án / ${x.testers} tester` : ''}</p>`).join('')}
        <h3>5. Cảnh báo</h3>${r.conflicts.length ? `<ul>${r.conflicts.slice(0, 15).map(x => `<li>${x.lvl === 'bad' ? '🔴' : '🟡'} ${esc(x.msg)}</li>`).join('')}</ul>` : '<p>Không có.</p>'}
        <h3>6. Lý do trễ hay gặp</h3>${r.reasons.length ? `<p>${r.reasons.map(x => `${esc(x.label)}: ${x.n} lần, ${x.days} ngày`).join(' · ')}</p>` : '<p>Chưa ghi nhận.</p>'}
        ${r.subcons.length ? `<h3>7. Subcon</h3><p>${r.subcons.map(x => `${esc(x.name)}: ${x.active} đang thi công${x.onTimePct != null ? `, đúng hạn ${x.onTimePct}%` : ''}`).join(' · ')}</p>` : ''}
      </article>`;
  }
  document.querySelectorAll('[data-ins]').forEach(b => b.addEventListener('click', () => { ui.insView = b.dataset.ins; saveUI(); renderInsight(); }));
  $('insBody').addEventListener('change', (e) => {
    if (e.target.id === 'insWeeks') { ui.insWeeks = Number(e.target.value); saveUI(); renderInsight(); return; }
    const r = e.target.closest('[data-cmr]');
    if (r) { const [pid, j] = r.dataset.cmr.split('|'); commit(null, () => { const c = (byId()[pid].cm || [])[j]; if (c) c.r = r.value; }); }
  });
  $('insBody').addEventListener('click', (e) => {
    if (e.target.id === 'rpPrint') { document.body.classList.add('print-rp'); window.print(); setTimeout(() => document.body.classList.remove('print-rp'), 500); return; }
    if (e.target.id === 'lkCommit') {
      const t = today(), w0 = IN.mondayOf(t), items = IN.lookahead(data, t, 1).filter(x => x.week === w0 && !x.committed);
      commit(`Đã cam kết ${items.length} việc cho tuần ${dm(w0)}.`, () => IN.commitWeek(data, w0, items, { by: byName() }));
      return;
    }
    const pre = e.target.closest('[data-pre]');
    if (pre && pre.classList.contains('no')) { const [pid, k] = pre.dataset.pre.split('|'); commit(null, () => { const p = byId()[pid]; p.pre = Object.assign({}, p.pre, { [k]: true }); }); return; }
    if (pre && pre.classList.contains('ok')) { const [pid, k] = pre.dataset.pre.split('|'); const p = byId()[pid]; if (p.pre && p.pre[k]) commit(null, () => { delete p.pre[k]; }); return; }
    const cm = e.target.closest('[data-cm]');
    if (cm) { const [pid, j] = cm.dataset.cm.split('|'), ok = cm.dataset.ok === '1'; commit(null, () => { const c = (byId()[pid].cm || [])[j]; if (c) { c.ok = c.ok === ok ? null : ok; if (c.ok !== false) c.r = ''; } }); return; }
    const pl = e.target.closest('[data-p]'); if (pl) openProject(pl.dataset.p);
  });
  $('insBody').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-p]')) openProject(e.target.dataset.p); });

  // ---------------- toast ----------------
  let toastTimer = null;
  function toast(msg, action) {
    $('toastMsg').textContent = msg;
    const b = $('toastAct');
    b.hidden = !action; if (action) { b.textContent = action.label; b.onclick = () => { $('toast').hidden = true; action.run(); }; }
    $('toast').hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, action ? 8000 : 5000);
  }
  $('toastX').addEventListener('click', () => { $('toast').hidden = true; });

  // ================= SUBCON RFQ (rfq.js): yêu cầu báo giá lắp đặt gửi nhà thầu phụ =================
  const RQ = window.RFQ;
  const money = (v) => { const n = Math.round(Number(v) || 0); return n ? n.toLocaleString('vi-VN') : '–'; };
  const pct = (v) => (v == null ? '' : (v > 0 ? '+' : '') + (v * 100).toFixed(1) + '%');
  const rfqs = () => data.rfqs || (data.rfqs = []);
  const curRfq = () => { const l = rfqs(); return l.find(x => x.id === ui.rfq) || l[l.length - 1] || null; };
  const meName = () => { const s = typeof Session !== 'undefined' ? Session.current() : null; return s && s.name ? s.name : ''; };
  const rfqLabel = (q) => [q.site || q.title || 'RFQ', q.subcon ? '→ ' + q.subcon : '', q.no ? '#' + q.no : ''].filter(Boolean).join(' ');
  // lưu thay đổi nhỏ (gõ trong ô) — không dựng lại cả trang để giữ con trỏ; thay đổi cấu trúc (thêm / xoá dòng) dùng commit (có Hoàn tác)
  function rfqTouch() { save(); rfqSummary(); }
  function renderRfq() {
    const l = rfqs(), q = curRfq();
    $('rfqSel').innerHTML = l.length ? l.map(x => `<option value="${esc(x.id)}"${q && x.id === q.id ? ' selected' : ''}>${esc(rfqLabel(x))}</option>`).join('') : '<option value="">— chưa có —</option>';
    ['rfqCopy', 'rfqXls', 'rfqCost', 'rfqDel'].forEach(id => { $(id).disabled = !q; });
    const B = $('rfqBody');
    if (!RQ) { B.innerHTML = '<p class="rfq-empty">Không tải được mô-đun RFQ.</p>'; return; }
    if (!q) { B.innerHTML = '<div class="rfq-empty"><p><b>Chưa có yêu cầu báo giá nhà thầu phụ.</b></p><p class="rfq-note">Bấm <b>＋ Tạo RFQ</b>, chọn dự án — danh sách thang lấy từ dữ liệu dự án chung (các WBS cùng Project Number). QLDA điền thông tin, vật tư, phạm vi công việc rồi <b>Xuất RFQ</b> gửi nhà thầu phụ; giá nội bộ (SED / NI) chỉ có trong file Cost allocation.</p></div>'; return; }
    RQ.fixRfq(q);
    const f = (k, label, type, extra) => `<label class="fld">${label}<input data-f="${k}" type="${type || 'text'}" value="${esc(q[k])}" ${extra || ''}></label>`;
    const uRow = (u, i) => {
      const e = RQ.isEsc(u), inp = (k, cls, t) => `<input data-u="${esc(u.id)}" data-k="${k}" class="${cls || ''}" ${t === 'n' ? 'inputmode="decimal"' : ''} value="${esc(u[k])}">`;
      return `<tr><td>${i + 1}</td><td>${inp('bld', 'w2')}</td><td>${inp('name', 'w2')}</td><td>${inp('line', 'w2')}</td>
        <td><select data-u="${esc(u.id)}" data-k="method">${[...new Set([u.method, ...RQ.METHODS])].filter(Boolean).map(m => `<option${m === u.method ? ' selected' : ''}>${esc(m)}</option>`).join('')}</select></td>
        <td>${inp('qty', '', 'n')}</td><td>${inp('uom')}</td><td>${inp('load')}</td><td>${e ? '–' : inp('stops', '', 'n')}</td><td>${e ? '–' : inp('bypass', '', 'n')}</td><td>${inp('speed')}</td><td>${inp('hq')}</td><td>${inp('travel')}</td>
        <td>${e ? '–' : inp('sides', '', 'n')}</td><td>${e ? '–' : `<input data-u="${esc(u.id)}" data-k="doors" inputmode="decimal" placeholder="${esc(u.stops)}" value="${esc(u.doors)}">`}</td><td>${inp('spec', 'w3')}</td>
        <td>${inp('sed', 'num', 'n')}</td><td>${inp('ni', 'num', 'n')}</td><td class="out" data-out="ni-${esc(u.id)}"></td><td>${inp('code')}</td>
        <td><button type="button" class="btn x" data-del-u="${esc(u.id)}" aria-label="Xoá dòng">✕</button></td></tr>`;
    };
    const lst = (key, cols, add) => `<div class="rfq-scroll"><table class="rfq-tbl"><thead><tr><th>#</th>${cols.map(c => `<th>${c[1]}</th>`).join('')}<th></th></tr></thead><tbody>
      ${q[key].map((m, i) => `<tr><td>${i + 1}</td>${cols.map(c => `<td><input data-l="${key}" data-i="${i}" data-k="${c[0]}" class="${c[2] || ''}" value="${esc(m[c[0]])}"></td>`).join('')}<td><button type="button" class="btn x" data-del-l="${key}" data-i="${i}" aria-label="Xoá dòng">✕</button></td></tr>`).join('') || `<tr><td colspan="${cols.length + 2}" class="rfq-note">Chưa có dòng nào.</td></tr>`}
      </tbody></table></div><button type="button" class="btn" data-add-l="${key}">＋ ${add}</button>`;
    const sowSel = (k, who, opts) => `<select data-sow="${k}" aria-label="Bên chịu trách nhiệm">${opts.map(([v, t]) => `<option value="${v}"${v === who ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
    B.innerHTML = `
      <fieldset class="pj-sec"><legend>1. Thông tin gửi nhà thầu phụ</legend><div class="rfq-grid">
        <label class="fld">Nhà thầu phụ<input data-f="subcon" list="subconList" value="${esc(q.subcon)}" placeholder="Chọn trong danh sách subcon"></label>
        ${f('no', 'Số báo giá / Quotation No')}${f('frame', 'Số Hợp đồng khung')}${f('bu', 'Business Unit')}
        ${f('site', 'Tên công trình')}${f('address', 'Địa chỉ công trình')}${f('customer', 'Khách hàng')}
        ${f('from', 'Dự kiến thi công từ', 'date')}${f('to', 'đến', 'date')}${f('arrive', 'Hàng về (dự kiến)', 'date')}
        ${f('deadline', 'Hạn gửi báo giá', 'date')}${f('deadlineHour', 'Giờ', 'time')}
        ${f('pmName', 'Quản lý dự án')}${f('pmPhone', 'SĐT QLDA', 'tel')}${f('supName', 'Giám sát')}${f('supPhone', 'SĐT giám sát', 'tel')}
        <label class="fld">VAT (%)<input data-f="vat" data-pct="1" inputmode="decimal" value="${esc(Math.round(RQ.num(q.vat) * 1000) / 10)}"></label>
      </div>
      <label class="fld">Sales document / WBS — mỗi dòng: WBS – tên gói<textarea data-f="docs" rows="3">${esc(q.docs.map(d => [d.wbs, d.name].filter(Boolean).join(' – ')).join('\n'))}</textarea></label>
      <label class="fld">Ghi chú thêm gửi nhà thầu (in ở mục Ghi chú)<textarea data-f="note" rows="2">${esc(q.note)}</textarea></label></fieldset>

      <fieldset class="pj-sec"><legend>2. Bảng A — thang lắp đặt</legend>
        <p class="rfq-note">Cột xanh: QLDA điền (in vào RFQ). Cột đỏ <b>nội bộ</b>: đơn giá ước tính SED (SHAPE) và đề xuất NI — <b>không</b> in vào RFQ, chỉ có trong Cost allocation. Thang máy: đơn giá theo điểm dừng (SED × số điểm dừng; NI × số cửa tầng × số phía cửa); thang cuốn: đơn giá theo thang.</p>
        <div class="rfq-scroll"><table class="rfq-tbl"><thead><tr><th>#</th><th class="pm">Hạng mục / toà</th><th class="pm">Tên thang</th><th class="pm">Dòng sản phẩm</th><th class="pm">Biện pháp lắp đặt</th><th class="pm">SL</th><th class="pm">ĐVT</th><th class="pm">Tải trọng</th><th class="pm">Điểm dừng</th><th class="pm">Không dừng</th><th class="pm">Tốc độ</th><th class="pm">HQ (m)</th><th class="pm">Hành trình</th><th class="pm">Số phía cửa</th><th class="pm">Lỗ mở cửa</th><th class="pm">Thông số / ghi chú (hố, đà, phòng máy…)</th><th class="int">SED / điểm dừng (thang cuốn: / thang)</th><th class="int">NI / điểm dừng (thang cuốn: / thang)</th><th class="int">NI thành tiền</th><th class="int">Mã chi phí</th><th></th></tr></thead>
        <tbody>${q.units.map(uRow).join('')}</tbody></table></div>
        <button type="button" class="btn" id="rfqAddU">＋ Thêm thang</button> <button type="button" class="btn" id="rfqReload" title="Lấy lại danh sách thang từ dữ liệu dự án chung (giữ đơn giá nội bộ theo tên thang)">↻ Lấy lại thang từ dữ liệu dự án</button>
      </fieldset>

      <fieldset class="pj-sec"><legend>3. Bảng B — vật tư phát sinh (NTP báo giá)</legend>
        ${lst('materials', [['name', 'Vật tư', 'w3'], ['spec', 'Tiêu chuẩn kỹ thuật', 'w3'], ['qty', 'Số lượng'], ['uom', 'ĐVT'], ['note', 'Ghi chú', 'w2']], 'Thêm vật tư')}
      </fieldset>
      <fieldset class="pj-sec"><legend>4. Bảng C — chi phí công tác tỉnh</legend>
        <label class="fld">Cách tính gợi ý cho nhà thầu (để trống nếu không áp dụng)<input data-f="upBasis" value="${esc(q.up.basis)}" placeholder="VD: trọn gói / % cố định trên giá trị lắp đặt"></label>
      </fieldset>

      <fieldset class="pj-sec rfq-int"><legend>5. Nội bộ — Cost allocation</legend>
        <div class="rfq-sum" id="rfqSum"></div>
        <h4>B – Variant (phát sinh, mã ${RQ.CODE_VARIANT})</h4>${lst('variants', [['name', 'Nội dung', 'w3'], ['qty', 'SL'], ['uom', 'ĐVT'], ['rate', 'Đơn giá NI', 'num']], 'Thêm dòng')}
        <h4>C – Others</h4>${lst('others', [['name', 'Nội dung', 'w3'], ['qty', 'SL'], ['uom', 'ĐVT'], ['rate', 'Đơn giá NI', 'num']], 'Thêm dòng')}
      </fieldset>

      <fieldset class="pj-sec"><legend>6. Phạm vi công việc &amp; dụng cụ</legend>
        <details class="rfq-sow"><summary>Phạm vi công việc (${RQ.SOW.reduce((s, g) => s + g.items.length, 0)} mục — mặc định nhà thầu phụ chịu trách nhiệm)</summary>
          ${RQ.SOW.map(g => `<div class="rfq-scroll"><table class="rfq-tbl"><thead><tr><th>${esc(g.g)}</th><th>Trách nhiệm</th></tr></thead><tbody>${g.items.map(it => `<tr><td>${esc(it[1])}<br><i class="rfq-note">${esc(it[2])}</i></td><td>${sowSel(it[0], q.sow[it[0]] || 'N', [['N', 'Thầu phụ'], ['S', 'Schindler'], ['X', 'Không áp dụng']])}</td></tr>`).join('')}</tbody></table></div>`).join('')}
        </details>
        <details class="rfq-sow"><summary>Dụng cụ lắp đặt (${RQ.TOOLS.length} mục)</summary><div class="rfq-scroll"><table class="rfq-tbl"><thead><tr><th>Dụng cụ</th><th>Bên cung cấp</th></tr></thead><tbody>
          ${RQ.TOOLS.map(t => `<tr><td>${esc(t[1])}</td><td><select data-tool="${t[0]}" aria-label="Bên cung cấp">${[['N', 'Thầu phụ cung cấp'], ['S', 'Schindler cung cấp'], ['X', 'Không áp dụng']].map(([v, n]) => `<option value="${v}"${v === (q.tools[t[0]] || t[2]) ? ' selected' : ''}>${n}</option>`).join('')}</select></td></tr>`).join('')}
        </tbody></table></div></details>
      </fieldset>

      <fieldset class="pj-sec"><legend>7. Báo giá nhận về &amp; so sánh</legend>
        <p class="rfq-note">Nhập đơn giá nhà thầu phụ gửi lại (thang máy: theo điểm dừng như bảng RFQ; thang cuốn: theo thang). So sánh phần lắp đặt (bảng A) với đề xuất NI và ước tính SED; tổng = A + vật tư + công tác tỉnh, chưa VAT.</p>
        <div class="rfq-scroll"><table class="rfq-tbl"><thead><tr><th>Nhà thầu phụ</th>${q.units.map(u => `<th>${esc(u.name || u.bld || 'Thang')}</th>`).join('')}<th>Vật tư (B)</th><th>Công tác tỉnh (C)</th><th>Lắp đặt (A)</th><th>Tổng chưa VAT</th><th>so với NI</th><th>so với SED</th><th></th></tr></thead>
        <tbody>${q.quotes.map(qt => `<tr data-qrow="${esc(qt.id)}"><td><input data-qt="${esc(qt.id)}" data-k="subcon" list="subconList" class="w2" value="${esc(qt.subcon)}"></td>
          ${q.units.map(u => `<td><input data-qt="${esc(qt.id)}" data-rate="${esc(u.id)}" class="num" inputmode="decimal" value="${esc((qt.rates || {})[u.id])}"></td>`).join('')}
          <td><input data-qt="${esc(qt.id)}" data-k="material" class="num" inputmode="decimal" value="${esc(qt.material)}"></td><td><input data-qt="${esc(qt.id)}" data-k="upcountry" class="num" inputmode="decimal" value="${esc(qt.upcountry)}"></td>
          <td class="out" data-out="qa-${esc(qt.id)}"></td><td class="out" data-out="qn-${esc(qt.id)}"></td><td class="out" data-out="qv-${esc(qt.id)}"></td><td class="out" data-out="qs-${esc(qt.id)}"></td>
          <td><button type="button" class="btn x" data-del-q="${esc(qt.id)}" aria-label="Xoá báo giá">✕</button></td></tr>`).join('') || `<tr><td colspan="${q.units.length + 8}" class="rfq-note">Chưa có báo giá nào.</td></tr>`}</tbody></table></div>
        <button type="button" class="btn" id="rfqAddQ">＋ Thêm báo giá nhà thầu</button>
      </fieldset>`;
    rfqSummary();
  }
  function rfqSummary() {
    const q = curRfq(); if (!q || !$('rfqSum')) return;
    const t = RQ.totals(q), c = RQ.compare(q);
    $('rfqSum').innerHTML = `<span>Số thang: <b>${t.qty}</b></span><span>Tổng điểm dừng: <b>${t.stops}</b></span><span>SED ước tính (A): <b>${money(t.sedA)}</b></span><span>NI đề xuất (A): <b>${money(t.niA)}</b></span>
      <span>Chênh NI − SED: <b style="color:${t.diff > 0 ? 'var(--red)' : 'inherit'}">${money(t.diff)}</b></span><span>Tổng NI (A + B + C): <b>${money(t.ni)}</b></span>`;
    t.A.forEach(x => { const el = document.querySelector(`[data-out="ni-${CSS.escape(x.id)}"]`); if (el) el.textContent = money(x.ni.sub); });
    (q.quotes || []).forEach(qt => {
      const x = RQ.quoteTotal(q, qt), cmp = c.list.find(z => z.id === qt.id) || {};
      const put = (k, v) => { const el = document.querySelector(`[data-out="${k}-${CSS.escape(qt.id)}"]`); if (el) el.textContent = v; };
      put('qa', money(x.a)); put('qn', money(x.net)); put('qv', pct(cmp.vsNi)); put('qs', pct(cmp.vsSed));
      const tr = document.querySelector(`[data-qrow="${CSS.escape(qt.id)}"]`); if (tr) tr.classList.toggle('best', c.best === qt.id && c.list.length > 1);
    });
    const o = $('rfqSel').selectedOptions[0]; if (o) o.textContent = rfqLabel(q);
  }
  // ---- nhập liệu ----
  $('rfqBody').addEventListener('change', (e) => {
    const el = e.target, q = curRfq(); if (!q) return;
    const v = el.value, d = el.dataset;
    if (d.f) {
      if (d.f === 'docs') q.docs = v.split('\n').map(s => s.trim()).filter(Boolean).map(s => { const m = /^(\S+)\s*[–-]\s*(.*)$/.exec(s); return m ? { wbs: m[1], name: m[2].trim() } : { wbs: s, name: '' }; });
      else if (d.f === 'vat') q.vat = RQ.num(v) / 100;
      else if (d.f === 'upBasis') q.up.basis = v;
      else q[d.f] = v;
      if (d.f === 'subcon' && v.trim() && addSubcon(v.trim())) fillSubconList();
    } else if (d.u) { const u = q.units.find(x => x.id === d.u); if (!u) return; u[d.k] = v; if (d.k === 'line' || d.k === 'method') { u.esc = RQ.isEsc({ line: u.line, method: u.method }); save(); renderRfq(); return; } }
    else if (d.l) { const row = q[d.l][+d.i]; if (row) row[d.k] = v; }
    else if (d.sow) q.sow[d.sow] = v;
    else if (d.tool) q.tools[d.tool] = v;
    else if (d.qt) { const qt = q.quotes.find(x => x.id === d.qt); if (!qt) return; if (d.rate) { qt.rates = qt.rates || {}; qt.rates[d.rate] = v; } else qt[d.k] = v; }
    else return;
    rfqTouch();
  });
  $('rfqBody').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const q = curRfq(); if (!q) return;
    if (b.id === 'rfqAddU') commit(null, () => { q.units.push(RQ.newUnit({ bld: q.site })); });
    else if (b.id === 'rfqAddQ') commit(null, () => { q.quotes.push({ id: P.uid('qt'), subcon: q.subcon || '', rates: {}, material: '', upcountry: '' }); });
    else if (b.id === 'rfqReload') {
      const rows = rfqShared(q); if (!rows.length) { toast('Không tìm thấy dữ liệu dự án chung cho RFQ này (cần WBS / Project Number).'); return; }
      commit('Đã lấy lại danh sách thang từ dữ liệu dự án chung.', () => {
        const old = q.units; q.units = RQ.unitsFromShared(rows, PG && PG.cleanName);
        q.units.forEach(u => { const o = old.find(x => P.plain(x.name) === P.plain(u.name) && x.name); if (o) ['method', 'spec', 'sed', 'ni', 'code', 'hq', 'sides', 'doors', 'bypass'].forEach(k => { u[k] = o[k]; }); });
      });
    }
    else if (b.dataset.delU) commit('Đã xoá dòng thang.', () => { q.units = q.units.filter(x => x.id !== b.dataset.delU); });
    else if (b.dataset.addL) commit(null, () => { q[b.dataset.addL].push(b.dataset.addL === 'materials' ? { name: '', spec: '', qty: '', uom: '', note: '' } : { name: '', qty: '', uom: '', rate: '' }); });
    else if (b.dataset.delL) commit('Đã xoá dòng.', () => { q[b.dataset.delL].splice(+b.dataset.i, 1); });
    else if (b.dataset.delQ) commit('Đã xoá báo giá.', () => { q.quotes = q.quotes.filter(x => x.id !== b.dataset.delQ); });
  });
  // các dòng dự án chung của RFQ: theo Project Number, hoặc WBS đầu tiên
  function rfqShared(q) {
    if (!PG || !SHARED.length) return [];
    if (q.pn) { const r = PG.byNumber(SHARED, q.pn); if (r.length) return r; }
    for (const d of q.docs || []) { const r = PG.siblings(SHARED, d.wbs); if (r.length) return r; }
    return [];
  }
  $('rfqSel').addEventListener('change', () => { ui.rfq = $('rfqSel').value; saveUI(); renderRfq(); });
  $('rfqNew').addEventListener('click', () => {
    $('rfqProject').innerHTML = '<option value="">— Chọn dự án —</option>' + plans().slice().sort((a, b) => a.name.localeCompare(b.name, 'vi')).map(p => `<option value="${esc(p.id)}">${esc(p.name)}${p.wbs ? ' · ' + esc(p.wbs) : ''}</option>`).join('');
    $('rfqShared').value = ''; $('dlgRfq').showModal();
  });
  $('rfqCancel').addEventListener('click', () => $('dlgRfq').close());
  $('formRfq').addEventListener('submit', (e) => {
    e.preventDefault();
    const p = byId()[$('rfqProject').value] || null, s = $('rfqShared').value.trim();
    let rows = [];
    if (PG && s) { const m = /^PN\s+(.+?)\s+—/.exec(s); rows = m ? PG.byNumber(SHARED, m[1]) : PG.siblings(SHARED, s.split(' — ')[0].trim()); }
    if (!rows.length && PG && p && p.wbs) rows = PG.siblings(SHARED, p.wbs);
    if (!p && !rows.length) { toast('Chọn dự án trong Lịch trình hoặc dự án trong dữ liệu chung.'); return; }
    const pp = p || (rows.length ? plans().find(x => x.wbs && rows.some(r => P.plain(r.wbs) === P.plain(x.wbs))) : null) || null;
    const q = RQ.newRfq(pp, rows, { cleanName: PG && PG.cleanName, pm: meName(), today: today(), siteName: !pp && rows.length && PG ? PG.name(rows) : '' });
    if (pp && pp.wbs && !q.docs.some(d => P.plain(d.wbs) === P.plain(pp.wbs))) q.docs.unshift({ wbs: pp.wbs, name: '' });
    $('dlgRfq').close();
    commit(`Đã tạo RFQ: ${q.site || 'dự án'} (${q.units.length} dòng thang).`, () => { rfqs().push(q); ui.rfq = q.id; saveUI(); });
  });
  $('rfqCopy').addEventListener('click', () => {
    const q = curRfq(); if (!q) return;
    const c = JSON.parse(JSON.stringify(q)); c.id = P.uid('q'); c.subcon = ''; c.no = ''; c.quotes = []; c.created = today();
    commit('Đã nhân bản RFQ — chọn nhà thầu phụ khác cho bản mới.', () => { rfqs().push(c); ui.rfq = c.id; saveUI(); });
  });
  $('rfqDel').addEventListener('click', () => {
    const q = curRfq(); if (!q || !confirm('Xoá RFQ "' + rfqLabel(q) + '"?')) return;
    commit('Đã xoá RFQ.', () => { data.rfqs = rfqs().filter(x => x.id !== q.id); ui.rfq = ''; saveUI(); });
  });
  async function rfqDownload(kind) {
    const q = curRfq(); if (!q) return;
    const b = $(kind === 'cost' ? 'rfqCost' : 'rfqXls'); b.disabled = true;
    try {
      await ensureExcelJS();
      const wb = kind === 'cost' ? RQ.buildCostWorkbook(ExcelJS, JSON.parse(JSON.stringify(q))) : RQ.buildRfqWorkbook(ExcelJS, JSON.parse(JSON.stringify(q)));
      const blob = new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = RQ.fileName(q, kind);
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast(kind === 'cost' ? 'Đã xuất Cost allocation (nội bộ — không gửi nhà thầu).' : 'Đã xuất RFQ gửi nhà thầu phụ (không có giá nội bộ).');
    } catch (err) { toast('Không xuất được Excel: ' + err.message); }
    finally { b.disabled = false; }
  }
  $('rfqXls').addEventListener('click', () => rfqDownload('rfq'));
  $('rfqCost').addEventListener('click', () => rfqDownload('cost'));

  // ---------------- nối sự kiện ----------------
  $('tabAlloc').addEventListener('click', () => setTab('alloc'));
  $('tabPlan').addEventListener('click', () => setTab('plan'));
  $('tabActual').addEventListener('click', () => setTab('actual'));
  $('tabInsight').addEventListener('click', () => setTab('insight'));
  $('tabRfq').addEventListener('click', () => setTab('rfq'));
  $('prevWeek').addEventListener('click', () => { viewStart = P.addDays(viewStart, -7); renderAlloc(); });
  $('nextWeek').addEventListener('click', () => { viewStart = P.addDays(viewStart, 7); renderAlloc(); });
  $('thisWeek').addEventListener('click', () => { viewStart = mondayOf(today()); renderAlloc(); });
  $('weeks').addEventListener('change', () => { ui.weeks = Number($('weeks').value); saveUI(); renderAlloc(); });
  $('hiProject').addEventListener('change', renderAlloc);
  $('addFitter').addEventListener('click', () => openFitter(null));
  $('addProject').addEventListener('click', () => openProject(null));
  $('emptyImport').addEventListener('click', () => $('fileImport').click());
  $('miImport').addEventListener('click', () => { closeMenu(); $('fileImport').click(); });
  $('miReload').addEventListener('click', () => { closeMenu(); pull(); });
  $('emptyStart').addEventListener('click', () => { ui.started = true; saveUI(); render(); openFitter(null); });
  const loadSample = () => {
    if ((data.fitters.length || data.projects.length) && !confirm('Thay dữ liệu hiện có bằng dữ liệu mẫu?')) return;
    commit('Đã tạo dữ liệu mẫu (tên giả định).', () => { data = sample(); });
  };
  $('emptySample').addEventListener('click', loadSample);
  $('miSample').addEventListener('click', () => { closeMenu(); loadSample(); });
  $('miClear').addEventListener('click', () => {
    closeMenu();
    if (STORE_URL) { // không xoá dữ liệu chung — chỉ bỏ bản trên máy và tải lại
      if (dirty() && !confirm('Bỏ các thay đổi chưa lưu lên ' + STORE_NAME + ' và tải lại dữ liệu chung?')) return;
      clearTimeout(saveTimer); base = null; meta = { version: null, updatedAt: '', updatedBy: '' }; keepMeta();
      data = P.emptyData(); try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* bỏ qua */ }
      pull(); return;
    }
    if (!confirm('Xóa toàn bộ dữ liệu Quản lý dự án trên máy này? (Nên Xuất Excel trước.)')) return;
    ui.started = false; saveUI();
    commit('Đã xóa dữ liệu.', () => { data = P.emptyData(); });
  });
  const closeMenu = () => { $('moreMenu').hidden = true; $('btnMore').setAttribute('aria-expanded', 'false'); };
  // menu ⋯ luôn nằm trọn trong màn hình (trên điện thoại nút nằm bên trái → menu mở sang phải)
  function placeMenu() {
    const m = $('moreMenu'); m.style.left = ''; m.style.right = '';
    const r = m.getBoundingClientRect(), vw = document.documentElement.clientWidth;
    if (r.left < 8) { m.style.left = '0'; m.style.right = 'auto'; }
    const r2 = m.getBoundingClientRect();
    if (r2.right > vw - 8) { m.style.left = 'auto'; m.style.right = '0'; }
  }
  $('btnMore').addEventListener('click', (e) => { e.stopPropagation(); const o = $('moreMenu').hidden; $('moreMenu').hidden = !o; $('btnMore').setAttribute('aria-expanded', String(o)); if (o) placeMenu(); });
  document.addEventListener('click', (e) => { if (!e.target.closest('#moreMenu')) closeMenu(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
  // hộp thoại nhập liệu chỉ đóng bằng nút Hủy / Lưu / Xong — bấm hay kéo chuột ra ngoài, phím Esc đều KHÔNG đóng (tránh mất dữ liệu đang nhập)
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('cancel', (e) => e.preventDefault()));
  // tab khác vừa sửa dữ liệu
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) { data = load(); render(); }
    if (e.key === META_KEY || e.key === BASE_KEY) { base = readJSON(BASE_KEY); meta = readJSON(META_KEY) || meta; renderStore(); }
  });
  // kho chung: có mạng lại → lưu; quay lại tab / định kỳ → lấy thay đổi của người khác
  window.addEventListener('online', () => { if (dirty()) push(); else pull(); renderShared(); });
  window.addEventListener('offline', () => { if (STORE_URL) { st = { phase: 'offline' }; renderStore(); } renderShared(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - lastPull > 20000) { if (dirty()) push(); else pull(); } });
  if (STORE_URL) setInterval(() => { if (document.visibilityState === 'visible' && !saving && !document.querySelector('dialog[open]')) { if (dirty()) push(); else pull(); } }, 90000);
  // rời trang khi còn thay đổi chưa lên Drive → hỏi lại
  window.addEventListener('beforeunload', (e) => { if (dirty() && st.phase !== 'denied') { e.preventDefault(); e.returnValue = ''; } });

  render();
  loadShared().then(() => { render(); if (SHARED.length && data.projects.length) autofillAll(false); });
  if (STORE_URL) pull();
})();
