import { sql, getSettings } from '@/lib/db';
import { json, bad, body, str } from '@/lib/http';
import { limited, ipOf } from '@/lib/auth';
export async function POST(req) {
  if (limited('r:' + ipOf(req), 4, 3600000)) return bad('حاول لاحقًا', 429);
  const b = await body(req);
  const rating = parseInt(b.rating), name = str(b.name, 60), text = str(b.body, 800), pid = parseInt(b.product_id);
  if (!(rating >= 1 && rating <= 5) || name.length < 2 || !pid) return bad('أكمل التقييم والاسم');
  const s = await getSettings();
  await sql`insert into reviews(product_id, name, rating, body, approved) values(${pid}, ${name}, ${rating}, ${text}, ${!!s.reviews_auto})`;
  return json({ ok: true, pending: !s.reviews_auto });
}
