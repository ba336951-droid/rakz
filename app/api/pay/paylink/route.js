import { NextResponse } from 'next/server';
import { sql, num, ready } from '@/lib/db';
import { paylinkGet } from '@/lib/pay';
import { markPaid, restock } from '@/lib/store';
import { baseUrl } from '@/lib/http';

// Neither the customer's return nor the webhook body is trusted. The order becomes paid only when Paylink itself,
// asked with the store's own key about the invoice saved on the order, says: Paid, same order number, same amount.
async function confirm(o) {
  if (!o.pay_ref || o.pay_status === 'paid') return o.pay_status === 'paid';
  const p = await paylinkGet(o.pay_ref);
  // pay_ref was saved from this order's own addInvoice call, so the invoice is already tied to the order; the echoed order number is a second check.
  const echoed = p.gatewayOrderRequest?.orderNumber;
  const sameOrder = echoed == null || String(echoed) === o.no;
  const sameAmount = Math.abs(Number(p.amount) - num(o.total)) < 0.01;
  if (String(p.orderStatus).toLowerCase() === 'paid' && sameOrder && sameAmount) { await markPaid(o.id, o.pay_ref); return true; }
  if (String(p.orderStatus).toLowerCase() === 'paid') console.error('paylink: paid invoice does not match order', o.no, p.amount, p.gatewayOrderRequest?.orderNumber);
  return false;
}
export async function GET(req) {
  const q = new URL(req.url).searchParams, home = `${baseUrl(req)}/`;
  try {
    const [o] = await sql`select * from orders where no=${q.get('no') || ''} and token=${q.get('t') || ''} and pay_method='paylink'`;
    if (!o) return NextResponse.redirect(home, 303);
    const paid = await confirm(o);
    // Leaving Paylink's page without paying frees the stock; a paid invoice is never cancelled.
    if (!paid && q.get('r') === 'cancel') {
      const [c] = await sql`update orders set status='cancelled', updated_at=now() where id=${o.id} and status='awaiting_payment' returning *`;
      if (c) await restock(c);
    }
    return NextResponse.redirect(`${baseUrl(req)}/order/${o.no}?t=${o.token}`, 303);
  } catch (e) { console.error('paylink return', e.message); return NextResponse.redirect(home, 303); }
}
// Payment webhook (my.paylink.sa -> settings). It settles orders whose customer closed the browser before returning.
export async function POST(req) {
  const ev = await req.json().catch(() => null);
  const no = String(ev?.merchantOrderNumber || '').slice(0, 40);
  if (!no) return NextResponse.json({ error: 'bad' }, { status: 400 });
  try {
    await ready();
    const [o] = await sql`select * from orders where no=${no} and pay_method='paylink'`;
    if (o && o.status === 'awaiting_payment') await confirm(o);
  } catch (e) { console.error('paylink hook', e.message); return NextResponse.json({ error: 'retry' }, { status: 500 }); }
  return NextResponse.json({ ok: true });
}
