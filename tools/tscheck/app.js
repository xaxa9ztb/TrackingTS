// Kiểm tra bảng công — trang công khai, không đăng nhập, không gọi API, không lưu gì (logic: check.js).
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtH = (h) => (Math.round(h * 10) / 10).toLocaleString('vi-VN', { maximumFractionDigits: 1 });
  const TS = TsExcel, C = TsCheck;
  const EXCELJS = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js';
  let docs = [], seq = 0;

  function toast(msg) { const el = $('toast'); el.textContent = msg; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, 5000); }
  const loadJs = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('không tải được thư viện đọc Excel (cần mạng)')); document.head.appendChild(s); });
  const needExcel = async () => { if (!window.ExcelJS) await loadJs(EXCELJS); };

  // ---------- đọc file ----------
  async function readFiles(files) {
    const msg = $('pickMsg');
    msg.className = 'ac-note'; msg.textContent = 'Đang đọc…';
    try { await needExcel(); } catch (e) { msg.className = 'ac-note err'; msg.textContent = '✗ ' + e.message; return; }
    for (const f of files) {
      if (!/\.xlsx$/i.test(f.name)) { docs.push({ id: ++seq, file: f.name, error: 'Chỉ đọc được file .xlsx (Excel 2007 trở lên). File .xls cũ: mở bằng Excel → Lưu thành .xlsx rồi chọn lại.' }); continue; }
      try {
        const wb = new ExcelJS.Workbook();
        await wb.xlsx.load(await f.arrayBuffer());
        const sheet = wb.getWorksheet('New TS') || wb.worksheets[0];
        if (!sheet) throw new Error('file không có sheet nào');
        const d = C.readSheet(sheet, f.name);
        d.id = ++seq; d.onlyBad = false;
        if (!wb.getWorksheet('New TS')) d.noSheet = sheet.name;
        docs.push(d);
      } catch (e) { docs.push({ id: ++seq, file: f.name, error: 'Không đọc được file: ' + e.message }); }
    }
    msg.textContent = '';
    render();
    const first = document.querySelector('#cards .ck-card'); if (first) first.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ---------- giao diện ----------
  const actOptions = (sel) => TS.ACT_META.map(a => `<option value="${esc(a.id)}"${a.id === String(sel) ? ' selected' : ''}>${esc(a.desc.slice(0, 46))}</option>`).join('')
    + (TS.ACT_META.some(a => a.id === String(sel)) ? '' : '<option value="" selected>— chọn —</option>');
  const fixBtn = (f, attrs) => f ? ` <button class="up-fix" type="button" ${attrs} title="Áp dụng gợi ý">💡 ${esc(f.t)}</button>` : '';

  function cardHtml(d) {
    if (d.error) return `<section class="ac-card up-card ck-card"><b>${esc(d.file)}</b> <span class="up-err">${esc(d.error)}</span> <button class="btn small" data-rm="${d.id}">Bỏ</button></section>`;
    const a = C.analyse(d);
    d.a = a;
    const nFix = C.autoFixes(d, a).length;
    const live = C.liveRows(d).length;
    const status = a.nErr ? `<span class="up-err">✗ ${a.nErr} lỗi cần sửa</span>` : '<span class="up-ok">✓ Không có lỗi</span>';
    const fileMsgs = a.file.map((x, k) => `<div class="ap-flag ${x.lv === 'err' ? 'err' : x.lv === 'info' ? 'ck-info' : ''}">${x.lv === 'err' ? '✗' : x.lv === 'info' ? 'ℹ' : '⚠'} ${esc(x.t)}${fixBtn(x.fix, `data-ffix="${k}"`)}</div>`).join('');
    const rows = d.rows.filter(r => { if (!d.onlyBad) return true; const x = a.per.get(r.id); return !x || x.issues.length || x.warns.length; });
    return `<section class="ac-card up-card ck-card" data-c="${d.id}">
      <div class="up-head"><b>📄 ${esc(d.file)}</b> <button class="btn small" data-rm="${d.id}">Bỏ file</button></div>
      <div class="ck-fields">
        <label>Họ tên (E3)<input data-h="name" value="${esc(d.name)}"></label>
        <label>Mã nhân viên (E4)<input data-h="empId" value="${esc(d.empId)}" inputmode="numeric"></label>
        <label>Chức danh<input data-h="position" value="${esc(d.position)}"></label>
        <label>Phòng ban<input data-h="dept" value="${esc(d.dept)}"></label>
        <label>Kỳ lương (tháng kết thúc)<input type="month" data-h="period" value="${esc(d.period)}"></label>
        <label>Lịch làm việc<select data-h="sch">${Object.keys(LaborVN.SCHEDULES).map(k => `<option value="${k}"${d.sch === k ? ' selected' : ''}>${esc(LaborVN.SCHEDULES[k].label || k)}</option>`).join('')}</select></label>
      </div>
      <div class="ap-meta">${status} · ${a.nWarn} cảnh báo · ${live} dòng · <b>${fmtH(a.totals.normal)}</b> giờ thường + <b>${fmtH(a.totals.ot)}</b> giờ OT (theo quy tắc)${d.period ? ` · kỳ ${esc(C.rangeOf(d.period).start.split('-').reverse().join('/'))} – ${esc(C.rangeOf(d.period).end.split('-').reverse().join('/'))}` : ''}${d.noSheet ? ` · đọc sheet "${esc(d.noSheet)}" (không có sheet New TS)` : ''}</div>
      ${fileMsgs}
      <div class="ck-actions">
        ${nFix ? `<button class="btn primary small" type="button" data-fixall>⚡ Sửa nhanh theo gợi ý (${nFix})</button>` : ''}
        <button class="btn small${a.nErr ? '' : ' primary'}" type="button" data-dl>⬇ Tải file đã chuẩn hoá</button>
        <label class="ac-note"><input type="checkbox" data-only${d.onlyBad ? ' checked' : ''}> Chỉ hiện dòng có lỗi / cảnh báo</label>
        <span class="ac-note">${a.nErr ? 'Còn lỗi: vẫn tải được nhưng nên sửa hết trước khi nộp.' : 'File chuẩn hoá: đúng mẫu 2026, giờ thường / OT tính lại theo quy tắc.'}</span>
      </div>
      <div class="ac-scroll ac-tall"><table class="ac-table ta-edit"><thead><tr><th>Dòng</th><th>Ngày</th><th>Từ</th><th>Đến</th><th>Nghỉ</th><th>Mã CV</th><th>Dự án</th><th>WBS</th><th>Ghi chú · kết quả kiểm tra</th><th></th></tr></thead><tbody>
      ${rows.map(r => { const x = a.per.get(r.id) || { issues: [], warns: [], bd: {} }, del = d.del.has(r.id), all = [...x.issues, ...x.warns];
        const msg = (i, cls, mark) => `<div class="${cls}">${mark} ${esc(i.t)}${del ? '' : fixBtn(i.fix, `data-rfix="${r.id}" data-k="${all.indexOf(i)}"`)}</div>`;
        return `<tr data-r="${r.id}" class="${del ? 'del' : x.issues.length ? 'bad' : ''}">
        <td class="ck-rn">${r.row || ''}</td>
        <td><input type="date" data-f="date" value="${esc(r.date)}"></td><td><input type="time" data-f="startTime" value="${esc(r.startTime)}"></td><td><input type="time" data-f="endTime" value="${esc(r.endTime)}"></td>
        <td><input type="number" min="0" step="0.5" data-f="breakTime" value="${esc(r.breakTime)}" style="width:58px"></td>
        <td><select data-f="activityCode">${actOptions(r.activityCode)}</select></td>
        <td class="wide"><input data-f="projectName" value="${esc(r.projectName)}"></td><td><input data-f="workNumber" value="${esc(r.workNumber)}" style="width:110px"></td>
        <td class="wide"><input data-f="remarks" value="${esc(r.remarks)}">${del ? '<div class="wrn">Đã bỏ — không có trong file chuẩn hoá</div>' : x.issues.map(i => msg(i, 'iss', '✗')).join('') + x.warns.map(i => msg(i, 'wrn', '⚠')).join('')}
          ${del ? '' : `<div class="up-bd">${Object.keys(x.bd).map(k => `<span class="${k === 'NORMAL' ? '' : 'ot'}">${k === 'NORMAL' ? 'Thường' : k} ${fmtH(x.bd[k])}</span>`).join('')}</div>`}</td>
        <td><button class="btn small" data-del title="${del ? 'Khôi phục dòng' : 'Bỏ dòng'}">${del ? '↩' : '🗑'}</button></td></tr>`; }).join('')}
      ${rows.length ? '' : `<tr><td colspan="10" class="ac-note">${d.onlyBad ? 'Không có dòng nào có lỗi / cảnh báo.' : 'Không có dòng chấm công.'}</td></tr>`}
      </tbody></table></div></section>`;
  }
  function render() {
    $('cards').innerHTML = (docs.length ? '<h2 class="ck-h2">2. Kết quả kiểm tra và chỉnh sửa</h2>' : '') + docs.map(cardHtml).join('');
  }

  // ---------- tải file chuẩn hoá ----------
  async function download(d, btn) {
    btn.disabled = true; const old = btn.textContent; btn.textContent = 'Đang tạo file…';
    try {
      await needExcel();
      const x = C.exportData(d);
      if (!x.entries.length) throw new Error('không có dòng chấm công nào có ngày hợp lệ');
      if (!x.month) throw new Error('chưa có kỳ lương — chọn tháng ở ô "Kỳ lương"');
      const resp = await fetch('../timesheet/' + TS.TEMPLATE);
      if (!resp.ok) throw new Error('không tải được file mẫu bảng chấm công (HTTP ' + resp.status + ')');
      const f = await TS.buildTimesheet(ExcelJS, await resp.arrayBuffer(), x);
      const url = URL.createObjectURL(new Blob([f.buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
      const a = document.createElement('a'); a.href = url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      toast(`✓ Đã tạo ${f.name}${d.a && d.a.nErr ? ` — còn ${d.a.nErr} lỗi chưa sửa` : ''}`);
    } catch (e) { toast('✗ Không tạo được file: ' + e.message); }
    finally { btn.disabled = false; btn.textContent = old; }
  }

  // ---------- sự kiện ----------
  const docOf = (el) => docs.find(d => d.id === +el.closest('[data-c]').dataset.c);
  function wire() {
    $('fFiles').addEventListener('change', (ev) => { const f = [...ev.target.files]; ev.target.value = ''; if (f.length) readFiles(f); });
    const drop = $('drop');
    ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, (ev) => { ev.preventDefault(); drop.classList.add('on'); }));
    ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, () => drop.classList.remove('on')));
    drop.addEventListener('drop', (ev) => { ev.preventDefault(); const f = [...(ev.dataTransfer && ev.dataTransfer.files || [])]; if (f.length) readFiles(f); });

    const cardsEl = $('cards');
    cardsEl.addEventListener('click', (ev) => {
      const rm = ev.target.closest('[data-rm]'); if (rm) { docs = docs.filter(d => d.id !== +rm.dataset.rm); render(); return; }
      const del = ev.target.closest('[data-del]'); if (del) { const d = docOf(del), id = +del.closest('tr').dataset.r; if (d.del.has(id)) d.del.delete(id); else d.del.add(id); render(); return; }
      const rf = ev.target.closest('[data-rfix]');
      if (rf) { const d = docOf(rf), x = d.a.per.get(+rf.dataset.rfix), i = x && [...x.issues, ...x.warns][+rf.dataset.k]; if (i && i.fix) { i.fix.apply(); render(); } return; }
      const ff = ev.target.closest('[data-ffix]');
      if (ff) { const d = docOf(ff), x = d.a.file[+ff.dataset.ffix]; if (x && x.fix) { x.fix.apply(); render(); } return; }
      const fa = ev.target.closest('[data-fixall]');
      if (fa) { const d = docOf(fa), n = C.applyAll(d); render(); toast(`Đã áp dụng ${n} gợi ý — xem lại rồi tải file đã chuẩn hoá.`); return; }
      const dl = ev.target.closest('[data-dl]'); if (dl) download(docOf(dl), dl);
    });
    cardsEl.addEventListener('change', (ev) => {
      const el = ev.target, d = el.closest('[data-c]') && docOf(el); if (!d) return;
      if (el.matches('[data-only]')) d.onlyBad = el.checked;
      else if (el.dataset.h) d[el.dataset.h] = el.value.trim();
      else if (el.dataset.f) {
        const r = d.rows.find(x => x.id === +el.closest('tr').dataset.r); if (!r) return;
        r[el.dataset.f] = el.value;
        if (['date', 'startTime', 'endTime', 'breakTime', 'activityCode'].includes(el.dataset.f)) r.excel = null;   // đã sửa giờ → không so với số giờ ghi trong file nữa
        if (el.dataset.f === 'activityCode') r.marks = el.value ? [el.value] : [];
        if (el.dataset.f === 'activityCode' && el.value === '6090') { r.startTime = ''; r.endTime = ''; r.breakTime = '0'; }
      } else return;
      render();
    });
  }
  wire();
})();
