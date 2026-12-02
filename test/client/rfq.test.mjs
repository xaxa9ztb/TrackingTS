// Subcon RFQ (tools/projectplan/rfq.js): dựng bảng thang từ dữ liệu dự án chung, chi phí nội bộ, so sánh báo giá, file Excel
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const R = require('../../tools/projectplan/rfq.js');
const PG = require('../../js/projgroup.js');
const P = require('../../tools/projectplan/pmio.js');
let ExcelJS = null;
try { ExcelJS = require('exceljs'); } catch (e) { /* không có */ }

const ROWS = [
  { wbs: 'W-001', projectNumber: 'PN9', projectName: 'PL1 - Toà nhà Mẫu A', productLine: 'Schindler 5000', specs: { 'Number of stops': '7', 'Load (kg)': '1350', Travel: '25.4' }, customer: 'Công ty Mẫu' },
  { wbs: 'W-002', projectNumber: 'PN9', projectName: 'PL2 - Toà nhà Mẫu A', productLine: 'Schindler 5000', specs: { 'Number of stops': '7', 'Load (kg)': '1350', Travel: '25.4' } },
  { wbs: 'W-003', projectNumber: 'PN9', projectName: 'PL3 - Toà nhà Mẫu A', productLine: 'Schindler 3300', specs: { 'Number of stops': '5', 'Load (kg)': '1000' } },
  { wbs: 'W-004', projectNumber: 'PN9', projectName: 'ES1 - Toà nhà Mẫu A', productLine: 'Schindler 9300', specs: {} },
  { wbs: 'W-005', projectNumber: 'PN9', projectName: 'ES2 - Toà nhà Mẫu A', productLine: 'Schindler 9300', specs: {} },
];
const mk = () => {
  const q = R.newRfq({ id: 'p1', name: 'Toà nhà Mẫu A', address: 'Số 1 Đường Mẫu', supervisor: 'Giám sát 1', subcon: 'NTP Mẫu' }, ROWS, { cleanName: PG.cleanName, pm: 'Người Thử', today: '2026-12-02' });
  q.units[0].sed = 10000000; q.units[0].ni = 14500000; q.units[1].sed = 13000000; q.units[1].ni = 14000000; q.units[2].sed = 58000000; q.units[2].ni = '58.000.000';
  return q;
};

test('RFQ: bảng thang từ dữ liệu dự án chung — gộp thang cùng thông số, mã thang P1-P2, thang cuốn tính theo thang', () => {
  const q = mk();
  assert.deepEqual(q.units.map((u) => [u.bld, u.name, u.line, u.qty, u.stops, u.esc]), [
    ['Toà nhà Mẫu A', 'PL1-PL2', 'Schindler 5000', 2, 7, false], ['Toà nhà Mẫu A', 'PL3', 'Schindler 3300', 1, 5, false], ['Toà nhà Mẫu A', 'ES1-ES2', 'Schindler 9300', 2, '', true]]);
  assert.deepEqual(q.docs.map((d) => d.wbs), ['W-001', 'W-002', 'W-003', 'W-004', 'W-005']);
  assert.equal(q.site, 'Toà nhà Mẫu A'); assert.equal(q.subcon, 'NTP Mẫu'); assert.equal(q.supName, 'Giám sát 1'); assert.equal(q.customer, 'Công ty Mẫu');
  assert.equal(R.joinCodes(['P1', 'P3']), 'P1, P3');
});

test('RFQ: cost allocation — SED × điểm dừng, NI × cửa tầng × số phía; báo giá nhà thầu so với NI / SED', () => {
  const q = mk(), t = R.totals(q);
  assert.equal(t.sedA, 10e6 * 7 * 2 + 13e6 * 5 + 58e6 * 2);
  assert.equal(t.niA, 14.5e6 * 7 * 2 + 14e6 * 5 + 58e6 * 2);
  q.units[1].sides = 2; assert.equal(R.totals(q).niA, 14.5e6 * 7 * 2 + 14e6 * 10 + 58e6 * 2, 'thông 2 phía: số cửa tầng gấp đôi');
  q.units[1].sides = 1;
  q.quotes = [{ id: 'a', subcon: 'A', rates: { [q.units[0].id]: 14e6, [q.units[1].id]: 13.5e6, [q.units[2].id]: 55e6 }, material: 5e6 },
    { id: 'b', subcon: 'B', rates: { [q.units[0].id]: 15e6, [q.units[1].id]: 15e6, [q.units[2].id]: 60e6 } }];
  const c = R.compare(q);
  assert.equal(c.best, 'a');
  assert.equal(c.list[0].a, 14e6 * 7 * 2 + 13.5e6 * 5 + 55e6 * 2);
  assert.equal(c.list[0].net, c.list[0].a + 5e6);
  assert.ok(c.list[0].vsNi < 0 && c.list[1].vsNi > 0);
});

test('RFQ: kho dữ liệu Quản lý dự án lưu và gộp danh sách RFQ', () => {
  const d = P.fix({ fitters: [], projects: [], alloc: {} });
  assert.deepEqual(d.rfqs, []);
  const base = P.emptyData(), local = P.emptyData(), remote = P.emptyData();
  local.rfqs = [{ id: 'q1', site: 'A' }]; remote.rfqs = [{ id: 'q2', site: 'B' }];
  const m = P.merge(base, local, remote).data;
  assert.deepEqual(m.rfqs.map((x) => x.id).sort(), ['q1', 'q2']);
});

test('RFQ: file gửi nhà thầu không chứa giá nội bộ; file Cost allocation có giá SED / NI và mã chi phí', { skip: !ExcelJS && 'chưa cài exceljs' }, async () => {
  const q = mk(); q.materials = [{ name: 'Chi phí tiện ích công trường', spec: 'Trọn gói', qty: 5, uom: 'thang' }];
  const wb = R.buildRfqWorkbook(ExcelJS, JSON.parse(JSON.stringify(q)));
  assert.deepEqual(wb.worksheets.map((w) => w.name), ['Proposal Pricing', 'Scope of Work', 'Material list Pricing', 'Installation Tool']);
  const vals = []; wb.worksheets.forEach((w) => w.eachRow((r) => r.eachCell((c) => vals.push(c.value))));
  for (const v of [10000000, 14500000, 13000000, 14000000, 58000000]) assert.ok(!vals.includes(v), 'lộ giá nội bộ ' + v);
  const txt = vals.map((v) => (v && typeof v === 'object' ? v.formula || '' : String(v))).join('\n');
  assert.ok(txt.includes('PL1-PL2') && txt.includes('Schindler 5000') && txt.includes('NTP Mẫu') && txt.includes('W-003'));
  const cw = R.buildCostWorkbook(ExcelJS, JSON.parse(JSON.stringify(q))), cv = [];
  cw.worksheets[0].eachRow((r) => r.eachCell((c) => cv.push(c.value)));
  assert.ok(cv.includes(10000000) && cv.includes(14500000) && cv.includes(58000000) && cv.includes(R.CODE_INSTALL));
});

test('Lịch trình: xuất Excel bảng đang xem — đúng thứ tự, mốc là ngày thật tô màu, ghi bộ lọc', { skip: !ExcelJS && 'chưa cài exceljs' }, async () => {
  const mk = (name, over) => Object.assign(P.newProject({ name, liftCount: 2, stops: 7 }), over || {});
  const a = mk('B dự án', { arrival: { date: '2026-11-20', done: false, note: 'chờ tàu' } }), b = mk('A dự án', { factory: { date: '', done: true, note: '' }, done: true });
  const wb = P.buildPlanTable(ExcelJS, [a, b], { today: '2026-12-02', filter: 'Sắp xếp: tuỳ chọn', alerts: () => ['quá hạn'], team: () => 'Fitter 1' });
  const ws = wb.worksheets[0], hdr = ws.getRow(4).values.slice(1);
  assert.equal(ws.getCell(5, 2).value, 'B dự án'); assert.equal(ws.getCell(6, 2).value, 'A dự án');
  assert.ok(String(ws.getCell(2, 1).value).includes('Sắp xếp: tuỳ chọn') && String(ws.getCell(2, 1).value).includes('2 dự án'));
  const ci = hdr.indexOf('Hàng về') + 1, c = ws.getCell(5, ci);
  assert.ok(c.value instanceof Date && c.numFmt === 'dd/mm/yyyy' && c.note === 'chờ tàu');
  assert.equal(c.fill.fgColor.argb, 'FFFDE2E1', 'quá hạn tô đỏ');
  assert.equal(ws.getCell(6, hdr.indexOf('Xuất xưởng') + 1).value, 'xong');
  assert.equal(ws.getCell(6, hdr.indexOf('Xong') + 1).value, 'Xong');
  assert.equal(ws.getCell(5, hdr.indexOf('Cảnh báo') + 1).value, 'quá hạn');
});
