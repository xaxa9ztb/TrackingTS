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
