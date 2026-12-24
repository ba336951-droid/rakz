import { sql } from '@/lib/db';
import { normPhone } from '@/lib/store';
import { json, bad, body, str } from '@/lib/http';
import { limited, ipOf } from '@/lib/auth';
export async function POST(req) {
  if (limited('o:' + ipOf(req), 10, 600000)) return bad('حاول لاحقًا', 429);
  const b = await body(req);
  const phone = normPhone(b.phone);
  const [o] = phone ? await sql`select no, token from orders where no=${str(b.no, 20).replace(/\D/g, '')} and phone=${phone}` : [];
  return o ? json({ url: `/order/${o.no}?t=${o.token}` }) : bad('لم نجد طلبًا بهذه البيانات. تأكد من رقم الطلب ورقم الجوال.', 404);
}
