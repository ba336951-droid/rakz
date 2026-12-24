import { NextResponse } from 'next/server';
import { sql, num } from '@/lib/db';
import { tabbyGet, tabbyCapture } from '@/lib/pay';
import { markPaid, restock } from '@/lib/store';
import { baseUrl } from '@/lib/http';

async function settle(req) {
  const q = new URL(req.url).searchParams;
  const [o] = await sql`select * from orders where no=${q.get('no') || ''} and token=${q.get('t') || ''} and pay_method='tabby'`;
  if (!o) return null;
  const r = q.get('r');
  if (o.pay_status !== 'paid' && o.pay_ref && r === 'success') {
    // Never trust the redirect: read the payment from Tabby, check amount and reference, then capture.
    let p = await tabbyGet(o.pay_ref);
    if (p.order?.reference_id === o.no && p.currency === 'SAR' && Math.abs(Number(p.amount) - num(o.total)) < 0.01) {
      if (p.status === 'AUTHORIZED') { await tabbyCapture(o.pay_ref, o); p = await tabbyGet(o.pay_ref); }
      if (p.status === 'CLOSED' || (p.captures || []).length) await markPaid(o.id, o.pay_ref);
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
