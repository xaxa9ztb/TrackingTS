// /login — cửa đăng nhập khi trang chủ mở công khai (Cloudflare Access chỉ bảo vệ /api/* và /login).
// Trình duyệt mở /login → Cloudflare Access hỏi email + mã gửi về hộp thư → vào tới đây thì đã có phiên Access
// (cookie CF_Authorization dùng chung cho /api) → chuyển về trang người dùng đang mở (?next=, chỉ đường dẫn nội bộ).
// Máy chủ vẫn kiểm tra chữ ký JWT: nếu /login chưa được Access bảo vệ thì báo rõ thay vì quay vòng.
import { verifyAccessJwt } from './auth.mjs';

// chỉ nhận đường dẫn cùng trang: bắt đầu bằng 1 dấu "/", không "//", không "\", không ký tự điều khiển
export function safeNext(v) {
  const s = String(v || '');
  if (s.length > 300 || !/^\/(?![\/\\])[^\\\s\x00-\x1f]*$/.test(s)) return '/';
  if (s === '/login' || s.startsWith('/login?') || s.startsWith('/login/')) return '/';
  return s;
}

const page = (status, title, body) => new Response(`<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><body style="font-family:system-ui,sans-serif;max-width:560px;margin:48px auto;padding:0 16px;line-height:1.5"><h1 style="font-size:20px">${title}</h1>${body}<p><a href="/">Về trang chủ</a></p></body></html>`,
  { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });

export async function handleLogin(request, env, opts = {}) {
  const url = new URL(request.url);
  try {
    await verifyAccessJwt(request.headers.get('cf-access-jwt-assertion'), env, opts);
  } catch (e) {
    return page(e.status === 503 ? 503 : 401, 'Chưa đăng nhập được',
      '<p>Đường dẫn <code>/login</code> chưa được Cloudflare Access bảo vệ (hoặc cấu hình đăng nhập chưa khớp), nên không có phiên đăng nhập.</p><p>Admin: trong Cloudflare Zero Trust, ứng dụng Access của <code>/api</code> phải có thêm đường dẫn <code>/login</code>.</p>');
  }
  return new Response(null, { status: 302, headers: { location: safeNext(url.searchParams.get('next')), 'cache-control': 'no-store' } });
}
