// Kiểm tra bảng công công khai (tools/tscheck/check.js): đọc file mẫu 2026, phát hiện lỗi, gợi ý sửa, dữ liệu xuất file chuẩn hoá.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const C = require('../../tools/tscheck/check.js');
const X = require('../../tools/timesheet/tsexcel.js');

const colLetter = (c) => { let s = ''; while (c > 0) { const m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s; };
function sheet(header, rows) {
  const cells = new Map(Object.entries(header));
  rows.forEach((r, i) => Object.entries(r).forEach(([c, v]) => cells.set(colLetter(+c) + (10 + i), v)));
  const cell = (addr) => ({ value: cells.has(addr) ? cells.get(addr) : null });
  return { getCell: (a) => cell(a), getRow: (r) => ({ getCell: (c) => cell(colLetter(c) + r) }), rowCount: 10 + rows.length + 5 };
}
function sheet2026(header, rows) {
  const H = { C8: 'Date / Ngày', E8: 'From', F8: 'To', G8: 'Normal Hour', H8: 'Breaktime', I8: 'OT1 - Normal Day', J8: 'OT2 - Sunday', K8: 'OT3', L8: 'OT4', M8: 'OT5', N8: 'OT6', O8: 'OT7',
    P8: 'Số giờ trực Standby', Q8: 'Check', R8: 'Activities', S8: 'Project Name / Description', T8: 'Work Number', U8: 'NI MOD HR', BB8: 'Remarks' };
  X.ACT_META.forEach(a => { H[colLetter(a.col) + '8'] = a.desc; });
  return sheet({ E3: 'Phạm Văn K', E4: '547000', W4: 'Position :', X4: 'NI Technician', AR3: 'MONTH', AS3: ':', AT3: new Date(Date.UTC(2026, 10, 1)), ...H, ...header }, rows);
}
const D = (y, m, d) => new Date(Date.UTC(y, m - 1, d));
const T = (h, m = 0) => (h + m / 60) / 24;
const col = (code) => X.ACT_COL[code];
// dòng hợp lệ: thứ 2 16/11/2026 (kỳ tháng 11 = 16/10 → 15/11 — đổi ngày theo từng test)
const row = (d, o = {}) => ({ 3: D(2026, 10, d), 5: T(8), 6: T(17), 7: 8, 8: 1, 19: 'Dự án A', 20: '11863740', [col('1110')]: 'x', ...o });
const texts = (xs) => xs.map(x => x.t).join(' | ');

test('file hợp lệ: không lỗi; tổng giờ theo quy tắc', () => {
  const doc = C.readSheet(sheet2026({}, [row(19), row(20)]), 'a.xlsx');
  const a = C.analyse(doc);
  assert.equal(doc.layout, '2026');
  assert.equal(a.nErr, 0, texts([...a.file, ...[...a.per.values()].flatMap(x => x.issues)]));
  assert.equal(a.totals.normal, 16); assert.equal(a.totals.ot, 0);
});

test('lỗi thường gặp: thiếu mã CV, thiếu WBS, nhiều dấu x, thiếu giờ, ngoài kỳ, ca quá dài, giờ OT ghi sai', () => {
  const doc = C.readSheet(sheet2026({}, [
    row(19),                                                   // 1 hợp lệ
    row(20, { [col('1110')]: null }),                          // 2 thiếu mã → gợi ý 1110
    row(21, { 20: null }),                                     // 3 thiếu WBS → gợi ý 11863740
    row(22, { [col('1731')]: 'x' }),                           // 4 hai dấu x
    row(23, { 6: null }),                                      // 5 thiếu giờ ra
    { ...row(1), 3: D(2026, 9, 30) },                          // 6 ngoài kỳ
    row(26, { 5: T(4), 6: T(23), 8: 1 }),                      // 7 ca 18 giờ
    row(27, { 6: T(19), 7: 8, 9: 0 }),                         // 8 có 2h OT1 nhưng Excel ghi 0
  ]));
  const a = C.analyse(doc);
  const iss = (id) => texts(a.per.get(id).issues), wrn = (id) => texts(a.per.get(id).warns);
  assert.equal(iss(1), '');
  assert.match(iss(2), /Chưa đánh dấu "x" mã công việc/); assert.match(a.per.get(2).issues[0].fix.t, /1110/);
  assert.match(iss(3), /Thiếu Work Number/); assert.match(a.per.get(3).issues[0].fix.t, /11863740 — Dự án A/);
  assert.match(iss(4), /2 mã công việc/);
  assert.match(iss(5), /Thiếu giờ vào \/ giờ ra/);
  assert.match(iss(6), /ngoài kỳ lương 16\/10\/2026 – 15\/11\/2026/);
  assert.match(iss(7), /quá 16 giờ/);
  assert.match(wrn(8), /theo quy tắc là 8h thường \+ 2h OT \(OT1 2h\)/);
});

test('Sửa tất cả: áp dụng gợi ý tự động (không bỏ dòng, không chọn hộ khi nhiều dấu x)', () => {
  const doc = C.readSheet(sheet2026({}, [row(19), row(20, { [col('1110')]: null }), row(21, { 20: null, 19: null }), row(22, { [col('1731')]: 'x' }), { ...row(1), 3: D(2026, 9, 30) }]));
  const n = C.applyAll(doc);
  assert.equal(n, 2);
  assert.equal(doc.rows[1].activityCode, '1110');
  assert.deepEqual([doc.rows[2].workNumber, doc.rows[2].projectName], ['11863740', 'Dự án A']);
  const a = C.analyse(doc);
  assert.equal(a.nErr, 2);                                     // còn: 2 dấu x + ngoài kỳ (cần người dùng chọn)
  a.per.get(4).issues[0].fix.apply(); a.per.get(5).issues[0].fix.apply();
  assert.equal(C.analyse(doc).nErr, 0);
  assert.equal(C.liveRows(doc).length, 4);
});

test('tháng ở ô MONTH lệch với ngày chấm công → gợi ý đổi tháng; thiếu tháng → lấy theo ngày', () => {
  const doc = C.readSheet(sheet2026({ AT3: D(2026, 10, 1) }, [row(19), row(20)]));
  const a = C.analyse(doc);
  const f = a.file.find(x => /Ô MONTH/.test(x.t));
  assert.ok(f && f.fix); f.fix.apply();
  assert.equal(doc.period, '2026-11');
  const d2 = C.readSheet(sheet2026({ AT3: null }, [row(19)]));
  assert.equal(d2.period, '');
  C.applyAll(d2); assert.equal(d2.period, '2026-11');
});

test('dòng có giờ nhưng ngày không đọc được → báo (không bị bỏ qua âm thầm); nghỉ phép gợi ý PAID LEAVE; dòng lặp', () => {
  const doc = C.readSheet(sheet2026({}, [
    row(19), { ...row(20), 3: 'ngày 20' },
    { 3: D(2026, 10, 21), 5: T(8), 6: T(17), 8: 1, [col('6010')]: 'x' },
    row(22), row(22),
    { 6: 'Total:' },
  ]));
  const a = C.analyse(doc);
  assert.match(texts(a.file), /Dòng Excel 11 có giờ \/ dấu x nhưng ngày "ngày 20" không đọc được/);
  assert.match(texts(a.per.get(2).warns), /PAID LEAVE/);
  assert.match(texts(a.per.get(4).warns), /Dòng lặp lại/);
  assert.match(texts(a.per.get(4).warns), /Trùng giờ/);
  const d2 = C.readSheet(sheet2026({}, [{ ...row(20), 3: '31/11/2026' }]));
  assert.match(texts(C.analyse(d2).per.get(1).issues), /31\/11\/2026 không có thật/);
});

test('exportData: dữ liệu cho file chuẩn hoá (bỏ dòng đã xoá, phân loại giờ theo quy tắc)', () => {
  const doc = C.readSheet(sheet2026({}, [row(19), row(27, { 6: T(19) }), { ...row(1), 3: D(2026, 9, 30) }]));
  doc.del.add(3);
  const x = C.exportData(doc);
  assert.equal(x.month, '2026-11');
  assert.deepEqual(x.profile, { name: 'Phạm Văn K', empId: '547000', position: 'NI Technician', dept: '' });
  assert.equal(x.entries.length, 2);
  assert.deepEqual(x.bdOf(x.entries[1]), { NORMAL: 8, OT1: 2 });
});

let ExcelJS; try { ExcelJS = require('exceljs'); } catch (e) { /* không có */ }
test('file chuẩn hoá (ts-template 2026) đọc lại không còn lỗi', { skip: !ExcelJS && 'chưa cài exceljs' }, async () => {
  const fs = require('node:fs');
  const doc = C.readSheet(sheet2026({}, [row(19), row(20, { [col('1110')]: null }), row(27, { 6: T(19), 9: 0 })]));
  C.applyAll(doc);
  const x = C.exportData(doc);
  const f = await X.buildTimesheet(ExcelJS, fs.readFileSync('tools/timesheet/ts-template.xlsx'), x);
  const wb = new ExcelJS.Workbook(); await wb.xlsx.load(f.buffer);
  const back = C.readSheet(wb.getWorksheet('New TS'));
  const a = C.analyse(back);
  assert.equal(a.nErr, 0, texts(a.file));
  assert.equal(a.nWarn, 0, texts([...a.file, ...[...a.per.values()].flatMap(v => v.warns)]));
});
