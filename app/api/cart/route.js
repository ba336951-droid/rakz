import { sql } from '@/lib/db';
import { priceCart, normPhone } from '@/lib/store';
import { json, body, str } from '@/lib/http';
export async function POST(req) {
  const b = await body(req);
  const cart = await priceCart(b.items, str(b.coupon, 40), str(b.pay, 20));
  const vid = str(b.vid, 40);
  if (/^[a-z0-9-]{16,40}$/i.test(vid)) {
    const phone = normPhone(b.phone);
    if (cart.lines.length) await sql`insert into carts(visitor_id, items, total, name, phone, reached_checkout)
      values(${vid}, ${sql.json(cart.lines)}, ${cart.total}, ${str(b.name, 80) || null}, ${phone}, ${!!b.checkout})
      on conflict (visitor_id) do update set items=excluded.items, total=excluded.total, name=coalesce(excluded.name, carts.name), phone=coalesce(excluded.phone, carts.phone),
        reached_checkout=carts.reached_checkout or excluded.reached_checkout, recovered=false, updated_at=now()`.catch(() => {});
    else await sql`delete from carts where visitor_id=${vid} and not recovered`.catch(() => {});
    await sql`update visitors set cart_value=${cart.total} where id=${vid}`.catch(() => {});
  }
  return json(cart);
}
