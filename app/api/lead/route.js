import { sql, getSettings } from '@/lib/db';
import { normPhone } from '@/lib/store';
import { json, bad, body, str } from '@/lib/http';
import { limited, ipOf } from '@/lib/auth';
export async function POST(req) {
  if (limited('l:' + ipOf(req), 5, 600000)) return bad('حاول لاحقًا', 429);
  const b = await body(req);
  const phone = normPhone(b.contact);
  if (!phone) return bad('رقم الجوال غير صحيح — مثال: 05XXXXXXXX');
  const s = await getSettings();
  await sql`insert into leads(contact, source, visitor_id) values(${phone}, ${str(b.source, 40) || 'popup'}, ${str(b.vid, 40) || null}) on conflict do nothing`;
  return json({ ok: true, coupon: s.popup_coupon || null });
}
