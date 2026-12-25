import { getSettings, publicSettings } from '@/lib/db';
import { priceCart, createOrder, normPhone } from '@/lib/store';
import { tamaraCheckout, tabbyCheckout, paylinkInvoice } from '@/lib/pay';
import { sql } from '@/lib/db';
import { json, bad, body, str, baseUrl } from '@/lib/http';
import { limited, ipOf, getCustomer } from '@/lib/auth';

export async function POST(req) {
  if (limited('co:' + ipOf(req), 8, 600000)) return bad('محاولات كثيرة، حاول بعد قليل', 429);
  const me = await getCustomer();
  if (!me) return json({ error: 'سجّل الدخول لإتمام الطلب', login: true }, 401);
  const b = await body(req);
  const s = await getSettings();
  const pay = str(b.pay, 20);
  if (!publicSettings(s).pay[pay]) return bad('طريقة الدفع غير متاحة');
  const form = { name: str(b.name, 80), phone: me.phone, email: str(b.email, 120), city: str(b.city, 60), district: str(b.district, 80), address: str(b.address, 300), notes: str(b.notes, 500) };
  if (form.name.length < 3) return bad('اكتب الاسم الكامل');
  if (!form.phone) return bad('رقم الجوال غير صحيح — مثال: 05XXXXXXXX');
  if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) return bad('البريد الإلكتروني غير صحيح');
  if (!form.city) return bad('اختر المدينة');
  if (form.address.length < 5) return bad('اكتب العنوان بالتفصيل');
  const cart = await priceCart(b.items, str(b.coupon, 40), pay);
  if (!cart.lines.length) return bad('السلة فارغة');
  if (cart.issues.length) return json({ error: cart.issues[0], cart }, 409);
  if (b.total != null && Math.abs(Number(b.total) - cart.total) > 0.01) return json({ error: 'تغيّر إجمالي الطلب، راجع السلة ثم أكّد من جديد', cart }, 409);
  const vid = /^[a-z0-9-]{16,40}$/i.test(str(b.vid, 40)) ? str(b.vid, 40) : null;
  let order;
  try { order = await createOrder({ cart, form, payMethod: pay, visitorId: vid, utm: b.utm && typeof b.utm === 'object' ? b.utm : null }); }
  catch (e) { if (String(e.message).startsWith('STOCK:')) return bad(`«${e.message.slice(6)}» لم يعد متوفرًا بالكمية المطلوبة`, 409); throw e; }
  const base = baseUrl(req);
  const done = `/order/${order.no}?t=${order.token}`;
  try {
    if (pay === 'moyasar') return json({ redirect: `/pay/${order.no}?t=${order.token}` });
    if (pay === 'paylink') { const c = await paylinkInvoice({ ...order, email: order.email || me.email }, base); await sql`update orders set pay_ref=${c.id} where id=${order.id}`; return json({ redirect: c.url }); }
    if (pay === 'tamara') { const c = await tamaraCheckout(order, base); await sql`update orders set pay_ref=${c.order_id} where id=${order.id}`; return json({ redirect: c.checkout_url }); }
    if (pay === 'tabby') { const c = await tabbyCheckout({ ...order, email: order.email || me.email }, base); await sql`update orders set pay_ref=${c.id} where id=${order.id}`; return json({ redirect: c.url }); }
  } catch (e) {
    console.error('payment init failed', order.no, e.message);
    const { restock } = await import('@/lib/store');
    await restock(order); await sql`update orders set status='cancelled', notes=coalesce(notes,'')||' [فشل بدء الدفع]' where id=${order.id}`;
    return bad('تعذّر بدء عملية الدفع الآن. اختر طريقة دفع أخرى أو حاول بعد قليل.', 502);
  }
  return json({ redirect: done });
}
