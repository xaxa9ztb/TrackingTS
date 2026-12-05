// Kiểm thử /login (server/login.mjs): chỉ chuyển trang khi có phiên Cloudflare Access hợp lệ, không chuyển ra trang lạ.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { handleLogin, safeNext } from '../../server/login.mjs';

const TEAM = 'team-test', ISS = `https://${TEAM}.cloudflareaccess.com`, AUD = 'aud-login-test';
const env = { ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD };
let keys;
const b64url = (buf) => Buffer.from(buf).toString('base64url');
before(async () => {
  const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  keys = { privateKey: pair.privateKey, jwk: { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid: 'k1', alg: 'RS256' } };
});
async function token(over = {}) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'RS256', kid: 'k1' }));
  const body = b64url(JSON.stringify({ aud: [AUD], iss: ISS, email: 'a@example.com', exp: now + 3600, ...over }));
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', keys.privateKey, new TextEncoder().encode(head + '.' + body));
  return `${head}.${body}.${b64url(sig)}`;
}
const call = async (q, tok) => handleLogin(new Request('https://nihan-ts.pages.dev/login' + q, { headers: tok ? { 'cf-access-jwt-assertion': tok } : {} }), env, { getKeys: async () => [keys.jwk] });

test('có phiên Access → chuyển về trang đang mở', async () => {
  const r = await call('?next=' + encodeURIComponent('/index.html?next=timesheet'), await token());
  assert.equal(r.status, 302);
  assert.equal(r.headers.get('location'), '/index.html?next=timesheet');
  assert.equal((await call('', await token())).headers.get('location'), '/');
});

test('không có / sai phiên Access → báo lỗi, không chuyển trang', async () => {
  assert.equal((await call('?next=/')).status, 401);
  assert.equal((await call('?next=/', await token({ aud: ['other'] }))).status, 401);
  assert.equal((await call('?next=/', await token({ exp: 1 }))).status, 401);
  const miss = await handleLogin(new Request('https://x/login'), { ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: '' });
  assert.equal(miss.status, 503);
});

test('next chỉ nhận đường dẫn nội bộ', () => {
  for (const bad of ['https://evil.com', '//evil.com', '/\\evil.com', '\\\\evil', 'javascript:alert(1)', '/a b', '/login', '/login?next=/', '', null, '/x'.repeat(200)])
    assert.equal(safeNext(bad), '/', String(bad));
  assert.equal(safeNext('/tools/timesheet/#doc=2026-01'), '/tools/timesheet/#doc=2026-01');
});
