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

// Tabby: create checkout session -> customer approves on Tabby -> verify payment -> capture.
const bHead = s => ({ Authorization: `Bearer ${s.tabby_sk}`, 'Content-Type': 'application/json' });
const amt = v => Number(num(v) || 0).toFixed(2);
export async function tabbyCheckout(order, base) {
  const s = await getSettings();
  const q = `no=${order.no}&t=${order.token}`;
  const j = await call('https://api.tabby.ai/api/v2/checkout', {
    method: 'POST', headers: bHead(s),
    body: JSON.stringify({
      payment: {
        amount: amt(order.total), currency: 'SAR', description: `طلب رقم ${order.no}`,
        buyer: { phone: '+966' + order.phone.slice(1), email: order.email || `${order.phone}@${new URL(base).hostname}`, name: order.name },
        shipping_address: { city: order.city, address: order.address, zip: '00000' },
        order: { tax_amount: amt(order.vat), shipping_amount: amt(order.shipping), discount_amount: amt(order.discount), reference_id: order.no,
          items: order.items.map(l => ({ title: l.name, quantity: l.qty, unit_price: amt(l.price), category: 'Electronics', reference_id: String(l.id), image_url: l.image ? `${base}${l.image}` : undefined })) },
        buyer_history: { registered_since: new Date().toISOString(), loyalty_level: 0 }, order_history: [],
      },
      lang: 'ar', merchant_code: s.tabby_merchant,
      merchant_urls: { success: `${base}/api/pay/tabby?${q}&r=success`, cancel: `${base}/api/pay/tabby?${q}&r=cancel`, failure: `${base}/api/pay/tabby?${q}&r=failure` },
    }),
  });
  const url = j.configuration?.available_products?.installments?.[0]?.web_url;
  if (j.status !== 'created' || !url || !j.payment?.id) throw new Error('PAY tabby: ' + (j.configuration?.products?.installments?.rejection_reason || j.status || 'no url'));
  return { id: j.payment.id, url };
}
export async function tabbyGet(id) {
  const s = await getSettings();
  return call(`https://api.tabby.ai/api/v2/payments/${encodeURIComponent(id)}`, { headers: bHead(s) });
}
export async function tabbyCapture(id, order) {
  const s = await getSettings();
  return call(`https://api.tabby.ai/api/v2/payments/${encodeURIComponent(id)}/captures`, { method: 'POST', headers: bHead(s), body: JSON.stringify({ amount: amt(order.total) }) });
}

// Moyasar form mode: the browser pays with the publishable key, and the store learns the result from a webhook
// carrying this shared secret. No secret API key is needed, so Moyasar's allowed-IP rule never applies.
export async function moyasarHookToken() {
  const s = await getSettings();
  const { createHmac } = await import('node:crypto');
  return 'mh_' + createHmac('sha256', String(s.secret)).update('moyasar-webhook').digest('hex').slice(0, 40);
}
export async function moyasarPayment(id) {
  const s = await getSettings();
  return call(`https://api.moyasar.com/v1/payments/${encodeURIComponent(id)}`, { headers: { Authorization: mAuth(s.moyasar_sk) } });
}

// Paylink hosted invoice: the store creates an invoice with its API ID + secret key, the customer pays on Paylink's page
// (mada, Visa/MC, Apple Pay, STC Pay), and the order is settled only after reading the invoice back from Paylink.
const pBase = s => (s.paylink_test ? 'https://restpilot.paylink.sa' : 'https://restapi.paylink.sa');
let pTok = { key: '', token: '', exp: 0 };
async function paylinkToken(s, fresh) {
  const key = `${pBase(s)}|${s.paylink_id}|${s.paylink_sk}`;
  if (!fresh && pTok.key === key && pTok.exp > Date.now()) return pTok.token;
  const j = await call(`${pBase(s)}/api/auth`, { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ apiId: s.paylink_id, secretKey: s.paylink_sk, persistToken: false }) });
  if (!j.id_token) throw new Error('PAY paylink: no token');
  pTok = { key, token: j.id_token, exp: Date.now() + 20 * 60000 }; // tokens last 30 minutes; refresh early
  return j.id_token;
}
async function paylinkCall(path, opts = {}) {
  const s = await getSettings();
  const go = async fresh => call(`${pBase(s)}${path}`, { ...opts, headers: { Authorization: `Bearer ${await paylinkToken(s, fresh)}`, Accept: 'application/json', 'Content-Type': 'application/json' } });
  try { return await go(false); } catch (e) { if (!/^PAY 40[13]/.test(e.message)) throw e; return go(true); }
}
export async function paylinkInvoice(order, base) {
  const s = await getSettings();
  const q = `no=${order.no}&t=${order.token}`;
  const j = await paylinkCall('/api/addInvoice', { method: 'POST', body: JSON.stringify({
    orderNumber: order.no, amount: Number(num(order.total)), currency: 'SAR',
    callBackUrl: `${base}/api/pay/paylink?${q}&r=return`, cancelUrl: `${base}/api/pay/paylink?${q}&r=cancel`,
    clientName: order.name, clientMobile: order.phone, clientEmail: order.email || undefined,
    note: `طلب رقم ${order.no} — ${s.name}`,
    // One line for the whole order: its price is the charged total, so discounts and shipping can never make the lines disagree with the amount.
    products: [{ title: `طلب رقم ${order.no} — ${s.name}`, price: Number(num(order.total)), qty: 1 }],
  }) });
  if (!j.url || !j.transactionNo) throw new Error('PAY paylink: ' + (j.paymentErrors?.[0]?.errorMessage || j.detail || 'no url'));
  return { id: String(j.transactionNo), url: j.url };
}
export async function paylinkGet(transactionNo) {
  return paylinkCall(`/api/getInvoice/${encodeURIComponent(transactionNo)}`);
}
