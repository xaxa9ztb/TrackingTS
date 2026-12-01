// Gom dự án theo Project Number (js/projgroup.js). Dữ liệu giả.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const G = require('../../js/projgroup.js');

const rows = [
  { wbs: 'W-1', projectNumber: 'P100', projectName: 'Toà A', productLine: 'S3000', specs: { NUMBER_OF_STOPS: '12', 'Rated load': '1000 kg' } },
  { wbs: 'W-2', projectNumber: 'P100', projectName: 'Toà A', productLine: 'S3000', specs: { NUMBER_OF_STOPS: '12', 'Rated load': '1000' } },
  { wbs: 'W-3', projectNumber: 'P100', projectName: 'Toà A - thang hàng', productLine: 'S5000', specs: { NUMBER_OF_STOPS: '3', 'Rated load': '2000' } },
  { wbs: 'W-4', projectNumber: 'P200', projectName: 'Nhà B', productLine: 'S3000', specs: {} },
  { wbs: 'W-5', projectNumber: '', projectName: 'Không số', productLine: '' },
];

test('gom theo Project Number: nhiều thang → 1 nhóm; 1 thang hoặc không có số → giữ riêng; giữ thứ tự', () => {
  const g = G.groups(rows);
  assert.deepEqual(g.map(x => x.rows.map(r => r.wbs)), [['W-1', 'W-2', 'W-3'], ['W-4'], ['W-5']]);
  assert.equal(g[0].pn, 'P100');
  assert.deepEqual(G.siblings(rows, 'w-2').map(r => r.wbs), ['W-1', 'W-2', 'W-3']);
  assert.deepEqual(G.siblings(rows, 'W-5').map(r => r.wbs), ['W-5']);
  assert.deepEqual(G.byNumber(rows, 'p100').length, 3);
});

test('tóm tắt nhanh: Project Number, số thang, điểm dừng, loại thang, tải trọng; tên chung', () => {
  const s = G.summary(G.siblings(rows, 'W-1'));
  assert.equal(s.name, 'Toà A');
  assert.deepEqual([s.pn, s.lifts, s.stops, s.types, s.loads], ['P100', 3, [12, 3], ['S3000', 'S5000'], [1000, 2000]]);
  assert.equal(G.text(s), 'PN P100 · 3 thang · 12 / 3 điểm dừng · S3000 / S5000 · 1000 / 2000 kg');
  const fs = require('node:fs');
  assert.ok(fs.readFileSync(new URL('../../js/projects.js', import.meta.url), 'utf8').includes('ProjGroup.groups('));
  assert.ok(fs.readFileSync(new URL('../../tools/projectplan/app.js', import.meta.url), 'utf8').includes('PG.text(PG.summary('));
});
