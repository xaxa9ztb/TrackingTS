// Quản lý dự án: lọc dự án theo mốc (milestone) ở Lịch trình dự án
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const P = require('../../tools/projectplan/pmio.js');

test('lọc theo mốc + tình trạng mốc', () => {
  const t = '2026-12-01';
  const mk = (ms) => { const p = P.newProject({ name: 'X' }); Object.entries(ms).forEach(([k, v]) => { p[k] = { ...p[k], ...v }; }); return p; };
  const a = mk({ arrival: { date: '2026-12-05' } });                    // hàng về trong 7 ngày
  const b = mk({ arrival: { date: '2026-11-20' }, handover: { date: '2027-01-10' } });   // hàng về quá hạn
  const c = mk({ arrival: { date: '2026-11-25', done: true } });       // đã xong
  const d = mk({});                                                     // chưa có mốc nào
  const f = (key, cond) => [a, b, c, d].filter(p => P.msMatch(p, key, cond, t)).map(p => [a, b, c, d].indexOf(p));
  assert.deepEqual(f('', ''), [0, 1, 2, 3], 'không lọc');
  assert.deepEqual(f('arrival', ''), [0, 1, 2], 'mốc có ngày / đã xong');
  assert.deepEqual(f('arrival', 'next7'), [0]);
  assert.deepEqual(f('arrival', 'overdue'), [1]);
  assert.deepEqual(f('arrival', 'done'), [2]);
  assert.deepEqual(f('arrival', 'nodate'), [3]);
  assert.deepEqual(f('handover', 'next30'), []);
  assert.deepEqual(f('handover', 'pending'), [1]);
  assert.deepEqual(f('', 'overdue'), [1], 'bất kỳ mốc nào quá hạn');
  assert.deepEqual(f('', 'nodate'), [3], 'chưa có mốc nào');
  assert.deepEqual(f('', 'month'), [0], 'tháng 12');
  assert.ok(P.MS_CONDS.length >= 7);
});

test('Điều phối nhân sự tách khỏi Lịch trình: tên chỉ có trong lưới nhân sự = công việc riêng (task), không vào sheet Plan; có trong Plan thì thành dự án', () => {
  const d = P.emptyData();
  const a = P.newProject({ name: 'Dự án A', wbs: 'W-1' }), g = P.newProject({ name: 'Sửa chữa kho', fromGrid: true });
  d.projects.push(a, g); d.fitters.push({ id: 'f1', name: 'Thợ 1' }); d.alloc.f1 = { '2026-12-01': { p: g.id }, '2026-12-02': { p: a.id } };
  P.fix(d);
  assert.equal(g.task, true); assert.equal(g.fromGrid, undefined);
  assert.equal(a.task, undefined);
  // nhập Plan "thay toàn bộ" không xoá công việc riêng; Plan có đúng tên công việc → thành dự án
  const imp = P.emptyData(); const ip = P.newProject({ name: 'Sửa chữa kho', address: 'Kho 1' }); imp.projects.push(ip);
  const r = P.applyImport(d, imp, { plan: true, grid: false, mode: 'replace' });
  const g2 = r.data.projects.find(p => p.name === 'Sửa chữa kho');
  assert.ok(g2 && !g2.task, 'có trong Plan → dự án của Lịch trình');
  const d2 = P.emptyData(); const t2 = P.newProject({ name: 'Việc lặt vặt', task: true }); d2.projects.push(t2);
  const r2 = P.applyImport(d2, P.emptyData(), { plan: true, grid: false, mode: 'replace' });
  assert.ok(r2.data.projects.some(p => p.id === t2.id), 'không xoá công việc riêng khi thay Plan');
  const app = require('node:fs').readFileSync(new URL('../../tools/projectplan/app.js', import.meta.url), 'utf8');
  assert.ok(app.includes("P.newProject({ name: newName, task: true })") && app.includes('const list = plans().filter('));
});
