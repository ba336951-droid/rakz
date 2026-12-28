import { createHmac, createHash, timingSafeEqual } from 'node:crypto';
import { getSettings, num } from './db';

// Torod (torod.co) shipping: the store creates the order in Torod, the owner sees each carrier's price in the dashboard and picks one,
// and only that click ships it — the price leaves the Torod wallet at that moment, never before. Status changes come back on the webhook.
const base = s => (s.torod_test ? 'https://demo.stage.torod.co/ar/api' : 'https://api.torod.co/ar/api');
export const torodReady = s => !!s.torod_id && !!s.torod_sk;
const why = j => (typeof j.message === 'string' && j.message) || Object.values(j.errors || j.data?.errors || {}).flat().join(' — ') || '';

async function raw(s, path, { method = 'POST', fields, token } = {}) {
  let body, url = base(s) + path;
  const pairs = Object.entries(fields || {}).filter(([, v]) => v != null && v !== '');
  if (method === 'GET') { if (pairs.length) url += '?' + new URLSearchParams(pairs.map(([k, v]) => [k, String(v)])); }
  else { body = new FormData(); for (const [k, v] of pairs) body.append(k, String(v)); }
  const r = await fetch(url, { method, body, headers: { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, cache: 'no-store', signal: AbortSignal.timeout(25000) });
  const text = await r.text();
  let j; try { j = JSON.parse(text); } catch { j = {}; }
  if (!r.ok || j.status === false) { const e = new Error(`TOROD ${r.status}: ${why(j) || text.slice(0, 200)}`); e.http = r.status; throw e; }
  return j;
}

// A token lasts 24 hours; it is kept in memory and asked for again early, or at once when Torod answers 401.
let tok = { key: '', token: '', exp: 0 };
async function token(s, fresh) {
  const key = `${base(s)}|${s.torod_id}|${s.torod_sk}`;
  if (!fresh && tok.key === key && tok.exp > Date.now()) return tok.token;
  const j = await raw(s, '/token', { fields: { client_id: String(s.torod_id).trim(), client_secret: String(s.torod_sk).trim() } });
  const t = j.data?.bearer_token || j.data?.token || j.data?.access_token || j.bearer_token || j.token || j.access_token;
  if (!t) throw new Error('TOROD 0: لم يرجع رمز دخول');
  tok = { key, token: t, exp: Date.now() + 10 * 3600000 };
  return t;
}
async function call(path, opts = {}) {
  const s = await getSettings();
  if (!torodReady(s)) throw new Error('TOROD 0: أدخل مفاتيح طرود من الإعدادات ← الشحن والضريبة أولًا');
  const go = async fresh => raw(s, path, { ...opts, token: await token(s, fresh) });
  try { return await go(false); } catch (e) { if (e.http !== 401) throw e; return go(true); }
}
const list = d => (Array.isArray(d) ? d : Array.isArray(d?.data) ? d.data : Array.isArray(d?.courier_partners) ? d.courier_partners : []);

export async function torodBalance() {
  const j = await call('/get-wallet-balance', { method: 'GET' });
  const d = j.data;
  return d != null && typeof d === 'object' ? d.balance ?? d.wallet_balance ?? d.amount ?? null : d ?? null;
}
// One Torod order per store order. The address goes as text (city, district, street) and Torod places it on the map.
export async function torodCreate(order, host) {
  const s = await getSettings();
  const qty = order.items.reduce((a, l) => a + l.qty, 0) || 1;
  const kg = Math.max(1, Math.ceil((Number(s.torod_weight) || 1) * qty));
  const j = await call('/order/create', { fields: {
    name: order.name, email: order.email || `${order.phone}@${host}`, phone_number: '966' + String(order.phone).replace(/^0/, ''),
    item_description: JSON.stringify(order.items.map(l => ({ id: String(l.id), name: l.name, sku: l.sku || String(l.id), quantity: String(l.qty), weight: Number(s.torod_weight) || 1, price: num(l.price) }))),
    order_total: num(order.total), payment: order.pay_method === 'cod' ? 'COD' : 'Prepaid', weight: kg, no_of_box: 1,
    type: 'address', locate_address: [order.address, order.district, order.city, 'السعودية'].filter(Boolean).join('، '), reference_id: order.no,
  } });
  const id = j.data?.order_id ?? j.data?.id ?? j.order_id;
  if (id == null) throw new Error('TOROD 0: أُنشئ الطلب لكن لم يرجع رقمه');
  return String(id);
}
export async function torodRates(torodOrder) {
  const s = await getSettings();
  const j = await call('/courier/partners', { fields: { order_id: torodOrder, warehouse: s.torod_warehouse, type: 'normal', filter_by: 'cheapest' } });
  return list(j.data).map(c => ({
    id: String(c.id ?? c.courier_partner_id ?? ''), name: c.title_arabic || c.title_ar || c.title || c.name || c.courier_name || 'ناقل',
    price: Number(c.rate ?? c.price ?? c.amount ?? c.total_amount ?? c.shipping_charge) || 0, days: String(c.delivery_time ?? c.approximate_delivery_time ?? c.eta ?? ''), is_own: Number(c.is_own) ? 1 : 0,
  })).filter(c => c.id).sort((a, b) => a.price - b.price);
}
export async function torodShip(torodOrder, courierId, isOwn) {
  const s = await getSettings();
  const j = await call('/order/ship/process', { fields: { order_id: torodOrder, warehouse: s.torod_warehouse, type: 'normal', courier_partner_id: courierId, is_own: isOwn ? 1 : 0 } });
  const d = (Array.isArray(j.data) ? j.data[0] : j.data) || {};
  return { tracking: String(d.tracking_id ?? d.tracking_no ?? d.tracking_number ?? d.awb_no ?? '').trim(), label: okUrl(d.aws_label || d.label_url || d.label), track: okUrl(d.torod_shipment_tracking_url || d.tracking_url), carrier: String(d.courier_name || d.courier || '').trim() };
}
export const okUrl = u => (typeof u === 'string' && /^https:\/\/[^\s"'<>]+$/.test(u) ? u.slice(0, 500) : null);

// Torod proves a webhook is its own either with an HMAC of the raw body (when "signed notifications" is on) or by sending the app's secret in the body.
const same = (a, b) => { const h = v => createHash('sha256').update(String(v)).digest(); return timingSafeEqual(h(a), h(b)); };
export function torodHookOk(s, rawBody, signature, ev, auth) {
  if (!torodReady(s)) return false;
  const sk = String(s.torod_sk).trim();
  if (signature) return same(String(signature).trim().toLowerCase(), createHmac('sha256', sk).update(rawBody).digest('hex'));
  const sent = [ev?.client_secret_key, String(auth || '').replace(/^Bearer\s+/i, '')].map(v => String(v || '').trim()).filter(Boolean);
  return sent.some(v => same(v, sk));
}
// For the logs only: the shape of the secret a refused notification carried, never the secret itself.
export function torodHookShape(s, ev) {
  const v = String(ev?.client_secret_key || '').trim(), sk = String(s.torod_sk || '').trim(), h = a => createHash(a).update(sk).digest('hex');
  const is = v === sk ? 'secret' : v === String(s.torod_id || '').trim() ? 'client_id' : v.toLowerCase() === h('sha256') ? 'sha256' : v.toLowerCase() === h('md5') ? 'md5' : v.toLowerCase() === h('sha1') ? 'sha1' : v === Buffer.from(sk).toString('base64') ? 'base64' : 'other';
  return { is, sentLen: v.length, savedLen: sk.length, sentHex: /^[0-9a-f]+$/i.test(v), savedHex: /^[0-9a-f]+$/i.test(sk), masked: /^[•*.x-]+$/i.test(v), samePrefix: v.slice(0, 4) === sk.slice(0, 4), savedIsClientId: sk === String(s.torod_id || '').trim(), sentUuid: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v), sentWords: /[^0-9a-f-]/i.test(v), sentContainsSaved: v.includes(sk) };
}
