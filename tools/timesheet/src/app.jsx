        const { useState, useEffect, useMemo, useCallback, useRef } = React;

        // --- ICONS ---
        const Icons = {
            Settings: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>,
            Download: () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
            Plus: () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
            Trash: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>,
            Edit: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
            Cloud: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"></path></svg>,
            Refresh: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>,
            Upload: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>,
            Database: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path></svg>,
            Calendar: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4.5" width="18" height="16.5" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/></svg>,
            ChevronLeft: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>,
            ChevronRight: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>,
            X: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
            Mail: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2.5" y="4.5" width="19" height="15" rx="2"/><path d="M3 6.5l9 6.5 9-6.5"/></svg>,
            Chart: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18"/><rect x="7" y="12" width="3" height="6" rx="1"/><rect x="12" y="8" width="3" height="10" rx="1"/><rect x="17" y="5" width="3" height="13" rx="1"/></svg>,
            Alert: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        };

        // --- DATA CONFIG ---
        // Loại giờ = cột G, I..O của mẫu bảng chấm công; tỷ lệ theo Điều 98 BLLĐ 2019 + Điều 57 NĐ 145/2020 (xem labor.js)
        const OT_TYPES = [
            { code: 'NORMAL', label: 'Giờ công thường', short: 'Giờ thường' },
            { code: 'OT1', label: 'OT1 — Ngày thường, ban ngày (150%)', short: 'OT1 · 150%' },
            { code: 'OT2', label: 'OT2 — Ngày nghỉ hằng tuần, ban ngày (200%)', short: 'OT2 · 200%' },
            { code: 'OT3', label: 'OT3 — Ngày lễ, Tết, ban ngày (300%)', short: 'OT3 · 300%' },
            { code: 'OT4', label: 'OT4 — Đêm ngày thường (200%)', short: 'OT4 · 200%' },
            { code: 'OT5', label: 'OT5 — Đêm ngày nghỉ hằng tuần (270%)', short: 'OT5 · 270%' },
            { code: 'OT6', label: 'OT6 — Đêm ngày lễ, Tết (390%)', short: 'OT6 · 390%' },
            { code: 'OT7', label: 'OT7 — Đêm ngày thường, đã làm thêm 17:00–22:00 (210%)', short: 'OT7 · 210%' },
        ];

        // Ngày nghỉ lễ, Tết tự tính theo Bộ luật Lao động (âm lịch, nghỉ bù, 24/11 từ 2026) — xem labor.js.
        // `sch` = lịch làm việc của người dùng (quyết định ngày nghỉ hằng tuần → ngày nghỉ bù).
        const holidayOf = (dateStr, sch) => (dateStr ? LaborVN.holidayInfo(dateStr, sch) : null);
        const isVietnameseHoliday = (dateStr, sch) => !!holidayOf(dateStr, sch);

        const HR_WORK_NUMBERS = ['PAID LEAVE', 'UNPAID LEAVE', 'TRAINING-NI', 'TRAINING-EI', 'MEETINGS'];

        // Danh mục công việc theo mẫu bảng công Schindler. Vị trí cột "x" khi xuất / đọc Excel do tsexcel.js quyết định (TsExcel.ACT_COL).
        const ACTIVITY_META = [
            { id: '100', code: '100', cat: 'NI', desc: '100 - Travel (thời gian đi đường đến công trình tỉnh)' },
            { id: '1193', code: '1193', cat: 'NI', desc: '1193 - NI Quality hour ( pre-work)' },
            { id: '1110', code: '1110', cat: 'NI', desc: '1110 - NI Prod. Hours Fitter (thời gian lắp đặt)' },
            { id: '1731', code: '1731', cat: 'NI', desc: '1731 - T&C (Thời gian thử nghiệm và vận hành)' },
            { id: '1194', code: '1194', cat: 'NI', desc: '1194 - NI Quality Hour ( open item) (Thời gian sửa lỗi và các hạng mục dỡ dang)' },
            { id: '1720', code: '1720', cat: 'NI', desc: '1720 - NI Inspection (NI/EI handover) - Kiểm tra công trường' },
            { id: '1900', code: '1900', cat: 'Other', desc: '1900 - Customer Legal Audit' },
            { id: '1191', code: '1191', cat: 'NI', desc: '1191 - Temporary Maintenance (trực Bảo trì tạm thời trước khi bàn giao EI)' },
            { id: '1192-0', code: '1192-0', cat: 'NI', desc: '1192-0 - NI Quality hours-logistics' },
            { id: '1192-1', code: '1192-1', cat: 'NI', desc: '1192-1 - NI Quality hours-Material / FI / LPCA / Site Cause' },
            { id: '1393', code: '1393', cat: 'MOD', desc: '1393 - MOD Quality hour ( Pre-work)' },
            { id: '1394', code: '1394', cat: 'MOD', desc: '1394 - MOD Quality Hour ( open item)' },
            { id: '1310', code: '1310', cat: 'MOD', desc: '1310 - MOD Prod. Hours Fitter' },
            { id: '1392-0', code: '1392-0', cat: 'MOD', desc: '1392-0 - MOD Quality hours - Logistics' },
            { id: '1400', code: '1400', cat: 'EI', desc: '1400 - Maintenance (Bảo trì)' },
            { id: '1500', code: '1500', cat: 'EI', desc: '1500 - Call back' },
            { id: '1600', code: '1600', cat: 'EI', desc: '1600 - Repair' },
            { id: '1710', code: '1710', cat: 'TF', desc: '1710 - SAIS Acceptance Test' },
            { id: '1715', code: '1715', cat: 'TF', desc: '1715 - SAIS Re-Inspection' },
            { id: '1725', code: '1725', cat: 'TF', desc: '1725 - CPSI' },
            { id: '1700', code: '1700', cat: 'SAF', desc: '1700 - Safety' },
            { id: '5010', code: '5010', cat: 'HR', desc: '5010 - Meetings (Họp)' },
            { id: '5021', code: '5021', cat: 'HR', desc: '5021 - Training-Classroom (Huấn luyện - trong lớp)' },
            { id: '5022', code: '5022', cat: 'HR', desc: '5022 - Training-On the job (Huấn luyện tại công trường)' },
            { id: '5040', code: '5040', cat: 'HR', desc: '5040 - Other Administrative Task (nhiệm vụ khác không thuộc công trình)' },
            { id: '5060', code: '5060', cat: 'HR', desc: '5060 - Safety / Tools Box Meeting (Họp giao ban an toàn)' },
            { id: '5090', code: '5090', cat: 'NI', desc: '5090/ ES1 (NI) Supervisor, Safety, Travelling time' },
            { id: '6010', code: '6010', cat: 'HR', desc: '6010/1 - Holiday / Public Holiday / Annual Leave day/hr (Nghỉ hưởng lương)' },
            { id: '6020', code: '6020', cat: 'HR', desc: '6020 - Illness (day) / Medical / Accident (nghỉ ốm, nghỉ tai nạn)' },
            { id: '6090', code: '6090', cat: 'HR', desc: '6090 - Unpaid leave (Nghỉ không hưởng lương)' }
        ];

        // --- FIXED FUNCTION: MANUAL DATE STRING CONSTRUCTION ---
        const toLocalISOString = (date) => {
            const y = date.getFullYear();
            const m = String(date.getMonth() + 1).padStart(2, '0');
            const d = String(date.getDate()).padStart(2, '0');
            return `${y}-${m}-${d}`;
        };

        // Today's date in the user's local timezone (avoids UTC off-by-one at night/morning)
        const getTodayLocal = () => toLocalISOString(new Date());

        // Add n days to a YYYY-MM-DD string, staying in local time (TZ-safe)
        const addDaysLocal = (dateStr, n) => {
            const [y, m, d] = dateStr.split('-').map(Number);
            return toLocalISOString(new Date(y, m - 1, d + n));
        };

        // Danh sách Dự án lấy CHUNG với "Thống kê giờ công dự án": đọc kho dữ liệu trên máy
        // (IndexedDB do js/db.js quản lý, được làm mới từ Google Drive). WBS = Work Number.
        const loadSharedProjects = async () => {
            if (typeof DB === 'undefined') return [];
            const rows = await DB.getAll('projects').catch(() => []);
            return rows
                .map(p => ({ workNumber: String(p.wbs == null ? '' : p.wbs).trim(), projectName: String(p.projectName == null ? '' : p.projectName).trim() }))
                .filter(p => p.workNumber && p.projectName)
                .sort((a, b) => a.projectName.localeCompare(b.projectName, 'vi'));
        };

        // ExcelJS (~1 MB) và mẫu bảng chấm công chỉ cần khi XUẤT EXCEL → tải lúc đó
        // để mở Timesheet nhanh hơn (đã cài sẵn cho chế độ ngoại tuyến trong sw.js).
        const EXCELJS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js';
        const loadScript = (src) => new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = src;
            s.onload = resolve;
            s.onerror = () => reject(new Error('không tải được thư viện Excel'));
            document.head.appendChild(s);
        });
        let excelJsLoading = null;
        const ensureExcelJS = () => {
            if (window.ExcelJS) return Promise.resolve();
            excelJsLoading = excelJsLoading || loadScript(EXCELJS_URL).catch(e => { excelJsLoading = null; throw e; });
            return excelJsLoading;
        };
        // Mẫu bảng chấm công chính thức (Schindler, .xlsx trắng) nằm cạnh trang: ts-template.xlsx
        const getTemplateBuffer = async () => {
            const res = await fetch(TsExcel.TEMPLATE);
            if (!res.ok) throw new Error('không tải được mẫu bảng chấm công (HTTP ' + res.status + ')');
            return res.arrayBuffer();
        };
        const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
        // Mẫu "Bảng phụ cấp xe" (2 sheet: Xăng xe 60K, Phụ cấp Xe đi tỉnh) — điền bằng TsAllowance.fillWorkbook (allowance.js)
        const buildAllowanceFile = async ({ profile, calc, month }) => {
            await ensureExcelJS();
            const res = await fetch('phucap-xe-template.xlsx');
            if (!res.ok) throw new Error('không tải được mẫu bảng phụ cấp xe (HTTP ' + res.status + ')');
            const wb = new ExcelJS.Workbook();
            await wb.xlsx.load(await res.arrayBuffer());
            TsAllowance.fillWorkbook(wb, { name: profile.name, empId: profile.empId, computed: calc, date: getTodayLocal() });
            const buffer = await wb.xlsx.writeBuffer();
            return { blob: new Blob([buffer], { type: XLSX_MIME }), name: TsAllowance.fileName(profile.name, month) };
        };
        const cloneStyle = (s) => (s ? JSON.parse(JSON.stringify(s)) : {});
        // Ngày ghi vào Excel PHẢI tạo theo UTC: ExcelJS đổi Date sang số ngày Excel theo giờ UTC.
        // new Date(y, m-1, d) là 0 giờ GIỜ MÁY — ở Việt Nam (UTC+7) = 17 giờ hôm TRƯỚC theo UTC → Excel lùi 1 ngày
        // (cả cột Thứ / giờ công thường theo ngày cũng sai theo).
        const excelDate = (y, m, d) => new Date(Date.UTC(y, m - 1, d));
        // Column G "Normal Hour" formula from the template (references $E$9=08:00, $F$9=17:00)
        const normalHourFormula = (r) => `IF(D${r}=1,0,IF(AND(E${r}<$E$9,F${r}>$F$9),9-H${r},IF(OR(AND(E${r}<$E$9,F${r}<$E$9),AND(E${r}>$F$9,F${r}>$F$9)),0,IF(AND(E${r}>=$E$9,F${r}<=$F$9),(F${r}-E${r})*24-H${r},IF(AND(F${r}>$F$9,E${r}>=$E$9),($F$9-E${r})*24-H${r},IF(AND(E${r}<$E$9,F${r}<=$F$9),(F${r}-$E$9)*24-H${r}))))))`;

        const getSalaryPeriod = (monthStr) => {
            if(!monthStr) return { start: '', end: '', label: '' };
            const [year, month] = monthStr.split('-').map(Number);
            
            // Salary Period: 16th Prev Month -> 15th Current Month
            // Use local dates, avoid UTC conversion
            const startDate = new Date(year, month - 2, 16);
            const endDate = new Date(year, month - 1, 15);
            
            const startDateStr = toLocalISOString(startDate); // FIXED
            const endDateStr = toLocalISOString(endDate);     // FIXED
            
            const formatDate = (d) => `${d.getDate()}/${d.getMonth()+1}/${d.getFullYear()}`;
            return { start: startDateStr, end: endDateStr, label: `${formatDate(startDate)} - ${formatDate(endDate)}` };
        };

        const timeToExcel = (timeStr) => {
            if (!timeStr) return 0;
            const [h, m] = timeStr.split(':').map(Number);
            return (h + m/60) / 24;
        };

        const calculateHours = (start, end, breakTime) => {
            if(!start || !end) return 0;
            const [h1, m1] = start.split(':').map(Number);
            const [h2, m2] = end.split(':').map(Number);
            let diff = (h2 + m2/60) - (h1 + m1/60);
            if(diff < 0) diff += 24; 
            return Math.max(0, diff - (parseFloat(breakTime) || 0));
        };

        const formatMonthVietnamese = (yyyy_mm) => {
            if(!yyyy_mm) return "";
            const [y, m] = yyyy_mm.split('-');
            return `Tháng ${parseInt(m)}`;
        };

        const normalizeString = (str) => str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
        const removeAccents = (str) => normalizeString(str).replace(/\s+/g, '_');
        // ================================================================
        //   GIAO DIỆN (responsive: điện thoại · tablet · máy tính)
        // ================================================================
        const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
        const WEEKDAYS_LONG = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
        const parseLocal = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
        const weekdayOf = (s) => parseLocal(s).getDay();
        const fmtDM = (s) => { const [, m, d] = s.split('-'); return `${d}/${m}`; };
        const fmtDMY = (s) => s.split('-').reverse().join('/');
        const fmtH = (h) => (Math.round(h * 10) / 10).toLocaleString('vi-VN', { maximumFractionDigits: 1 });
        const entryHours = (e) => calculateHours(e.startTime, e.endTime, e.breakTime);
        const otLabel = (code) => (OT_TYPES.find(t => t.code === code) || {}).label || code;
        const otShort = (code) => (OT_TYPES.find(t => t.code === code) || {}).short || code;
        const scheduleOf = (profile) => (profile && LaborVN.SCHEDULES[profile.schedule] ? profile.schedule : LaborVN.DEFAULT_SCHEDULE);
        // Giờ công từng loại của mỗi dòng: dòng "tự động" chia theo luật, dòng cũ / chọn tay giữ loại đã chọn
        const breakdownsOf = (entries, sch) => LaborVN.breakdownAll(entries, sch, entryHours);
        const sumBd = (bd) => Object.values(bd || {}).reduce((a, b) => a + b, 0);
        // Kỳ lương tháng M = 16/(M-1) → 15/M, nên từ ngày 16 trở đi thuộc kỳ của tháng sau
        const periodMonthOf = (dateStr) => {
            const d = parseLocal(dateStr);
            if (d.getDate() >= 16) d.setMonth(d.getMonth() + 1, 1);
            return toLocalISOString(d).slice(0, 7);
        };
        const shiftMonth = (ym, n) => { const [y, m] = ym.split('-').map(Number); return toLocalISOString(new Date(y, m - 1 + n, 1)).slice(0, 7); };
        const daysBetween = (start, end) => { const out = []; for (let d = start; d <= end; d = addDaysLocal(d, 1)) out.push(d); return out; };
        // ngày phải chấm công: T2–T6 (thêm T7 nếu làm cả T7), trừ ngày lễ / nghỉ bù
        const isWorkday = (s, sch) => { const w = weekdayOf(s); return w >= 1 && (w <= 5 || (w === 6 && sch === 'mon-sat')) && !isVietnameseHoliday(s, sch); };
        const finePointer = () => !!(window.matchMedia && matchMedia('(pointer: fine)').matches);
        // Bản máy chủ (Cloudflare): Timesheet đồng bộ lên máy chủ theo kỳ lương (xem tssync.js); bản github.io: chỉ trên máy
        const SERVER = typeof Session !== 'undefined' && !!Session.SERVER && typeof TsSync !== 'undefined';
        // Giám sát (Site Sup / Quản lý dự án): chỉ chấm giờ OT, đăng ký OT trước khi làm, Quản lý dự án duyệt, bảng công cuối kỳ nộp thẳng Quản lý dự án
        const IS_LEAD = SERVER && (() => { try { return Session.roles(Session.current()).some(r => r === 'sitesup' || r === 'pm'); } catch (e) { return false; } })();
        const SALARY_KEY = 'ts_salary_v1';      // lương cơ bản: chỉ lưu trên máy này, không đồng bộ, không nằm trong sao lưu / báo cáo / email
        // tên trạng thái dùng chung toàn bộ công cụ (js/status.js — hệ thiết kế NI)
        const STATUS_LABEL = (window.NiStatus && window.NiStatus.MAP) ? Object.fromEntries(Object.keys(window.NiStatus.MAP).map(k => [k, window.NiStatus.label(k)]))
            : { draft: 'Đang chấm', submitted: 'Chờ Site Sup', sitesup_ok: 'Chờ QLDA', pm_ok: 'Chờ Admin xử lý', approved: 'Đã duyệt xong', rejected: 'Bị trả lại' };
        const sameEntries = (a, b) => {
            if (a.length !== b.length) return false;
            const m = new Map(a.map(e => [String(e.id), JSON.stringify(e)]));
            return b.every(e => m.get(String(e.id)) === JSON.stringify(e));
        };
        const DEFAULT_PROFILE = { name: '', empId: '', position: '', dept: 'NI', sheetId: '1OuwcTThIkpC_871JIv_D5fd29-jPsoqwsyP55AFAd_I' };

        const inputCls = 'w-full h-11 rounded-lg border border-slate-300 bg-white px-3 text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 disabled:bg-slate-50';
        const btnGhost = 'inline-flex items-center justify-center gap-2 h-10 px-3 rounded-lg border border-slate-300 bg-white text-slate-700 font-medium hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-60';
        const btnPrimary = 'inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-blue-700 text-white font-semibold hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60';

        function App() {
            const [entries, setEntries] = useState([]);
            // Đọc ngay khi mở (không đợi useEffect) để thẻ Thông tin nhân viên hiện đúng từ lần vẽ đầu.
            // Bộ công cụ: điền sẵn họ tên / mã NV / chức vụ từ phiên đăng nhập — chỉ điền ô còn trống.
            const [profile, setProfile] = useState(() => {
                let p = DEFAULT_PROFILE;
                try { const saved = localStorage.getItem('ts_profile_v28'); if (saved) p = JSON.parse(saved); } catch (e) { /* bỏ qua */ }
                const who = (typeof Session !== 'undefined') ? Session.current() : null;
                if (who && !who.admin) p = { ...p, name: p.name || who.name, empId: p.empId || who.empId, position: p.position || who.position };
                return p;
            });
            const [projects, setProjects] = useState([]);
            // Dự án / WBS fitter tự gõ (chưa có trong danh sách dự án chung): nhớ RIÊNG cho từng người (theo mã nhân viên, trên máy này) để lần sau chọn lại, không dùng chung với người khác
            const myProjKey = 'ts_myproj_v1:' + String(profile.empId || '').trim().toLowerCase();
            const [myProj, setMyProj] = useState([]);
            useEffect(() => { try { const l = JSON.parse(localStorage.getItem(myProjKey) || '[]'); setMyProj(Array.isArray(l) ? l : []); } catch (e) { setMyProj([]); } }, [myProjKey]);
            const rememberProject = (data) => {
                const act = ACTIVITY_META.find(a => a.id === data.activityCode);
                const name = String(data.projectName || '').trim(), wbs = String(data.workNumber || '').trim();
                if ((!name && !wbs) || (act && act.cat === 'HR') || HR_WORK_NUMBERS.includes(wbs)) return;
                const kw = normalizeString(wbs), kn = normalizeString(name);
                if (wbs && projects.some(p => normalizeString(p.workNumber) === kw)) return;       // đã có trong danh sách chung
                setMyProj(prev => {
                    const next = [{ projectName: name, workNumber: wbs }, ...prev.filter(p => !(normalizeString(p.workNumber || '') === kw && normalizeString(p.projectName || '') === kn))].slice(0, 100);
                    try { localStorage.setItem(myProjKey, JSON.stringify(next)); } catch (e) { /* bộ nhớ đầy / bị chặn: bỏ qua */ }
                    return next;
                });
            };
            const allProjects = useMemo(() => [...myProj.filter(m => m && (m.workNumber || m.projectName)).map(m => ({ ...m, mine: true })), ...projects], [projects, myProj]);
            // Mặc định mở KỲ LƯƠNG ĐANG DIỄN RA (chứa hôm nay) — chấm công hôm nay hiện ngay trong danh sách
            const [currentMonth, setCurrentMonth] = useState(periodMonthOf(getTodayLocal()));
            const [drawer, setDrawer] = useState(null); // null | {type:'form', entry, date, key} | {type:'settings'}
            const [reportOpen, setReportOpen] = useState(false); // báo cáo tổng quan cho giám sát
            const [syncInfo, setSyncInfo] = useState({ state: SERVER ? 'syncing' : 'off', at: '', error: '' });
            const [docStatuses, setDocStatuses] = useState({});
            const [docNotes, setDocNotes] = useState({});
            const [docAdmin, setDocAdmin] = useState({});       // { period: {by, at, note} } — lần sửa gần nhất của quản trị viên
            const [docAmend, setDocAmend] = useState({});       // { period: {rev, from, note, at} | null } — đang điều chỉnh bảng công đã nộp / đã duyệt
            const [submitting, setSubmitting] = useState(false);
            const entriesRef = useRef([]);
            // Phụ cấp xe theo kỳ: { 'YYYY-MM': { rows, u } } — trên máy + đồng bộ cùng bảng công của kỳ (tssync.js)
            const [allowAll, setAllowAll] = useState(() => { try { return JSON.parse(localStorage.getItem('ts_allow_v1') || '{}') || {}; } catch (e) { return {}; } });
            const allowRef = useRef(allowAll);
            const [allowBusy, setAllowBusy] = useState(false);
            const [exportMenu, setExportMenu] = useState(false);
            const scheduleRef = useRef('');
            const syncTimer = useRef(null);
            // Tăng ca chờ Site Sup duyệt từng ngày + đơn nghỉ (bản máy chủ, xem otleave.js)
            const [otAll, setOtAll] = useState({});        // { 'YYYY-MM': { date: {status, note, by, at, ot, sig} } }
            const [leaves, setLeaves] = useState(null);    // đơn nghỉ của tôi (null: chưa tải)
            const bdsRef = useRef(null);
            // Lương cơ bản (người dùng tự nhập): CHỈ trên máy này — không gửi máy chủ, không nằm trong sao lưu / báo cáo / email
            const [salary, setSalary] = useState(() => { try { return TsIncome.parseMoney(localStorage.getItem(SALARY_KEY)); } catch (e) { return 0; } });
            const saveSalary = (n) => { setSalary(n); try { if (n) localStorage.setItem(SALARY_KEY, String(n)); else localStorage.removeItem(SALARY_KEY); } catch (e) { /* bỏ qua */ } };
            const monthRef = useRef('');
            const [ganttOpen, setGanttOpenRaw] = useState(() => { try { return localStorage.getItem('ts_gantt_open') !== '0'; } catch (e) { return true; } });
            const setGanttOpen = (v) => { setGanttOpenRaw(v); try { localStorage.setItem('ts_gantt_open', v ? '1' : '0'); } catch (e) { /* bỏ qua */ } };
            const [mailFile, setMailFile] = useState(null); // file Excel đính kèm khi Gửi mail: {status, blob, name, error}
            const [supervisorName, setSupervisorName] = useState(''); // giám sát theo EE Data (nếu có trên máy)
            const [dayFilter, setDayFilter] = useState(null);
            const [toast, setToast] = useState(null);
            const [syncStatus, setSyncStatus] = useState('');
            const [projSyncing, setProjSyncing] = useState(false);
            const [projStatus, setProjStatus] = useState(null); // {ok, text} của lần đồng bộ gần nhất
            const [needProjects, setNeedProjects] = useState(false); // máy chưa có danh sách dự án → nhắc (không chặn màn hình)
            // lần tải dữ liệu chung từ Drive gần nhất (trang chủ / Thống kê giờ công / Timesheet đều cập nhật)
            const lastDriveSync = () => (typeof Cloud !== 'undefined' && Cloud.getLastSyncedAt ? Cloud.getLastSyncedAt() : '');
            const [projSyncedAt, setProjSyncedAt] = useState(lastDriveSync);

            useEffect(() => {
                const savedEntries = localStorage.getItem('ts_entries_v28');
                const savedProjects = localStorage.getItem('ts_projects_v28');

                if (savedEntries) setEntries(JSON.parse(savedEntries));
                if (savedProjects) setProjects(JSON.parse(savedProjects));
                // Dự án dùng chung: lấy ngay bản trên máy (cùng dữ liệu với Thống kê giờ công);
                // máy chưa có thì tải từ Google Drive; vẫn không có thì hiện lời nhắc trên trang (vẫn chấm công được).
                (async () => {
                    const shared = await loadSharedProjects();
                    if (shared.length) { setProjects(shared); return; }
                    const { n } = await syncSharedProjects();
                    if (!n && !savedProjects) setNeedProjects(true);
                })();
            }, []);

            useEffect(() => {
                if (typeof DB === 'undefined' || !profile.empId) return;
                DB.getAll('employees').then(list => {
                    const me = (list || []).find(e => String(e.empId).trim().toLowerCase() === String(profile.empId).trim().toLowerCase());
                    setSupervisorName(me && me.supervisor ? String(me.supervisor) : '');
                }).catch(() => {});
            }, [profile.empId, projSyncedAt]); // máy mới: EE Data có sau lần đồng bộ đầu
            useEffect(() => { localStorage.setItem('ts_entries_v28', JSON.stringify(entries)); }, [entries]);
            useEffect(() => { entriesRef.current = entries; }, [entries]);
            useEffect(() => { allowRef.current = allowAll; try { localStorage.setItem('ts_allow_v1', JSON.stringify(allowAll)); } catch (e) { /* hết dung lượng */ } }, [allowAll]);
            useEffect(() => { localStorage.setItem('ts_profile_v28', JSON.stringify(profile)); }, [profile]);

            // ----- tăng ca + đơn nghỉ: gửi các ngày có OT của kỳ đang xem / kỳ hiện tại, nhận trạng thái duyệt -----
            const syncOtLeave = useCallback(async () => {
                if (!SERVER || typeof TsOtLeave === 'undefined') return;
                try {
                    const bd = bdsRef.current, ent = entriesRef.current;
                    if (!bd) return;
                    const periods = [...new Set([monthRef.current, periodMonthOf(getTodayLocal())].filter(Boolean))];
                    for (const p of periods) {
                        const r = getSalaryPeriod(p);
                        const days = TsOtLeave.otDays(ent.filter(e => e.date >= r.start && e.date <= r.end), (e) => bd.get(e.id) || {});
                        const res = await TsSync.request('PUT', '/api/ts/ot/mine', { period: p, days });
                        if (res.status === 200) setOtAll(prev => ({ ...prev, [p]: res.data.days || {} }));
                    }
                    const lv = await TsSync.request('GET', '/api/ts/leave/mine');
                    if (lv.status === 200) setLeaves(lv.data.leaves || []);
                } catch (e) { /* mất mạng: thử lại lần đồng bộ sau */ }
            }, []);

            // ----- đồng bộ máy chủ (chỉ bản Cloudflare) -----
            const [histMsg, setHistMsg] = useState('');
            const reloadHistory = useCallback(() => { setHistMsg(''); runSyncRef.current({ history: true }); }, []);
            const runSyncRef = useRef(null);
            const runSync = useCallback(async (opt) => {
                if (!SERVER) return;
                const history = !!(opt && opt.history === true);
                setSyncInfo(i => ({ ...i, state: 'syncing' }));
                const r = await TsSync.sync({
                    history,
                    getSch: () => scheduleRef.current,
                    getEntries: () => entriesRef.current,
                    onMerged: (p, merged, startedAt) => setEntries(prev => {
                        const next = TsSync.applyChanges(prev, p, merged, startedAt);
                        if (sameEntries(prev, next)) return prev;
                        entriesRef.current = next;
                        return next;
                    }),
                    getAllow: (p) => allowRef.current[p] || null,
                    onAllow: (p, a) => setAllowAll(prev => {
                        if (prev[p] && (Number(prev[p].u) || 0) > (Number(a && a.u) || 0)) return prev;   // vừa sửa tiếp trong lúc đồng bộ → giữ
                        const next = { ...prev, [p]: a };
                        allowRef.current = next;
                        return next;
                    }),
                });
                if (r.statuses) setDocStatuses(prev => ({ ...prev, ...r.statuses }));
                if (r.notes) setDocNotes(prev => ({ ...prev, ...r.notes }));
                if (r.admin) setDocAdmin(prev => ({ ...prev, ...r.admin }));
                if (r.amend) setDocAmend(prev => ({ ...prev, ...r.amend }));
                if (history) setHistMsg(r.ok ? `✓ Đã tải lại lịch sử: ${Object.keys(r.statuses || {}).length} kỳ trên máy chủ` : '');
                setSyncInfo(r.ok ? { state: 'ok', at: new Date().toISOString(), error: '' }
                    : r.offline ? { state: 'offline', at: '', error: '' } : { state: 'error', at: '', error: r.error || 'Không đồng bộ được' });
                if (r.ok) setTimeout(syncOtLeave, 50);     // sau khi bảng công đã gộp xong (giờ OT tính trên bản mới nhất)
            }, []);
            runSyncRef.current = runSync;
            const scheduleSync = useCallback((ms = 2500) => {
                if (!SERVER) return;
                clearTimeout(syncTimer.current);
                syncTimer.current = setTimeout(runSync, ms);
            }, [runSync]);
            useEffect(() => {
                if (!SERVER) return;
                runSync();
                const onOnline = () => runSync();
                const onVisible = () => { if (document.visibilityState === 'visible') runSync(); };
                window.addEventListener('online', onOnline);
                document.addEventListener('visibilitychange', onVisible);
                const iv = setInterval(runSync, 90000);
                return () => { window.removeEventListener('online', onOnline); document.removeEventListener('visibilitychange', onVisible); clearInterval(iv); clearTimeout(syncTimer.current); };
            }, []);
            useEffect(() => { localStorage.setItem('ts_projects_v28', JSON.stringify(projects)); }, [projects]);
            useEffect(() => {
                if (!toast) return;
                const t = setTimeout(() => setToast(null), 6000);
                return () => clearTimeout(t);
            }, [toast]);

            const period = useMemo(() => getSalaryPeriod(currentMonth), [currentMonth]);
            const monthlyEntries = useMemo(() => {
                // IMPORTANT: String comparison works correctly for YYYY-MM-DD
                return entries.filter(e => e.date >= period.start && e.date <= period.end)
                              .sort((a, b) => b.date.localeCompare(a.date) || String(a.startTime || '').localeCompare(String(b.startTime || '')));
            }, [entries, period]);

            scheduleRef.current = scheduleOf(profile);
            const periodStatus = (SERVER && docStatuses[currentMonth]) || 'draft';
            const locked = SERVER && TsSync.LOCKED.includes(periodStatus);
            const sch = scheduleOf(profile);
            // giờ thường / OT từng loại của mọi dòng (tính trên toàn bộ dữ liệu: OT7 cần biết các dòng cùng ngày)
            const bds = useMemo(() => breakdownsOf(entries, sch), [entries, sch]);
            const bdOf = (e) => bds.get(e.id) || {};
            bdsRef.current = bds; monthRef.current = currentMonth;
            useEffect(() => { if (SERVER && syncInfo.state === 'ok') syncOtLeave(); }, [currentMonth]);
            // trạng thái duyệt tăng ca từng ngày của kỳ đang xem: so dấu vân tay với bản máy chủ đã nhận
            const otView = useMemo(() => {
                if (!SERVER || typeof TsOtLeave === 'undefined') return { days: [], byDate: {}, ok: true, count: {} };
                const srv = otAll[currentMonth] || {};
                const days = TsOtLeave.otDays(monthlyEntries, bdOf).map(d => {
                    const r = srv[d.date];
                    return { ...d, status: r && r.sig === d.sig ? r.status : 'unsent', note: r && r.sig === d.sig ? r.note : '', by: r && r.sig === d.sig ? r.by : '' };
                });
                const byDate = {}, count = { approved: 0, pending: 0, rejected: 0, unsent: 0 };
                days.forEach(d => { byDate[d.date] = d; count[d.status]++; });
                return { days, byDate, count, ok: days.every(d => d.status === 'approved') };
            }, [monthlyEntries, bds, otAll, currentMonth]);
            // giám sát: các ngày còn dòng giờ thường (không được nộp)
            const leadNormal = useMemo(() => !IS_LEAD ? [] : [...new Set(monthlyEntries.filter(e => !LaborVN.LEAVE_CODES.includes(String(e.activityCode)) && (bdOf(e).NORMAL || 0) > 0.01).map(e => e.date))].sort(),
                [monthlyEntries, bds]);
            const dayTotals = useMemo(() => {
                const t = {};
                monthlyEntries.forEach(e => {
                    const d = t[e.date] || (t[e.date] = { hours: 0, ot: false, count: 0 });
                    const bd = bdOf(e);
                    d.hours += sumBd(bd); d.count++; if (Object.keys(bd).some(k => k !== 'NORMAL')) d.ot = true;
                });
                return t;
            }, [monthlyEntries, bds]);

            const stats = useMemo(() => {
                let normal = 0, ot = 0; const byOt = {};
                monthlyEntries.forEach(e => {
                    const bd = bdOf(e);
                    Object.keys(bd).forEach(k => {
                        if (k === 'NORMAL') normal += bd[k]; else { ot += bd[k]; byOt[k] = (byOt[k] || 0) + bd[k]; }
                    });
                });
                // ngày làm việc (không phải ngày lễ / nghỉ bù) đã qua trong kỳ mà chưa chấm công
                const today = getTodayLocal();
                const last = period.end < today ? period.end : today;
                // giám sát chỉ chấm OT nên không có "ngày chưa chấm"
                const missing = !IS_LEAD && period.start <= last ? daysBetween(period.start, last).filter(d => isWorkday(d, sch) && !dayTotals[d]) : [];
                return { normal, ot, total: normal + ot, byOt, days: Object.keys(dayTotals).length, missing };
            }, [monthlyEntries, dayTotals, period, bds, sch]);
            const holidays = useMemo(() => LaborVN.holidaysBetween(period.start, period.end, sch), [period, sch]);
            const allow = allowAll[currentMonth] || null;
            const allowCalc = useMemo(() => TsAllowance.compute(monthlyEntries, allow, period), [monthlyEntries, allow, period]);
            const allowProjects = useMemo(() => TsAllowance.projectsOf(monthlyEntries, period.start, period.end), [monthlyEntries, period]);

            const visible = dayFilter ? monthlyEntries.filter(e => e.date === dayFilter) : monthlyEntries;

            // Đồng bộ Dự án: tải bản mới nhất từ Google Drive vào kho dùng chung rồi đọc lại.
            // Drive lỗi (mất mạng / hết hạn mức) thì giữ bản đang có trên máy. Trả về {n: số dự án, reason: lỗi}.
            const syncSharedProjects = async () => {
                setProjSyncing(true); setProjStatus(null);
                let reason = '';
                try {
                    if (typeof Cloud !== 'undefined' && Cloud.configured()) await Cloud.loadFromDrive();
                } catch (err) {
                    reason = /QUOTA/.test(err.message) ? 'Google Drive đang giới hạn lượt tải hôm nay' : 'Không tải được từ Google Drive';
                }
                const shared = await loadSharedProjects();
                if (shared.length) setProjects(shared);
                setProjSyncedAt(lastDriveSync());
                setProjSyncing(false);
                setProjStatus({ ok: !reason && shared.length > 0, text: shared.length
                    ? (reason ? `${reason} — đang dùng ${shared.length} dự án đã có trên máy.` : `Đã cập nhật ${shared.length} dự án.`)
                    : (reason ? `${reason}. Vui lòng thử lại sau.` : 'Chưa có dữ liệu Dự án — vui lòng liên hệ quản trị viên.') });
                return { n: shared.length, reason };
            };
            const handleSyncProjects = async () => {
                const { n, reason } = await syncSharedProjects();
                if (n && !reason) showToast(`Đã cập nhật ${n} dự án.`);
            };

            const showToast = (message, action) => setToast({ message, action, id: Date.now() });
            const changeMonth = (m) => { setCurrentMonth(m); setDayFilter(null); };
            const closeDrawer = () => setDrawer(null);

            // đang điều chỉnh: chỉ sửa được các ngày từ ngày nộp (lần đầu) đến hết kỳ — các ngày đã chấm trước
            const amendNow = SERVER && (periodStatus === 'draft' || periodStatus === 'rejected') ? docAmend[currentMonth] : null;
            const amendSince = amendNow && amendNow.since && amendNow.since > period.start ? amendNow.since : '';
            const beforeSince = (d) => !!amendSince && !!d && d < amendSince && TsSync.periodOf(d) === currentMonth;
            const sinceMsg = () => showToast(`Đang điều chỉnh: chỉ sửa được các ngày từ ${fmtDM(amendSince)} (ngày nộp bảng công) đến ${fmtDM(period.end)}. Ngày trước đó đã chấm theo thực tế lúc nộp — cần sửa thì liên hệ giám sát / Admin.`);
            const lockedMsg = () => showToast('Kỳ lương này đã nộp / đã duyệt nên đang khoá. Thực tế khác so với đã chấm thì bấm "Điều chỉnh bảng công" (ở thanh trạng thái kỳ) để sửa lại rồi nộp duyệt lại.',
                SERVER && TsSync.AMENDABLE.includes(periodStatus) ? { label: 'Điều chỉnh', run: () => openAmend() } : undefined);

            // Ngày lễ theo quy định VN (labor.js): tự chấm dòng "Nghỉ lễ" (mã 6010 — cột Holiday, WBS PAID LEAVE) cho ngày lễ / nghỉ bù
            // rơi vào ngày làm việc mà chưa có dòng chấm công nào. Mỗi ngày chỉ tự điền MỘT lần trên máy này: người dùng sửa / xoá được
            // (đi làm ngày lễ thì sửa dòng đó thành công việc thực tế — giờ tự tính OT3). Chỉ kỳ hiện tại trở đi, hoặc kỳ cũ đang có chấm công.
            const holKey = 'ts_holauto_v1:' + String(profile.empId || '').trim().toLowerCase();
            useEffect(() => {
                if (IS_LEAD || locked || amendNow) return;
                if (SERVER && syncInfo.state !== 'ok') return;          // đợi bảng công trên máy chủ gộp xong
                const ent = entriesRef.current;
                if (currentMonth < periodMonthOf(getTodayLocal()) && !ent.some(e => e.date >= period.start && e.date <= period.end)) return;
                let done; try { done = new Set(JSON.parse(localStorage.getItem(holKey) || '[]')); } catch (e) { done = new Set(); }
                const have = new Set(ent.map(e => e.date));
                const cand = LaborVN.holidayEntries(period.start, period.end, sch).filter(h => !done.has(h.date));
                if (!cand.length) return;
                const add = cand.filter(h => !have.has(h.date));
                cand.forEach(h => done.add(h.date));
                try { localStorage.setItem(holKey, JSON.stringify([...done].sort().slice(-300))); } catch (e) { /* bộ nhớ bị chặn */ }
                if (!add.length) return;
                const u = Date.now(), base = u * 100 + 50;
                setEntries(prev => [...prev, ...add.map(({ name, ...h }, i) => ({ ...h, id: base + i, u }))]);
                if (SERVER) { TsSync.markDirty(add.map(h => h.date)); scheduleSync(); }
                showToast(`Đã tự chấm ${add.length} ngày nghỉ lễ (${add.map(h => fmtDM(h.date)).join(', ')}) — mã 6010 / PAID LEAVE. Đi làm ngày lễ thì sửa dòng đó.`);
            }, [currentMonth, syncInfo.state, locked, !!amendNow, sch, holKey]);
            const openNewEntry = (date) => {
                if (locked) return lockedMsg();
                if (beforeSince(date)) return sinceMsg();
                let d = date;
                if (!d) { // như trước: ngày kế tiếp ngày chấm công gần nhất (chưa có thì hôm nay)
                    d = getTodayLocal();
                    if (entries.length > 0) d = addDaysLocal(entries.reduce((a, b) => (b.date > a.date ? b : a)).date, 1);
                    if (beforeSince(d)) d = amendSince;
                }
                setDrawer({ type: 'form', entry: null, date: d, key: Date.now() });
            };
            const openEdit = (entry) => { if (locked) return lockedMsg(); if (beforeSince(entry.date)) return sinceMsg(); setDrawer({ type: 'form', entry, date: entry.date, key: Date.now() }); };

            const handleSaveEntry = (formData) => {
                rememberProject(formData);
                const editing = drawer && drawer.entry;
                const u = Date.now();      // thời điểm sửa — dùng để gộp khi sửa trên nhiều máy
                const { bd: _bd, cat: _cat, ae: _ae, rangeTo, skipOff, ...data } = formData;   // phân loại giờ cũ không còn đúng sau khi sửa (gắn lại khi nộp)
                // chấm nhiều ngày liên tiếp: cùng một hoạt động / dự án / giờ cho từng ngày từ data.date đến rangeTo
                if (beforeSince(data.date)) return sinceMsg();
                const dates = (!editing && rangeTo && rangeTo > data.date) ? daysBetween(data.date, rangeTo).filter(d => !skipOff || !(LaborVN.isRestDay(d, sch) || LaborVN.isHoliday(d, sch))).slice(0, 62) : null;
                if (dates) {
                    if (!dates.length) return showToast('Khoảng ngày này toàn ngày nghỉ hằng tuần / ngày lễ — bỏ tick "Bỏ ngày nghỉ" nếu vẫn muốn chấm.');
                    const base = Date.now() * 100;
                    setEntries(prev => [...prev, ...dates.map((d, i) => ({ ...data, date: d, id: base + i, u }))]);
                    if (SERVER) { TsSync.markDirty(dates); scheduleSync(); }
                    setDrawer(null);
                    const pm0 = periodMonthOf(dates[0]); if (pm0 !== currentMonth) changeMonth(pm0);
                    return showToast(`Đã thêm chấm công cho ${dates.length} ngày (${fmtDM(dates[0])} → ${fmtDM(dates[dates.length - 1])}).`);
                }
                if (editing) setEntries(prev => prev.map(e => e.id === editing.id ? { ...data, id: editing.id, u } : e));
                else setEntries(prev => [...prev, { ...data, id: Date.now(), u }]);
                if (SERVER) { TsSync.markDirty(editing && editing.date !== data.date ? [data.date, editing.date] : data.date); scheduleSync(); }
                setDrawer(null);
                const pm = periodMonthOf(data.date); // ngày thuộc kỳ khác → chuyển sang kỳ đó để thấy ngay
                if (pm !== currentMonth) changeMonth(pm);
                let otMsg = '';
                if (SERVER && typeof TsOtLeave !== 'undefined') {   // ngày có tăng ca → nhắc: Site Sup duyệt hằng ngày
                    const next = (editing ? entries.filter(e => e.id !== editing.id) : entries).concat([{ ...data, id: -1 }]);
                    const m = breakdownsOf(next, sch);
                    const d = TsOtLeave.otDays(next.filter(e => e.date === data.date), (e) => m.get(e.id) || {})[0];
                    if (d) otMsg = ` Ngày này có ${fmtH(d.ot)} giờ tăng ca — đã gửi ${IS_LEAD ? 'Quản lý dự án' : 'Site Sup'} duyệt.`;
                }
                showToast(`${editing ? 'Đã cập nhật' : 'Đã thêm'} chấm công ${fmtDMY(data.date)}.${otMsg}`);
            };

            const handleDelete = (entry) => {
                if (locked) return lockedMsg();
                if (beforeSince(entry.date)) return sinceMsg();
                setEntries(prev => prev.filter(e => e.id !== entry.id));
                if (SERVER) { TsSync.markDeleted(entry); TsSync.markDirty(entry.date); scheduleSync(); }
                if (drawer && drawer.entry && drawer.entry.id === entry.id) setDrawer(null);
                showToast(`Đã xóa chấm công ${fmtDMY(entry.date)}.`, { label: 'Hoàn tác', run: () => {
                    setEntries(prev => [...prev, SERVER ? { ...entry, u: Date.now() } : entry]);
                    if (SERVER) { TsSync.unmarkDeleted(entry); TsSync.markDirty(entry.date); scheduleSync(); }
                } });
            };

            // ----- nộp / thu hồi bảng công của kỳ đang xem (bản máy chủ) -----
            const catOf = (code) => (ACTIVITY_META.find(a => a.id === code || a.code === code) || { cat: 'Other' }).cat;
            const settleSync = async () => {      // đẩy hết thay đổi của kỳ lên máy chủ (có thể phải qua vài lượt nếu đang có lượt khác chạy)
                for (let i = 0; i < 4; i++) {
                    await runSync();
                    if (!TsSync.load().dirty[currentMonth]) return true;
                }
                return false;
            };
            // Bấm Nộp: mở bảng xác nhận (tổng giờ + phụ cấp xe nộp kèm); phụ cấp còn lỗi thì phải sửa trước
            const handleSubmit = () => {
                if (!SERVER || submitting) return;
                if (!monthlyEntries.length) return showToast('Kỳ này chưa có dòng chấm công nào để nộp.');
                setDrawer({ type: 'submit', key: Date.now() });
            };
            const doSubmit = async () => {
                if (!SERVER || submitting || !allowCalc.ok || leadNormal.length) return;
                setDrawer(null);
                setSubmitting(true);
                try {
                    const u = Date.now();
                    const stamped = entriesRef.current.map(e => periodMonthOf(e.date) === currentMonth ? { ...e, bd: bdOf(e), cat: catOf(e.activityCode), u } : e);
                    entriesRef.current = stamped; setEntries(stamped);
                    TsSync.markDirty(monthlyEntries.map(e => e.date));
                    if (!(await settleSync())) { showToast('Chưa gửi được bảng công lên máy chủ (mất mạng?). Thử nộp lại khi có mạng.'); return; }
                    const r = await TsSync.submit(currentMonth);
                    if (r.status === 200) { setDocStatuses(prev => ({ ...prev, [currentMonth]: r.data.status || 'submitted' })); setDocNotes(prev => ({ ...prev, [currentMonth]: '' })); showToast(docAmend[currentMonth] ? 'Đã nộp bản điều chỉnh — sau khi Site Sup, QLDA và Admin duyệt, dữ liệu chấm công sẽ được cập nhật.' : 'Đã nộp bảng công cho giám sát.'); }
                    else if (r.status === 409) showToast(r.data.error || 'Bảng công vừa thay đổi — thử nộp lại.');
                    else alert('Không nộp được: ' + (r.data.error || ('lỗi máy chủ ' + r.status)));
                } catch (err) {
                    showToast(err && err.offline ? 'Mất mạng — chưa nộp được. Thử lại khi có mạng.' : ('Không nộp được: ' + (err.message || err)));
                } finally { setSubmitting(false); }
            };
            const handleWithdraw = async () => {
                if (!confirm('Thu hồi bảng công về để sửa tiếp? (Giám sát sẽ không còn thấy bảng công này cho đến khi bạn nộp lại.)')) return;
                try {
                    const r = await TsSync.withdraw(currentMonth);
                    if (r.status === 200) { setDocStatuses(prev => ({ ...prev, [currentMonth]: 'draft' })); showToast('Đã thu hồi bảng công — sửa xong nhớ nộp lại.'); }
                    else if (r.status === 409) showToast((r.data.error || 'Không thu hồi được.') + ' Có thể bấm "Điều chỉnh bảng công" để sửa lại rồi nộp duyệt lại.', { label: 'Điều chỉnh', run: () => openAmend() });
                    else showToast(r.data.error || 'Không thu hồi được.');
                } catch (err) { showToast('Không thu hồi được: ' + (err.message || err)); }
            };
            // ----- điều chỉnh bảng công đã nộp / đã duyệt: chấm trước các ngày cuối kỳ nhưng thực tế khác → sửa lại đúng thực tế,
            // nộp lại qua Site Sup → QLDA → Admin; duyệt xong máy chủ thay dữ liệu Theo dõi giờ công bằng bản điều chỉnh -----
            const openAmend = () => { if (SERVER) setDrawer({ type: 'amend', key: Date.now() }); };
            const doAmend = async (reason) => {
                try {
                    const r = await TsSync.amend(currentMonth, reason);
                    if (r.status === 200) {
                        setDocStatuses(prev => ({ ...prev, [currentMonth]: 'draft' }));
                        setDocNotes(prev => ({ ...prev, [currentMonth]: '' }));
                        setDocAmend(prev => ({ ...prev, [currentMonth]: { rev: r.data.amendRev, from: r.data.amendFrom, note: r.data.amendNote, at: r.data.amendAt, since: r.data.amendSince || '' } }));
                        setDrawer(null);
                        const sc = r.data.amendSince && r.data.amendSince > period.start ? r.data.amendSince : '';
                        showToast(`Đã mở lại bảng công để điều chỉnh — sửa ${sc ? `các ngày từ ${fmtDM(sc)} đến ${fmtDM(period.end)}` : 'các ngày'} cho đúng thực tế rồi bấm "Nộp bảng công".`);
                        return '';
                    }
                    return r.data.error || ('Lỗi máy chủ ' + r.status);
                } catch (err) { return err && err.offline ? 'Mất mạng — cần có mạng để điều chỉnh.' : (err.message || String(err)); }
            };
            const handleCancelAmend = async () => {
                const a = docAmend[currentMonth];
                if (!a || !confirm(`Huỷ điều chỉnh và khôi phục bảng công như lúc ${a.from === 'approved' ? 'đã duyệt xong' : 'đã nộp'}? Mọi thay đổi trong lần điều chỉnh này sẽ bị bỏ.`)) return;
                try {
                    const r = await TsSync.cancelAmend(currentMonth);
                    if (r.status !== 200) return showToast(r.data.error || 'Không huỷ được điều chỉnh.');
                    const doc = r.data.doc || { entries: [] };
                    setEntries(prev => { const next = [...prev.filter(e => TsSync.periodOf(e.date) !== currentMonth), ...(doc.entries || [])]; entriesRef.current = next; return next; });
                    setAllowAll(prev => { const n = { ...prev }; if (doc.allow) n[currentMonth] = doc.allow; else delete n[currentMonth]; allowRef.current = n; return n; });
                    setDocStatuses(prev => ({ ...prev, [currentMonth]: r.data.status }));
                    setDocAmend(prev => ({ ...prev, [currentMonth]: null }));
                    showToast(r.data.status === 'approved' ? 'Đã huỷ điều chỉnh — bảng công trở lại bản đã duyệt xong.' : 'Đã huỷ điều chỉnh — bảng công trở lại bản trước khi điều chỉnh.');
                } catch (err) { showToast(err && err.offline ? 'Mất mạng — thử lại khi có mạng.' : ('Không huỷ được: ' + (err.message || err))); }
            };

            // ----- đơn nghỉ: làm ở chức năng riêng "Nghỉ phép / ốm" (tools/leave/); duyệt xong tự ghi vào bảng công này -----
            const openLeave = () => { window.location.href = '../leave/'; };

            // ----- phụ cấp xe của kỳ đang xem -----
            const saveAllowRows = (rows) => {
                const next = { rows, u: Date.now() };
                setAllowAll(prev => { const n = { ...prev, [currentMonth]: next }; allowRef.current = n; return n; });
                if (SERVER) { TsSync.markPeriodDirty(currentMonth); scheduleSync(); }
            };
            const openAllowance = (row) => { if (locked) return lockedMsg(); setDrawer({ type: 'allow', row: row || null, key: Date.now() }); };
            const handleSaveAllowance = (next) => {
                const before = allow ? allow.rows : [];
                saveAllowRows(next);
                setDrawer(null);
                showToast(`Đã lưu bảng phụ cấp xe — ${next.length} dòng.`, { label: 'Hoàn tác', run: () => saveAllowRows(before) });
            };
            const handleDeleteAllowance = (row) => {
                if (locked) return lockedMsg();
                const before = allow ? allow.rows : [];
                saveAllowRows(before.filter(r => r.id !== row.id));
                if (drawer && drawer.type === 'allow') setDrawer(null);
                showToast(`Đã xóa phụ cấp xe ${row.wbs || ''}.`, { label: 'Hoàn tác', run: () => saveAllowRows(before) });
            };
            const handleAllowanceExcel = async () => {
                setAllowBusy(true);
                try { const f = await buildAllowanceFile({ profile, calc: allowCalc, month: currentMonth }); saveAs(f.blob, f.name); }
                catch (err) { alert(excelError(err)); }
                finally { setAllowBusy(false); }
            };

            const handleResetData = () => {
                if (confirm(SERVER ? "Xóa dữ liệu Timesheet TRÊN MÁY NÀY? (Bản đã lưu trên máy chủ vẫn còn và sẽ được tải lại khi có mạng.)" : "CẢNH BÁO: Bạn có chắc chắn muốn xóa TOÀN BỘ dữ liệu? Hành động này sẽ xóa sạch lịch sử chấm công và thông tin cá nhân. Không thể hoàn tác!")) {
                    if(confirm("Xác nhận lần 2: Xóa tất cả dữ liệu?")) {
                        localStorage.removeItem('ts_entries_v28');
                        if (SERVER) localStorage.removeItem('ts_sync_v1');
                        localStorage.removeItem('ts_allow_v1'); setAllowAll({});
                        localStorage.removeItem(SALARY_KEY); setSalary(0);
                        localStorage.removeItem('ts_profile_v28');
                        localStorage.removeItem('ts_projects_v28');
                        setEntries([]);
                        setProfile(DEFAULT_PROFILE);
                        setProjects([]);
                        setDrawer(null);
                        showToast(SERVER ? 'Đã xóa dữ liệu Timesheet trên máy này (dữ liệu trên máy chủ vẫn còn và sẽ được tải lại).' : 'Đã xóa toàn bộ dữ liệu Timesheet trên máy này.');
                        if (SERVER) scheduleSync(600);
                    }
                }
            };

            // Tạo file bảng chấm công Excel (mẫu Schindler) của kỳ đang xem → { blob, name }.
            // Dùng cho Xuất Excel và để đính kèm khi Gửi mail. Lỗi tải thư viện / mẫu → throw.
            const buildExcelFile = async () => {
                await ensureExcelJS();
                const f = await TsExcel.buildTimesheet(ExcelJS, await getTemplateBuffer(), { entries: monthlyEntries, bdOf, profile, month: currentMonth });
                return { blob: new Blob([f.buffer], { type: XLSX_MIME }), name: f.name };
            };
            const excelError = (err) => 'Không xuất được Excel: ' + err.message +
                (navigator.onLine === false ? ' — đang ngoại tuyến, hãy thử lại khi có mạng.' : '.');
            // Xuất Excel: kind = 'ts' (bảng chấm công) | 'allow' (phụ cấp xe) | 'both'
            const handleExportExcel = async (kind = 'ts') => {
                setExportMenu(false);
                const wantTs = kind !== 'allow', wantAllow = kind !== 'ts';
                if (wantTs && monthlyEntries.length === 0 && !(wantAllow && allowCalc.rows.length)) return alert("Chưa có dữ liệu chấm công trong kỳ!");
                if (kind === 'allow' && !allowCalc.rows.length) return alert('Kỳ này chưa có phụ cấp xe.');
                setSyncStatus('Đang tạo file...');
                try {
                    const files = [];
                    if (wantTs && monthlyEntries.length) files.push(await buildExcelFile());
                    if (wantAllow && allowCalc.rows.length) files.push(await buildAllowanceFile({ profile, calc: allowCalc, month: currentMonth }));
                    for (let i = 0; i < files.length; i++) {
                        if (i) await new Promise(r => setTimeout(r, 600));      // trình duyệt dễ chặn 2 lượt tải liền nhau
                        saveAs(files[i].blob, files[i].name);
                    }
                    if (kind === 'both' && files.length < 2) showToast(monthlyEntries.length ? 'Kỳ này chưa có phụ cấp xe — chỉ tải bảng chấm công.' : 'Chưa có chấm công — chỉ tải phụ cấp xe.');
                } catch (err) {
                    alert(excelError(err));
                } finally {
                    setSyncStatus('');
                }
            };

            const openMail = async () => {
                setDrawer({ type: 'mail', key: Date.now() });
                if (!monthlyEntries.length) { setMailFile({ status: 'empty' }); return; }
                setMailFile({ status: 'loading' });
                try {
                    const f = await buildExcelFile();
                    const extra = allowCalc.rows.length ? await buildAllowanceFile({ profile, calc: allowCalc, month: currentMonth }) : null;
                    setMailFile({ status: 'ready', ...f, extra });
                }
                catch (err) { setMailFile({ status: 'error', error: excelError(err) }); }
            };

            const handleBackup = () => { const blob = new Blob([JSON.stringify({ profile, entries, projects, allow: allowAll })], { type: "application/json" }); saveAs(blob, `TS_Backup_${profile.name}.json`); };
            const handleRestore = (e) => {
                const file = e.target.files[0]; if (!file) return;
                const reader = new FileReader();
                reader.onload = (ev) => {
                    try {
                        const data = JSON.parse(ev.target.result);
                        if (data.entries) {
                            const stamped = SERVER ? data.entries.map(x => ({ ...x, u: Date.now() })) : data.entries;   // khôi phục chủ động → thắng khi gộp
                            setEntries(stamped);
                            if (SERVER) { TsSync.markDirty(stamped.map(x => x.date)); scheduleSync(); }
                        }
                        if (data.profile) setProfile(data.profile);
                        if (data.projects) setProjects(data.projects);
                        if (data.allow && typeof data.allow === 'object') {
                            const u = Date.now();
                            const restored = Object.fromEntries(Object.keys(data.allow).filter(p => /^\d{4}-\d{2}$/.test(p) && data.allow[p]).map(p => [p, { ...data.allow[p], u }]));
                            setAllowAll(prev => ({ ...prev, ...restored }));
                            if (SERVER) { Object.keys(restored).forEach(p => TsSync.markPeriodDirty(p)); scheduleSync(); }
                        }
                        showToast(`Đã khôi phục ${data.entries ? data.entries.length : 0} dòng chấm công từ bản sao lưu.`);
                    } catch (err) { alert('Lỗi file: không đọc được bản sao lưu.'); }
                };
                reader.readAsText(file);
                e.target.value = '';
            };

            const exporting = syncStatus === 'Đang tạo file...';
            const exportItems = [
                { kind: 'ts', label: 'Bảng chấm công', sub: 'Mẫu Schindler', off: !monthlyEntries.length },
                { kind: 'allow', label: 'Phụ cấp xe', sub: allowCalc.rows.length ? `${allowCalc.rows.length} dòng · ${TsAllowance.money(allowCalc.totals.amount)} đ` : 'Kỳ này chưa có phụ cấp', off: !allowCalc.rows.length },
                { kind: 'both', label: 'Cả hai', sub: 'Tải 2 file', off: !monthlyEntries.length || !allowCalc.rows.length },
            ];
            const todayPeriod = periodMonthOf(getTodayLocal());

            return (
                <div className="min-h-screen bg-slate-100 text-slate-800">
                    {/* ---------- Thanh trên: tên · kỳ lương · thao tác ---------- */}
                    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
                        <div className="max-w-7xl mx-auto px-4 lg:px-6 py-3 flex flex-wrap items-center gap-x-4 gap-y-3">
                            <div className="flex items-center gap-3 min-w-0 mr-auto">
                                <div className="w-10 h-10 rounded-xl bg-blue-700 text-white grid place-items-center shrink-0" aria-hidden="true"><Icons.Calendar/></div>
                                <div className="min-w-0">
                                    <h1 className="font-bold text-lg leading-tight">Timesheet</h1>
                                    <p className="text-xs text-slate-500 truncate max-w-[52vw] md:max-w-xs">
                                        {profile.name || 'Chưa có họ tên'}{profile.empId ? ` · ${profile.empId}` : ''}
                                    </p>
                                </div>
                            </div>

                            <PeriodSwitcher month={currentMonth} period={period} todayPeriod={todayPeriod} onChange={changeMonth}/>

                            <div className="flex items-center gap-2">
                                <button id="tsAddBtn" type="button" onClick={() => openNewEntry()} className={`${btnPrimary} hidden md:inline-flex`}>
                                    <Icons.Plus/> Thêm chấm công
                                </button>
                                <button id="tsReportBtn" type="button" onClick={() => setReportOpen(true)} className={btnGhost}
                                    title="Báo cáo tổng quan của kỳ (in / lưu PDF gửi giám sát)" aria-label="Báo cáo tổng quan">
                                    <Icons.Chart/><span className="hidden sm:inline">Báo cáo</span>
                                </button>
                                <div className="relative">
                                    <button id="tsExportBtn" type="button" onClick={() => setExportMenu(v => !v)} disabled={exporting}
                                        className={btnGhost} title="Xuất Excel: bảng chấm công / phụ cấp xe / cả hai" aria-label="Xuất Excel" aria-haspopup="menu" aria-expanded={exportMenu}>
                                        <Icons.Download/><span className="hidden sm:inline">{exporting ? 'Đang tạo file...' : 'Xuất Excel'}</span>
                                    </button>
                                    {exportMenu && (
                                        <React.Fragment>
                                            <div className="fixed inset-0 z-30" onClick={() => setExportMenu(false)} aria-hidden="true"></div>
                                            <div id="tsExportMenu" role="menu" className="absolute left-0 sm:left-auto sm:right-0 mt-1 z-40 w-60 rounded-xl border border-slate-200 bg-white shadow-lg p-1"
                                                onKeyDown={e => { if (e.key === 'Escape') setExportMenu(false); }}>
                                                {exportItems.map((it, i) => (
                                                    <button key={it.kind} type="button" role="menuitem" data-kind={it.kind} disabled={it.off} autoFocus={i === 0 && !it.off}
                                                        onClick={() => handleExportExcel(it.kind)}
                                                        className="w-full text-left rounded-lg px-3 py-2 hover:bg-slate-50 focus-visible:bg-slate-50 outline-none disabled:opacity-50 disabled:hover:bg-transparent">
                                                        <span className="block text-sm font-semibold text-slate-900">{it.label}</span>
                                                        <span className="block text-xs text-slate-500">{it.sub}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        </React.Fragment>
                                    )}
                                </div>
                                <button id="tsMailBtn" type="button" onClick={openMail} className={btnGhost}
                                    title="Gửi bảng chấm công của kỳ cho giám sát / quản lý qua email" aria-label="Gửi mail">
                                    <Icons.Mail/><span className="hidden sm:inline">Gửi mail</span>
                                </button>
                                <button id="tsSettingsBtn" type="button" onClick={() => setDrawer({ type: 'settings' })} className={btnGhost} aria-label="Sao lưu & khôi phục" title="Sao lưu & khôi phục">
                                    <Icons.Settings/><span className="hidden xl:inline">Sao lưu</span>
                                </button>
                            </div>
                        </div>
                    </header>

                    {SERVER && (
                        <div className="max-w-7xl mx-auto px-4 lg:px-6 pt-4 lg:pt-6">
                            {docAdmin[currentMonth] && (
                                <div id="tsAdminNote" role="status" className="mb-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                                    <b>Quản trị viên {docAdmin[currentMonth].by} đã sửa bảng công kỳ này</b>
                                    {docAdmin[currentMonth].at ? ` lúc ${new Date(docAdmin[currentMonth].at).toLocaleString('vi-VN')}` : ''}: {docAdmin[currentMonth].note}
                                    <span className="block text-xs text-amber-800 mt-0.5">Các dòng bị sửa có nhãn "Admin sửa". Chưa đúng thì liên hệ quản trị viên.</span>
                                </div>
                            )}
                            <SyncBar info={syncInfo} status={periodStatus} note={docNotes[currentMonth] || ''} submitting={submitting} month={currentMonth} period={period} lead={IS_LEAD}
                                amend={docAmend[currentMonth] || null} onAmend={openAmend} onCancelAmend={handleCancelAmend}
                                onRetry={() => runSync()} onHistory={reloadHistory} histMsg={histMsg} onSubmit={handleSubmit} onWithdraw={handleWithdraw}/>
                        </div>
                    )}

                    {/* ---------- Thông tin nhân viên + Dữ liệu dự án: luôn hiện, không phải mở Cài đặt ---------- */}
                    <div className="max-w-7xl mx-auto px-4 lg:px-6 pt-4 lg:pt-6 grid gap-4 lg:gap-6 md:grid-cols-2">
                        <ProfileCard profile={profile} setProfile={setProfile}/>
                        <ProjectSyncCard count={projects.length} syncing={projSyncing} status={projStatus} syncedAt={projSyncedAt}
                            missing={needProjects && projects.length === 0} onSync={handleSyncProjects}/>
                    </div>

                    {/* ---------- Gantt: lộ trình cả kỳ lương ---------- */}
                    <div className="max-w-7xl mx-auto px-4 lg:px-6 pt-4 lg:pt-6">
                        <GanttCard open={ganttOpen} onToggle={() => setGanttOpen(!ganttOpen)} period={period} month={currentMonth}
                            data={ganttOpen ? buildReport({ rows: monthlyEntries, bdOf, period, sch, holidays, missing: stats.missing }) : null}
                            onPickDay={(d) => setDayFilter(dayFilter === d ? null : d)}/>
                    </div>

                    <main className="max-w-7xl mx-auto px-4 lg:px-6 pt-4 lg:pt-6 pb-28 md:pb-10 grid gap-4 lg:gap-6 lg:grid-cols-[minmax(300px,360px)_1fr] items-start">
                        <aside className="space-y-4 md:space-y-0 md:grid md:grid-cols-2 md:gap-4 md:items-start lg:block lg:space-y-4 lg:sticky lg:top-24">
                            <StatsPanel stats={stats}/>
                            <PeriodCalendar period={period} dayTotals={dayTotals} missing={stats.missing} selected={dayFilter} sch={sch} holidays={holidays}
                                onPick={(d) => (dayTotals[d] ? setDayFilter(dayFilter === d ? null : d) : openNewEntry(d))}/>
                            <AllowanceCard calc={allowCalc} locked={locked} busy={allowBusy}
                                onAdd={() => openAllowance(null)} onEdit={openAllowance} onDelete={handleDeleteAllowance} onDownload={handleAllowanceExcel}/>
                            <IncomeCard salary={salary} onSave={saveSalary} month={currentMonth}
                                calc={TsIncome.compute({ base: salary, entries: monthlyEntries, bdOf, allowance: allowCalc.totals.amount })}/>
                            {SERVER && <OtLeaveCard ot={otView} leaves={leaves} locked={locked} onPickDay={(d) => setDayFilter(dayFilter === d ? null : d)}
                                onLeave={openLeave}/>}
                        </aside>

                        <section className="bg-white rounded-2xl border border-slate-200 min-w-0" aria-labelledby="tsListTitle">
                            <div className="flex flex-wrap items-center gap-2 px-4 py-3 border-b border-slate-100">
                                <h2 id="tsListTitle" className="font-semibold">Chấm công trong kỳ</h2>
                                <span className="text-sm text-slate-500">{visible.length} dòng</span>
                                {dayFilter && (
                                    <button type="button" onClick={() => setDayFilter(null)} className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full bg-blue-50 text-blue-800 text-sm font-medium hover:bg-blue-100">
                                        {WEEKDAYS[weekdayOf(dayFilter)]}, {fmtDMY(dayFilter)} <span aria-hidden="true">✕</span><span className="sr-only">Bỏ lọc ngày</span>
                                    </button>
                                )}
                                <button id="tsDailyMailBtn" type="button" onClick={() => setDrawer({ type: 'dailyMail', date: dayFilter || getTodayLocal(), key: Date.now() })}
                                    className="ml-auto inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                    title="Gửi giám sát báo cáo thi công của một ngày (tự mở ứng dụng mail)"><Icons.Mail/> Báo cáo ngày</button>
                                {dayFilter && (
                                    <button type="button" onClick={() => openNewEntry(dayFilter)} className="text-sm font-semibold text-blue-700 hover:text-blue-900">
                                        + Thêm cho ngày {fmtDM(dayFilter)}
                                    </button>
                                )}
                            </div>
                            {visible.length === 0 ? (
                                <div className="px-6 py-14 text-center">
                                    <div className="mx-auto w-12 h-12 rounded-2xl bg-slate-100 grid place-items-center text-slate-400 mb-3" aria-hidden="true"><Icons.Calendar/></div>
                                    <p className="font-medium text-slate-700">Chưa có chấm công trong kỳ {fmtDMY(period.start)} – {fmtDMY(period.end)}</p>
                                    <p className="text-sm text-slate-500 mt-1">Bấm <b>Thêm chấm công</b> hoặc chọn một ngày trên lịch.</p>
                                    <button type="button" onClick={() => openNewEntry()} className={`${btnPrimary} mt-4`}><Icons.Plus/> Thêm chấm công</button>
                                </div>
                            ) : (
                                <React.Fragment>
                                    <EntryTable rows={visible} bdOf={bdOf} sch={sch} ot={otView.byDate} onEdit={openEdit} onDelete={handleDelete}/>
                                    <EntryCards rows={visible} bdOf={bdOf} sch={sch} ot={otView.byDate} onEdit={openEdit} onDelete={handleDelete}/>
                                </React.Fragment>
                            )}
                        </section>
                    </main>

                    {/* Điện thoại / tablet: nút thêm nổi, trong tầm ngón cái */}
                    <button id="tsFab" type="button" onClick={() => openNewEntry()} aria-label="Thêm chấm công"
                        className="md:hidden fixed bottom-5 right-5 z-30 w-14 h-14 rounded-full bg-blue-700 text-white shadow-xl grid place-items-center active:scale-95 transition">
                        <Icons.Plus/>
                    </button>

                    {drawer && drawer.type === 'form' && (
                        <Drawer title={drawer.entry ? 'Sửa chấm công' : 'Thêm chấm công'} onClose={closeDrawer}>
                            <EntryForm key={drawer.key} initialData={drawer.entry} defaultDate={drawer.date}
                                onSave={handleSaveEntry} onCancel={closeDrawer}
                                onDelete={drawer.entry ? () => handleDelete(drawer.entry) : null}
                                entries={entries} projects={allProjects} sch={sch} onLeave={openLeave}/>
                        </Drawer>
                    )}
                    {drawer && drawer.type === 'mail' && (
                        <Drawer title="Gửi bảng công cho giám sát" onClose={closeDrawer}>
                            <MailPanel key={drawer.key} profile={profile} setProfile={setProfile} file={mailFile} supervisorName={supervisorName}
                                mail={buildMailText(buildReport({ rows: monthlyEntries, bdOf, period, sch, holidays, missing: stats.missing }), profile, period, currentMonth, supervisorName, allowCalc)}
                                onSent={(msg) => { closeDrawer(); showToast(msg); }} onCancel={closeDrawer}/>
                        </Drawer>
                    )}
                    {drawer && drawer.type === 'allow' && (
                        <Drawer title="Bảng phụ cấp xe" onClose={closeDrawer}>
                            <AllowanceForm key={drawer.key} initial={drawer.row} projects={allowProjects} catalog={allProjects} entries={monthlyEntries} period={period}
                                rows={allow ? allow.rows : []} onSave={handleSaveAllowance} onCancel={closeDrawer}/>
                        </Drawer>
                    )}
                    {drawer && drawer.type === 'submit' && (
                        <Drawer title="Nộp bảng công" onClose={closeDrawer}>
                            <SubmitPanel month={currentMonth} period={period} stats={stats} lines={monthlyEntries.length} calc={allowCalc} ot={otView} lead={IS_LEAD} leadNormal={leadNormal}
                                amend={docAmend[currentMonth] || null} entries={monthlyEntries} allow={allow}
                                onSubmit={doSubmit} onCancel={closeDrawer} onAddAllowance={() => openAllowance(null)} onEditAllowance={openAllowance}/>
                        </Drawer>
                    )}
                    {drawer && drawer.type === 'amend' && (
                        <Drawer title="Điều chỉnh bảng công" onClose={closeDrawer}>
                            <AmendPanel key={drawer.key} month={currentMonth} period={period} status={periodStatus} amend={docAmend[currentMonth] || null} lead={IS_LEAD}
                                onConfirm={doAmend} onCancel={closeDrawer}/>
                        </Drawer>
                    )}
                    {drawer && drawer.type === 'dailyMail' && (
                        <Drawer title="Gửi báo cáo thi công trong ngày" onClose={closeDrawer}>
                            <DailyMailPanel key={drawer.key} profile={profile} setProfile={setProfile} entries={entries} bdOf={bdOf}
                                defaultDate={drawer.date} onSent={(msg) => { closeDrawer(); showToast(msg); }} onCancel={closeDrawer}/>
                        </Drawer>
                    )}
                    {drawer && drawer.type === 'settings' && (
                        <Drawer title="Sao lưu & khôi phục" onClose={closeDrawer}>
                            <SettingsPanel onBackup={handleBackup} onRestore={handleRestore} onReset={handleResetData} onDone={closeDrawer}/>
                        </Drawer>
                    )}
                    {reportOpen && (
                        <ReportView onClose={() => setReportOpen(false)}
                            data={buildReport({ rows: monthlyEntries, bdOf, period, sch, holidays, missing: stats.missing })}
                            profile={profile} sch={sch} period={period} month={currentMonth}/>
                    )}
                    {toast && <Toast toast={toast} onClose={() => setToast(null)}/>}
                </div>
            );
        }

        // ---------- Bản máy chủ: trạng thái kỳ + đồng bộ ----------
        function SyncBar({ info, status, note, submitting, month, period, lead, amend, onAmend, onCancelAmend, onRetry, onHistory, histMsg, onSubmit, onWithdraw }) {
            const [y, m] = month.split('-');
            const pending = Object.keys(TsSync.load().dirty || {}).length;
            const tone = status === 'approved' ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : status === 'rejected' ? 'bg-rose-50 text-rose-800 border-rose-200'
                : TsSync.LOCKED.includes(status) ? 'bg-amber-50 text-amber-900 border-amber-200' : 'bg-slate-50 text-slate-700 border-slate-200';
            // nhắc hạn: bảng công phải nộp trước ngày 12 của tháng kết thúc kỳ (từ ngày 9 bắt đầu nhắc)
            const today = getTodayLocal(), deadline = `${month}-12`;
            const daysLeft = Math.round((parseLocal(deadline) - parseLocal(today)) / 864e5);
            const open = status === 'draft' || status === 'rejected';
            const remind = open && !amend && today >= period.start && daysLeft <= 3
                ? (daysLeft < 0 ? { tone: 'rose', text: `⚠ Đã quá hạn nộp bảng công (hạn ${fmtDM(deadline)}). Nộp ngay để giám sát kịp duyệt.` }
                    : { tone: daysLeft <= 1 ? 'rose' : 'amber', text: `⏰ Hạn nộp bảng công kỳ này là ${fmtDM(deadline)} (${daysLeft === 0 ? 'hôm nay' : `còn ${daysLeft} ngày`}). Chấm trước cả các ngày còn lại của kỳ rồi bấm Nộp.` }) : null;
            const at = info.at ? new Date(info.at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '';
            return (
                <div id="tsSyncBar" className="bg-white rounded-2xl border border-slate-200 px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-2" role="status">
                    <span id="tsPeriodStatus" className={`inline-flex items-center h-7 px-3 rounded-full border text-sm font-medium ${tone}`}>
                        Kỳ {parseInt(m, 10)}/{y}: {amend && status === 'draft' ? 'Đang điều chỉnh' : (STATUS_LABEL[status] || status)}
                    </span>
                    {amend && <span id="tsAmendTag" className="inline-flex items-center h-7 px-3 rounded-full border border-blue-200 bg-blue-50 text-blue-800 text-sm font-medium"
                        title={`Lý do: ${amend.note}`}>Điều chỉnh lần {amend.rev}</span>}
                    {(status === 'submitted' || (lead && status === 'sitesup_ok')) && <button id="tsWithdrawBtn" type="button" onClick={onWithdraw} className={btnGhost}>Thu hồi để sửa</button>}
                    {TsSync.AMENDABLE.includes(status) && !(status === 'submitted' || (lead && status === 'sitesup_ok')) && (
                        <button id="tsAmendBtn" type="button" onClick={onAmend} disabled={info.state === 'offline'} className={btnGhost}
                            title="Chấm trước nhưng thực tế khác? Mở lại bảng công để sửa đúng thực tế rồi nộp duyệt lại">✎ Điều chỉnh bảng công</button>
                    )}
                    {amend && (status === 'draft' || status === 'rejected') && (
                        <button id="tsAmendCancel" type="button" onClick={onCancelAmend} disabled={info.state === 'offline'} className="text-sm font-semibold text-slate-600 hover:text-slate-900 underline-offset-2 hover:underline">Huỷ điều chỉnh</button>
                    )}
                    {(status === 'draft' || status === 'rejected') && (
                        <button id="tsSubmitBtn" type="button" onClick={onSubmit} disabled={submitting || info.state === 'offline'} className={btnPrimary}
                            title={info.state === 'offline' ? 'Cần có mạng để nộp' : 'Nộp bảng công của kỳ này cho giám sát duyệt'}>{submitting ? 'Đang nộp…' : 'Nộp bảng công'}</button>
                    )}
                    {TsSync.LOCKED.includes(status) && <span className="text-sm text-slate-600">{status === 'approved' ? 'Đã chuyển sang bảng Theo dõi giờ công.' : amend ? 'Bản điều chỉnh đang chờ duyệt — Theo dõi giờ công vẫn giữ bản đã duyệt trước đó.' : 'Không sửa được trong lúc chờ duyệt.'}</span>}
                    {amend && (status === 'draft' || status === 'rejected') && <span id="tsAmendNote" className="text-sm text-blue-800">Đang điều chỉnh — {amend.note}.{amend.since && amend.since > period.start ? <React.Fragment> Chỉ sửa được các ngày <b>từ {fmtDM(amend.since)} đến {fmtDM(period.end)}</b> (từ ngày nộp).</React.Fragment> : null} Sửa xong bấm <b>Nộp bảng công</b>{amend.from === 'approved' ? '; Theo dõi giờ công giữ bản đã duyệt cho tới khi bản điều chỉnh được duyệt xong' : ''}.</span>}
                    {status === 'rejected' && note && <span id="tsRejectNote" className="text-sm text-rose-700 font-medium">Lý do trả lại — {note}</span>}
                    {remind && <span id="tsDeadline" className={`text-sm font-medium ${remind.tone === 'rose' ? 'text-rose-700' : 'text-amber-800'}`}>{remind.text}</span>}
                    <span id="tsSyncText" className="ml-auto text-sm text-slate-600 inline-flex items-center gap-2">
                        {info.state === 'syncing' && <span>⟳ Đang đồng bộ với máy chủ…</span>}
                        {info.state === 'ok' && <span>✓ Đã lưu trên máy chủ{at ? ` lúc ${at}` : ''}{pending ? ` · còn ${pending} kỳ chưa gửi` : ''}</span>}
                        {info.state === 'offline' && <span>📴 Mất mạng — dữ liệu an toàn trên máy, sẽ tự gửi khi có mạng{pending ? ` (${pending} kỳ chưa gửi)` : ''}</span>}
                        {info.state === 'error' && <span className="text-rose-700">⚠ {info.error}</span>}
                        {(info.state === 'offline' || info.state === 'error') && <button type="button" onClick={onRetry} className="font-semibold text-blue-700 hover:text-blue-900">Thử lại</button>}
                        {onHistory && <button id="tsHistoryBtn" type="button" onClick={onHistory} disabled={info.state === 'syncing' || info.state === 'offline'}
                            className="font-semibold whitespace-nowrap text-blue-700 hover:text-blue-900 disabled:text-slate-400 disabled:cursor-not-allowed"
                            title="Lấy bảng công các tháng trước từ Thống kê giờ công (vd. Admin vừa tải file Excel quá khứ lên). Bình thường máy tự lấy 1 lần mỗi ngày.">↻ Tải lại lịch sử</button>}
                    </span>
                    {histMsg && <span id="tsHistoryMsg" className="w-full text-right text-xs text-emerald-700">{histMsg}</span>}
                </div>
            );
        }

        // ---------- Phụ cấp xe (xăng xe 60K / xe đi tỉnh) — nộp kèm bảng công cuối kỳ (xem allowance.js) ----------
        const money = (n) => TsAllowance.money(n);
        function AllowanceRowView({ x, locked, onEdit, onDelete }) {
            const T = TsAllowance.TYPES[x.type] || { short: x.type };
            return (
                <li className="py-2.5 flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className={`inline-flex h-5 px-2 rounded-full text-[11px] font-semibold items-center ${x.type === 'province' ? 'bg-violet-50 text-violet-800' : 'bg-sky-50 text-sky-800'}`}>{T.short}</span>
                            <span className="font-medium text-sm">{x.wbs || 'chưa chọn dự án'}</span>
                        </div>
                        <p className="text-xs text-slate-500 truncate" title={x.project}>{x.project}</p>
                        <p className="text-xs text-slate-600 tabular-nums">{fmtDM(x.from)} – {fmtDM(x.to)} · {x.days} ngày{x.type === 'fuel' ? ` × 60.000` : ''} = <b>{money(x.amount)} đ</b>
                            {x.overlap ? <span className="text-slate-400"> ({x.overlap} ngày đã tính ở dòng khác)</span> : null}</p>
                        {x.problems.map(p => <p key={p} className="text-xs text-rose-700 font-medium">⚠ {p}</p>)}
                    </div>
                    {!locked && (
                        <div className="flex shrink-0">
                            <button type="button" onClick={() => onEdit(x)} aria-label={`Sửa phụ cấp ${x.wbs}`} className="w-8 h-8 inline-grid place-items-center rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50"><Icons.Edit/></button>
                            <button type="button" onClick={() => onDelete(x)} aria-label={`Xóa phụ cấp ${x.wbs}`} className="w-8 h-8 inline-grid place-items-center rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"><Icons.Trash/></button>
                        </div>
                    )}
                </li>
            );
        }
        function AllowanceCard({ calc, locked, busy, onAdd, onEdit, onDelete, onDownload }) {
            const rows = calc.rows.slice().sort((a, b) => a.type.localeCompare(b.type) || a.from.localeCompare(b.from));
            return (
                <section id="tsAllowCard" className="bg-white rounded-2xl border border-slate-200 p-4" aria-labelledby="tsAllowTitle">
                    <div className="flex items-center gap-2">
                        <h2 id="tsAllowTitle" className="font-semibold mr-auto">Phụ cấp xe</h2>
                        {rows.length > 0 && <span id="tsAllowTotal" className="text-sm font-semibold tabular-nums text-slate-900">{money(calc.totals.amount)} đ</span>}
                    </div>
                    {rows.length === 0 ? (
                        <p className="mt-1 text-sm text-slate-500">Đi dự án cách trụ sở 25–35 km (xăng xe 60.000 đ/ngày) hoặc làm dự án tỉnh tổng trên 20 ngày, tự mang xe (1.000.000 đ/tháng)? Thêm phụ cấp — mỗi dòng một giai đoạn / một dự án, thêm được nhiều dòng; nộp kèm bảng công.</p>
                    ) : (
                        <ul className="mt-1 divide-y divide-slate-100">{rows.map(x => <AllowanceRowView key={x.id} x={x} locked={locked} onEdit={onEdit} onDelete={onDelete}/>)}</ul>
                    )}
                    {!calc.ok && <p className="mt-1 text-xs text-rose-700">Sửa các dòng có ⚠ (hoặc xóa) thì mới nộp bảng công được.</p>}
                    <div className="mt-3 flex flex-wrap gap-2">
                        {!locked && <button id="tsAllowAdd" type="button" onClick={onAdd} className={`${btnGhost} h-9 text-sm`}
                            title="Thêm phụ cấp xe cho kỳ này"><Icons.Plus/> Thêm phụ cấp</button>}
                        {rows.length > 0 && <button id="tsAllowExcel" type="button" onClick={onDownload} disabled={busy} className={`${btnGhost} h-9 text-sm`}><Icons.Download/> {busy ? 'Đang tạo file…' : 'Tải form phụ cấp (Excel)'}</button>}
                    </div>
                </section>
            );
        }

        // Bảng phụ cấp xe: sửa NHIỀU DÒNG cùng lúc — mỗi dòng một dự án / WBS / giai đoạn với số ngày riêng.
        // Phụ cấp hiện ĐỘC LẬP với chấm công (TsAllowance.LINK_TIMESHEET = false): tự nhập dự án, khoảng ngày, số ngày.
        // Dự án đã chấm trong kỳ và danh sách dự án chung chỉ là GỢI Ý để điền nhanh.
        let allowSeq = 0;
        const newAllowId = () => String(Date.now() * 100 + (allowSeq++ % 100));
        function AllowanceForm({ initial, projects, catalog, entries, period, rows, onSave, onCancel }) {
            const nextDay = (iso) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
            // ngày trống đầu tiên sau mọi dòng đã có — dòng mới bắt đầu từ đây (ngày đã khai ở dòng trước không chọn lại được)
            const freeFrom = (list, exceptId) => {
                const last = list.filter(l => l.id !== exceptId && l.to).reduce((m, l) => (l.to > m ? l.to : m), '');
                return last ? nextDay(last) : period.start;
            };
            const blank = (type, list = []) => { const f = freeFrom(list); return { id: newAllowId(), type, wbs: '', project: '', from: f <= period.end ? f : '', to: '', location: '', remarks: '', ownVehicle: type === 'province' }; };
            const [type, setType] = useState(initial ? initial.type : 'fuel');
            const [lines, setLines] = useState(() => {
                // dòng cũ (trước khi tách khỏi chấm công) chưa có số ngày → điền sẵn số ngày đang được tính
                const list = rows.map(r => ({ ...r }));
                const t = initial ? initial.type : 'fuel';
                if (!initial || !list.some(r => r.type === t)) list.push(blank(t, list));      // "Thêm phụ cấp" → thêm sẵn một dòng trống
                return list;
            });
            const [focusId] = useState(() => (initial ? initial.id : null));
            const [touched, setTouched] = useState(false);
            const setLine = (id, k, v) => setLines(prev => prev.map(l => (l.id === id ? { ...l, [k]: v } : l)));
            const addLine = () => setLines(prev => [...prev, blank(type, prev)]);
            const removeLine = (id) => setLines(prev => prev.filter(l => l.id !== id));
            const chooseType = (t) => { setType(t); setLines(prev => (prev.some(l => l.type === t) ? prev : [...prev, blank(t, prev)])); };
            // gợi ý dự án: đã chấm trong kỳ trước, rồi danh sách dự án chung (không trùng WBS)
            const suggest = useMemo(() => {
                const seen = new Set(), out = [];
                const add = (wbs, name, note) => { const k = String(wbs || '').trim().toUpperCase(); if (!k || seen.has(k)) return; seen.add(k); out.push({ wbs: String(wbs).trim(), project: String(name || '').trim(), note }); };
                projects.forEach(p => add(p.wbs, p.project, `${p.days} ngày đã chấm`));
                (catalog || []).forEach(p => add(p.workNumber, p.projectName, ''));
                return out.slice(0, 400);
            }, [projects, catalog]);
            const setWbs = (id, v) => setLines(prev => prev.map(l => {
                if (l.id !== id) return l;
                const hit = suggest.find(p => p.wbs.toUpperCase() === v.trim().toUpperCase());
                return { ...l, wbs: v, project: hit && hit.project && !l.project ? hit.project : l.project };
            }));
            const isBlank = (l) => !String(l.wbs || '').trim() && !l.to && !l.location && !l.remarks;      // dòng mới chỉ có sẵn "từ ngày" → coi là trống
            const filled = lines.filter(l => !isBlank(l));
            const clean = (l) => { const { days, ...rest } = l; return rest; };      // số ngày tự tính từ khoảng ngày
            // lỗi nhập (chặn lưu) theo từng dòng
            const errOf = (l) => {
                if (!String(l.wbs || '').trim()) return 'Nhập mã WBS / dự án';
                if (!l.from || !l.to) return 'Chọn từ ngày và đến ngày';
                if (l.from > l.to) return 'Đến ngày phải sau hoặc bằng từ ngày';
                try { TsAllowance.sanitize({ rows: [clean(l)] }, period); } catch (e) { return e.message; }
                const dup = ((calcOf(l.id) || {}).problems || []).find(p => p.startsWith('Trùng ngày'));
                return dup || '';
            };
            const calc = TsAllowance.compute(entries, { rows: filled.map(clean) }, period);
            const calcOf = (id) => calc.rows.find(x => x.id === id);
            const errors = filled.map((l, i) => ({ l, e: errOf(l) })).filter(x => x.e);
            const shown = lines.filter(l => l.type === type);
            const submit = (e) => {
                e.preventDefault(); setTouched(true);
                if (errors.length) return;
                onSave(TsAllowance.sanitize({ rows: filled.map(clean) }, period).rows);
            };
            const T = TsAllowance.TYPES[type];
            const count = (t) => filled.filter(l => l.type === t).length;
            return (
                <form onSubmit={submit} className="px-5 py-5 space-y-5" noValidate>
                    <fieldset>
                        <legend className="block text-sm font-medium text-slate-700 mb-2">Loại phụ cấp</legend>
                        <div className="grid gap-2">
                            {Object.keys(TsAllowance.TYPES).map(k => {
                                const X = TsAllowance.TYPES[k];
                                return (
                                    <label key={k} className={`flex gap-3 rounded-xl border p-3 cursor-pointer ${type === k ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-600/15' : 'border-slate-300 hover:bg-slate-50'}`}>
                                        <input type="radio" name="tsAllowType" value={k} checked={type === k} onChange={() => chooseType(k)} className="mt-1"/>
                                        <span className="flex-1"><span className="font-semibold">{X.label}</span>{count(k) > 0 && <span className="ml-2 text-xs font-semibold text-blue-700">{count(k)} dòng</span>}
                                            <span className="block text-xs text-slate-600">{X.rule}</span></span>
                                    </label>
                                );
                            })}
                        </div>
                    </fieldset>
                    <datalist id="tsAllowWbsList">{suggest.map(p => <option key={p.wbs} value={p.wbs}>{[p.project, p.note].filter(Boolean).join(' · ')}</option>)}</datalist>

                    <div className="space-y-3" id="tsAllowLines">
                        <p className="text-sm text-slate-600">Mỗi dòng là <b>một dự án / WBS</b> trong một khoảng ngày; số ngày tự tính. Bấm <b>Thêm dòng</b> để khai dự án hoặc giai đoạn tiếp theo — dòng mới bắt đầu sau ngày cuối của các dòng trước.</p>
                        {shown.map((l, i) => {
                            const x = calcOf(l.id), err = touched && !isBlank(l) ? errOf(l) : '';
                            const span = l.from && l.to && l.from <= l.to ? TsAllowance.spanDays(l.from, l.to) : 0;
                            const n = i + 1, idp = `tsAllow${n}`;
                            // ngày đã khai ở các dòng nhập TRƯỚC (mọi loại) không chọn lại được
                            const before = lines.slice(0, lines.indexOf(l));
                            const minFrom = before.some(o => o.to) ? (() => { const f = freeFrom(before); return f > period.start ? f : period.start; })() : period.start;
                            return (
                                <div key={l.id} data-line={n} className={`rounded-xl border p-3 space-y-3 ${err || (x && x.problems.length) ? 'border-amber-300 bg-amber-50/40' : 'border-slate-200'}`}>
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-semibold">Dòng {n}{l.wbs ? ` · ${l.wbs}` : ''}</span>
                                        {x && <span className="ml-auto text-sm font-semibold tabular-nums">{money(x.amount)} đ</span>}
                                        <button type="button" onClick={() => removeLine(l.id)} aria-label={`Xóa dòng ${n}`} className={`${x ? '' : 'ml-auto '}w-8 h-8 inline-grid place-items-center rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50`}><Icons.Trash/></button>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <Field label="Mã WBS" htmlFor={`${idp}Wbs`}>
                                            <input id={`${idp}Wbs`} data-autofocus={(focusId ? l.id === focusId : i === shown.length - 1) ? true : undefined} className={inputCls} value={l.wbs} maxLength={100} list="tsAllowWbsList" autoComplete="off" onChange={e => setWbs(l.id, e.target.value)}/>
                                        </Field>
                                        <Field label="Tên dự án" htmlFor={`${idp}Name`}><input id={`${idp}Name`} className={inputCls} value={l.project} maxLength={200} onChange={e => setLine(l.id, 'project', e.target.value)}/></Field>
                                        <div className="col-span-2">
                                            <span className="block text-sm font-medium text-slate-700 mb-1">Từ ngày → đến ngày <span className="font-normal text-slate-500">(chạm ngày bắt đầu rồi ngày kết thúc)</span></span>
                                            <RangePicker id={`${idp}Range`} from={l.from} to={l.to} min={minFrom} max={period.end}
                                                onChange={(a, b) => { setLine(l.id, 'from', a); setLine(l.id, 'to', b); }}/>
                                        </div>
                                        <Field label="Số ngày" htmlFor={`${idp}Days`} hint="Tự tính: đến ngày − từ ngày + 1">
                                            <output id={`${idp}Days`} className={`${inputCls} flex items-center bg-slate-50 font-semibold tabular-nums`}>{span || '—'}</output>
                                        </Field>
                                        <Field label={type === 'province' ? 'Tỉnh / địa điểm' : 'Địa điểm'} htmlFor={`${idp}Loc`}>
                                            <input id={`${idp}Loc`} className={inputCls} value={l.location} maxLength={200} onChange={e => setLine(l.id, 'location', e.target.value)} placeholder={type === 'province' ? 'VD: Bình Dương' : 'VD: TP Thủ Đức'}/>
                                        </Field>
                                        <Field label="Ghi chú" htmlFor={`${idp}Note`} className="col-span-2">
                                            <input id={`${idp}Note`} className={inputCls} value={l.remarks} maxLength={300} onChange={e => setLine(l.id, 'remarks', e.target.value)} placeholder="Không bắt buộc"/>
                                        </Field>
                                    </div>
                                    {type === 'province' && (
                                        <label className="flex items-start gap-2 text-sm">
                                            <input type="checkbox" checked={!!l.ownVehicle} onChange={e => setLine(l.id, 'ownVehicle', e.target.checked)} className="mt-0.5"/>
                                            <span>Tôi <b>tự mang xe máy</b> đi dự án tỉnh này</span>
                                        </label>
                                    )}
                                    {err && <p className="text-sm text-rose-700 font-medium">⚠ {err}</p>}
                                    {!err && x && x.problems.map(p => <p key={p} className="text-xs text-amber-900 font-medium">⚠ {p}</p>)}
                                </div>
                            );
                        })}
                        <button id="tsAllowAddLine" type="button" onClick={addLine} className={`${btnGhost} w-full h-11 border-dashed`}><Icons.Plus/> Thêm dòng {T.short.toLowerCase()} (dự án / giai đoạn khác)</button>
                    </div>

                    <div id="tsAllowPreview" className={`rounded-xl px-4 py-3 text-sm ${calc.problems.length ? 'bg-amber-50 border border-amber-200' : 'bg-slate-50'}`} aria-live="polite">
                        {filled.length ? (
                            <p>{count('fuel') > 0 && <span>Xăng xe <b className="tabular-nums">{calc.totals.fuelDays}</b> ngày = <b className="tabular-nums">{money(calc.totals.fuelAmount)} đ</b></span>}
                                {count('fuel') > 0 && count('province') > 0 && ' · '}
                                {count('province') > 0 && <span>Xe đi tỉnh <b className="tabular-nums">{calc.totals.provinceDays}</b> ngày = <b className="tabular-nums">{money(calc.totals.provinceAmount)} đ</b></span>}
                                {' '}→ tổng <b className="tabular-nums">{money(calc.totals.amount)} đ</b></p>
                        ) : <p className="text-slate-500">Nhập mã WBS và khoảng ngày để xem số tiền.</p>}
                        <p className="mt-1 text-xs text-slate-500">Số ngày tự tính theo khoảng ngày; mỗi ngày chỉ khai ở một dòng. Xe đi tỉnh: cộng ngày mọi dòng, tổng trên 20 ngày được 1.000.000 đ chia theo số ngày. Giám sát xác nhận khi duyệt.</p>
                    </div>
                    <p role="alert" className="text-sm text-rose-700 empty:hidden">{touched && errors.length ? `Còn ${errors.length} dòng chưa nhập đủ — xem các dòng có ⚠${errors.some(x => x.l.type !== type) ? ' (kể cả ở loại phụ cấp còn lại)' : ''}.` : ''}</p>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-200">
                        <button type="button" onClick={onCancel} className={`${btnGhost} h-11 ml-auto`}>Hủy</button>
                        <button id="tsAllowSave" type="submit" className={`${btnPrimary} h-11`}>Lưu bảng phụ cấp</button>
                    </div>
                </form>
            );
        }

        // Xác nhận nộp bảng công: tổng giờ của kỳ + phụ cấp xe nộp kèm
        // Các ngày thay đổi so với bản trước khi điều chỉnh (tải bản đó từ máy chủ khi mở bảng Nộp)
        function useAmendDiff(month, amend, entries, allow) {
            const [base, setBase] = useState(null);
            useEffect(() => {
                if (!amend) return;
                let off = false;
                TsSync.request('GET', '/api/ts/docs/' + month + '?base=1').then(r => { if (!off && r.status === 200 && r.data.base) setBase(r.data.base); }).catch(() => {});
                return () => { off = true; };
            }, [month, amend && amend.rev]);
            return useMemo(() => base ? { days: TsSync.diffDocs(base, { entries }), allow: TsSync.allowChanged(base, { allow }) } : null, [base, entries, allow]);
        }
        function AmendDiff({ diff }) {
            if (!diff) return <p className="mt-1 text-sm text-slate-500">Đang so với bản trước…</p>;
            if (!diff.days.length && !diff.allow) return <p className="mt-1 text-sm text-amber-800">Chưa có ngày nào thay đổi so với bản trước.</p>;
            const label = { added: 'thêm', removed: 'bỏ', changed: 'sửa' };
            return (
                <ul id="tsAmendDiff" className="mt-1 text-sm space-y-1">
                    {diff.days.slice(0, 20).map(d => (
                        <li key={d.date}><b>{WEEKDAYS[weekdayOf(d.date)]} {fmtDM(d.date)}</b> <span className="text-xs font-semibold uppercase text-blue-700">{label[d.kind]}</span>
                            {d.before.length > 0 && <span className="block text-slate-500 line-through">{d.before.join('; ')}</span>}
                            {d.after.length > 0 && <span className="block text-slate-800">{d.after.join('; ')}</span>}
                        </li>
                    ))}
                    {diff.days.length > 20 && <li className="text-slate-500">… và {diff.days.length - 20} ngày khác</li>}
                    {diff.allow && <li><b>Phụ cấp xe</b> có thay đổi</li>}
                </ul>
            );
        }
        function AmendPanel({ month, period, status, amend, lead, onConfirm, onCancel }) {
            const [y, m] = month.split('-');
            const [reason, setReason] = useState(amend ? amend.note : '');
            const [busy, setBusy] = useState(false);
            const [err, setErr] = useState('');
            const go = async (ev) => {
                ev.preventDefault();
                if (reason.trim().length < 3) { setErr('Ghi rõ lý do điều chỉnh (vd. "Ngày 12–15 thực tế làm dự án khác").'); return; }
                setBusy(true); setErr('');
                const e = await onConfirm(reason.trim());
                setBusy(false);
                if (e) setErr(e);
            };
            return (
                <form onSubmit={go} className="px-5 py-5 space-y-4">
                    <p className="text-sm">Bảng công kỳ <b>{parseInt(m, 10)}/{y}</b> ({fmtDMY(period.start)} – {fmtDMY(period.end)}) đang ở trạng thái <b>{STATUS_LABEL[status] || status}</b>.</p>
                    <ol className="text-sm text-slate-700 list-decimal pl-5 space-y-1">
                        <li>Bảng công <b>mở lại để sửa</b> — sửa / thêm / xoá các ngày <b>đã chấm trước</b> cho <b>đúng thực tế</b>: chỉ các ngày <b>từ ngày bạn bấm nộp đến hết kỳ ({fmtDM(period.end)})</b>. Ngày trước ngày nộp không sửa được (cần sửa thì liên hệ giám sát / Admin).</li>
                        <li>Bấm <b>Nộp bảng công</b>: bản điều chỉnh đi lại {lead ? 'Quản lý dự án → Admin' : 'Site Sup → Quản lý dự án → Admin'} (người duyệt thấy rõ ngày nào thay đổi).</li>
                        <li>Duyệt xong, dữ liệu chấm công trong ứng dụng (Theo dõi giờ công) được <b>cập nhật theo bản điều chỉnh</b>.</li>
                    </ol>
                    {status === 'approved' && <p className="text-sm rounded-lg bg-slate-50 border border-slate-200 px-3 py-2">Trong lúc điều chỉnh, Theo dõi giờ công vẫn giữ bản đã duyệt. Đổi ý thì bấm <b>Huỷ điều chỉnh</b> để khôi phục.</p>}
                    {status !== 'approved' && <p className="text-sm rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-amber-900">Bảng công đang chờ duyệt sẽ được <b>rút khỏi hộp duyệt</b>; phần đã duyệt (nếu có) phải duyệt lại khi nộp lại.</p>}
                    {amend && <p className="text-sm text-blue-800">Đang điều chỉnh lần {amend.rev} — cập nhật lý do nếu cần.</p>}
                    <label className="block text-sm font-medium">Lý do điều chỉnh <span className="text-rose-600">*</span>
                        <textarea id="tsAmendReason" value={reason} onChange={e => setReason(e.target.value)} maxLength={500} rows={3} required
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="vd. Ngày 12–15 chấm trước dự án A, thực tế làm dự án B; ngày 14 nghỉ ốm"></textarea>
                    </label>
                    {err && <p role="alert" className="text-sm text-rose-700 font-medium">{err}</p>}
                    <div className="flex gap-2 pt-2 border-t border-slate-200">
                        <button type="button" onClick={onCancel} className={`${btnGhost} h-11 ml-auto`}>Hủy</button>
                        <button id="tsAmendConfirm" type="submit" disabled={busy} className={`${btnPrimary} h-11`}>{busy ? 'Đang mở…' : 'Mở lại để điều chỉnh'}</button>
                    </div>
                </form>
            );
        }

        function SubmitPanel({ month, period, stats, lines, calc, ot, lead, leadNormal, amend, entries, allow, onSubmit, onCancel, onAddAllowance, onEditAllowance }) {
            const [y, m] = month.split('-');
            const miss = stats.missing;
            const diff = useAmendDiff(month, amend, entries, allow);
            return (
                <div className="px-5 py-5 space-y-5">
                    {amend && (
                        <section id="tsSubmitAmend" className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3">
                            <h3 className="font-semibold text-blue-900">Bản điều chỉnh lần {amend.rev}</h3>
                            <p className="mt-0.5 text-sm text-blue-900">Lý do: {amend.note}</p>
                            <p className="mt-2 text-sm font-medium">Thay đổi so với bản {amend.from === 'approved' ? 'đã duyệt' : 'đã nộp'}:</p>
                            <AmendDiff diff={diff}/>
                        </section>
                    )}
                    <section>
                        <h3 className="font-semibold">Bảng công kỳ {parseInt(m, 10)}/{y} <span className="font-normal text-slate-500">({fmtDMY(period.start)} – {fmtDMY(period.end)})</span></h3>
                        <p className="mt-1 text-sm">{lines} dòng · {stats.days} ngày · <b>{fmtH(stats.total)} giờ</b> (tăng ca {fmtH(stats.ot)})</p>
                        {miss.length > 0 && <p className="mt-1 text-sm text-amber-800">⚠ Còn {miss.length} ngày làm việc chưa chấm: {miss.slice(0, 8).map(fmtDM).join(', ')}{miss.length > 8 ? '…' : ''}</p>}
                    </section>
                    <section id="tsSubmitAllow" className="pt-4 border-t border-slate-200">
                        <div className="flex items-center gap-2">
                            <h3 className="font-semibold mr-auto">Phụ cấp xe nộp kèm</h3>
                            {calc.rows.length > 0 && <span className="text-sm font-semibold tabular-nums">{money(calc.totals.amount)} đ</span>}
                        </div>
                        {calc.rows.length === 0 ? (
                            <p className="mt-1 text-sm text-slate-600">Không có phụ cấp xe kỳ này. <button type="button" onClick={onAddAllowance} className="font-semibold text-blue-700 hover:text-blue-900">+ Thêm phụ cấp xe</button></p>
                        ) : (
                            <ul className="mt-1 divide-y divide-slate-100">
                                {calc.rows.map(x => (
                                    <li key={x.id} className="py-2 text-sm flex gap-2">
                                        <span className="min-w-0 flex-1">
                                            <b>{TsAllowance.TYPES[x.type].short}</b> · {x.wbs} · {fmtDM(x.from)}–{fmtDM(x.to)} · {x.days} ngày = {money(x.amount)} đ
                                            {x.problems.map(p => <span key={p} className="block text-rose-700 font-medium">⚠ {p}</span>)}
                                        </span>
                                        {x.problems.length > 0 && <button type="button" onClick={() => onEditAllowance(x)} className="text-sm font-semibold text-blue-700 hover:text-blue-900 shrink-0">Sửa</button>}
                                    </li>
                                ))}
                            </ul>
                        )}
                        {calc.rows.length > 0 && <p className="mt-1 text-xs text-slate-500">Giám sát xem phụ cấp cùng bảng công và tải được Bảng phụ cấp xe (Excel) theo mẫu.</p>}
                    </section>
                    {ot.days.length > 0 && (
                        <section id="tsSubmitOt" className="pt-4 border-t border-slate-200">
                            <h3 className="font-semibold">Tăng ca cần {lead ? 'Quản lý dự án' : 'Site Sup'} duyệt</h3>
                            <p className="mt-1 text-sm">{ot.days.length} ngày · {fmtH(ot.days.reduce((a, d) => a + d.ot, 0))} giờ tăng ca — <OtCounts c={ot.count}/></p>
                            {!ot.ok && (
                                <ul className="mt-1 text-sm space-y-0.5">
                                    {ot.days.filter(d => d.status !== 'approved').slice(0, 8).map(d => (
                                        <li key={d.date}><OtBadge d={d}/> {WEEKDAYS[weekdayOf(d.date)]} {fmtDM(d.date)} · {fmtH(d.ot)} giờ{d.note ? <span className="text-rose-700"> — {d.note}</span> : null}</li>
                                    ))}
                                </ul>
                            )}
                        </section>
                    )}
                    {lead && <p className="text-sm text-slate-700 rounded-lg bg-slate-50 px-3 py-2">Bảng công của giám sát <b>chỉ gồm giờ tăng ca</b> và nộp <b>thẳng Quản lý dự án</b> (không qua Site Sup).</p>}
                    {leadNormal.length > 0 && <p role="alert" className="text-sm text-rose-700 font-medium">Giám sát chỉ nộp giờ tăng ca — xoá hoặc sửa các dòng có giờ thường (ngày {leadNormal.slice(0, 6).map(fmtDM).join(', ')}{leadNormal.length > 6 ? '…' : ''}).</p>}
                    {!ot.ok && <p role="alert" className="text-sm text-amber-800 font-medium rounded-lg bg-amber-50 border border-amber-200 px-3 py-2">⚠ Còn ngày tăng ca chưa được {lead ? 'Quản lý dự án' : 'Site Sup'} duyệt. Bạn <b>vẫn nộp được</b> — hệ thống sẽ gửi email nhắc người duyệt, nhưng giờ chưa duyệt có thể không được tính. Nên nhờ {lead ? 'Quản lý dự án' : 'Site Sup'} duyệt sớm.</p>}
                    {!calc.ok && <p role="alert" className="text-sm text-rose-700 font-medium">Phụ cấp xe còn lỗi — sửa hoặc xóa dòng có ⚠ rồi nộp.</p>}
                    <p className="text-sm text-slate-600">Nộp xong bảng công được khoá. Thực tế thay đổi sau đó (vd. các ngày đã chấm trước) thì bấm <b>Điều chỉnh bảng công</b> để sửa và nộp duyệt lại.</p>
                    <div className="flex gap-2 pt-2 border-t border-slate-200">
                        <button type="button" onClick={onCancel} className={`${btnGhost} h-11 ml-auto`}>Hủy</button>
                        <button id="tsSubmitConfirm" type="button" onClick={onSubmit} disabled={!calc.ok || (leadNormal || []).length > 0} className={`${btnPrimary} h-11`}>{lead ? 'Nộp cho Quản lý dự án' : 'Nộp cho giám sát'}</button>
                    </div>
                </div>
            );
        }

        // ---------- Thu nhập dự kiến (riêng tư: chỉ người dùng này thấy, lưu trên máy) ----------
        function IncomeCard({ salary, onSave, calc, month }) {
            const [show, setShow] = useState(false);          // mặc định ẩn số tiền (tránh người bên cạnh nhìn thấy)
            const [edit, setEdit] = useState(false);
            const [text, setText] = useState('');
            const [y, m] = month.split('-');
            const mask = (v) => show ? `${TsIncome.fmtMoney(v)} đ` : '••••••••';
            const open = () => { setText(salary ? TsIncome.fmtMoney(salary) : ''); setEdit(true); };
            const commit = (e) => { e.preventDefault(); onSave(TsIncome.parseMoney(text)); setEdit(false); setShow(true); };
            return (
                <section id="tsIncomeCard" className="bg-white rounded-2xl border border-slate-200 p-4" aria-labelledby="tsIncomeTitle">
                    <div className="flex items-center gap-2">
                        <h2 id="tsIncomeTitle" className="font-semibold mr-auto">🔒 Thu nhập dự kiến kỳ {parseInt(m, 10)}/{y}</h2>
                        {salary > 0 && <button type="button" id="tsIncomeToggle" onClick={() => setShow(!show)} className="text-sm font-semibold text-blue-700 hover:text-blue-900" aria-pressed={show}>{show ? 'Ẩn số' : 'Hiện số'}</button>}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">Chỉ mình bạn thấy — lưu <b>riêng trên máy này</b>, không gửi lên máy chủ, không có trong sao lưu, báo cáo hay email.</p>
                    {edit ? (
                        <form onSubmit={commit} className="mt-2 flex gap-2">
                            <input id="tsSalaryInput" inputMode="numeric" autoFocus value={text} onChange={(e) => { const n = TsIncome.parseMoney(e.target.value); setText(n ? TsIncome.fmtMoney(n) : ''); }}
                                className={inputCls} placeholder="Lương cơ bản / tháng (đ)" aria-label="Lương cơ bản mỗi tháng"/>
                            <button type="submit" className={`${btnPrimary} shrink-0`}>Lưu</button>
                            <button type="button" onClick={() => setEdit(false)} className={`${btnGhost} shrink-0`}>Hủy</button>
                        </form>
                    ) : salary <= 0 ? (
                        <button id="tsSalaryAdd" type="button" onClick={open} className={`${btnGhost} h-9 text-sm mt-2`}><Icons.Plus/> Nhập lương cơ bản</button>
                    ) : (
                        <React.Fragment>
                            <div className="mt-2 text-2xl font-bold tabular-nums" id="tsIncomeTotal" aria-live="polite">{mask(calc.total)}</div>
                            <dl className="mt-2 text-sm divide-y divide-slate-100">
                                <div className="flex justify-between py-1.5"><dt className="text-slate-600">Lương cơ bản</dt><dd className="tabular-nums">{mask(calc.base)}</dd></div>
                                <div className="flex justify-between py-1.5"><dt className="text-slate-600">Tăng ca ({fmtH(calc.otHours)} giờ)</dt><dd className="tabular-nums">+ {mask(calc.otPay)}</dd></div>
                                {calc.allowance > 0 && <div className="flex justify-between py-1.5"><dt className="text-slate-600">Trợ cấp xe</dt><dd className="tabular-nums">+ {mask(calc.allowance)}</dd></div>}
                                {calc.unpaidDays > 0 && <div className="flex justify-between py-1.5"><dt className="text-slate-600">Nghỉ không lương ({calc.unpaidDays} ngày)</dt><dd className="tabular-nums">− {mask(calc.deduction)}</dd></div>}
                            </dl>
                            {show && calc.ot.length > 0 && (
                                <p className="mt-1 text-xs text-slate-500">{calc.ot.map(x => `${x.cat} ${fmtH(x.hours)}h × ${x.rate}%`).join(' · ')}</p>
                            )}
                            <p className="mt-2 text-xs text-slate-500">Ước tính: lương giờ = lương cơ bản ÷ 26 ngày ÷ 8 giờ; tăng ca nhân theo tỷ lệ (150% / 200% / 300% / ban đêm…). <b>Không gồm</b> thưởng, phụ cấp khác, bảo hiểm, thuế. Số thực nhận do công ty tính.</p>
                            <button type="button" onClick={open} className="mt-1 text-sm font-semibold text-blue-700 hover:text-blue-900">Sửa lương cơ bản</button>
                        </React.Fragment>
                    )}
                </section>
            );
        }

        // ---------- Tăng ca chờ duyệt + đơn nghỉ (bản máy chủ) ----------
        const OT_STATE = {
            approved: { text: '✓ OT đã duyệt', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
            pending: { text: '⏳ OT chờ duyệt', cls: 'bg-amber-50 text-amber-900 border-amber-200' },
            rejected: { text: '✕ OT không duyệt', cls: 'bg-rose-50 text-rose-800 border-rose-200' },
            unsent: { text: '↻ OT đang gửi duyệt', cls: 'bg-slate-50 text-slate-600 border-slate-200' },
        };
        function OtBadge({ d }) {
            const s = OT_STATE[d.status] || OT_STATE.unsent;
            const title = d.status === 'approved' ? `${fmtH(d.ot)} giờ tăng ca — ${d.by || 'Site Sup'} đã duyệt` : d.status === 'rejected' ? `Không duyệt: ${d.note}` : `${fmtH(d.ot)} giờ tăng ca`;
            return <span className={`inline-flex items-center h-5 px-2 rounded-full border text-[11px] font-semibold whitespace-nowrap ${s.cls}`} title={title} data-ot={d.status}>{s.text} · {fmtH(d.ot)}h</span>;
        }
        function OtCounts({ c }) {
            const parts = [c.approved ? <span key="a" className="text-emerald-700 font-medium">{c.approved} đã duyệt</span> : null,
                c.pending ? <span key="p" className="text-amber-800 font-medium">{c.pending} chờ duyệt</span> : null,
                c.rejected ? <span key="r" className="text-rose-700 font-medium">{c.rejected} không duyệt</span> : null,
                c.unsent ? <span key="u" className="text-slate-600">{c.unsent} đang gửi</span> : null].filter(Boolean);
            return <React.Fragment>{parts.map((p, i) => <React.Fragment key={i}>{i ? ' · ' : ''}{p}</React.Fragment>)}</React.Fragment>;
        }
        const LEAVE_STATE = {
            pending: { text: 'Chờ duyệt', cls: 'bg-amber-50 text-amber-900' }, approved: { text: 'Đã duyệt', cls: 'bg-emerald-50 text-emerald-800' },
            rejected: { text: 'Không duyệt', cls: 'bg-rose-50 text-rose-800' }, cancelled: { text: 'Đã huỷ', cls: 'bg-slate-100 text-slate-600' },
        };
        function OtLeaveCard({ ot, leaves, locked, onPickDay, onLeave }) {
            const today = getTodayLocal();
            const list = (leaves || []).filter(l => l.to >= addDaysLocal(today, -45)).slice(0, 6);
            return (
                <section id="tsOtLeaveCard" className="bg-white rounded-2xl border border-slate-200 p-4" aria-labelledby="tsOtLeaveTitle">
                    <h2 id="tsOtLeaveTitle" className="font-semibold">Tăng ca & nghỉ phép</h2>
                    <div id="tsOtSummary" className="mt-1 text-sm">
                        {ot.days.length === 0 ? <p className="text-slate-500">{IS_LEAD ? 'Giám sát chỉ chấm giờ tăng ca: đăng ký TRƯỚC khi làm (thêm chấm công ngày đó) — gửi thẳng Quản lý dự án duyệt.' : 'Kỳ này chưa có ngày tăng ca. Ngày nào có giờ OT sẽ tự gửi Site Sup duyệt (duyệt hằng ngày).'}</p> : (
                            <React.Fragment>
                                <p>{ot.days.length} ngày tăng ca ({fmtH(ot.days.reduce((a, d) => a + d.ot, 0))} giờ): <OtCounts c={ot.count}/></p>
                                <ul className="mt-1 flex flex-wrap gap-1">
                                    {ot.days.map(d => <li key={d.date}><button type="button" onClick={() => onPickDay(d.date)} className="rounded-full" title="Lọc danh sách theo ngày này"><OtBadge d={{ ...d, ot: d.ot }}/><span className="sr-only"> {fmtDMY(d.date)}</span></button> <span className="text-xs text-slate-500 tabular-nums">{fmtDM(d.date)}</span></li>)}
                                </ul>
                                {!ot.ok && !locked && <p className="mt-1 text-xs text-slate-500">Nộp bảng công vẫn được khi còn ngày chưa duyệt (có email nhắc người duyệt). Sửa giờ của ngày đã duyệt thì phải duyệt lại.</p>}
                            </React.Fragment>
                        )}
                    </div>
                    <div className="mt-3 pt-3 border-t border-slate-100">
                        <div className="flex items-center gap-2">
                            <h3 className="text-sm font-semibold mr-auto">Đơn nghỉ phép / ốm</h3>
                            <a id="tsLeaveBtn" href="../leave/" className={`${btnGhost} h-9 text-sm`}><Icons.Plus/> Xin nghỉ</a>
                        </div>
                        {leaves === null ? <p className="mt-1 text-sm text-slate-500">Đang tải…</p>
                            : list.length === 0 ? <p className="mt-1 text-sm text-slate-500">Làm đơn ở chức năng <b>Nghỉ phép / ốm</b> (nghỉ ốm trước 2 giờ; phép 1 ngày trước 24 giờ, 2–3 ngày trước 3 ngày, dài hơn trước 1 tuần). Quản lý trực tiếp duyệt xong, các ngày nghỉ tự ghi vào bảng công này.</p> : (
                            <ul id="tsLeaveList" className="mt-1 divide-y divide-slate-100">
                                {list.map(l => {
                                    const st = l.expired ? { text: 'Quá hạn duyệt', cls: 'bg-slate-100 text-slate-600' } : (LEAVE_STATE[l.status] || LEAVE_STATE.pending);
                                    return (
                                        <li key={l.id} className="py-2 text-sm flex items-start gap-2">
                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center gap-x-2">
                                                    <span className="font-medium">{l.label}</span>
                                                    <span className={`inline-flex h-5 px-2 rounded-full text-[11px] font-semibold items-center ${st.cls}`}>{st.text}</span>
                                                </div>
                                                <p className="text-xs text-slate-600 tabular-nums">{fmtDMY(l.from)}{l.to !== l.from ? ` → ${fmtDMY(l.to)}` : ''} · {fmtH(l.count)} ngày công</p>
                                                {l.status === 'approved' && <p className="text-xs text-emerald-700">{l.decidedBy} đã duyệt — đã ghi vào bảng công</p>}
                                                {l.status === 'rejected' && l.note && <p className="text-xs text-rose-700">{l.decidedBy}: {l.note}</p>}
                                            </div>
                                            
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>
                </section>
            );
        }

        // ---------- Gantt: lộ trình cả kỳ lương (thu gọn được) ----------
        function GanttCard({ open, onToggle, data, period, month, onPickDay }) {
            const [y, m] = month.split('-');
            return (
                <section id="tsGantt" className="bg-white rounded-2xl border border-slate-200 min-w-0" aria-labelledby="tsGanttTitle">
                    <button type="button" id="tsGanttToggle" onClick={onToggle} aria-expanded={open}
                        className="w-full flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-left rounded-2xl hover:bg-slate-50">
                        <h2 id="tsGanttTitle" className="font-semibold">Lộ trình kỳ lương (Gantt)</h2>
                        <span className="text-sm text-slate-500">Tháng {parseInt(m, 10)}/{y} · {fmtDMY(period.start)} – {fmtDMY(period.end)}</span>
                        <span className="ml-auto text-sm font-medium text-blue-700">{open ? 'Thu gọn ▴' : 'Mở ▾'}</span>
                    </button>
                    {open && data && (
                        <div className="px-4 pb-4">
                            <div className="rp-chartwrap"><GanttChart days={data.days} gantt={data.gantt} onPickDay={onPickDay}/></div>
                            <GanttLegend/>
                            <p className="mt-1 text-xs text-slate-500">Bấm một ô để lọc danh sách chấm công theo ngày đó. Bảng này cũng nằm trong <b>Báo cáo</b> nộp cuối kỳ.</p>
                        </div>
                    )}
                </section>
            );
        }

        // ---------- Kỳ lương: ‹ tháng › + chọn nhanh ----------
        function PeriodSwitcher({ month, period, todayPeriod, onChange }) {
            const [y, m] = month.split('-');
            return (
                <div className="order-last w-full md:order-none md:w-auto flex items-center gap-1 bg-slate-100 rounded-xl p-1">
                    <button type="button" onClick={() => onChange(shiftMonth(month, -1))} aria-label="Kỳ lương trước"
                        className="w-9 h-10 grid place-items-center rounded-lg text-slate-600 hover:bg-white"><Icons.ChevronLeft/></button>
                    <label className="relative flex-1 md:flex-none md:min-w-[11.5rem] text-center px-2 cursor-pointer rounded-lg hover:bg-white">
                        <span className="block text-sm font-semibold leading-5">Kỳ lương tháng {parseInt(m, 10)}/{y}</span>
                        <span className="block text-xs text-slate-500 leading-4">{fmtDMY(period.start)} – {fmtDMY(period.end)}</span>
                        <input type="month" value={month} aria-label="Chọn kỳ lương"
                            onChange={(e) => e.target.value && onChange(e.target.value)}
                            onClick={(e) => { try { e.currentTarget.showPicker(); } catch (_) { /* trình duyệt cũ */ } }}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"/>
                    </label>
                    <button type="button" onClick={() => onChange(shiftMonth(month, 1))} aria-label="Kỳ lương sau"
                        className="w-9 h-10 grid place-items-center rounded-lg text-slate-600 hover:bg-white"><Icons.ChevronRight/></button>
                    {month !== todayPeriod && (
                        <button type="button" onClick={() => onChange(todayPeriod)} className="h-10 px-2.5 rounded-lg text-sm font-medium text-blue-700 hover:bg-white whitespace-nowrap">Kỳ hiện tại</button>
                    )}
                </div>
            );
        }

        // ---------- Thẻ tổng hợp ----------
        function StatsPanel({ stats }) {
            const ots = Object.keys(stats.byOt).sort();
            const Tile = ({ label, value, unit, tone, note, warn }) => (
                <div className="bg-white rounded-2xl border border-slate-200 p-4">
                    <div className="text-xs font-medium text-slate-500">{label}</div>
                    <div className={`mt-1 text-2xl font-bold tabular-nums ${tone === 'blue' ? 'text-blue-700' : tone === 'orange' ? 'text-orange-600' : 'text-slate-900'}`}>
                        {value}<span className="ml-1 text-sm font-medium text-slate-500">{unit}</span>
                    </div>
                    {note && <div className={`mt-1 text-xs ${warn ? 'text-rose-600 font-medium' : 'text-slate-500'}`}>{note}</div>}
                </div>
            );
            return (
                <div className="grid grid-cols-2 gap-3">
                    <Tile label="Giờ công thường" value={fmtH(stats.normal)} unit="giờ" tone="blue"/>
                    <Tile label="Tăng ca (OT)" value={fmtH(stats.ot)} unit="giờ" tone="orange"
                        note={ots.length ? ots.map(k => `${k}: ${fmtH(stats.byOt[k])}`).join(' · ') : null}/>
                    <Tile label="Tổng giờ" value={fmtH(stats.total)} unit="giờ"/>
                    <Tile label="Ngày đã chấm" value={stats.days} unit="ngày" warn={stats.missing.length > 0}
                        note={stats.missing.length ? `Còn ${stats.missing.length} ngày T2–T6 chưa chấm` : 'Đủ ngày làm việc đến hôm nay'}/>
                </div>
            );
        }

        // ---------- Lịch kỳ lương (16 → 15) ----------
        function PeriodCalendar({ period, dayTotals, missing, selected, onPick, sch, holidays }) {
            const today = getTodayLocal();
            const days = daysBetween(period.start, period.end);
            const lead = (weekdayOf(period.start) + 6) % 7; // tuần bắt đầu từ Thứ 2
            const missingSet = new Set(missing);
            return (
                <div className="bg-white rounded-2xl border border-slate-200 p-4">
                    <div className="flex items-center justify-between mb-3">
                        <h2 className="font-semibold">Lịch kỳ lương</h2>
                        <span className="text-xs text-slate-500">{fmtDM(period.start)} – {fmtDM(period.end)}</span>
                    </div>
                    <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-slate-500 mb-1" aria-hidden="true">
                        {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(w => <div key={w}>{w}</div>)}
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                        {Array.from({ length: lead }).map((_, i) => <div key={'blank' + i}/>)}
                        {days.map(d => {
                            const t = dayTotals[d], w = weekdayOf(d), holi = holidayOf(d, sch), hol = !!holi, miss = missingSet.has(d);
                            const [, mm, dd] = d.split('-');
                            const showMonth = dd === '01' || d === period.start;
                            const label = `${WEEKDAYS_LONG[w]} ${fmtDMY(d)}${hol ? `, ${holi.name}` : ''}: ` +
                                (t ? `${fmtH(t.hours)} giờ — bấm để xem` : miss ? 'chưa chấm công — bấm để thêm' : 'bấm để thêm chấm công');
                            return (
                                <button key={d} type="button" onClick={() => onPick(d)} aria-pressed={selected === d} aria-label={label} title={label}
                                    className={`relative h-11 sm:h-12 rounded-lg flex flex-col items-center justify-center text-sm border transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 ${
                                        selected === d ? 'border-blue-600 ring-2 ring-blue-600/30' : d === today ? 'border-slate-800' : 'border-transparent'
                                    } ${t ? (t.ot ? 'bg-orange-50 hover:bg-orange-100' : 'bg-blue-50 hover:bg-blue-100') : miss ? 'bg-rose-50 hover:bg-rose-100' : hol ? 'bg-amber-50 hover:bg-amber-100' : 'hover:bg-slate-100'}`}>
                                    <span className={`leading-none ${showMonth ? 'text-[11px] font-semibold' : ''} ${hol || w === 0 ? 'text-rose-600' : w === 6 ? 'text-slate-500' : 'text-slate-800'}`}>
                                        {showMonth ? `${parseInt(dd, 10)}/${parseInt(mm, 10)}` : parseInt(dd, 10)}
                                    </span>
                                    {t ? <span className={`mt-1 text-[10px] font-semibold leading-none ${t.ot ? 'text-orange-700' : 'text-blue-700'}`}>{fmtH(t.hours)}h</span>
                                       : miss ? <span className="mt-1 w-1.5 h-1.5 rounded-full bg-rose-500" aria-hidden="true"/> : null}
                                </button>
                            );
                        })}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500" aria-hidden="true">
                        <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded bg-blue-100 inline-block"/>Đã chấm</span>
                        <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded bg-orange-100 inline-block"/>Có OT</span>
                        <span className="inline-flex items-center gap-1"><i className="w-1.5 h-1.5 rounded-full bg-rose-500 inline-block"/>Chưa chấm (T2–T6)</span>
                        <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded border border-slate-800 inline-block"/>Hôm nay</span>
                        <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded bg-amber-100 inline-block"/><b className="font-medium text-rose-600">Lễ</b></span>
                    </div>
                    {holidays.length > 0 && (
                        <div id="tsHolidays" className="mt-3 pt-3 border-t border-slate-100">
                            <h3 className="text-xs font-semibold text-slate-600 mb-1">Ngày lễ trong kỳ — làm việc tính OT3 / OT6 (300% / 390%)</h3>
                            <ul className="space-y-0.5 text-xs text-slate-600">
                                {holidays.map(h => (
                                    <li key={h.date} className="flex gap-2"><span className="tabular-nums font-medium text-rose-600 w-12 shrink-0">{fmtDM(h.date)}</span><span>{h.name}</span></li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            );
        }

        // Giờ thường / OT của một dòng, mỗi loại một nhãn (vd. "Giờ thường 8" "OT1 · 150% 3")
        function HourPills({ bd }) {
            const keys = OT_TYPES.map(t => t.code).filter(k => bd[k] > 0);
            if (!keys.length) return <span className="text-slate-400">—</span>;
            return (
                <span className="inline-flex flex-wrap gap-1">
                    {keys.map(k => (
                        <span key={k} title={otLabel(k)} className={`inline-flex items-center gap-1 h-6 px-2 rounded-full text-xs font-semibold whitespace-nowrap ${k === 'NORMAL' ? 'bg-blue-50 text-blue-700' : 'bg-orange-50 text-orange-700'}`}>
                            {otShort(k)}<span className="tabular-nums font-bold">{fmtH(bd[k])}</span>
                        </span>
                    ))}
                </span>
            );
        }

        // ---------- Máy tính: bảng ----------
        function EntryTable({ rows, bdOf, sch, ot = {}, onEdit, onDelete }) {
            return (
                <div className="hidden lg:block overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-slate-50 text-slate-500 text-xs whitespace-nowrap">
                            <tr>
                                <th scope="col" className="text-left font-medium px-4 py-2.5">Ngày</th>
                                <th scope="col" className="text-left font-medium px-3 py-2.5">Thời gian</th>
                                <th scope="col" className="text-right font-medium px-3 py-2.5">Giờ</th>
                                <th scope="col" className="text-left font-medium px-3 py-2.5">Loại giờ</th>
                                <th scope="col" className="text-left font-medium px-3 py-2.5">Mã CV</th>
                                <th scope="col" className="text-left font-medium px-3 py-2.5 w-full">Dự án / WBS / Ghi chú</th>
                                <th scope="col" className="px-4 py-2.5"><span className="sr-only">Thao tác</span></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {rows.map((e, i) => {
                                const firstOfDay = i === 0 || rows[i - 1].date !== e.date;
                                const w = weekdayOf(e.date), hol = isVietnameseHoliday(e.date, sch);
                                const bd = bdOf(e);
                                const brk = parseFloat(e.breakTime) || 0, duty = parseFloat(e.dutyHour) || 0;
                                return (
                                    <tr key={e.id} onClick={() => onEdit(e)} className={`cursor-pointer hover:bg-blue-50/50 ${firstOfDay && i > 0 ? 'border-t-2 border-slate-200' : ''}`}>
                                        <td className="px-4 py-2.5 whitespace-nowrap align-top">
                                            {firstOfDay ? (
                                                <React.Fragment>
                                                    <span className="font-semibold tabular-nums">{fmtDM(e.date)}</span>{' '}
                                                    <span className={hol || w === 0 ? 'text-rose-600' : 'text-slate-500'}>{WEEKDAYS[w]}{hol ? ' · Lễ' : ''}</span>
                                                    {ot[e.date] && <div className="mt-1"><OtBadge d={ot[e.date]}/></div>}
                                                </React.Fragment>
                                            ) : <span className="sr-only">{fmtDMY(e.date)}</span>}
                                        </td>
                                        <td className="px-3 py-2.5 whitespace-nowrap tabular-nums align-top">
                                            {e.startTime && e.endTime ? `${e.startTime} – ${e.endTime}` : '—'}
                                            {(brk > 0 || duty > 0) && (
                                                <div className="text-xs text-slate-400">{[brk > 0 ? `nghỉ ${fmtH(brk)}h` : '', duty > 0 ? `trực ${fmtH(duty)}h` : ''].filter(Boolean).join(' · ')}</div>
                                            )}
                                        </td>
                                        <td className="px-3 py-2.5 text-right font-semibold tabular-nums align-top">{fmtH(sumBd(bd))}</td>
                                        <td className="px-3 py-2.5 align-top"><HourPills bd={bd}/></td>
                                        <td className="px-3 py-2.5 font-mono text-xs text-blue-700 align-top whitespace-nowrap">{e.activityCode}</td>
                                        <td className="px-3 py-2.5 align-top max-w-0">
                                            <div className="truncate" title={e.projectName}>{e.projectName || '—'}</div>
                                            {e.workNumber && <div className="text-xs text-slate-500 font-mono truncate">{e.workNumber}</div>}
                                            {e.ae ? <div><span className="inline-flex h-5 px-2 rounded-full bg-amber-100 text-amber-900 text-[11px] font-semibold items-center">Admin sửa</span></div> : null}
                                            {e.remarks && <div className="text-xs text-slate-500 italic truncate" title={e.remarks}>{e.remarks}</div>}
                                            {e.report && <div className="text-xs text-blue-800 truncate" title={e.report}>📝 {e.report}</div>}
                                        </td>
                                        <td className="px-4 py-2 align-top text-right whitespace-nowrap">
                                            <button type="button" aria-label={`Sửa chấm công ${fmtDMY(e.date)}`} onClick={(ev) => { ev.stopPropagation(); onEdit(e); }}
                                                className="w-8 h-8 inline-grid place-items-center rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50"><Icons.Edit/></button>
                                            <button type="button" aria-label={`Xóa chấm công ${fmtDMY(e.date)}`} onClick={(ev) => { ev.stopPropagation(); onDelete(e); }}
                                                className="w-8 h-8 inline-grid place-items-center rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"><Icons.Trash/></button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            );
        }

        // ---------- Điện thoại / tablet: thẻ theo ngày ----------
        function EntryCards({ rows, bdOf, sch, ot = {}, onEdit, onDelete }) {
            const groups = [];
            rows.forEach(e => {
                const g = groups[groups.length - 1];
                if (g && g.date === e.date) g.items.push(e); else groups.push({ date: e.date, items: [e] });
            });
            return (
                <div className="lg:hidden divide-y divide-slate-100">
                    {groups.map(g => {
                        const total = g.items.reduce((s, e) => s + sumBd(bdOf(e)), 0);
                        const w = weekdayOf(g.date), hol = isVietnameseHoliday(g.date, sch);
                        return (
                            <div key={g.date} className="px-4 py-3">
                                <div className="flex items-baseline justify-between mb-2">
                                    <span className="font-semibold">
                                        <span className={hol || w === 0 ? 'text-rose-600' : ''}>{WEEKDAYS_LONG[w]}</span>, {fmtDMY(g.date)}{hol ? <span className="text-rose-600"> · Lễ</span> : null}
                                    </span>
                                    <span className="text-sm text-slate-500 tabular-nums">{fmtH(total)} giờ</span>
                                </div>
                                {ot[g.date] && <div className="-mt-1 mb-2"><OtBadge d={ot[g.date]}/>{ot[g.date].note ? <span className="ml-1 text-xs text-rose-700">{ot[g.date].note}</span> : null}</div>}
                                <ul className="space-y-2">
                                    {g.items.map(e => (
                                        <li key={e.id} className="rounded-xl border border-slate-200 flex items-stretch">
                                            <button type="button" onClick={() => onEdit(e)} className="flex-1 min-w-0 text-left p-3 rounded-l-xl hover:bg-slate-50">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="font-medium tabular-nums">{e.startTime && e.endTime ? `${e.startTime} – ${e.endTime}` : 'Không có giờ'}</span>
                                                    <span className="text-sm text-slate-500 tabular-nums">{fmtH(sumBd(bdOf(e)))}h</span>
                                                </div>
                                                <div className="mt-1"><HourPills bd={bdOf(e)}/>
                                                </div>
                                                <div className="mt-1 text-sm truncate"><span className="font-mono text-blue-700">[{e.activityCode}]</span> {e.projectName}</div>
                                                {e.workNumber && <div className="text-xs text-slate-500 font-mono truncate">{e.workNumber}</div>}
                                                {e.ae ? <span className="inline-flex h-5 px-2 rounded-full bg-amber-100 text-amber-900 text-[11px] font-semibold items-center">Admin sửa</span> : null}
                                                {e.remarks && <div className="text-xs text-slate-500 truncate">Ghi chú: {e.remarks}</div>}
                                                {e.report && <div className="text-xs text-blue-800 truncate">📝 {e.report}</div>}
                                            </button>
                                            <button type="button" onClick={() => onDelete(e)} aria-label={`Xóa chấm công ${fmtDMY(e.date)}`}
                                                className="w-12 grid place-items-center rounded-r-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 border-l border-slate-100"><Icons.Trash/></button>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        );
                    })}
                </div>
            );
        }

        // ---------- Ngăn trượt (máy tính: bên phải · điện thoại: toàn màn hình) ----------
        function Drawer({ title, onClose, children }) {
            const panel = useRef(null);
            useEffect(() => {
                const prevFocus = document.activeElement;
                // ngăn kéo nhập liệu chỉ đóng bằng nút ✕ / Hủy / Lưu — Esc hay bấm ra ngoài không đóng (tránh mất dữ liệu đang nhập)
                const prevOverflow = document.body.style.overflow;
                document.body.style.overflow = 'hidden';
                if (panel.current) {
                    const first = finePointer() ? panel.current.querySelector('[data-autofocus]') : null; // không tự bật bàn phím trên điện thoại
                    (first || panel.current).focus();
                }
                return () => {
                    document.body.style.overflow = prevOverflow;
                    if (prevFocus && prevFocus.focus) prevFocus.focus();
                };
            }, []);
            return (
                <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="tsDrawerTitle">
                    <div className="absolute inset-0 bg-slate-900/40 ts-fade"/>
                    <div ref={panel} tabIndex={-1} className="absolute inset-y-0 right-0 w-full md:max-w-xl bg-white shadow-2xl flex flex-col outline-none ts-drawer">
                        <div className="flex items-center justify-between px-5 h-14 border-b border-slate-200 shrink-0">
                            <h2 id="tsDrawerTitle" className="font-semibold text-lg">{title}</h2>
                            <button type="button" onClick={onClose} aria-label="Đóng" className="w-10 h-10 grid place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><Icons.X/></button>
                        </div>
                        <div className="flex-1 overflow-y-auto">{children}</div>
                    </div>
                </div>
            );
        }


        // ================================================================
        //   BÁO CÁO TỔNG QUAN (cho giám sát xem nhanh) — in / lưu PDF bằng trình duyệt
        // ================================================================
        const CAT_LABEL = { NI: 'Lắp đặt mới (NI)', MOD: 'Hiện đại hoá (MOD)', EI: 'Bảo trì, sửa chữa (EI)', TF: 'Kiểm định (TF)',
            SAF: 'An toàn', HR: 'Họp, đào tạo, hành chính', Other: 'Khác' };
        const LEAVE_LABEL = { '6010': 'Nghỉ hưởng lương (phép năm / lễ)', '6020': 'Nghỉ ốm / tai nạn', '6090': 'Nghỉ không lương' };
        const pct = (x, total) => (total > 0 ? Math.round(x / total * 1000) / 10 : 0);
        const fmtPct = (x) => x.toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + '%';

        // Tổng hợp số liệu của kỳ: giờ làm việc (không tính nghỉ), dự án, hoạt động, nghỉ, theo ngày
        function buildReport({ rows, bdOf, period, sch, holidays, missing }) {
            const isLeave = (e) => LaborVN.LEAVE_CODES.includes(String(e.activityCode));
            const work = rows.filter(e => !isLeave(e)), leaveRows = rows.filter(isLeave);
            const byType = {}; let normal = 0, ot = 0, weighted = 0;
            const projects = {}, activities = {}, cats = {}, leave = {};
            const day = {};
            work.forEach(e => {
                const bd = bdOf(e), h = sumBd(bd);
                Object.keys(bd).forEach(k => {
                    byType[k] = (byType[k] || 0) + bd[k];
                    if (k === 'NORMAL') normal += bd[k]; else ot += bd[k];
                    weighted += bd[k] * (LaborVN.OT_RATES[k] || 100) / 100;
                });
                const d = day[e.date] || (day[e.date] = { normal: 0, ot: 0, leave: false });
                d.normal += bd.NORMAL || 0; d.ot += h - (bd.NORMAL || 0);
                const pk = (e.workNumber || '') + '|' + (e.projectName || '');
                const p = projects[pk] || (projects[pk] = { name: e.projectName || '(không ghi dự án)', wbs: e.workNumber || '', days: {}, dayHours: {}, normal: 0, ot: 0 });
                p.days[e.date] = true; p.normal += bd.NORMAL || 0; p.ot += h - (bd.NORMAL || 0);
                const pd = p.dayHours[e.date] || (p.dayHours[e.date] = { normal: 0, ot: 0 });
                pd.normal += bd.NORMAL || 0; pd.ot += h - (bd.NORMAL || 0);
                const meta = ACTIVITY_META.find(a => a.id === e.activityCode || a.code === e.activityCode);
                const ak = String(e.activityCode || '—');
                const a = activities[ak] || (activities[ak] = { code: ak, desc: meta ? meta.desc.replace(/^\S+\s*-\s*/, '') : 'Mã khác', cat: meta ? meta.cat : 'Other', hours: 0 });
                a.hours += h;
                cats[a.cat] = (cats[a.cat] || 0) + h;
            });
            leaveRows.forEach(e => {
                const code = String(e.activityCode);
                const l = leave[code] || (leave[code] = { code, label: LEAVE_LABEL[code] || code, days: {}, hours: 0 });
                l.days[e.date] = true; l.hours += entryHours(e);
                (day[e.date] || (day[e.date] = { normal: 0, ot: 0, leave: false })).leave = true;
            });
            const total = normal + ot;
            const projectList = Object.values(projects).map(p => ({ ...p, days: Object.keys(p.days).length, total: p.normal + p.ot }))
                .sort((a, b) => b.total - a.total);
            const activityList = Object.values(activities).sort((a, b) => b.hours - a.hours);
            const catList = Object.keys(cats).map(c => ({ cat: c, label: CAT_LABEL[c] || c, hours: cats[c] })).sort((a, b) => b.hours - a.hours);
            const leaveList = Object.values(leave).map(l => ({ ...l, dates: Object.keys(l.days).sort(), days: Object.keys(l.days).length }));
            const workDays = Object.keys(day).filter(d => day[d].normal + day[d].ot > 0).length;
            const days = daysBetween(period.start, period.end).map(d => ({ date: d, ...(day[d] || { normal: 0, ot: 0, leave: false }),
                holiday: holidayOf(d, sch), rest: LaborVN.isRestDay(d, sch), missing: missing.includes(d) }));
            const gantt = buildGantt(Object.values(projects), leave, days);
            return { total, normal, ot, weighted, byType, workDays, projectList, activityList, catList, leaveList, gantt,
                leaveDays: new Set(leaveRows.map(e => e.date)).size, leaveHours: leaveRows.reduce((s, e) => s + entryHours(e), 0),
                days, holidays, missing, entries: rows.length };
        }

        // Giờ làm theo ngày: cột chồng giờ thường (xanh) + tăng ca (cam), vạch tham chiếu 8 giờ
        function DailyChart({ days, h = 190 }) {
            const W = 720, H = h, padL = 26, padB = 30, padT = 10;
            const max = Math.max(12, ...days.map(d => d.normal + d.ot));
            const top = Math.ceil(max / 4) * 4;
            const cw = (W - padL) / days.length, bw = Math.max(6, Math.min(16, cw - 4));
            const y = (h) => padT + (H - padT - padB) * (1 - h / top);
            const grid = []; for (let g = 0; g <= top; g += 4) grid.push(g);
            return (
                <svg viewBox={`0 0 ${W} ${H}`} className="rp-chart" role="img" aria-label="Biểu đồ giờ làm theo ngày trong kỳ">
                    {grid.map(g => (
                        <g key={g}>
                            <line x1={padL} x2={W} y1={y(g)} y2={y(g)} stroke={g === 0 ? '#94a3b8' : '#e2e8f0'} strokeWidth="1"/>
                            <text x={padL - 5} y={y(g) + 3} textAnchor="end" className="rp-axis">{g}</text>
                        </g>
                    ))}
                    <line x1={padL} x2={W} y1={y(8)} y2={y(8)} stroke="#64748b" strokeWidth="1" strokeDasharray="3 3"/>
                    <text x={W - 2} y={y(8) - 3} textAnchor="end" className="rp-axis">8 giờ</text>
                    {days.map((d, i) => {
                        const x = padL + i * cw + (cw - bw) / 2, cx = padL + i * cw + cw / 2;
                        const [, mm, dd] = d.date.split('-');
                        const total = d.normal + d.ot;
                        const label = `${WEEKDAYS_LONG[weekdayOf(d.date)]} ${fmtDMY(d.date)}: ${fmtH(d.normal)} giờ thường` +
                            (d.ot ? `, ${fmtH(d.ot)} giờ tăng ca` : '') + (d.holiday ? ` — ${d.holiday.name}` : '') + (d.leave ? ' — có nghỉ' : '') + (d.missing ? ' — chưa chấm' : '');
                        const yN = y(d.normal), yT = y(total), gap = d.normal > 0 && d.ot > 0 ? 2 : 0;
                        return (
                            <g key={d.date}>
                                <title>{label}</title>
                                {(d.holiday || d.rest) && <rect x={padL + i * cw} y={padT} width={cw} height={H - padT - padB} fill={d.holiday ? '#fef3c7' : '#f1f5f9'}/>}
                                <rect x={padL + i * cw} y={padT} width={cw} height={H - padT - padB} fill="transparent"/>
                                {d.normal > 0 && <path d={barPath(x, yN, bw, y(0) - yN, d.ot > 0 ? 0 : 3)} fill="#1d4ed8"/>}
                                {d.ot > 0 && <path d={barPath(x, yT, bw, Math.max(1, yN - yT - gap), 3)} fill="#ea580c"/>}
                                <text x={cx} y={H - padB + 12} textAnchor="middle" className={`rp-axis ${d.holiday || weekdayOf(d.date) === 0 ? 'rp-red' : ''}`}>
                                    {dd === '01' || i === 0 ? `${parseInt(dd, 10)}/${parseInt(mm, 10)}` : parseInt(dd, 10)}
                                </text>
                                {d.leave && <text x={cx} y={H - padB + 24} textAnchor="middle" className="rp-axis rp-leave">P</text>}
                                {d.missing && <circle cx={cx} cy={H - padB + 21} r="2.5" fill="#e11d48"/>}
                            </g>
                        );
                    })}
                </svg>
            );
        }
        // cột bo góc 4px ở đầu dữ liệu (phía trên), đáy vuông nằm trên trục
        const barPath = (x, y, w, h, r) => {
            if (h <= 0) return '';
            r = Math.min(r, w / 2, h);
            return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
        };

        // ---------- Gantt: lộ trình cả kỳ lương — mỗi dự án một hàng, mỗi ngày làm một ô ----------
        const GANTT_COLORS = ['#2563eb', '#0d9488', '#e11d48', '#65a30d', '#c026d3', '#475569', '#0891b2', '#9333ea'];
        const GANTT_MAX_ROWS = 10;
        function buildGantt(projectRaw, leave, days) {
            const dayInfo = {}; days.forEach(d => { dayInfo[d.date] = d; });
            const order = days.map(d => d.date);
            const rows = projectRaw.map(p => {
                const dates = Object.keys(p.dayHours).sort();
                return { key: p.wbs + '|' + p.name, name: p.name, wbs: p.wbs, dayHours: p.dayHours, dates,
                    total: p.normal + p.ot, first: dates[0] };
            }).sort((a, b) => (a.first < b.first ? -1 : a.first > b.first ? 1 : b.total - a.total));
            let list = rows;
            if (rows.length > GANTT_MAX_ROWS) {      // quá nhiều dự án: gộp phần còn lại để báo cáo vẫn gọn
                const rest = rows.slice(GANTT_MAX_ROWS - 1), dayHours = {};
                rest.forEach(r => Object.keys(r.dayHours).forEach(dt => {
                    const x = dayHours[dt] || (dayHours[dt] = { normal: 0, ot: 0 });
                    x.normal += r.dayHours[dt].normal; x.ot += r.dayHours[dt].ot;
                }));
                list = rows.slice(0, GANTT_MAX_ROWS - 1).concat([{ key: '_rest', name: `${rest.length} dự án khác`, wbs: '', dayHours,
                    dates: Object.keys(dayHours).sort(), total: rest.reduce((t, r) => t + r.total, 0), first: '', merged: true }]);
            }
            list.forEach((r, i) => {
                r.color = r.merged ? '#64748b' : GANTT_COLORS[i % GANTT_COLORS.length];
                // nối các ngày làm cách nhau chỉ bằng ngày nghỉ hằng tuần / lễ thành một đoạn liền
                r.links = [];
                for (let k = 1; k < r.dates.length; k++) {
                    const a = order.indexOf(r.dates[k - 1]), b = order.indexOf(r.dates[k]);
                    if (b - a > 1 && order.slice(a + 1, b).every(dt => dayInfo[dt].holiday || dayInfo[dt].rest)) r.links.push([a, b]);
                }
            });
            const leaveDates = {}; Object.values(leave).forEach(l => Object.keys(l.days).forEach(dt => { leaveDates[dt] = l.label; }));
            return { rows: list, leaveDates, hasLeave: Object.keys(leaveDates).length > 0 };
        }

        function GanttChart({ days, gantt, onPickDay, compact }) {
            const W = 720, LBL = 150, padT = 28, rowH = compact ? 18 : 24, padB = 14;
            const rows = gantt.rows, nRows = rows.length + (gantt.hasLeave ? 1 : 0);
            const H = padT + Math.max(1, nRows) * rowH + padB;
            const cw = (W - LBL) / days.length, x = (i) => LBL + i * cw;
            const clip = (t, n) => (t.length > n ? t.slice(0, n - 1) + '…' : t);
            const cellLabel = (r, d, hrs) => `${r.name}${r.wbs ? ' (' + r.wbs + ')' : ''} — ${WEEKDAYS_LONG[weekdayOf(d.date)]} ${fmtDMY(d.date)}: ${fmtH(hrs.normal)} giờ thường` + (hrs.ot ? `, ${fmtH(hrs.ot)} giờ tăng ca` : '');
            return (
                <svg viewBox={`0 0 ${W} ${H}`} className="rp-chart rp-gantt" role="img" aria-label="Biểu đồ Gantt: các dự án đã làm theo từng ngày trong kỳ">
                    {days.map((d, i) => (d.holiday || d.rest) && (
                        <rect key={'bg' + d.date} x={x(i)} y={padT - 4} width={cw} height={H - padT - padB + 4} fill={d.holiday ? '#fef3c7' : '#f1f5f9'}/>
                    ))}
                    {days.map((d, i) => {
                        const dd = parseInt(d.date.split('-')[2], 10), red = d.holiday || weekdayOf(d.date) === 0;
                        return (
                            <g key={'h' + d.date}>
                                <text x={x(i) + cw / 2} y={11} textAnchor="middle" className={`rp-axis ${red ? 'rp-red' : ''}`}>{WEEKDAYS[weekdayOf(d.date)]}</text>
                                <text x={x(i) + cw / 2} y={22} textAnchor="middle" className={`rp-axis ${red ? 'rp-red' : ''}`}>{dd === 1 || i === 0 ? `${dd}/${parseInt(d.date.split('-')[1], 10)}` : dd}</text>
                                {d.missing && <circle cx={x(i) + cw / 2} cy={H - padB + 6} r="2.5" fill="#e11d48"><title>{`Chưa chấm ${fmtDMY(d.date)}`}</title></circle>}
                            </g>
                        );
                    })}
                    <line x1={LBL} x2={W} y1={padT - 4} y2={padT - 4} stroke="#94a3b8" strokeWidth="1"/>
                    {rows.map((r, ri) => {
                        const y = padT + ri * rowH, by = y + 4, bh = rowH - 8;
                        return (
                            <g key={r.key}>
                                <line x1={0} x2={W} y1={y + rowH} y2={y + rowH} stroke="#e2e8f0" strokeWidth="1"/>
                                <title>{`${r.name}${r.wbs ? ' (' + r.wbs + ')' : ''} — ${fmtH(r.total)} giờ, ${r.dates.length} ngày`}</title>
                                <rect x={0} y={y + 6} width="4" height={rowH - 12} rx="2" fill={r.color}/>
                                {compact
                                    ? <text x={9} y={y + rowH / 2 + 3} className="rp-gname">{clip(r.name, 21)}<tspan className="rp-axis"> · {fmtH(r.total)} giờ</tspan></text>
                                    : <React.Fragment>
                                        <text x={9} y={y + rowH * 0.46} className="rp-gname">{clip(r.name, 26)}</text>
                                        <text x={9} y={y + rowH * 0.85} className="rp-axis">{(r.wbs ? clip(r.wbs, 14) + ' · ' : '') + fmtH(r.total) + ' giờ'}</text>
                                    </React.Fragment>}
                                {r.links.map(([a, b]) => <rect key={'l' + a} x={x(a) + cw - 1} y={by + bh / 2 - 1.5} width={x(b) - x(a) - cw + 2} height="3" fill={r.color} opacity=".35"/>)}
                                {days.map((d, i) => {
                                    const hrs = r.dayHours[d.date]; if (!hrs) return null;
                                    const tot = hrs.normal + hrs.ot, label = fmtH(tot);
                                    return (
                                        <g key={d.date} className={onPickDay ? 'rp-gcell' : undefined} onClick={onPickDay ? () => onPickDay(d.date) : undefined}>
                                            <title>{cellLabel(r, d, hrs)}</title>
                                            <rect x={x(i) + 0.5} y={by} width={cw - 1} height={bh} rx="2.5" fill={r.color}/>
                                            {hrs.ot > 0 && <rect x={x(i) + 0.5} y={by + bh - 3} width={cw - 1} height="3" fill="#ea580c"/>}
                                            {cw >= 15 && label.length * 4.6 < cw - 1 && <text x={x(i) + cw / 2} y={by + bh / 2 + 3} textAnchor="middle" className="rp-gtxt">{label}</text>}
                                        </g>
                                    );
                                })}
                            </g>
                        );
                    })}
                    {gantt.hasLeave && (() => {
                        const y = padT + rows.length * rowH, by = y + 4, bh = rowH - 8;
                        return (
                            <g>
                                <rect x={0} y={y + 6} width="4" height={rowH - 12} rx="2" fill="#7c3aed"/>
                                {compact
                                    ? <text x={9} y={y + rowH / 2 + 3} className="rp-gname">Nghỉ phép / ốm<tspan className="rp-axis"> · không tính giờ</tspan></text>
                                    : <React.Fragment>
                                        <text x={9} y={y + rowH * 0.46} className="rp-gname">Nghỉ phép / ốm</text>
                                        <text x={9} y={y + rowH * 0.85} className="rp-axis">P · không tính giờ làm</text>
                                    </React.Fragment>}
                                {days.map((d, i) => gantt.leaveDates[d.date] ? (
                                    <g key={d.date}><title>{`${gantt.leaveDates[d.date]} — ${fmtDMY(d.date)}`}</title>
                                        <rect x={x(i) + 0.5} y={by} width={cw - 1} height={bh} rx="2.5" fill="#ede9fe" stroke="#7c3aed" strokeWidth="1"/>
                                        {cw >= 12 && <text x={x(i) + cw / 2} y={by + bh / 2 + 3} textAnchor="middle" className="rp-gtxt" fill="#6d28d9">P</text>}
                                    </g>) : null)}
                            </g>
                        );
                    })()}
                    {nRows === 0 && <text x={LBL + 8} y={padT + 16} className="rp-axis">Chưa có giờ làm việc trong kỳ.</text>}
                </svg>
            );
        }

        function GanttLegend({ short }) {
            return (
                <div className="rp-legend">
                    <span><i style={{ background: '#2563eb' }}/>Ngày làm việc (số giờ trong ô; mỗi dự án một màu)</span>
                    <span><i style={{ background: '#ea580c', height: 4 }}/>Có tăng ca</span>
                    {!short && <span><i style={{ background: '#fef3c7', border: '1px solid #fcd34d' }}/>Ngày lễ / nghỉ bù</span>}
                    {!short && <span><i style={{ background: '#f1f5f9', border: '1px solid #cbd5e1' }}/>Ngày nghỉ hằng tuần</span>}
                    {!short && <span><i className="rp-dot"/>Chưa chấm</span>}
                </div>
            );
        }

        function Bar({ value, max, color }) {
            return <span className="rp-bar"><span style={{ width: `${max > 0 ? Math.max(1, value / max * 100) : 0}%`, background: color || '#1d4ed8' }}/></span>;
        }

        function ReportView({ data, profile, sch, period, month, onClose }) {
            useEffect(() => {
                document.body.classList.add('ts-report-open');
                const onKey = (e) => { if (e.key === 'Escape') onClose(); };
                document.addEventListener('keydown', onKey);
                const title = document.title;
                const [y, m] = month.split('-');
                document.title = `Bao_cao_tong_quan_${removeAccents(profile.name || 'Timesheet')}_Thang_${m}_${y}`; // tên file PDF gợi ý
                return () => { document.body.classList.remove('ts-report-open'); document.removeEventListener('keydown', onKey); document.title = title; };
            }, []);
            const [y, m] = month.split('-');
            const d = data;
            const otTypes = OT_TYPES.filter(t => d.byType[t.code] > 0);
            const maxProj = d.projectList.length ? d.projectList[0].total : 0;
            const maxAct = d.activityList.length ? d.activityList[0].hours : 0;
            const leaveDates = (l) => l.dates.map(fmtDM).join(', ');
            return (
                <div className="rp-overlay" role="dialog" aria-modal="true" aria-labelledby="rpTitle">
                    <div className="rp-toolbar">
                        <button type="button" onClick={() => window.print()} className={btnPrimary}><Icons.Download/> In / Lưu PDF</button>
                        <button type="button" onClick={onClose} className={btnGhost}>Đóng</button>
                        <span className="rp-hint">Chọn “Lưu dưới dạng PDF” để gửi giám sát.</span>
                    </div>
                    <article className="rp-page" id="tsReport">
                        <header className="rp-head">
                            <div>
                                <div className="rp-kicker">Schindler · Timesheet cá nhân</div>
                                <h1 id="rpTitle">Báo cáo tổng quan chấm công</h1>
                                <div className="rp-sub">Kỳ lương tháng {parseInt(m, 10)}/{y} · {fmtDMY(period.start)} – {fmtDMY(period.end)}</div>
                            </div>
                            <dl className="rp-who">
                                <div><dt>Họ tên</dt><dd>{profile.name || '—'}</dd></div>
                                <div><dt>Mã NV</dt><dd>{profile.empId || '—'}</dd></div>
                                <div><dt>Chức vụ</dt><dd>{profile.position || '—'}</dd></div>
                                <div><dt>Phòng ban</dt><dd>{profile.dept || '—'}</dd></div>
                                <div><dt>Lịch làm việc</dt><dd>{LaborVN.SCHEDULES[sch].short}</dd></div>
                            </dl>
                        </header>

                        <section className="rp-kpis" aria-label="Số liệu chính">
                            <div className="rp-kpi"><span>Tổng giờ làm việc</span><b>{fmtH(d.total)}<small> giờ</small></b><em>{d.workDays} ngày có làm việc</em></div>
                            <div className="rp-kpi"><span>Giờ công thường</span><b className="rp-blue">{fmtH(d.normal)}<small> giờ</small></b><em>{fmtPct(pct(d.normal, d.total))} tổng giờ</em></div>
                            <div className="rp-kpi"><span>Tăng ca (OT)</span><b className="rp-orange">{fmtH(d.ot)}<small> giờ</small></b><em>{fmtPct(pct(d.ot, d.total))} tổng giờ</em></div>
                            <div className="rp-kpi"><span>Nghỉ</span><b>{d.leaveDays}<small> ngày</small></b><em>{d.leaveHours > 0 ? `${fmtH(d.leaveHours)} giờ` : 'không có'}</em></div>
                            <div className={`rp-kpi ${d.missing.length ? 'rp-warn' : ''}`}><span>Ngày chưa chấm</span><b>{d.missing.length}<small> ngày</small></b>
                                <em>{d.missing.length ? '⚠ ' + d.missing.map(fmtDM).join(', ') : '✓ đủ ngày làm việc'}</em></div>
                        </section>

                        <section className="rp-sec">
                            <h2>Giờ làm theo ngày</h2>
                            <div className="rp-chartwrap"><DailyChart days={d.days} h={120}/></div>
                            <div className="rp-legend">
                                <span><i style={{ background: '#1d4ed8' }}/>Giờ thường</span>
                                <span><i style={{ background: '#ea580c' }}/>Tăng ca</span>
                                <span><i style={{ background: '#fef3c7', border: '1px solid #fcd34d' }}/>Ngày lễ / nghỉ bù</span>
                                <span><i style={{ background: '#f1f5f9', border: '1px solid #cbd5e1' }}/>Ngày nghỉ hằng tuần</span>
                                <span><b className="rp-leave">P</b> Nghỉ phép / ốm</span>
                                <span><i className="rp-dot"/>Chưa chấm</span>
                            </div>
                        </section>

                        <section className="rp-sec">
                            <h2>Lộ trình trong kỳ (Gantt)</h2>
                            <div className="rp-chartwrap"><GanttChart days={d.days} gantt={d.gantt} compact/></div>
                            <GanttLegend short/>
                        </section>

                        <div className="rp-cols">
                            <section className="rp-sec">
                                <h2>Theo dự án</h2>
                                {d.projectList.length ? (
                                    <table className="rp-table">
                                        <thead><tr><th>Dự án / WBS</th><th className="r">Ngày</th><th className="r">Thường</th><th className="r">OT</th><th className="r">Tổng</th><th className="rp-wbar">Tỷ lệ</th></tr></thead>
                                        <tbody>
                                            {d.projectList.map(p => (
                                                <tr key={p.wbs + p.name}>
                                                    <td><div className="rp-name">{p.name}</div>{p.wbs && <div className="rp-mono">{p.wbs}</div>}</td>
                                                    <td className="r">{p.days}</td><td className="r">{fmtH(p.normal)}</td><td className="r">{fmtH(p.ot)}</td>
                                                    <td className="r b">{fmtH(p.total)}</td>
                                                    <td className="rp-wbar"><Bar value={p.total} max={maxProj}/><span className="rp-pct">{fmtPct(pct(p.total, d.total))}</span></td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                ) : <p className="rp-empty">Chưa có giờ làm việc trong kỳ.</p>}
                            </section>

                            <section className="rp-sec">
                                <h2>Theo hoạt động</h2>
                                {d.activityList.length ? (
                                    <React.Fragment>
                                        <table className="rp-table">
                                            <thead><tr><th>Mã · Hoạt động</th><th className="r">Giờ</th><th className="rp-wbar">Tỷ lệ</th></tr></thead>
                                            <tbody>
                                                {d.activityList.map(a => (
                                                    <tr key={a.code}>
                                                        <td><span className="rp-mono">{a.code}</span> {a.desc}</td>
                                                        <td className="r b">{fmtH(a.hours)}</td>
                                                        <td className="rp-wbar"><Bar value={a.hours} max={maxAct}/><span className="rp-pct">{fmtPct(pct(a.hours, d.total))}</span></td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                        <h3>Theo nhóm công việc</h3>
                                        <ul className="rp-cats">
                                            {d.catList.map(c => <li key={c.cat}><span>{c.label}</span><b>{fmtH(c.hours)} giờ · {fmtPct(pct(c.hours, d.total))}</b></li>)}
                                        </ul>
                                    </React.Fragment>
                                ) : <p className="rp-empty">Chưa có hoạt động trong kỳ.</p>}
                            </section>
                        </div>

                        <div className="rp-cols">
                            <section className="rp-sec">
                                <h2>Giờ công theo loại</h2>
                                <table className="rp-table">
                                    <thead><tr><th>Loại giờ</th><th className="r">Hệ số</th><th className="r">Giờ</th><th className="r">Tỷ lệ</th></tr></thead>
                                    <tbody>
                                        {otTypes.length ? otTypes.map(t => (
                                            <tr key={t.code}><td>{t.label.replace(/ \(\d+%\)$/, '')}</td><td className="r">{LaborVN.OT_RATES[t.code]}%</td>
                                                <td className="r b">{fmtH(d.byType[t.code])}</td><td className="r">{fmtPct(pct(d.byType[t.code], d.total))}</td></tr>
                                        )) : <tr><td colSpan="4" className="rp-empty">Chưa có giờ làm việc.</td></tr>}
                                    </tbody>
                                    <tfoot><tr><td>Tổng</td><td/><td className="r b">{fmtH(d.total)}</td><td className="r">100%</td></tr>
                                        <tr><td colSpan="2">Giờ quy đổi theo hệ số</td><td className="r b">{fmtH(d.weighted)}</td><td/></tr></tfoot>
                                </table>
                            </section>

                            <section className="rp-sec">
                                <h2>Nghỉ & ngày lễ</h2>
                                <table className="rp-table">
                                    <thead><tr><th>Loại nghỉ</th><th className="r">Ngày</th><th className="r">Giờ</th></tr></thead>
                                    <tbody>
                                        {d.leaveList.length ? d.leaveList.map(l => (
                                            <tr key={l.code}><td>{l.label}<div className="rp-muted">{leaveDates(l)}</div></td><td className="r b">{l.days}</td><td className="r">{fmtH(l.hours)}</td></tr>
                                        )) : <tr><td colSpan="3" className="rp-empty">Không nghỉ phép / ốm / không lương trong kỳ.</td></tr>}
                                    </tbody>
                                </table>
                                <h3>Ngày lễ trong kỳ</h3>
                                {d.holidays.length
                                    ? <ul className="rp-list">{d.holidays.map(h => <li key={h.date}><b>{fmtDM(h.date)}</b> {h.name}</li>)}</ul>
                                    : <p className="rp-muted">Không có ngày lễ.</p>}
                            </section>
                        </div>

                        <footer className="rp-foot">
                            <p>Giờ tăng ca tính theo Bộ luật Lao động 2019 (Điều 98, 106) và Nghị định 145/2020 (Điều 57). Chi tiết từng dòng xem file bảng chấm công Excel.
                                Lập ngày {fmtDMY(getTodayLocal())} từ Timesheet cá nhân ({d.entries} dòng chấm công).</p>
                            <div className="rp-sign">
                                <div><span>Người lao động</span><i/>{profile.name || ''}</div>
                                <div><span>Giám sát (PM / PE) xác nhận</span><i/></div>
                            </div>
                        </footer>
                    </article>
                </div>
            );
        }


        // ================================================================
        //   GỬI MAIL CHO GIÁM SÁT
        //   Web tĩnh không tự gửi được thư → mở ứng dụng mail đã điền sẵn người nhận / tiêu đề / nội dung:
        //   - Chia sẻ (điện thoại, Windows, Mac): kèm luôn file Excel, chọn Gmail / Outlook trong bảng chia sẻ
        //   - mailto: (Outlook / ứng dụng mail mặc định), Gmail web, Outlook web: tải file Excel để đính kèm
        // ================================================================
        const EMAIL_RE = /^[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+$/;
        const parseEmails = (s) => String(s || '').split(/[,;\s]+/).map(x => x.trim()).filter(Boolean);
        const MAILTO_MAX = 1900; // một số ứng dụng mail cắt / từ chối link mailto dài hơn ~2000 ký tự
        // chế độ Demo: thư tự soạn ghi rõ là thư demo (tiêu đề [DEMO] + dòng đầu thư)
        const IS_DEMO = typeof TsDemo !== 'undefined' && !!TsDemo.on;
        // demo: gợi ý gửi về chính email đăng nhập (người nhận thật trong dữ liệu mẫu chỉ là địa chỉ giả)
        const demoMyEmail = () => { try { const s = IS_DEMO && Session.current(); return (s && s.email) || ''; } catch (e) { return ''; } };
        const demoMark = (m) => (IS_DEMO ? {
            subject: '[DEMO] ' + m.subject,
            body: '*** THƯ DEMO — dữ liệu chạy thử, không phải bảng công thật ***\n\n' + m.body,
            shortBody: '*** THƯ DEMO — dữ liệu chạy thử ***\n\n' + m.shortBody,
        } : m);

        function buildMailText(d, profile, period, month, supervisorName, allowCalc) {
            const [y, m] = month.split('-');
            const kp = `kỳ lương tháng ${parseInt(m, 10)}/${y} (${fmtDMY(period.start)} – ${fmtDMY(period.end)})`;
            const name = profile.name || 'Nhân viên';
            const subject = `[Timesheet] ${name}${profile.empId ? ` (${profile.empId})` : ''} – Kỳ lương tháng ${parseInt(m, 10)}/${y} (${fmtDM(period.start)}–${fmtDM(period.end)}/${period.end.slice(0, 4)})`;
            const ots = OT_TYPES.filter(t => t.code !== 'NORMAL' && d.byType[t.code] > 0).map(t => `${t.code}: ${fmtH(d.byType[t.code])}`).join(' · ');
            const who = [`Nhân viên: ${name}`, profile.empId && `Mã NV: ${profile.empId}`, profile.position && `Chức vụ: ${profile.position}`, profile.dept && `Phòng ban: ${profile.dept}`].filter(Boolean).join(' – ');
            const head = [
                `Kính gửi Anh/Chị${supervisorName ? ' ' + supervisorName : ''},`, '',
                `Tôi xin gửi bảng chấm công ${kp}.`, '',
                who,
                `Tổng giờ làm việc: ${fmtH(d.total)} giờ (${d.workDays} ngày)`,
                `- Giờ thường: ${fmtH(d.normal)} giờ`,
                `- Tăng ca: ${fmtH(d.ot)} giờ${ots ? ` (${ots})` : ''}`,
            ];
            const leave = d.leaveDays
                ? `Nghỉ: ${d.leaveDays} ngày${d.leaveHours ? `, ${fmtH(d.leaveHours)} giờ` : ''} (${d.leaveList.map(l => `${l.label}: ${l.days} ngày`).join('; ')})`
                : 'Nghỉ: không';
            const top = d.projectList.slice(0, 5);
            const projects = top.length ? ['Dự án:', ...top.map(p => `- ${p.name}${p.wbs ? ` (${p.wbs})` : ''}: ${fmtH(p.total)} giờ`),
                ...(d.projectList.length > top.length ? [`- … và ${d.projectList.length - top.length} dự án khác`] : [])] : [];
            const missing = d.missing.length ? [`Ngày chưa chấm: ${d.missing.map(fmtDM).join(', ')}`] : [];
            const hasAllow = !!(allowCalc && allowCalc.rows.length);
            const allowLines = hasAllow ? [`Phụ cấp xe: ${TsAllowance.summary(allowCalc)}`] : [];
            const tail = ['', hasAllow ? 'File bảng chấm công Excel và Bảng phụ cấp xe đính kèm.' : 'File bảng chấm công Excel đính kèm.', '', 'Trân trọng,', name];
            const body = [...head, leave, ...allowLines, ...projects, ...missing, ...tail].join('\n');
            const shortBody = [...head, leave, ...allowLines, ...missing, ...tail].join('\n'); // cho link mailto quá dài
            return demoMark({ subject, body, shortBody });
        }

        // Thư báo cáo thi công trong ngày (fitter tự gửi giám sát / quản lý)
        function buildDailyMail(profile, date, rows, bdOf) {
            const name = profile.name || 'Nhân viên';
            const subject = `[Báo cáo thi công] ${name}${profile.empId ? ` (${profile.empId})` : ''} – ${WEEKDAYS[weekdayOf(date)]} ${fmtDMY(date)}`;
            const list = rows.filter(e => e.date === date).sort((a, b) => String(a.startTime || '').localeCompare(String(b.startTime || '')));
            const total = list.reduce((t, e) => t + sumBd(bdOf(e)), 0);
            const normal = list.reduce((t, e) => t + (bdOf(e).NORMAL || 0), 0);
            const lines = list.map((e, i) => {
                const meta = ACTIVITY_META.find(a => a.id === e.activityCode || a.code === e.activityCode);
                const ots = Object.keys(bdOf(e)).filter(k => k !== 'NORMAL' && bdOf(e)[k] > 0).map(k => `${k} ${fmtH(bdOf(e)[k])}`).join(', ');
                return [`${i + 1}) ${e.projectName || '(không ghi dự án)'}${e.workNumber ? ` (${e.workNumber})` : ''}`,
                    `   ${e.startTime}–${e.endTime} · ${fmtH(sumBd(bdOf(e)))} giờ${ots ? ` (tăng ca: ${ots})` : ''} · ${meta ? meta.desc.replace(/^\S+\s*-\s*/, '') : e.activityCode}`,
                    e.report ? `   Báo cáo: ${e.report}` : (e.remarks ? `   Ghi chú: ${e.remarks}` : '')].filter(Boolean).join('\n');
            });
            const head = ['Kính gửi Anh/Chị,', '', `Báo cáo thi công ngày ${WEEKDAYS_LONG[weekdayOf(date)]} ${fmtDMY(date)} của ${name}${profile.empId ? ` (${profile.empId})` : ''}:`, ''];
            const tail = ['', list.length ? `Tổng: ${fmtH(total)} giờ (thường ${fmtH(normal)}, tăng ca ${fmtH(total - normal)}).` : 'Hôm nay chưa có dòng chấm công.', '', 'Trân trọng,', name];
            const body = [...head, ...(lines.length ? lines.join('\n\n').split('\n') : []), ...tail].join('\n');
            return demoMark({ subject, body, shortBody: body.length > 1500 ? body.slice(0, 1400) + '\n…' : body });
        }

        const canShareFiles = () => {
            try { return !!(navigator.canShare && navigator.share && navigator.canShare({ files: [new File(['x'], 'x.xlsx', { type: XLSX_MIME })] })); }
            catch (e) { return false; }
        };
        const qs = (o) => Object.keys(o).filter(k => o[k]).map(k => `${k}=${encodeURIComponent(o[k])}`).join('&');
        const crlf = (t) => t.replace(/\r?\n/g, '\r\n');
        const openLink = (url) => { // mở mailto: bằng thẻ <a> (không rời trang)
            const a = document.createElement('a'); a.href = url; a.rel = 'noopener';
            document.body.appendChild(a); a.click(); a.remove();
        };

        function MailPanel({ profile, setProfile, file, mail, supervisorName, onSent, onCancel, noFile, initTo, initCc, toLabel, toHint }) {
            const [to, setTo] = useState(initTo !== undefined ? initTo : (profile.mailTo || demoMyEmail()));
            const [cc, setCc] = useState(initCc !== undefined ? initCc : (profile.mailCc || ''));
            const [subject, setSubject] = useState(mail.subject);
            const [body, setBody] = useState(mail.body);
            const [touched, setTouched] = useState(false);
            const share = useMemo(canShareFiles, []) && !noFile;
            const toList = parseEmails(to), ccList = parseEmails(cc);
            const badTo = !toList.length ? 'Nhập email giám sát / quản lý.' : toList.find(e => !EMAIL_RE.test(e)) ? `Email không hợp lệ: ${toList.find(e => !EMAIL_RE.test(e))}` : '';
            const badCc = ccList.find(e => !EMAIL_RE.test(e)) ? `Email không hợp lệ: ${ccList.find(e => !EMAIL_RE.test(e))}` : '';
            const invalid = !!(badTo || badCc);
            const ready = !noFile && file && file.status === 'ready';
            const remember = () => { if (!noFile) setProfile({ ...profile, mailTo: toList.join(', '), mailCc: ccList.join(', ') }); };   // thư báo cáo ngày: người nhận theo dự án, không ghi đè địa chỉ đã nhớ của thư cuối kỳ
            const guard = () => { setTouched(true); if (invalid) return false; remember(); return true; };
            const extra = ready && file.extra ? file.extra : null;      // Bảng phụ cấp xe (nếu kỳ có phụ cấp)
            const download = () => { if (ready) { saveAs(file.blob, file.name); if (extra) setTimeout(() => saveAs(extra.blob, extra.name), 600); } };
            const attachNote = ready ? (extra ? ` — 2 file ${file.name} và ${extra.name} đã tải về máy, hãy đính kèm cả hai vào thư trước khi gửi.`
                : ` — file ${file.name} đã tải về máy, hãy đính kèm vào thư trước khi gửi.`) : '.';

            const viaShare = () => {
                if (!guard() || !ready) return;
                const files = [new File([file.blob], file.name, { type: XLSX_MIME })];
                if (extra) files.push(new File([extra.blob], extra.name, { type: XLSX_MIME }));
                try { navigator.clipboard && navigator.clipboard.writeText(toList.join(', ')).catch(() => {}); } catch (e) { /* bỏ qua */ }
                navigator.share({ files, title: subject, text: body })
                    .then(() => onSent(`Đã chuyển sang ứng dụng mail kèm ${files.map(f => f.name).join(' và ')}. Địa chỉ giám sát đã chép sẵn — dán vào ô Người nhận.`))
                    .catch(err => { if (err && err.name !== 'AbortError') alert('Không chia sẻ được: ' + err.message); });
            };
            const viaMailto = () => {
                if (!guard()) return;
                download();
                let url = `mailto:${toList.map(encodeURIComponent).join(',')}?` + qs({ cc: ccList.join(','), subject, body: crlf(body) });
                if (url.length > MAILTO_MAX) url = `mailto:${toList.map(encodeURIComponent).join(',')}?` + qs({ cc: ccList.join(','), subject, body: crlf(body === mail.body ? mail.shortBody : body.slice(0, 900) + '\n…') });
                openLink(url);
                onSent('Đã mở ứng dụng mail (Outlook / mail mặc định)' + attachNote);
            };
            const viaWeb = (kind) => {
                if (!guard()) return;
                download();
                const url = kind === 'gmail'
                    ? 'https://mail.google.com/mail/?view=cm&fs=1&' + qs({ to: toList.join(','), cc: ccList.join(','), su: subject, body })
                    : 'https://outlook.office.com/mail/deeplink/compose?' + qs({ to: toList.join(','), cc: ccList.join(','), subject, body });
                window.open(url, '_blank', 'noopener');
                onSent(`Đã mở ${kind === 'gmail' ? 'Gmail' : 'Outlook web'}` + attachNote);
            };

            const btnRow = 'w-full justify-start h-11';
            return (
                <div className="px-5 py-5 space-y-5">
                    <section className="space-y-3">
                        <Field label={toLabel || 'Gửi đến (email giám sát / quản lý)'} htmlFor="tsMailTo"
                            hint={toHint || (supervisorName ? `Giám sát theo dữ liệu nhân sự: ${supervisorName}. Nhiều địa chỉ cách nhau bằng dấu phẩy.` : 'Nhiều địa chỉ cách nhau bằng dấu phẩy. Lần sau tự điền lại.')}>
                            <input id="tsMailTo" data-autofocus type="email" multiple inputMode="email" autoComplete="email" className={inputCls}
                                value={to} onChange={e => setTo(e.target.value)} onBlur={() => setTouched(true)} placeholder="email@congty.com"
                                aria-invalid={touched && !!badTo} aria-describedby="tsMailErr"/>
                        </Field>
                        <Field label="CC (không bắt buộc)" htmlFor="tsMailCc">
                            <input id="tsMailCc" type="email" multiple inputMode="email" className={inputCls} value={cc} onChange={e => setCc(e.target.value)} placeholder="email@congty.com"/>
                        </Field>
                        <p id="tsMailErr" role="alert" className="text-sm text-rose-700 empty:hidden">{touched ? (badTo || badCc) : ''}</p>
                        <Field label="Tiêu đề" htmlFor="tsMailSubject">
                            <input id="tsMailSubject" type="text" className={inputCls} value={subject} onChange={e => setSubject(e.target.value)}/>
                        </Field>
                        <Field label="Nội dung" htmlFor="tsMailBody">
                            <textarea id="tsMailBody" rows={11} className={`${inputCls} h-auto py-2 leading-snug font-normal`} value={body} onChange={e => setBody(e.target.value)}/>
                            {(body !== mail.body || subject !== mail.subject) && (
                                <button type="button" onClick={() => { setBody(mail.body); setSubject(mail.subject); }} className="mt-1 text-sm font-medium text-blue-700 hover:text-blue-900">Soạn lại theo số liệu kỳ</button>
                            )}
                        </Field>
                        {!noFile && <div id="tsMailFile" className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm" aria-live="polite">
                            <span aria-hidden="true">📎</span>
                            {!file || file.status === 'loading' ? <span className="text-slate-500">Đang tạo file bảng chấm công Excel…</span>
                                : file.status === 'ready' ? <span><b>{file.name}</b> <span className="text-slate-500">· {Math.max(1, Math.round(file.blob.size / 1024))} KB</span>
                                    {extra && <React.Fragment><br/><b id="tsMailAllowFile">{extra.name}</b> <span className="text-slate-500">· {Math.max(1, Math.round(extra.blob.size / 1024))} KB · phụ cấp xe</span></React.Fragment>}</span>
                                : file.status === 'empty' ? <span className="text-amber-800">Kỳ này chưa có chấm công — thư sẽ không có file đính kèm.</span>
                                : <span className="text-rose-700">{file.error}</span>}
                        </div>}
                    </section>

                    <section className="space-y-2 pt-4 border-t border-slate-200">
                        <h3 className="font-semibold">Gửi bằng</h3>
                        {share && (
                            <React.Fragment>
                                <button id="tsMailShare" type="button" onClick={viaShare} disabled={!ready} className={`${btnPrimary} ${btnRow}`}>
                                    <Icons.Mail/> {extra ? 'Gửi kèm 2 file Excel' : 'Gửi kèm file Excel'}
                                </button>
                                <p className="text-xs text-slate-500 -mt-1">Mở bảng chia sẻ của máy với file đính kèm sẵn — chọn Gmail, Outlook… Địa chỉ giám sát được chép sẵn để dán vào ô Người nhận.</p>
                            </React.Fragment>
                        )}
                        <button id="tsMailApp" type="button" onClick={viaMailto} className={`${share ? btnGhost : btnPrimary} ${btnRow}`}>
                            <Icons.Mail/> Outlook / ứng dụng mail trên máy
                        </button>
                        <div className="grid grid-cols-2 gap-2">
                            <button id="tsMailGmail" type="button" onClick={() => viaWeb('gmail')} className={`${btnGhost} h-11`}>Gmail (web)</button>
                            <button id="tsMailOwa" type="button" onClick={() => viaWeb('owa')} className={`${btnGhost} h-11`}>Outlook web</button>
                        </div>
                        <p className="text-xs text-slate-500">{noFile ? 'Thư đã điền sẵn người nhận, tiêu đề, nội dung — kiểm tra lại rồi bấm Gửi trong ứng dụng mail.'
                            : 'Với 3 cách này, thư đã điền sẵn người nhận, tiêu đề, nội dung; file Excel tự tải về máy — trình duyệt không cho tự đính kèm, hãy kéo / chọn file vào thư rồi bấm Gửi.'}</p>
                        <button type="button" onClick={onCancel} className={`${btnGhost} w-full h-11 mt-2`}>Hủy</button>
                    </section>
                </div>
            );
        }

        function DailyMailPanel({ profile, setProfile, entries, bdOf, defaultDate, onSent, onCancel }) {
            const [date, setDate] = useState(defaultDate);
            const wbsKey = [...new Set(entries.filter(e => e.date === date).map(e => String(e.workNumber || '').trim()).filter(Boolean))].join(',');
            const [people, setPeople] = useState(null);     // gợi ý người nhận từ máy chủ (null = đang hỏi / không có)
            useEffect(() => {
                setPeople(null);
                if (!SERVER || !wbsKey) return;
                let live = true;
                fetch('/api/ts/approvers?wbs=' + encodeURIComponent(wbsKey), { credentials: 'same-origin', redirect: 'manual', cache: 'no-store' })
                    .then(r => (r.ok ? r.json() : { approvers: [] })).then(j => { if (live) setPeople(j.approvers || []); }).catch(() => { if (live) setPeople([]); });
                return () => { live = false; };
            }, [wbsKey]);
            const waiting = SERVER && wbsKey && people === null;
            const sup = (people || []).filter(p => p.level === 'sitesup').map(p => p.email), pms = (people || []).filter(p => p.level === 'pm').map(p => p.email);
            const initTo = sup.length ? sup.join(', ') : (pms.length ? pms.join(', ') : (profile.mailTo || ''));
            const initCc = sup.length ? pms.join(', ') : (profile.mailCc || '');
            const names = (people || []).map(p => `${p.name} (${p.level === 'pm' ? 'QLDA' : 'Site Sup'})`).join(', ');
            return (
                <div>
                    <div className="px-5 pt-5">
                        <Field label="Ngày báo cáo" htmlFor="tsDailyDate">
                            <input id="tsDailyDate" type="date" className={inputCls} value={date} max={getTodayLocal()} onChange={e => e.target.value && setDate(e.target.value)}/>
                        </Field>
                    </div>
                    {waiting ? <p className="px-5 py-8 text-sm text-slate-500">Đang tìm người phụ trách các dự án trong ngày…</p>
                        : <MailPanel key={date + '|' + (people ? people.map(p => p.empId).join(',') : '-')} noFile profile={profile} setProfile={setProfile}
                            mail={buildDailyMail(profile, date, entries, bdOf)} initTo={initTo} initCc={initCc}
                            toLabel="Gửi đến (Site Sup của dự án)"
                            toHint={names ? `Tự điền theo phân công dự án: ${names}. Sửa được.` : 'Nhiều địa chỉ cách nhau bằng dấu phẩy.'}
                            onSent={onSent} onCancel={onCancel}/>}
                </div>
            );
        }

        function Toast({ toast, onClose }) {
            return (
                <div role="status" className="fixed z-[60] left-1/2 -translate-x-1/2 bottom-24 md:bottom-6 w-max max-w-[92vw] bg-slate-900 text-white text-sm rounded-xl shadow-xl pl-4 pr-2 py-2 flex items-center gap-3">
                    <span className="py-1">{toast.message}</span>
                    {toast.action && (
                        <button type="button" onClick={() => { toast.action.run(); onClose(); }} className="h-8 px-3 rounded-lg font-semibold text-blue-300 hover:bg-white/10">{toast.action.label}</button>
                    )}
                    <button type="button" onClick={onClose} aria-label="Đóng thông báo" className="w-8 h-8 grid place-items-center rounded-lg text-slate-400 hover:bg-white/10"><Icons.X/></button>
                </div>
            );
        }

        // Lịch chọn khoảng ngày trên MỘT bảng (js/rangecal.js): chạm ngày bắt đầu rồi ngày kết thúc
        function RangePicker({ id, from, to, min, max, sch, onChange }) {
            const ref = useRef(null), cal = useRef(null), cb = useRef(onChange);
            cb.current = onChange;
            const off = (d) => { const h = LaborVN.holidayInfo(d, sch); return h ? (h.name || 'Ngày lễ') : (LaborVN.isRestDay(d, sch) ? 'Ngày nghỉ hằng tuần' : false); };
            useEffect(() => {
                if (!window.RangeCal || !ref.current) return;
                cal.current = RangeCal.create(ref.current, { from, to, min, max, off, onChange: (a, b, done) => cb.current(a, b, done) });
            }, []);
            useEffect(() => { if (cal.current) cal.current.update({ from, to, min, max, off, keepMonth: true }); }, [from, to, min, max, sch]);
            return <div id={id} ref={ref} className="max-w-md"/>;
        }

        function Field({ label, htmlFor, hint, children, className }) {
            return (
                <div className={className}>
                    <label htmlFor={htmlFor} className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
                    {children}
                    {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
                </div>
            );
        }

        // ---------- Thông tin nhân viên (in ở đầu bảng chấm công Excel) ----------
        function ProfileCard({ profile, setProfile }) {
            const incomplete = !profile.name || !profile.empId;
            const [editing, setEditing] = useState(incomplete); // chưa đủ họ tên / mã NV → mở sẵn ô nhập
            const set = (k) => (e) => setProfile({ ...profile, [k]: e.target.value });
            const initial = (String(profile.name || '').trim().split(/\s+/).pop() || '?').charAt(0).toUpperCase();
            const facts = [
                ['Mã NV', profile.empId], ['Chức vụ', profile.position], ['Phòng ban', profile.dept],
                ['Lịch', LaborVN.SCHEDULES[scheduleOf(profile)].short],
            ];
            return (
                <section id="tsProfileCard" className="bg-white rounded-2xl border border-slate-200 p-4" aria-labelledby="tsProfileTitle">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-800 text-white grid place-items-center font-semibold shrink-0" aria-hidden="true">{initial}</div>
                        <div className="min-w-0 flex-1">
                            <h2 id="tsProfileTitle" className="text-xs font-medium text-slate-500">Thông tin nhân viên</h2>
                            <p className="font-semibold leading-6 truncate">{profile.name || <span className="text-rose-600">Chưa có họ tên</span>}</p>
                        </div>
                        <button type="button" onClick={() => setEditing(!editing)} aria-expanded={editing} aria-controls="tsProfileForm"
                            className={`${btnGhost} h-9 text-sm shrink-0`}>
                            {editing ? 'Xong' : <React.Fragment><Icons.Edit/> Sửa</React.Fragment>}
                        </button>
                    </div>
                    {!editing && (
                        <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-slate-600">
                            {facts.map(([k, v]) => (
                                <div key={k} className="flex gap-1 min-w-0">
                                    <dt className="text-slate-400">{k}:</dt>
                                    <dd className={`truncate ${v ? '' : 'text-rose-600'}`}>{v || 'chưa nhập'}</dd>
                                </div>
                            ))}
                        </dl>
                    )}
                    {editing && (
                        <div id="tsProfileForm" className="mt-3 grid sm:grid-cols-2 gap-3">
                            <Field label="Họ và tên" htmlFor="tsName"><input id="tsName" className={inputCls} value={profile.name} onChange={set('name')} placeholder="Họ Tên" autoComplete="name"/></Field>
                            <Field label="Mã nhân viên" htmlFor="tsEmpId"><input id="tsEmpId" className={inputCls} value={profile.empId} onChange={set('empId')} placeholder="Mã NV"/></Field>
                            <Field label="Chức vụ" htmlFor="tsPosition"><input id="tsPosition" className={inputCls} value={profile.position} onChange={set('position')} placeholder="Chức vụ"/></Field>
                            <Field label="Phòng ban" htmlFor="tsDept"><input id="tsDept" className={inputCls} value={profile.dept} onChange={set('dept')} placeholder="Phòng ban"/></Field>
                            <Field label="Lịch làm việc (ngày nghỉ hằng tuần)" htmlFor="tsSchedule" className="sm:col-span-2"
                                hint="Dùng để tính OT ngày nghỉ hằng tuần (OT2 / OT5) và ngày nghỉ bù khi ngày lễ trùng ngày nghỉ.">
                                <select id="tsSchedule" className={inputCls} value={scheduleOf(profile)} onChange={set('schedule')}>
                                    {Object.keys(LaborVN.SCHEDULES).map(k => <option key={k} value={k}>{LaborVN.SCHEDULES[k].label}</option>)}
                                </select>
                            </Field>
                            <p className="sm:col-span-2 text-xs text-slate-500">Họ tên, mã NV, chức vụ, phòng ban in ở đầu bảng chấm công Excel. Tự lưu khi bạn gõ.</p>
                        </div>
                    )}
                </section>
            );
        }

        // ---------- Dữ liệu dự án (dùng chung với Thống kê giờ công, nguồn Google Drive) ----------
        const fmtSyncedAt = (iso) => {
            const d = new Date(iso);
            if (isNaN(d)) return '';
            const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
            const day = toLocalISOString(d);
            return day === getTodayLocal() ? `${hm} hôm nay` : `${hm} ${fmtDMY(day)}`;
        };
        function ProjectSyncCard({ count, syncing, status, syncedAt, missing, onSync }) {
            const warn = missing || (status && !status.ok);
            const state = syncing ? { dot: 'bg-blue-500 animate-pulse', text: 'Đang đồng bộ…' }
                : warn ? { dot: 'bg-amber-500', text: 'Chưa đồng bộ được' }
                : syncedAt ? { dot: 'bg-emerald-500', text: `Đã đồng bộ lúc ${fmtSyncedAt(syncedAt)}` }
                : { dot: 'bg-slate-400', text: 'Đang dùng dữ liệu đã có trên máy' };
            return (
                <section id="tsProjectCard" aria-labelledby="tsProjectTitle"
                    className={`rounded-2xl border p-4 ${missing ? 'bg-amber-50 border-amber-300' : 'bg-white border-slate-200'}`}>
                    <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full grid place-items-center shrink-0 ${missing ? 'bg-amber-100 text-amber-800' : 'bg-blue-50 text-blue-700'}`} aria-hidden="true"><Icons.Database/></div>
                        <div className="min-w-0 flex-1">
                            <h2 id="tsProjectTitle" className="text-xs font-medium text-slate-500" title="Dùng chung với Thống kê giờ công dự án (nguồn Google Drive)">Dữ liệu dự án</h2>
                            <p className="font-semibold leading-6"><span className="tabular-nums">{count}</span> dự án</p>
                        </div>
                        <button type="button" onClick={onSync} disabled={syncing} className={`${btnGhost} h-9 text-sm shrink-0`}>
                            <Icons.Refresh/> {syncing ? 'Đang đồng bộ...' : 'Đồng bộ ngay'}
                        </button>
                    </div>
                    <p className="mt-2 text-sm text-slate-600 flex items-center gap-2" aria-live="polite">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${state.dot}`} aria-hidden="true"/>{state.text}
                    </p>
                    {warn && !syncing && (
                        <p role="alert" className="mt-1 text-sm text-amber-900">
                            {missing && <b>Chưa có danh sách dự án trên máy này. </b>}
                            {status ? status.text : ''}
                            {missing ? ' Bạn vẫn chấm công bình thường; gợi ý tên dự án / WBS sẽ có sau khi đồng bộ.' : ''}
                        </p>
                    )}
                </section>
            );
        }

        // ---------- Sao lưu & khôi phục ----------
        function SettingsPanel({ onBackup, onRestore, onReset, onDone }) {
            return (
                <div className="px-5 py-5 space-y-6">
                    <section className="space-y-2">
                        <h3 className="font-semibold">Sao lưu &amp; khôi phục</h3>
                        <p className="text-xs text-slate-500">Dữ liệu Timesheet chỉ nằm trên trình duyệt này — nên sao lưu định kỳ hoặc trước khi đổi máy.</p>
                        <div className="grid grid-cols-2 gap-3">
                            <button type="button" onClick={onBackup} className={btnGhost}><Icons.Download/> Backup</button>
                            <label className={`${btnGhost} cursor-pointer`}><Icons.Upload/> Restore<input type="file" accept=".json,application/json" onChange={onRestore} className="sr-only"/></label>
                        </div>
                    </section>

                    <section className="space-y-2 pt-5 border-t border-slate-200">
                        <h3 className="font-semibold text-rose-700 flex items-center gap-2"><Icons.Alert/> Vùng nguy hiểm</h3>
                        <p className="text-xs text-slate-500">Xóa hết lịch sử chấm công và thông tin cá nhân trên máy này. Không thể khôi phục (trừ khi có bản Backup).</p>
                        <button type="button" onClick={onReset} className="inline-flex items-center justify-center h-10 px-4 rounded-lg border border-rose-300 text-rose-700 font-semibold hover:bg-rose-50">Xóa toàn bộ dữ liệu</button>
                    </section>

                    <div className="pt-2"><button type="button" onClick={onDone} className={`${btnPrimary} w-full`}>Xong</button></div>
                </div>
            );
        }

        // ---------- Form thêm / sửa chấm công ----------
        function EntryForm({ onSave, onCancel, onDelete, defaultDate, initialData, entries, projects, sch, onLeave }) {
            const [formData, setFormData] = useState({
                date: defaultDate, startTime: '08:00', endTime: '17:00', breakTime: '1', otMode: 'auto',
                otType: 'NORMAL', projectName: '', workNumber: '', activityCode: '1110', dutyHour: '0', remarks: '', report: ''
            });
            // người dùng đã tự sửa ô "Nghỉ" → không tự đổi nữa (dòng đang sửa: giữ nguyên số đã lưu)
            const [breakTouched, setBreakTouched] = useState(!!initialData);
            const [multi, setMulti] = useState(false);          // chấm nhiều ngày liên tiếp (chỉ khi thêm mới)
            const [rangeTo, setRangeTo] = useState('');
            const [skipOff, setSkipOff] = useState(true);       // bỏ ngày nghỉ hằng tuần + ngày lễ
            const [customCode, setCustomCode] = useState('');
            const [suggestions, setSuggestions] = useState([]);

            const isHR = useMemo(() => {
                const act = ACTIVITY_META.find(a => a.id === formData.activityCode);
                return act && act.cat === 'HR';
            }, [formData.activityCode]);

            const auto = formData.otMode === 'auto';
            // Tự động: ca đi qua trọn giờ nghỉ trưa 12:00–13:00 → gợi ý nghỉ 1 giờ, không thì 0
            useEffect(() => {
                if (!auto || breakTouched) return;
                const b = LaborVN.coversLunch(formData.startTime, formData.endTime) ? '1' : '0';
                if (formData.breakTime !== b) setFormData(prev => ({ ...prev, breakTime: b }));
            }, [auto, breakTouched, formData.startTime, formData.endTime]);

            useEffect(() => {
                if (initialData) {
                    setFormData({ ...initialData, otMode: initialData.otMode || 'manual' }); // dòng cũ: giữ loại giờ đã chọn
                    const isStandard = ACTIVITY_META.some(opt => opt.id === initialData.activityCode);
                    if (!isStandard) { setCustomCode(initialData.activityCode); setFormData(prev => ({...prev, activityCode: 'OTHER'})); }
                } else {
                    fillFromDate(defaultDate);
                }
            }, [initialData]);

            const fillFromDate = (targetDate) => {
                 if (!entries || entries.length === 0) {
                    setFormData(prev => ({ ...prev, projectName: '', workNumber: '', activityCode: '1110' }));
                    return;
                 }
                 const prevDateStr = addDaysLocal(targetDate, -1);
                 let sourceEntry = entries.find(e => e.date === prevDateStr);
                 if (!sourceEntry) {
                    sourceEntry = entries.reduce((a, b) => (b.date > a.date ? b : a));
                 }
                 if (sourceEntry) {
                    setFormData(prev => ({
                        ...prev,
                        projectName: sourceEntry.projectName,
                        workNumber: sourceEntry.workNumber,
                        activityCode: sourceEntry.activityCode || '1110'
                    }));
                    const isStandard = ACTIVITY_META.some(opt => opt.id === sourceEntry.activityCode);
                    if (!isStandard && sourceEntry.activityCode !== 'OTHER') {
                        setCustomCode(sourceEntry.activityCode);
                        setFormData(prev => ({...prev, activityCode: 'OTHER'}));
                    }
                 } else {
                    setFormData(prev => ({ ...prev, projectName: '', workNumber: '', activityCode: '1110' }));
                 }
            };

            const handleDateChange = (e) => {
                const newDate = e.target.value;
                setFormData(prev => ({ ...prev, date: newDate }));
                if (!initialData) fillFromDate(newDate);
            };

            const handleActivityCodeChange = (e) => {
                const code = e.target.value;
                let newData = { ...formData, activityCode: code };
                if (code === '6090') {
                    newData.startTime = '';
                    newData.endTime = '';
                    newData.breakTime = '0';
                }
                setFormData(newData);
            };

            // Chọn tay một loại giờ cho cả dòng (như trước): giờ thường nghỉ 1 giờ, OT không nghỉ
            const handleOtChange = (e) => {
                const type = e.target.value;
                setFormData({ ...formData, otType: type, breakTime: type !== 'NORMAL' ? '0' : '1' });
            };
            const toggleAuto = (e) => {
                const on = e.target.checked;
                setFormData(prev => ({ ...prev, otMode: on ? 'auto' : 'manual',
                    otType: on ? prev.otType : LaborVN.dominant(preview) }));
                if (on) setBreakTouched(false);
            };

            const handleProjectNameSearch = (val) => {
                setFormData(prev => ({ ...prev, projectName: val }));
                if (val.length > 0 && projects) {
                    const searchTerms = normalizeString(val).split(" ").filter(Boolean);
                    const matches = projects.filter(p => {
                         const pName = normalizeString(p.projectName);
                         const pNum = normalizeString(p.workNumber);
                         return searchTerms.every(t => pName.includes(t) || pNum.includes(t));
                    });
                    setSuggestions(matches);
                } else {
                    setSuggestions([]);
                }
            };

            // WBS gợi ý: dự án fitter đã gõ trước đây (đứng đầu) + danh sách dự án chung
            const wbsOptions = useMemo(() => { const seen = new Set(); return projects.filter(p => { const k = String(p.workNumber || '').trim(); if (!k || seen.has(k)) return false; seen.add(k); return true; }).slice(0, 400); }, [projects]);
            const onWbsChange = (v) => setFormData(prev => {
                const key = normalizeString(String(v).trim());
                const hit = key ? projects.find(p => normalizeString(String(p.workNumber || '').trim()) === key) : null;
                return { ...prev, workNumber: v, projectName: (prev.projectName || '').trim() ? prev.projectName : (hit ? hit.projectName : prev.projectName) };
            });
            // dự án / WBS chưa có trong danh sách chung (chỉ cảnh báo khi máy đã có danh sách chung)
            const unlisted = useMemo(() => {
                const wb = String(formData.workNumber || '').trim(), nm = String(formData.projectName || '').trim();
                if (isHR || (!wb && !nm) || !projects.some(p => !p.mine)) return false;
                return !(wb && projects.some(p => !p.mine && normalizeString(String(p.workNumber || '').trim()) === normalizeString(wb)));
            }, [formData.workNumber, formData.projectName, projects, isHR]);

            const selectProject = (proj) => {
                setFormData(prev => ({ ...prev, workNumber: proj.workNumber, projectName: proj.projectName }));
                setSuggestions([]);
            };

            const handleSubmit = (ev) => {
                if (ev) ev.preventDefault();
                if (!formData.date) return alert("Vui lòng chọn ngày!");
                const finalData = { ...formData };
                if (finalData.activityCode === 'OTHER') {
                    if(!customCode) return alert("Vui lòng nhập mã code!");
                    finalData.activityCode = customCode;
                }
                if (leaveBlocked) return;
                if (multi && !initialData) {
                    if (!rangeTo || rangeTo <= finalData.date) return alert('Chọn ngày kết thúc sau ngày bắt đầu.');
                    if (rangeDays.length > 62) return alert('Tối đa 62 ngày một lần.');
                    finalData.rangeTo = rangeTo; finalData.skipOff = skipOff;
                }
                if (finalData.otMode === 'auto') finalData.otType = LaborVN.dominant(preview); // loại giờ chính (hiển thị gọn / dữ liệu cũ)
                onSave(finalData);
            };

            const set = (k) => (e) => setFormData({ ...formData, [k]: e.target.value });
            const hours = calculateHours(formData.startTime, formData.endTime, formData.breakTime);
            const rangeDays = (multi && formData.date && rangeTo > formData.date) ? daysBetween(formData.date, rangeTo).filter(d => !skipOff || !(LaborVN.isRestDay(d, sch) || LaborVN.isHoliday(d, sch))) : [];
            const w = formData.date ? weekdayOf(formData.date) : null;
            const holi = holidayOf(formData.date, sch);
            const leave = LaborVN.LEAVE_CODES.includes(formData.activityCode === 'OTHER' ? customCode : formData.activityCode);
            // bản máy chủ: dòng nghỉ chỉ do đơn nghỉ đã duyệt ghi vào (sửa / xoá dòng nghỉ đã có thì vẫn được)
            const leaveBlocked = SERVER && leave && !(initialData && LaborVN.LEAVE_CODES.includes(String(initialData.activityCode)));
            // giờ thường / OT của dòng đang nhập, xét cả các dòng khác (OT7: đêm sau khi đã làm thêm buổi tối)
            const preview = useMemo(() => LaborVN.breakdown(
                { ...formData, id: initialData ? initialData.id : undefined, activityCode: formData.activityCode === 'OTHER' ? customCode : formData.activityCode },
                sch, entries, entryHours), [formData, customCode, sch, entries]);
            const dayNote = w === null ? null
                : holi ? `${WEEKDAYS_LONG[w]} — ${holi.name}: làm việc tính OT3 (ngày) / OT6 (đêm)`
                : LaborVN.isRestDay(formData.date, sch) ? `${WEEKDAYS_LONG[w]} — ngày nghỉ hằng tuần: làm việc tính OT2 (ngày) / OT5 (đêm)`
                : w === 6 && sch === 'mon-sat-am' ? 'Thứ 7 — sáng giờ thường, từ 12:00 tính OT2 (ngày nghỉ hằng tuần)'
                : WEEKDAYS_LONG[w];

            return (
                <form onSubmit={handleSubmit} className="min-h-full flex flex-col" noValidate>
                    <div className="px-5 py-5 space-y-6 flex-1">
                        {/* Thời gian */}
                        <section className="space-y-3">
                            <h3 className="font-semibold text-slate-900">Thời gian</h3>
                            {!(multi && !initialData) && (
                                <Field label="Ngày" htmlFor="tsDate" hint={dayNote}>
                                    <input id="tsDate" data-autofocus type="date" value={formData.date} onChange={handleDateChange} className={inputCls} required/>
                                </Field>
                            )}
                            {!initialData && (
                                <div className="rounded-lg border border-slate-200 px-3 py-2">
                                    <label className="flex items-center gap-2 min-h-9 text-sm text-slate-800 cursor-pointer">
                                        <input id="tsMulti" type="checkbox" checked={multi} onChange={(e) => { setMulti(e.target.checked); if (e.target.checked && !rangeTo) setRangeTo(formData.date || ''); }} className="w-4 h-4 shrink-0 accent-blue-700"/>
                                        <span><b>Chấm nhiều ngày liên tiếp</b> <span className="text-slate-500">(cùng hoạt động, dự án, giờ)</span></span>
                                    </label>
                                    {multi && (
                                        <div className="mt-2 space-y-2">
                                            <p className="text-sm text-slate-600">Chạm <b>ngày bắt đầu</b> rồi <b>ngày kết thúc</b> trên lịch.</p>
                                            <RangePicker id="tsRangeCal" from={formData.date} to={rangeTo || formData.date} sch={sch}
                                                onChange={(a, b) => { if (a !== formData.date) handleDateChange({ target: { value: a } }); setRangeTo(b); }}/>
                                            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer"><input id="tsSkipOff" type="checkbox" checked={skipOff} onChange={(e) => setSkipOff(e.target.checked)} className="w-4 h-4 accent-blue-700"/> Bỏ ngày nghỉ hằng tuần và ngày lễ</label>
                                            <p id="tsRangeInfo" className="text-sm font-medium text-blue-800" aria-live="polite">{rangeDays.length ? `Sẽ tạo ${rangeDays.length} dòng: ${fmtDM(rangeDays[0])} → ${fmtDM(rangeDays[rangeDays.length - 1])} (mỗi ngày ${fmtH(hours)} giờ)` : 'Chọn ngày kết thúc để xem số ngày.'}</p>
                                        </div>
                                    )}
                                </div>
                            )}
                            <div className="grid grid-cols-3 gap-3">
                                <Field label="Từ" htmlFor="tsFrom"><input id="tsFrom" type="time" value={formData.startTime} onChange={set('startTime')} className={`${inputCls} text-center px-1`}/></Field>
                                <Field label="Đến" htmlFor="tsTo"><input id="tsTo" type="time" value={formData.endTime} onChange={set('endTime')} className={`${inputCls} text-center px-1`}/></Field>
                                <Field label="Nghỉ (giờ)" htmlFor="tsBreak"><input id="tsBreak" type="number" min="0" step="0.5" inputMode="decimal" value={formData.breakTime} onChange={(e) => { setBreakTouched(true); set('breakTime')(e); }} className={`${inputCls} text-center`}/></Field>
                            </div>
                            <div id="tsSplit" className="rounded-lg bg-slate-50 px-3 py-2 text-sm" aria-live="polite">
                                <div className="flex items-center justify-between">
                                    <span className="text-slate-600">Số giờ tính công</span>
                                    <span className="font-semibold tabular-nums">{fmtH(hours)} giờ</span>
                                </div>
                                {auto && (
                                    <div className="mt-2 pt-2 border-t border-slate-200">
                                        <HourPills bd={preview}/>
                                        {IS_LEAD && !leave && (preview.NORMAL || 0) > 0.01 && (
                                            <p id="tsLeadHint" className="mt-1.5 text-xs font-medium text-rose-700">Giám sát chỉ chấm giờ tăng ca — dòng này có {fmtH(preview.NORMAL)} giờ thường, không nộp được. Chỉ nhập khoảng giờ tăng ca (vd 17:00–19:00).</p>
                                        )}
                                        {SERVER && !leave && Object.keys(preview).some(k => k !== 'NORMAL' && preview[k] > 0) && (
                                            <p id="tsOtHint" className="mt-1.5 text-xs font-medium text-amber-800">⏱ Có giờ tăng ca — {IS_LEAD ? 'Quản lý dự án' : 'Site Sup'} duyệt từng ngày{IS_LEAD ? '; giám sát đăng ký trước khi làm' : ' (hằng ngày)'}. Chưa duyệt vẫn nộp được nhưng sẽ có email nhắc, giờ chưa duyệt có thể không được tính.</p>
                                        )}
                                        <p className="mt-1.5 text-xs text-slate-500">
                                            {leave ? 'Nghỉ phép / ốm / không lương: không tính làm thêm giờ.'
                                                : 'Tự tính theo Bộ luật Lao động 2019 (Điều 98, 106) và NĐ 145/2020: giờ thường 08:00–12:00, 13:00–17:00; ban đêm 22:00–06:00.'}
                                        </p>
                                    </div>
                                )}
                            </div>
                            <label className="flex items-center gap-2 min-h-11 text-sm text-slate-700 cursor-pointer">
                                <input id="tsAuto" type="checkbox" checked={auto} onChange={toggleAuto} className="w-4 h-4 shrink-0 accent-blue-700"/>
                                <span>Tự tính giờ thường / OT theo Luật Lao động <span className="text-slate-500">(bỏ chọn để tự chọn một loại giờ cho cả dòng)</span></span>
                            </label>
                            <div className="grid sm:grid-cols-2 gap-3">
                                {!auto && (
                                    <Field label="Loại giờ" htmlFor="tsOt">
                                        <select id="tsOt" value={formData.otType} onChange={handleOtChange} className={inputCls}>
                                            {OT_TYPES.map(t => <option key={t.code} value={t.code}>{t.label}</option>)}
                                        </select>
                                    </Field>
                                )}
                                <Field label="Giờ trực (standby)" htmlFor="tsDuty">
                                    <input id="tsDuty" type="number" min="0" step="0.5" inputMode="decimal" value={formData.dutyHour} onChange={set('dutyHour')} className={inputCls}/>
                                </Field>
                            </div>
                        </section>

                        {/* Công việc */}
                        <section className="space-y-3 pt-5 border-t border-slate-200">
                            <h3 className="font-semibold text-slate-900">Công việc</h3>
                            <Field label="Mã công việc" htmlFor="tsAct">
                                <select id="tsAct" value={formData.activityCode} onChange={handleActivityCodeChange} className={`${inputCls} font-medium text-blue-900`}>
                                    {ACTIVITY_META.map(opt => <option key={opt.id} value={opt.id}>{opt.desc}</option>)}
                                    <option value="OTHER">Khác</option>
                                </select>
                                {formData.activityCode === 'OTHER' && <input type="text" value={customCode} onChange={e=>setCustomCode(e.target.value)} placeholder="Nhập mã code" aria-label="Mã công việc khác" className={`${inputCls} mt-2 bg-amber-50`}/>}
                                {leaveBlocked && (
                                    <div id="tsLeaveHint" role="alert" className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                                        Nghỉ phép / ốm / không lương phải <b>làm đơn trước ngày nghỉ</b> và được quản lý duyệt — duyệt xong dòng nghỉ tự ghi vào bảng công.
                                        {onLeave && <button type="button" onClick={onLeave} className="ml-1 font-semibold text-blue-700 hover:text-blue-900">Mở Xin nghỉ →</button>}
                                    </div>
                                )}
                            </Field>

                            <Field label="Tên dự án" htmlFor="tsProject" hint={projects.length ? `Chọn trong ${projects.length} dự án, hoặc tự gõ tên dự án mới — app nhớ cho riêng bạn.` : 'Tự gõ tên dự án — app nhớ cho riêng bạn.'}>
                                <div className="relative">
                                    <input id="tsProject" type="text" autoComplete="off" value={formData.projectName}
                                        role="combobox" aria-expanded={suggestions.length > 0} aria-controls="tsProjectList" aria-autocomplete="list"
                                        onChange={e=>handleProjectNameSearch(e.target.value)}
                                        onKeyDown={e => { if (e.key === 'Enter' && suggestions.length) { e.preventDefault(); selectProject(suggestions[0]); } if (e.key === 'Escape' && suggestions.length) { e.stopPropagation(); setSuggestions([]); } }}
                                        onBlur={() => setTimeout(() => setSuggestions([]), 150)}
                                        className={inputCls} placeholder="Nhập tên dự án..."/>
                                    {suggestions.length > 0 && (
                                        <div id="tsProjectList" className="suggestion-list" role="listbox">
                                            {suggestions.slice(0, 50).map((p, idx) => (
                                                <div key={idx} role="option" aria-selected={idx === 0} onMouseDown={(ev) => { ev.preventDefault(); selectProject(p); }} className="suggestion-item">
                                                    <span className="font-semibold">{p.projectName || '(chưa có tên)'}</span>{p.mine && <span className="ml-2 text-[11px] text-emerald-700 bg-emerald-50 rounded px-1">của tôi</span>}<br/><span className="text-slate-500 text-xs font-mono">{p.workNumber}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </Field>

                            <Field label="Work Number / WBS / Mã chi phí" htmlFor="tsWbs">
                                {isHR ? (
                                    <select id="tsWbs" value={formData.workNumber} onChange={set('workNumber')} className={inputCls}>
                                        <option value="">-- Chọn loại nghỉ --</option>
                                        {HR_WORK_NUMBERS.map(wn => <option key={wn} value={wn}>{wn}</option>)}
                                    </select>
                                ) : (
                                    <>
                                        <input id="tsWbs" type="text" list="tsWbsList" autoComplete="off" value={formData.workNumber} onChange={e => onWbsChange(e.target.value)} className={`${inputCls} font-mono`}/>
                                        <datalist id="tsWbsList">{wbsOptions.map(p => <option key={p.workNumber} value={p.workNumber}>{p.projectName}</option>)}</datalist>
                                        {unlisted && <span id="tsUnlisted" className="block mt-1 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1">Dự án / WBS này chưa có trong danh sách dự án chung. Vẫn chấm công được và app nhớ cho riêng bạn; khi nộp bảng công, phần này do <b>Admin dự án</b> duyệt.</span>}
                                    </>
                                )}
                            </Field>

                            <Field label="Ghi chú" htmlFor="tsRemarks">
                                <input id="tsRemarks" type="text" value={formData.remarks || ''} onChange={set('remarks')} className={inputCls} placeholder="Ghi chú thêm..."/>
                            </Field>

                            <Field label="Báo cáo thi công trong ngày" htmlFor="tsReportText">
                                <textarea id="tsReportText" rows="3" maxLength="600" value={formData.report || ''} onChange={set('report')}
                                    className={`${inputCls} h-auto py-2`} placeholder="Hôm nay làm được gì, đến tầng nào, vướng mắc… (gửi giám sát & quản lý mỗi tối)"/>
                                <span className="block mt-1 text-xs text-slate-500">{(formData.report || '').length}/600 ký tự</span>
                            </Field>
                        </section>
                    </div>

                    <div className="sticky bottom-0 bg-white border-t border-slate-200 px-5 py-3 flex items-center gap-3">
                        {onDelete && (
                            <button type="button" onClick={onDelete} className="h-11 px-3 rounded-lg text-rose-700 font-semibold hover:bg-rose-50 inline-flex items-center gap-2"><Icons.Trash/> Xóa</button>
                        )}
                        <button type="button" onClick={onCancel} className={`${btnGhost} h-11 flex-1 md:flex-none md:ml-auto`}>Hủy</button>
                        <button type="submit" disabled={leaveBlocked} className={`${btnPrimary} h-11 flex-1 md:flex-none md:min-w-[8rem]`}>Lưu</button>
                    </div>
                </form>
            );
        }

        const root = ReactDOM.createRoot(document.getElementById('root'));
        root.render(<App />);
