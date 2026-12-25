import { randomBytes, randomInt } from 'node:crypto';
import { sql, ready, num, getSettings } from './db';

export function mapProduct(p) {
  if (!p) return null;
  const price = num(p.price), compare = num(p.compare_price);
  return { ...p, price, compare_price: compare, cost: num(p.cost), rating: num(p.rating), reviews: p.reviews ?? 0,
    off: compare && compare > price ? Math.round((1 - price / compare) * 100) : 0,
    in_stock: !p.track_stock || p.stock > 0, image: (p.images || [])[0] || null };
}
const sorts = () => ({ new: sql`p.created_at desc`, best: sql`p.sold desc, p.views desc`, low: sql`p.price asc`, high: sql`p.price desc`, off: sql`(coalesce(p.compare_price,p.price)-p.price) desc` });

const EN = { camera: 'كامير', cameras: 'كامير', cam: 'كامير', cctv: 'كامير', solar: 'شمسي', security: 'مراقب', '4g': '4G' };
const normAr = t => t.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
const searchWords = q => normAr(String(q)).split(/\s+/).filter(Boolean).slice(0, 6).map(w => EN[w.toLowerCase()] || (w.length > 4 ? w.replace(/[هاي]$/, '') : w));
export async function listProducts({ cat, q, sort = 'new', limit = 48, featured, ids, min, max, onSale, exclude } = {}) {
  await ready();
  const qf = q ? searchWords(q).reduce((a, w) => sql`${a} and translate(p.name || ' ' || coalesce(p.description,'') || ' ' || coalesce(p.sku,''), 'أإآةى', 'اااهي') ilike ${'%' + w + '%'}`, sql``) : sql``;
  const rows = await sql`
    select p.*, c.name cat_name, c.slug cat_slug,
      (select round(avg(rating)::numeric,1) from reviews r where r.product_id=p.id and r.approved) rating,
      (select count(*)::int from reviews r where r.product_id=p.id and r.approved) reviews
    from products p left join categories c on c.id=p.category_id
    where p.active
      ${cat ? sql`and c.slug=${cat}` : sql``}
      ${qf}
      ${featured ? sql`and p.featured` : sql``}
      ${onSale ? sql`and p.compare_price > p.price` : sql``}
      ${ids ? sql`and p.id in ${sql(ids.length ? ids : [0])}` : sql``}
      ${exclude ? sql`and p.id <> ${exclude}` : sql``}
      ${min ? sql`and p.price >= ${min}` : sql``} ${max ? sql`and p.price <= ${max}` : sql``}
    order by (case when p.track_stock and p.stock<=0 then 1 else 0 end), ${sorts()[sort] || sorts().new} limit ${limit}`;
  return rows.map(mapProduct);
}
export async function getProduct(slug) {
  await ready();
  const [p] = await sql`select p.*, c.name cat_name, c.slug cat_slug,
      (select round(avg(rating)::numeric,1) from reviews r where r.product_id=p.id and r.approved) rating,
      (select count(*)::int from reviews r where r.product_id=p.id and r.approved) reviews
    from products p left join categories c on c.id=p.category_id where p.slug=${slug} and p.active`;
  return mapProduct(p);
}
export async function listCategories() {
  await ready();
  return sql`select c.*, (select count(*)::int from products p where p.category_id=c.id and p.active) count from categories c where c.active order by c.sort, c.id`;
}

export async function findCoupon(code, subtotal) {
  if (!code) return { coupon: null };
  const [c] = await sql`select * from coupons where upper(code)=${String(code).trim().toUpperCase()} and active`;
  if (!c) return { error: 'كود الخصم غير صحيح' };
  if (c.expires_at && new Date(c.expires_at) < new Date()) return { error: 'انتهت صلاحية كود الخصم' };
  if (c.max_uses != null && c.used >= c.max_uses) return { error: 'تم استنفاد كود الخصم' };
  if (subtotal < num(c.min_total)) return { error: `الحد الأدنى لاستخدام الكود ${num(c.min_total)} ر.س` };
  return { coupon: c };
}

export const r2 = n => Math.round(n * 100) / 100;

// Server is the only source of truth for prices: the client sends ids and quantities only.
export async function priceCart(items, couponCode, payMethod) {
  await ready();
  const s = await getSettings();
  const clean = (Array.isArray(items) ? items : []).slice(0, 60)
    .map(i => ({ id: parseInt(i.id), qty: Math.max(1, Math.min(99, parseInt(i.qty) || 1)), opts: i.opts && typeof i.opts === 'object' ? i.opts : {} }))
    .filter(i => i.id > 0);
  const rows = clean.length ? await sql`select * from products where active and id in ${sql(clean.map(i => i.id))}` : [];
  const byId = new Map(rows.map(p => [p.id, mapProduct(p)]));
  const lines = [], issues = [];
  for (const i of clean) {
    const p = byId.get(i.id);
    if (!p) { issues.push('منتج لم يعد متوفرًا وتمت إزالته من السلة'); continue; }
    let qty = i.qty;
    if (p.track_stock) {
      if (p.stock <= 0) { issues.push(`«${p.name}» نفد من المخزون`); continue; }
      if (qty > p.stock) { qty = p.stock; issues.push(`الكمية المتاحة من «${p.name}» هي ${p.stock} فقط`); }
    }
    const opts = {};
    for (const o of p.options || []) if (o?.name && (o.values || []).includes(i.opts[o.name])) opts[o.name] = i.opts[o.name];
    lines.push({ id: p.id, name: p.name, slug: p.slug, image: p.image, price: p.price, compare_price: p.compare_price, qty, opts, total: r2(p.price * qty), sku: p.sku });
  }
  const subtotal = r2(lines.reduce((a, l) => a + l.total, 0));
  let discount = 0, freeShip = false, coupon = null, couponError = null;
  if (couponCode) {
    const r = await findCoupon(couponCode, subtotal);
    if (r.error) couponError = r.error;
    else if (r.coupon) {
      coupon = r.coupon.code;
      if (r.coupon.type === 'percent') discount = r2(subtotal * Math.min(100, num(r.coupon.value)) / 100);
      else if (r.coupon.type === 'fixed') discount = Math.min(subtotal, num(r.coupon.value));
      else if (r.coupon.type === 'free_shipping') freeShip = true;
    }
  }
  const after = r2(subtotal - discount);
  const freeMin = Number(s.free_shipping_min) || 0;
  const shipping = !lines.length || freeShip || (freeMin > 0 && after >= freeMin) ? 0 : Number(s.shipping_fee) || 0;
  const codFee = payMethod === 'cod' ? Number(s.cod_fee) || 0 : 0;
  const total = r2(after + shipping + codFee);
  const rate = Number(s.vat_rate) || 0;
  const vat = r2(total * rate / (100 + rate));
  return { lines, subtotal, discount, shipping, codFee, total, vat, coupon, couponError, issues,
    freeMin, toFree: freeMin > 0 ? Math.max(0, r2(freeMin - after)) : 0, count: lines.reduce((a, l) => a + l.qty, 0) };
}

export function normPhone(p) {
  let d = String(p || '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/\D/g, '');
  if (d.startsWith('00966')) d = d.slice(5); else if (d.startsWith('966')) d = d.slice(3);
  if (d.startsWith('0')) d = d.slice(1);
  return /^5\d{8}$/.test(d) ? '0' + d : null;
}

export async function createOrder({ cart, form, payMethod, visitorId, utm }) {
  const no = String(randomInt(10000000, 99999999));
  const token = randomBytes(16).toString('hex');
  const online = payMethod === 'moyasar' || payMethod === 'paylink' || payMethod === 'tamara';
  return sql.begin(async tx => {
    for (const l of cart.lines) {
      const r = await tx`update products set stock = stock - ${l.qty}, sold = sold + ${l.qty} where id=${l.id} and (not track_stock or stock >= ${l.qty}) returning id`;
      if (!r.length) throw new Error(`STOCK:${l.name}`);
    }
    const [cust] = await tx`insert into customers(name, phone, email, city, address, source)
      values(${form.name}, ${form.phone}, ${form.email || null}, ${form.city}, ${form.address}, ${utm?.utm_source || null})
      on conflict (phone) do update set name=excluded.name, email=coalesce(excluded.email, customers.email), city=excluded.city, address=excluded.address, last_seen=now()
      returning id`;
    const [o] = await tx`insert into orders(no, token, customer_id, name, phone, email, city, district, address, notes, items, subtotal, discount, shipping, vat, total, coupon, pay_method, pay_status, status, visitor_id, utm)
      values(${no}, ${token}, ${cust.id}, ${form.name}, ${form.phone}, ${form.email || null}, ${form.city}, ${form.district || null}, ${form.address}, ${form.notes || null},
        ${tx.json(cart.lines)}, ${cart.subtotal}, ${cart.discount}, ${cart.shipping + cart.codFee}, ${cart.vat}, ${cart.total}, ${cart.coupon},
        ${payMethod}, 'pending', ${online ? 'awaiting_payment' : 'new'}, ${visitorId || null}, ${utm ? tx.json(utm) : null}) returning *`;
    if (!online) await finalize(tx, o);
    if (visitorId) await tx`update visitors set customer_id=${cust.id} where id=${visitorId}`;
    return o;
  });
}
// Counts the order toward customer stats, coupon usage and cart recovery exactly once.
async function finalize(tx, o) {
  await tx`update customers set orders_count=orders_count+1, total_spent=total_spent+${o.total} where id=${o.customer_id}`;
  if (o.coupon) await tx`update coupons set used=used+1 where code=${o.coupon}`;
  if (o.visitor_id) {
    await tx`update carts set recovered=true where visitor_id=${o.visitor_id}`;
    await tx`insert into events(visitor_id,type,path,title,data) values(${o.visitor_id},'purchase','/order',${'طلب #' + o.no},${tx.json({ no: o.no, total: num(o.total), pay: o.pay_method })})`;
  }
}
export async function markPaid(orderId, ref) {
  return sql.begin(async tx => {
    const [o] = await tx`update orders set pay_status='paid', pay_ref=${ref}, status='new', updated_at=now() where id=${orderId} and pay_status<>'paid' returning *`;
    if (o) await finalize(tx, o);
    return o;
  });
}
export async function restock(order) {
  for (const l of order.items || []) await sql`update products set stock=stock+${l.qty}, sold=greatest(0,sold-${l.qty}) where id=${l.id}`;
}
export const STATUS = { awaiting_payment: 'بانتظار الدفع', new: 'جديد', processing: 'قيد التجهيز', shipped: 'تم الشحن', delivered: 'تم التوصيل', cancelled: 'ملغي', returned: 'مسترجع' };
export const PAY = { paylink: 'بطاقة / مدى / Apple Pay', moyasar: 'بطاقة / مدى / Apple Pay', tamara: 'تمارا — تقسيط', tabby: 'تابي — تقسيط', cod: 'الدفع عند الاستلام', bank: 'تحويل بنكي' };
