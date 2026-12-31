import { randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { cookies } from 'next/headers';
import { sql, ready, getSettings, saveSettings, DEFAULTS, SECRET_KEYS, slugify, num } from '@/lib/db';
import { getAdmin, setAdminCookie, adminCount, hashPass, checkPass, limited, ipOf } from '@/lib/auth';
import { restock, STATUS } from '@/lib/store';
import { tamaraCapture, moyasarHookToken } from '@/lib/pay';
import { torodBalance, torodCreate, torodRates, torodShip } from '@/lib/ship';
import { json, bad, body, str, baseUrl } from '@/lib/http';
import { mailReady, sendCode, checkCode, maskMail } from '@/lib/mail';
const okMail = e => /^\S+@\S+\.\S+$/.test(e);

// Editable columns per table: anything not listed here can never be written from the dashboard.
const TABLES = {
  products: ['name', 'slug', 'description', 'price', 'compare_price', 'cost', 'sku', 'stock', 'track_stock', 'category_id', 'images', 'options', 'badge', 'featured', 'active', 'seo_title', 'seo_desc'],
  categories: ['name', 'slug', 'image', 'sort', 'active'],
  coupons: ['code', 'type', 'value', 'min_total', 'max_uses', 'expires_at', 'active'],
  banners: ['title', 'subtitle', 'cta_text', 'cta_link', 'image', 'theme', 'sort', 'active'],
  reviews: ['approved'],
};
const JSONB = new Set(['images', 'options']);
const NULLABLE = new Set(['compare_price', 'cost', 'category_id', 'max_uses', 'expires_at', 'image', 'sku', 'badge', 'seo_title', 'seo_desc']);
function pick(table, b) {
  const o = {};
  for (const k of TABLES[table]) if (k in b) {
    let v = b[k];
    if (NULLABLE.has(k) && (v === '' || v == null)) v = null;
    else if (JSONB.has(k)) v = sql.json(Array.isArray(v) ? v : []);
    o[k] = v;
  }
  return o;
}
async function uniqueSlug(table, base, id) {
  let slug = slugify(base), n = 1;
  while ((await sql`select 1 from ${sql(table)} where slug=${slug} and id<>${id || 0}`).length) slug = `${slugify(base)}-${++n}`;
  return slug;
}
const csv = rows => '\uFEFF' + rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"`).join(',')).join('\r\n');

async function handle(req, ctx) {
  const { p } = await ctx.params;
  const [a, b] = p, method = req.method, route = `${method} ${a}`;
  await ready();
  if (method !== 'GET' && req.headers.get('x-admin') !== '1') return bad('طلب غير صالح', 403);

  if (route === 'GET state') return json({ needsSetup: (await adminCount()) === 0, admin: (await getAdmin())?.u || null });
  if (route === 'POST setup') {
    if ((await adminCount()) > 0) return bad('تم إعداد الحساب مسبقًا', 403);
    const d = await body(req), u = str(d.username, 40), pw = String(d.password || '');
    if (u.length < 3 || pw.length < 10) return bad('اسم المستخدم 3 أحرف على الأقل وكلمة المرور 10 أحرف على الأقل');
    const em = str(d.email, 120).toLowerCase(); if (em && !okMail(em)) return bad('البريد الإلكتروني غير صحيح');
    const [adm] = await sql`insert into admins(username, pass_hash, email) select ${u}, ${hashPass(pw)}, ${em || null} where not exists (select 1 from admins) returning id, username`;
    if (!adm) return bad('تم إعداد الحساب مسبقًا', 403);
    if (d.store_name) await saveSettings({ name: str(d.store_name, 60) });
    await setAdminCookie(adm); return json({ ok: true });
  }
  if (route === 'POST login') {
    if (limited('login:' + ipOf(req), 8, 15 * 60000)) return bad('محاولات كثيرة. حاول بعد 15 دقيقة.', 429);
    const d = await body(req);
    const [adm] = await sql`select * from admins where username=${str(d.username, 40)}`;
    if (!adm || !checkPass(String(d.password || ''), adm.pass_hash)) return bad('بيانات الدخول غير صحيحة', 401);
    if (mailReady() && adm.email) {
      if (!d.code) {
        if (limited('admcode:' + adm.id, 5, 15 * 60000)) return bad('طلبت رموزًا كثيرة. حاول بعد 15 دقيقة.', 429);
        // If the mail service itself is down the owner must not be locked out of the store: fall back to the password alone.
        let sent = true; try { await sendCode('adm', String(adm.id), adm.email); } catch (e) { console.error('admin code mail failed', e.message); sent = false; }
        if (sent) return json({ otp: true, to: maskMail(adm.email) });
      } else if (!(await checkCode('adm', String(adm.id), str(d.code, 10)))) return bad('رمز التحقق غير صحيح أو انتهت مدته', 401);
    }
    await setAdminCookie(adm); return json({ ok: true });
  }
  // Forgotten password: a code mailed to the admin's saved email, or the owner-set ADMIN_RESET_CODE env value as a fallback.
  if (route === 'POST forgot') {
    if (limited('forgot:' + ipOf(req), 5, 15 * 60000)) return bad('محاولات كثيرة. حاول بعد 15 دقيقة.', 429);
    const d = await body(req); const [adm] = await sql`select * from admins where username=${str(d.username, 40)}`;
    if (adm && mailReady() && adm.email) { try { await sendCode('adm', 'rst' + adm.id, adm.email); return json({ sent: true, to: maskMail(adm.email) }); } catch (e) { console.error('reset mail failed', e.message); } }
    return json({ sent: false, envReady: (process.env.ADMIN_RESET_CODE || '').length >= 8 });
  }
  // With the owner-set ADMIN_RESET_CODE the admin account is re-created under the typed username; store data is untouched.
  if (route === 'POST reset') {
    if (limited('reset:' + ipOf(req), 8, 15 * 60000)) return bad('محاولات كثيرة. حاول بعد 15 دقيقة.', 429);
    const d = await body(req), u = str(d.username, 40);
    if (u.length < 3) return bad('اسم المستخدم 3 أحرف على الأقل');
    if (String(d.password || '').length < 10) return bad('كلمة المرور الجديدة 10 أحرف على الأقل');
    const code = str(d.code, 100).trim(), env = process.env.ADMIN_RESET_CODE || '';
    const h = v => createHash('sha256').update(v).digest();
    let [adm] = await sql`select * from admins where username=${u}`;
    if (env.length >= 8 && code.length >= 8 && timingSafeEqual(h(code), h(env))) {
      const [first] = adm ? [adm] : await sql`select * from admins order by id limit 1`;
      [adm] = first ? await sql`update admins set username=${u}, pass_hash=${hashPass(String(d.password))} where id=${first.id} returning id, username`
        : await sql`insert into admins(username, pass_hash) values(${u}, ${hashPass(String(d.password))}) returning id, username`;
    } else {
      if (!adm || !(await checkCode('adm', 'rst' + adm.id, code))) return bad('الرمز غير صحيح أو انتهت مدته', 401);
      await sql`update admins set pass_hash=${hashPass(String(d.password))} where id=${adm.id}`;
    }
    await setAdminCookie(adm); return json({ ok: true });
  }
  if (route === 'POST logout') { (await cookies()).delete('adm'); return json({ ok: true }); }

  const admin = await getAdmin();
  if (!admin) return bad('غير مصرح', 401);
  const q = new URL(req.url).searchParams;

  if (route === 'GET moyasar') { const [c] = await sql`select value from settings where key='_moyasar_code'`; return json({ token: await moyasarHookToken(), code: c?.value?.code || '', at: c?.value?.at || 0 }); }
  if (route === 'GET me') { const [adm] = await sql`select email from admins where id=${admin.id}`; return json({ email: adm?.email || '', mail: mailReady() }); }
  if (route === 'POST email') {
    const d = await body(req), em = str(d.email, 120).toLowerCase();
    if (em && !okMail(em)) return bad('البريد الإلكتروني غير صحيح');
    await sql`update admins set email=${em || null} where id=${admin.id}`; return json({ ok: true });
  }
  if (route === 'POST password') {
    const d = await body(req); const [adm] = await sql`select * from admins where id=${admin.id}`;
    if (!adm || !checkPass(String(d.current || ''), adm.pass_hash)) return bad('كلمة المرور الحالية غير صحيحة');
    if (String(d.next || '').length < 10) return bad('كلمة المرور الجديدة 10 أحرف على الأقل');
    await sql`update admins set pass_hash=${hashPass(d.next)} where id=${admin.id}`; return json({ ok: true });
  }

  if (route === 'GET overview') {
    const days = Math.min(365, Math.max(1, parseInt(q.get('days')) || 30));
    const since = sql`now() - make_interval(days => ${days})`;
    const good = sql`status not in ('cancelled','returned','awaiting_payment')`;
    const prev = sql`created_at >= now() - make_interval(days => ${days * 2}) and created_at < now() - make_interval(days => ${days})`;
    const day0 = sql`(date_trunc('day', now() at time zone 'Asia/Riyadh') at time zone 'Asia/Riyadh')`; // midnight in Riyadh
    const [[k], series, [f], top, sources, devices, pays, low, [live], cities, [pend], [pk], recent, [ex], stock, [act], pagesToday] = await Promise.all([
      sql`select coalesce(sum(total),0)::float revenue, count(*)::int orders, coalesce(avg(total),0)::float aov, count(distinct customer_id)::int buyers,
            coalesce(sum(total) filter (where created_at >= current_date),0)::float today_rev, count(*) filter (where created_at >= current_date)::int today_orders
          from orders where ${good} and created_at >= ${since}`,
      sql`select d::date as day, coalesce(o.c,0)::int orders, coalesce(o.r,0)::float revenue, coalesce(v.c,0)::int visitors
          from generate_series(current_date - ${days - 1}::int, current_date, '1 day') d
          left join (select created_at::date dd, count(*) c, sum(total) r from orders where ${good} group by 1) o on o.dd=d::date
          left join (select first_seen::date dd, count(*) c from visitors group by 1) v on v.dd=d::date order by 1`,
      sql`select (select count(*)::int from visitors where first_seen >= ${since}) visitors,
            count(distinct visitor_id) filter (where type='product_view')::int viewed, count(distinct visitor_id) filter (where type='add_to_cart')::int carted,
            count(distinct visitor_id) filter (where type='checkout_start')::int checkout, count(distinct visitor_id) filter (where type='purchase')::int purchased
          from events where created_at >= ${since}`,
      sql`select l->>'name' as name, sum((l->>'qty')::int)::int qty, sum((l->>'total')::numeric)::float revenue from orders, jsonb_array_elements(items) l
          where ${good} and created_at >= ${since} group by 1 order by 3 desc limit 8`,
      sql`select coalesce(utm->>'utm_source', case when referrer is null or referrer='' then 'مباشر' else split_part(regexp_replace(referrer,'^https?://(www\\.)?',''),'/',1) end) src,
            count(*)::int visitors, count(customer_id)::int buyers from visitors where first_seen >= ${since} group by 1 order by 2 desc limit 8`,
      sql`select device, count(*)::int c from visitors where first_seen >= ${since} group by 1 order by 2 desc`,
      sql`select pay_method, count(*)::int c, sum(total)::float r from orders where ${good} and created_at >= ${since} group by 1 order by 2 desc`,
      sql`select id, name, stock from products where active and track_stock and stock <= 5 order by stock limit 10`,
      sql`select count(*)::int c from visitors where last_seen > now() - interval '2 minutes' and left_at is null`,
      sql`select city, count(*)::int c, sum(total)::float r from orders where ${good} and created_at >= ${since} group by 1 order by 2 desc limit 6`,
      sql`select count(*) filter (where status='new')::int fresh, (select count(*)::int from carts where not recovered and updated_at < now() - interval '30 minutes' and updated_at > now() - interval '14 days') carts,
            (select count(*)::int from reviews where not approved) reviews, (select count(*)::int from products) products from orders`,
      sql`select coalesce(sum(total),0)::float revenue, count(*)::int orders, coalesce(avg(total),0)::float aov,
            (select count(*)::int from visitors where first_seen >= now() - make_interval(days => ${days * 2}) and first_seen < now() - make_interval(days => ${days})) visitors
          from orders where ${good} and ${prev}`,
      sql`select id, no, name, city, total::float total, status, pay_method, pay_status, created_at from orders order by created_at desc limit 7`,
      sql`select count(*) filter (where status='awaiting_payment')::int awaiting, coalesce(sum(total) filter (where status='awaiting_payment'),0)::float awaiting_sum,
            count(*) filter (where status='cancelled')::int cancelled, count(*) filter (where status='returned')::int returned,
            coalesce(sum(discount) filter (where ${good}),0)::float discounts, count(*) filter (where ${good} and coupon is not null)::int with_coupon,
            (select coalesce(sum((l->>'qty')::int),0)::int from orders o2, jsonb_array_elements(o2.items) l where o2.status not in ('cancelled','returned','awaiting_payment') and o2.created_at >= ${since}) units,
            (select count(*)::int from customers) customers, (select count(*)::int from customers where first_seen >= ${since}) new_customers
          from orders where created_at >= ${since}`,
      sql`select id, name, stock, track_stock, active from products order by active desc, stock limit 8`,
      sql`select (select count(*)::int from visitors where last_seen > now() - interval '5 minutes') online5,
            (select count(*)::int from visitors where last_seen >= ${day0}) today_visitors, (select count(*)::int from visitors where first_seen >= ${day0}) today_new,
            (select count(*)::int from customers where first_seen >= ${day0}) signups, (select count(*)::int from orders where created_at >= ${day0}) orders,
            count(*) filter (where type='login')::int logins, count(*) filter (where type='logout')::int logouts,
            count(*) filter (where type='pageview')::int pageviews, count(distinct visitor_id) filter (where type='product_view')::int viewed,
            count(distinct visitor_id) filter (where type='add_to_cart')::int carted, count(distinct visitor_id) filter (where type='checkout_start')::int checkout,
            count(*) filter (where type='whatsapp')::int whatsapp
          from events where created_at >= ${day0}`,
      sql`select path, max(title) title, count(*)::int c from events where type in ('pageview','product_view') and created_at >= ${day0} and path is not null group by 1 order by 3 desc limit 6`,
    ]);
    return json({ kpi: k, prev: pk, recent, extra: ex, stock, series, funnel: f, top, sources, devices, pays, low, live: live.c, cities, pending: pend, days, activity: act, pagesToday });
  }
  if (route === 'GET live') {
    const rows = await sql`select v.*, c.name customer, c.phone from visitors v left join customers c on c.id=v.customer_id where v.last_seen > now() - interval '2 minutes' and v.left_at is null order by v.last_seen desc limit 100`;
    return json(rows);
  }
  if (route === 'GET visitors') {
    if (b) {
      const [v] = await sql`select v.*, c.name customer, c.phone from visitors v left join customers c on c.id=v.customer_id where v.id=${b}`;
      if (!v) return bad('غير موجود', 404);
      return json({ visitor: v, events: await sql`select type, path, title, data, created_at from events where visitor_id=${b} order by created_at desc limit 300` });
    }
    const f = q.get('f');
    return json(await sql`select v.*, c.name customer, c.phone, extract(epoch from (v.last_seen - v.first_seen))::int secs,
        exists(select 1 from events e where e.visitor_id=v.id and e.type='purchase') bought
      from visitors v left join customers c on c.id=v.customer_id
      where true ${f === 'cart' ? sql`and v.cart_value > 0` : sql``} ${f === 'buyers' ? sql`and v.customer_id is not null` : sql``}
      order by v.last_seen desc limit 200`);
  }

  if (TABLES[a]) {
    const id = parseInt(b) || 0;
    if (method === 'GET') {
      if (a === 'products') return json(await sql`select p.*, c.name cat_name from products p left join categories c on c.id=p.category_id order by p.id desc`);
      if (a === 'reviews') return json(await sql`select r.*, p.name product from reviews r join products p on p.id=r.product_id order by r.approved, r.id desc limit 300`);
      return json(await sql`select * from ${sql(a)} order by ${a === 'coupons' ? sql`id desc` : sql`sort, id`}`);
    }
    if (method === 'DELETE') { await sql`delete from ${sql(a)} where id=${id}`; return json({ ok: true }); }
    if (a === 'reviews' && method === 'POST') return bad('غير مدعوم');
    const d = await body(req), row = pick(a, d);
    if (a === 'products' || a === 'categories') {
      if (!str(d.name)) return bad('الاسم مطلوب');
      row.slug = await uniqueSlug(a, str(d.slug) || d.name, id);
    }
    if (a === 'products' && !(Number(d.price) >= 0)) return bad('السعر غير صحيح');
    if (a === 'coupons') { if (!str(d.code)) return bad('الكود مطلوب'); row.code = str(d.code, 30).toUpperCase().replace(/\s/g, ''); }
    if (!Object.keys(row).length) return bad('لا توجد بيانات');
    try {
      const [r] = id ? await sql`update ${sql(a)} set ${sql(row)} where id=${id} returning *` : await sql`insert into ${sql(a)} ${sql(row)} returning *`;
      return json(r);
    } catch (e) { if (e.code === '23505') return bad('القيمة مستخدمة مسبقًا (الكود أو الرابط مكرر)'); throw e; }
  }

  if (a === 'orders') {
    if (method === 'GET' && b === 'export') {
      const rows = await sql`select * from orders order by id desc limit 5000`;
      return new Response(csv([['رقم الطلب', 'التاريخ', 'الاسم', 'الجوال', 'المدينة', 'العنوان', 'الإجمالي', 'الدفع', 'حالة الدفع', 'الحالة', 'الكوبون', 'المنتجات'],
        ...rows.map(o => [o.no, new Date(o.created_at).toISOString().slice(0, 16).replace('T', ' '), o.name, o.phone, o.city, o.address, o.total, o.pay_method, o.pay_status, STATUS[o.status], o.coupon, o.items.map(l => `${l.name} ×${l.qty}`).join(' | ')])]),
        { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="orders.csv"' } });
    }
    if (method === 'GET') {
      const st = q.get('status'), s = str(q.get('q'), 60);
      return json(await sql`select * from orders where true ${st ? sql`and status=${st}` : sql`and status<>'awaiting_payment'`}
        ${s ? sql`and (no ilike ${'%' + s + '%'} or name ilike ${'%' + s + '%'} or phone ilike ${'%' + s + '%'})` : sql``} order by id desc limit 300`);
    }
    if (method === 'PATCH') {
      const d = await body(req), id = parseInt(b);
      const [o] = await sql`select * from orders where id=${id}`; if (!o) return bad('غير موجود', 404);
      const up = { updated_at: new Date() };
      if (d.status && STATUS[d.status] && d.status !== o.status) {
        up.status = d.status;
        const wasDead = ['cancelled', 'returned'].includes(o.status), isDead = ['cancelled', 'returned'].includes(d.status);
        if (isDead && !wasDead) { await restock(o); if (o.status !== 'awaiting_payment') await sql`update customers set orders_count=greatest(0,orders_count-1), total_spent=greatest(0,total_spent-${o.total}) where id=${o.customer_id}`; }
        if (d.status === 'delivered' && o.pay_method === 'cod') up.pay_status = 'paid';
      }
      if ('tracking_no' in d) up.tracking_no = str(d.tracking_no, 60) || null;
      if ('carrier' in d) up.carrier = str(d.carrier, 40) || null;
      if (d.pay_status === 'paid' || d.pay_status === 'pending') up.pay_status = d.pay_status;
      const [r] = await sql`update orders set ${sql(up)} where id=${id} returning *`;
      if (up.status === 'shipped' && r.pay_method === 'tamara' && r.pay_ref) tamaraCapture(r.pay_ref, r).catch(() => {});
      return json(r);
    }
  }
  // Torod shipping. Seeing prices creates the order in Torod and costs nothing; only "go" ships it and charges the Torod wallet.
  if (a === 'ship') {
    try {
      if (route === 'GET ship' && b === 'test') return json({ ok: true, balance: await torodBalance() });
      if (method !== 'POST') return bad('غير موجود', 404);
      const id = parseInt(b), step = p[2];
      const [o] = await sql`select * from orders where id=${id}`; if (!o) return bad('غير موجود', 404);
      if (['awaiting_payment', 'cancelled', 'returned'].includes(o.status)) return bad('هذا الطلب غير جاهز للشحن');
      if (o.tracking_no || o.label_url) return bad('هذا الطلب له شحنة مسبقًا');
      if (step === 'rates') {
        let tid = o.torod_order;
        if (!tid) { tid = await torodCreate(o, new URL(baseUrl(req)).hostname); await sql`update orders set torod_order=${tid} where id=${id}`; }
        return json({ rates: await torodRates(tid) });
      }
      if (step === 'go') {
        const d = await body(req), cid = str(d.id, 40);
        if (!o.torod_order || !cid) return bad('اعرض أسعار الشحن أولًا');
        // Claim the order before calling Torod, so two clicks can never buy two labels.
        const [claim] = await sql`update orders set label_url='pending' where id=${id} and tracking_no is null and label_url is null returning id`;
        if (!claim) return bad('جارٍ شحن هذا الطلب');
        let sh;
        try { sh = await torodShip(o.torod_order, cid, d.is_own); } catch (e) { await sql`update orders set label_url=null where id=${id} and label_url='pending'`; throw e; }
        const up = { updated_at: new Date(), carrier: str(sh.carrier || d.name, 40) || o.carrier, label_url: sh.label || 'pending' };
        if (sh.tracking) up.tracking_no = sh.tracking.slice(0, 60);
        if (sh.track) up.track_url = sh.track;
        if (['new', 'processing'].includes(o.status)) up.status = 'shipped';
        const [r] = await sql`update orders set ${sql(up)} where id=${id} returning *`;
        if (up.status === 'shipped' && r.pay_method === 'tamara' && r.pay_ref) tamaraCapture(r.pay_ref, r).catch(() => {});
        return json({ order: r, note: sh.tracking ? '' : 'تم الشحن في طرود لكن رقم الشحنة لم يصل بعد. سيظهر تلقائيًا، أو انسخه من لوحة طرود.' });
      }
      return bad('غير موجود', 404);
    } catch (e) {
      if (!String(e.message).startsWith('TOROD')) throw e;
      console.error('torod', e.message);
      return bad('طرود: ' + String(e.message).replace(/^TOROD \d+: /, ''), 502);
    }
  }
  if (a === 'customers') {
    if (b === 'export') {
      const rows = await sql`select * from customers order by total_spent desc`;
      return new Response(csv([['الاسم', 'الجوال', 'البريد', 'المدينة', 'العنوان', 'عدد الطلبات', 'إجمالي المشتريات', 'المصدر', 'أول ظهور', 'آخر ظهور'],
        ...rows.map(c => [c.name, c.phone, c.email, c.city, c.address, c.orders_count, c.total_spent, c.source, new Date(c.first_seen).toISOString().slice(0, 10), new Date(c.last_seen).toISOString().slice(0, 10)])]),
        { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="customers.csv"' } });
    }
    if (b && method === 'GET') {
      const [c] = await sql`select * from customers where id=${parseInt(b)}`; if (!c) return bad('غير موجود', 404);
      return json({ customer: c, orders: await sql`select id, no, total, status, pay_method, created_at, items from orders where customer_id=${c.id} order by id desc`,
        visits: await sql`select id, first_seen, last_seen, pages, device, referrer, utm from visitors where customer_id=${c.id} order by last_seen desc limit 20` });
    }
    // Deleting a customer removes the account and login only: their orders stay (customer_id is set null by the FK).
    if (b && method === 'DELETE') {
      const id = parseInt(b); const [c] = await sql`select id, phone from customers where id=${id}`; if (!c) return bad('غير موجود', 404);
      await sql`update visitors set customer_id=null where customer_id=${id}`;
      await sql`delete from codes where (kind='cus' and ref=${c.phone}) or (kind='cusrst' and ref=${String(id)})`;
      await sql`delete from customers where id=${id}`;
      return json({ ok: true });
    }
    if (b && method === 'PATCH') { const d = await body(req); await sql`update customers set notes=${str(d.notes, 1000)} where id=${parseInt(b)}`; return json({ ok: true }); }
    const s = str(q.get('q'), 60);
    return json(await sql`select * from customers ${s ? sql`where name ilike ${'%' + s + '%'} or phone ilike ${'%' + s + '%'} or email ilike ${'%' + s + '%'}` : sql``} order by last_seen desc limit 500`);
  }
  if (route === 'GET carts') return json(await sql`select c.*, v.device, v.city vcity, v.utm, v.referrer from carts c left join visitors v on v.id=c.visitor_id
    where not c.recovered and c.updated_at < now() - interval '30 minutes' and c.updated_at > now() - interval '30 days' order by c.reached_checkout desc, c.updated_at desc limit 200`);
  if (route === 'GET leads') return json(await sql`select * from leads order by id desc limit 1000`);
  if (a === 'pages') {
    if (method === 'GET') return json(await sql`select * from pages order by slug`);
    const d = await body(req); await sql`update pages set title=${str(d.title, 120)}, body=${str(d.body, 20000)} where slug=${b}`; return json({ ok: true });
  }
  if (a === 'settings') {
    if (method === 'GET') { const s = { ...(await getSettings(true)) }; delete s.secret; for (const k of SECRET_KEYS) if (s[k]) s[k] = '••••••••' + String(s[k]).slice(-4); return json(s); }
    const d = await body(req), out = {};
    for (const k of Object.keys(DEFAULTS)) if (k in d && !(SECRET_KEYS.includes(k) && String(d[k]).startsWith('••'))) out[k] = typeof DEFAULTS[k] === 'boolean' ? !!d[k] : typeof DEFAULTS[k] === 'number' ? Number(d[k]) || 0 : str(d[k], 4000);
    await saveSettings(out); return json({ ok: true });
  }
  if (route === 'POST upload') {
    const type = req.headers.get('content-type') || '';
    if (!/^image\/(webp|jpeg|png|gif|avif)$/.test(type)) return bad('نوع الصورة غير مدعوم');
    const buf = Buffer.from(await req.arrayBuffer());
    if (buf.length > 1.5 * 1024 * 1024) return bad('الصورة أكبر من 1.5MB');
    const id = randomBytes(10).toString('hex');
    await sql`insert into images(id, mime, data) values(${id}, ${type}, ${buf})`;
    return json({ url: `/img/${id}` });
  }
  return bad('غير موجود', 404);
}
const wrap = async (req, ctx) => { try { return await handle(req, ctx); } catch (e) { console.error('admin api', e); return bad('خطأ في الخادم', 500); } };
export { wrap as GET, wrap as POST, wrap as PUT, wrap as PATCH, wrap as DELETE };
