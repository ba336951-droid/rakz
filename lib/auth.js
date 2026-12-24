import { scryptSync, randomBytes, timingSafeEqual, createHmac } from 'node:crypto';
import { cookies } from 'next/headers';
import { getSettings, sql, ready } from './db';

export function hashPass(p) {
  const salt = randomBytes(16).toString('hex');
  return salt + ':' + scryptSync(p, salt, 64).toString('hex');
}
export function checkPass(p, stored) {
  const [salt, h] = String(stored).split(':');
  const a = scryptSync(p, salt, 64), b = Buffer.from(h, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}
export function sign(data, secret) {
  const body = Buffer.from(JSON.stringify(data)).toString('base64url');
  return body + '.' + createHmac('sha256', secret).update(body).digest('base64url');
}
export function unsign(tok, secret) {
  if (!tok || !tok.includes('.')) return null;
  const [body, mac] = tok.split('.');
  const good = createHmac('sha256', secret).update(body).digest('base64url');
  if (mac.length !== good.length || !timingSafeEqual(Buffer.from(mac), Buffer.from(good))) return null;
  try { const d = JSON.parse(Buffer.from(body, 'base64url').toString()); return d.exp > Date.now() ? d : null; } catch { return null; }
}
export async function getAdmin() {
  const s = await getSettings();
  const c = (await cookies()).get('adm')?.value;
  return unsign(c, s.secret);
}
export async function setAdminCookie(admin) {
  const s = await getSettings();
  (await cookies()).set('adm', sign({ id: admin.id, u: admin.username, exp: Date.now() + 7 * 864e5 }, s.secret),
    { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 7 * 86400 });
}
export async function adminCount() { await ready(); const [r] = await sql`select count(*)::int c from admins`; return r.c; }

const hits = new Map();
export function limited(key, max, windowMs) {
  const now = Date.now(), h = (hits.get(key) || []).filter(t => now - t < windowMs);
  h.push(now); hits.set(key, h);
  if (hits.size > 5000) hits.clear();
  return h.length > max;
}
export function ipOf(req) { return (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'local'; }

export async function getCustomer() {
  const s = await getSettings();
  const d = unsign((await cookies()).get('cus')?.value, s.secret);
  if (!d?.cid) return null;
  const [c] = await sql`select id, name, phone, email, city, address from customers where id=${d.cid} and pass is not null`;
  return c || null;
}
export async function setCustomerCookie(id) {
  const s = await getSettings();
  (await cookies()).set('cus', sign({ cid: id, exp: Date.now() + 60 * 864e5 }, s.secret),
    { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 86400 });
}
