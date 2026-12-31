import { cookies } from 'next/headers';
import { sql, ready } from '@/lib/db';
import { normPhone, STATUS } from '@/lib/store';
import { json, bad, body, str } from '@/lib/http';
import { limited, ipOf, hashPass, checkPass, getCustomer, setCustomerCookie } from '@/lib/auth';
import { mailReady, sendCode, checkCode, maskMail } from '@/lib/mail';

// Sign-ins and sign-outs are logged as events so the owner's dashboard can count today's.
const logEv = (type, id) => sql`insert into events(visitor_id, type, path, title) values(${'cus-' + id}, ${type}, '/account', ${type === 'login' ? 'تسجيل دخول' : 'تسجيل خروج'})`.catch(() => {});
export async function GET() {
  await ready();
  const c = await getCustomer();
  if (!c) return json({ customer: null });
  const orders = await sql`select no, token, total, status, pay_status, created_at, jsonb_array_length(items) n from orders where customer_id=${c.id} order by id desc limit 50`;
  return json({ customer: c, orders: orders.map(o => ({ ...o, total: Number(o.total), status_label: STATUS?.[o.status] || o.status })) });
}

export async function POST(req) {
  await ready();
  const b = await body(req), act = str(b.action, 20);
  if (act === 'logout') { const cu = await getCustomer().catch(() => null); if (cu) await logEv('logout', cu.id); (await cookies()).delete('cus'); return json({ ok: true }); }
  if (limited('acc:' + ipOf(req), 12, 600000)) return bad('محاولات كثيرة، حاول بعد قليل', 429);
  const phone = normPhone(b.phone), pass = String(b.password || '');
  const email = str(b.email, 120).toLowerCase();
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return bad('البريد الإلكتروني غير صحيح');
  // Forgotten password: a 6-digit code mailed to the customer's own address, then a new password set with it.
  if (act === 'forgot') {
    if (!email) return bad('اكتب بريدك الإلكتروني');
    if (!mailReady()) return bad('استعادة كلمة المرور بالبريد غير متاحة الآن، تواصل معنا', 503);
    if (limited('cusrst:' + email, 3, 600000)) return bad('طلبت رموزًا كثيرة، حاول بعد 10 دقائق', 429);
    const [c] = await sql`select id, name, email from customers where lower(email)=${email} and pass is not null order by id limit 1`;
    if (!c) { console.log('customer reset: no account for', maskMail(email)); return bad('ما لقينا حساب مسجّل بهذا البريد. تأكد إنه نفس البريد اللي سجّلت به، أو أنشئ حساب جديد.', 404); }
    try { await sendCode('cusrst', String(c.id), c.email, { name: c.name }); console.log('customer reset: code mailed to', maskMail(c.email)); } catch (e) { console.error('customer reset mail failed', e.message); return bad('تعذّر إرسال الرمز إلى بريدك، حاول مرة أخرى', 502); }
    return json({ reset: true, to: maskMail(email) });
  }
  if (act === 'reset') {
    if (!email) return bad('اكتب بريدك الإلكتروني');
    if (pass.length < 8 || pass.length > 100) return bad('كلمة المرور الجديدة 8 أحرف على الأقل');
    if (limited('accp:' + email, 8, 900000)) return bad('محاولات كثيرة لهذا الحساب، حاول بعد ربع ساعة', 429);
    const [c] = await sql`select id from customers where lower(email)=${email} and pass is not null order by id limit 1`;
    if (!c || !(await checkCode('cusrst', String(c.id), str(b.code, 10)))) return bad('الرمز غير صحيح أو انتهت مدته');
    await sql`update customers set pass=${hashPass(pass)}, email_verified=true, last_seen=now() where id=${c.id}`;
    await setCustomerCookie(c.id); await logEv('login', c.id);
    return json({ ok: true });
  }
  if (!phone && act !== 'login') return bad('رقم الجوال غير صحيح — مثال: 05XXXXXXXX');
  if (act === 'verify') {
    const d = await checkCode('cus', phone, str(b.code, 10));
    if (!d?.pass) return bad('رمز التحقق غير صحيح أو انتهت مدته');
    const [ex] = await sql`select id, pass from customers where phone=${phone}`;
    if (ex?.pass) return bad('هذا الرقم مسجّل من قبل، سجّل الدخول');
    const [c] = ex
      ? await sql`update customers set name=${d.name}, pass=${d.pass}, email=${d.email}, email_verified=true, last_seen=now() where id=${ex.id} returning id`
      : await sql`insert into customers(name, phone, pass, email, email_verified) values(${d.name}, ${phone}, ${d.pass}, ${d.email}, true) returning id`;
    await setCustomerCookie(c.id); await logEv('login', c.id);
    return json({ ok: true });
  }
  if (act === 'register') {
    const name = str(b.name, 80);
    if (name.length < 3) return bad('اكتب الاسم الكامل');
    if (pass.length < 8 || pass.length > 100) return bad('كلمة المرور 8 أحرف على الأقل');
    const [ex] = await sql`select id, pass from customers where phone=${phone}`;
    if (ex?.pass) return bad('هذا الرقم مسجّل من قبل، سجّل الدخول');
    if (!email) return bad('اكتب بريدك الإلكتروني');
    const [dup] = await sql`select 1 from customers where lower(email)=${email} and pass is not null and phone<>${phone} limit 1`;
    if (dup) return bad('هذا البريد مسجّل من قبل، سجّل الدخول');
    if (mailReady()) {
      if (limited('cuscode:' + phone, 4, 600000)) return bad('طلبت رموزًا كثيرة، حاول بعد 10 دقائق', 429);
      try { await sendCode('cus', phone, email, { name, email, pass: hashPass(pass) }); } catch (e) { console.error(e.message); return bad('تعذّر إرسال رمز التحقق إلى بريدك، تأكد منه وحاول مرة أخرى', 502); }
      return json({ verify: true, to: maskMail(email) });
    }
    const [c] = ex
      ? await sql`update customers set name=${name}, pass=${hashPass(pass)}, email=coalesce(${email || null}, email), last_seen=now() where id=${ex.id} returning id`
      : await sql`insert into customers(name, phone, pass, email) values(${name}, ${phone}, ${hashPass(pass)}, ${email || null}) returning id`;
    await setCustomerCookie(c.id); await logEv('login', c.id);
    return json({ ok: true });
  }
  if (act === 'login') {
    if (!email && !phone) return bad('اكتب بريدك الإلكتروني');
    if (limited('accp:' + (email || phone), 8, 900000)) return bad('محاولات كثيرة لهذا الحساب، حاول بعد ربع ساعة', 429);
    const [c] = email ? await sql`select id, pass from customers where lower(email)=${email} and pass is not null order by id limit 1` : await sql`select id, pass from customers where phone=${phone}`;
    if (!c?.pass || !checkPass(pass, c.pass)) return bad('البريد أو كلمة المرور غير صحيحة', 401);
    await sql`update customers set last_seen=now() where id=${c.id}`;
    await setCustomerCookie(c.id); await logEv('login', c.id);
    return json({ ok: true });
  }
  return bad('طلب غير معروف');
}
