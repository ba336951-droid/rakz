import { getSettings, num } from './db';

async function call(url, opts) {
  const r = await fetch(url, { ...opts, cache: 'no-store', signal: AbortSignal.timeout(20000) });
  const text = await r.text();
  let j; try { j = JSON.parse(text); } catch { j = { raw: text }; }
  if (!r.ok) throw new Error(`PAY ${r.status}: ${j.message || j.type || text.slice(0, 200)}`);
  return j;
}

// Moyasar hosted invoice: the customer pays on Moyasar's page (mada, Visa/MC, Apple Pay, STC Pay); no card data touches the store.
const mAuth = sk => 'Basic ' + Buffer.from(sk + ':').toString('base64');
export async function moyasarInvoice(order, base) {
  const s = await getSettings();
  const ret = `${base}/api/pay/moyasar?no=${order.no}&t=${order.token}`;
  return call('https://api.moyasar.com/v1/invoices', {
    method: 'POST', headers: { Authorization: mAuth(s.moyasar_sk), 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: Math.round(num(order.total) * 100), currency: 'SAR', description: `طلب رقم ${order.no} — ${s.name}`,
      success_url: ret, back_url: `${base}/checkout`, callback_url: `${base}/api/pay/moyasar?no=${order.no}&t=${order.token}`, metadata: { order_no: order.no } }),
  });
}
export async function moyasarGet(id) {
  const s = await getSettings();
  return call(`https://api.moyasar.com/v1/invoices/${encodeURIComponent(id)}`, { headers: { Authorization: mAuth(s.moyasar_sk) } });
}

// Tamara: create checkout session -> customer approves -> authorise -> capture.
const tBase = s => (s.tamara_sandbox ? 'https://api-sandbox.tamara.co' : 'https://api.tamara.co');
const tHead = s => ({ Authorization: `Bearer ${s.tamara_token}`, 'Content-Type': 'application/json' });
const money = v => ({ amount: Number(num(v)).toFixed(2), currency: 'SAR' });
export async function tamaraCheckout(order, base) {
  const s = await getSettings();
  const [first, ...rest] = String(order.name).trim().split(/\s+/);
  const last = rest.join(' ') || first;
  const phone = '+966' + order.phone.slice(1);
  const q = `no=${order.no}&t=${order.token}`;
  const addr = { first_name: first, last_name: last, line1: order.address, city: order.city, region: order.district || order.city, country_code: 'SA', phone_number: phone };
  return call(`${tBase(s)}/checkout`, {
    method: 'POST', headers: tHead(s),
    body: JSON.stringify({
      order_reference_id: order.no, order_number: order.no, total_amount: money(order.total), shipping_amount: money(order.shipping),
      tax_amount: money(order.vat), discount: { name: order.coupon || 'discount', amount: money(order.discount) },
      description: `طلب رقم ${order.no}`, country_code: 'SA', payment_type: 'PAY_BY_INSTALMENTS', locale: 'ar_SA',
      items: order.items.map(l => ({ reference_id: String(l.id), type: 'physical', name: l.name, sku: l.sku || String(l.id), quantity: l.qty,
        unit_price: money(l.price), total_amount: money(l.total), image_url: l.image ? `${base}${l.image}` : undefined })),
      consumer: { first_name: first, last_name: last, phone_number: phone, email: order.email || `${order.phone}@${new URL(base).hostname}` },
      shipping_address: addr, billing_address: addr,
      merchant_url: { success: `${base}/api/pay/tamara?${q}&r=success`, failure: `${base}/api/pay/tamara?${q}&r=failure`,
        cancel: `${base}/api/pay/tamara?${q}&r=cancel`, notification: `${base}/api/pay/tamara?${q}&r=notify` },
    }),
  });
}
export async function tamaraAuthorise(tamaraOrderId) {
  const s = await getSettings();
  return call(`${tBase(s)}/orders/${encodeURIComponent(tamaraOrderId)}/authorise`, { method: 'POST', headers: tHead(s) });
}
export async function tamaraGet(tamaraOrderId) {
  const s = await getSettings();
  return call(`${tBase(s)}/orders/${encodeURIComponent(tamaraOrderId)}`, { headers: tHead(s) });
}
export async function tamaraCapture(tamaraOrderId, order) {
  const s = await getSettings();
  return call(`${tBase(s)}/payments/capture`, { method: 'POST', headers: tHead(s),
    body: JSON.stringify({ order_id: tamaraOrderId, total_amount: money(order.total), shipping_info: { shipped_at: new Date().toISOString(), shipping_company: order.carrier || 'N/A', tracking_number: order.tracking_no || undefined } }) });
}
