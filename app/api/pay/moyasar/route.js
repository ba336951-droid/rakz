import { NextResponse } from 'next/server';
import { sql, num } from '@/lib/db';
import { moyasarGet } from '@/lib/pay';
import { markPaid } from '@/lib/store';
import { baseUrl } from '@/lib/http';

async function settle(req) {
  const q = new URL(req.url).searchParams;
  const [o] = await sql`select * from orders where no=${q.get('no') || ''} and token=${q.get('t') || ''} and pay_method='moyasar'`;
  if (!o) return null;
  if (o.pay_status !== 'paid' && o.pay_ref) {
    // Never trust the redirect: ask Moyasar for the invoice state and check the amount.
    const inv = await moyasarGet(o.pay_ref);
    if (inv.status === 'paid' && inv.currency === 'SAR' && inv.amount === Math.round(num(o.total) * 100)) await markPaid(o.id, inv.id);
  }
  return o;
}
export async function GET(req) {
  const o = await settle(req).catch(e => (console.error(e), null));
  return NextResponse.redirect(o ? `${baseUrl(req)}/order/${o.no}?t=${o.token}` : `${baseUrl(req)}/`, 303);
}
export async function POST(req) { await settle(req).catch(e => console.error(e)); return NextResponse.json({ ok: true }); }
