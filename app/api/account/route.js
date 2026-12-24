import { cookies } from 'next/headers';
import { sql, ready } from '@/lib/db';
import { normPhone, STATUS } from '@/lib/store';
import { json, bad, body, str } from '@/lib/http';
import { limited, ipOf, hashPass, checkPass, getCustomer, setCustomerCookie } from '@/lib/auth';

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
  if (act === 'logout') { (await cookies()).delete('cus'); return json({ ok: true }); }
  if (limited('acc:' + ipOf(req), 12, 600000)) return bad('محاولات كثيرة، حاول بعد قليل', 429);
  const phone = normPhone(b.phone), pass = String(b.password || '');
  if (!phone) return bad('رقم الجوال غير صحيح — مثال: 05XXXXXXXX');
  if (act === 'register') {
    const name = str(b.name, 80);
    if (name.length < 3) return bad('اكتب الاسم الكامل');
    if (pass.length < 8 || pass.length > 100) return bad('كلمة المرور 8 أحرف على الأقل');
    const [ex] = await sql`select id, pass from customers where phone=${phone}`;
    if (ex?.pass) return bad('هذا الرقم مسجّل من قبل، سجّل الدخول');
    const [c] = ex
      ? await sql`update customers set name=${name}, pass=${hashPass(pass)}, last_seen=now() where id=${ex.id} returning id`
      : await sql`insert into customers(name, phone, pass) values(${name}, ${phone}, ${hashPass(pass)}) returning id`;
    await setCustomerCookie(c.id);
    return json({ ok: true });
  }
  if (act === 'login') {
    if (limited('accp:' + phone, 8, 900000)) return bad('محاولات كثيرة لهذا الرقم، حاول بعد ربع ساعة', 429);
    const [c] = await sql`select id, pass from customers where phone=${phone}`;
    if (!c?.pass || !checkPass(pass, c.pass)) return bad('رقم الجوال أو كلمة المرور غير صحيحة', 401);
    await sql`update customers set last_seen=now() where id=${c.id}`;
    await setCustomerCookie(c.id);
    return json({ ok: true });
  }
  return bad('طلب غير معروف');
}
