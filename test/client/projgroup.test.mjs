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

test('tên dự án gộp: bỏ mã thang đứng đầu / cuối (PL1, FL1, ES1…), lấy phần tên chung khi các thang chỉ khác số hiệu', async () => {
  const { createRequire } = await import('node:module');
  const G = createRequire(import.meta.url)('../../js/projgroup.js');
  assert.equal(G.cleanName('PL1 - CLUB CAT BA'), 'CLUB CAT BA');
  assert.equal(G.cleanName('FL1 TOA NHA ABC'), 'TOA NHA ABC');
  assert.equal(G.cleanName('TOA NHA ABC (PL1, PL2)'), 'TOA NHA ABC');
  assert.equal(G.cleanName('PL1-PL3 TOA A'), 'TOA A');
  assert.equal(G.cleanName('TOA P1'), 'TOA P1', 'mã 1 chữ cái có thể là tên toà / khu — giữ nguyên');
  assert.equal(G.name([{ projectName: 'PL1 - TOA A' }, { projectName: 'PL2 - TOA A' }, { projectName: 'FL1 - TOA A' }]), 'TOA A');
  assert.equal(G.name([{ projectName: 'CLUB CAT BA - THANG CUON 1' }, { projectName: 'CLUB CAT BA - THANG CUON 2' }]), 'CLUB CAT BA');
  assert.equal(G.name([{ projectName: 'DU AN X' }, { projectName: 'DU AN Y' }]), 'DU AN X', 'đuôi không phải số hiệu thang → không cắt');
});
