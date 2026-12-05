// Cloudflare Pages Functions: /login — xem server/login.mjs
import { handleLogin } from '../server/login.mjs';

export const onRequest = (context) => handleLogin(context.request, context.env);
