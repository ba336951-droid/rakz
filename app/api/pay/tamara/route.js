import { NextResponse } from 'next/server';
import { sql, num } from '@/lib/db';
import { tamaraAuthorise, tamaraGet, tamaraCapture } from '@/lib/pay';
import { markPaid, restock } from '@/lib/store';
import { baseUrl } from '@/lib/http';

async function settle(req) {
  const q = new URL(req.url).searchParams;
  const [o] = await sql`select * from orders where no=${q.get('no') || ''} and token=${q.get('t') || ''} and pay_method='tamara'`;
  if (!o) return null;
  const r = q.get('r');
  if (o.pay_status !== 'paid' && o.pay_ref && (r === 'success' || r === 'notify')) {
    // Never trust the redirect: read the order from Tamara, check amount, then authorise and capture.
    let t = await tamaraGet(o.pay_ref);
    if (t.order_reference_id === o.no && Math.abs(Number(t.total_amount?.amount) - num(o.total)) < 0.01) {
      if (t.status === 'approved') { await tamaraAuthorise(o.pay_ref); t = await tamaraGet(o.pay_ref); }
      if (['authorised', 'fully_captured', 'partially_captured'].includes(t.status)) {
        if (t.status === 'authorised') await tamaraCapture(o.pay_ref, o).catch(e => console.error('tamara capture', e.message));
        await markPaid(o.id, o.pay_ref);
      }
    }
  } else if (o.status === 'awaiting_payment' && (r === 'failure' || r === 'cancel')) {
    const [c] = await sql`update orders set status='cancelled', updated_at=now() where id=${o.id} and status='awaiting_payment' returning *`;
    if (c) await restock(c);
  }
  return o;
}
export async function GET(req) {
  const o = await settle(req).catch(e => (console.error(e), null));
  return NextResponse.redirect(o ? `${baseUrl(req)}/order/${o.no}?t=${o.token}` : `${baseUrl(req)}/`, 303);
}
export async function POST(req) { await settle(req).catch(e => console.error(e)); return NextResponse.json({ ok: true }); }
