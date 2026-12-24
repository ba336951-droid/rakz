import { NextResponse } from 'next/server';
import { sql, num, getSettings } from '@/lib/db';
import { moyasarPayment } from '@/lib/pay';
import { markPaid } from '@/lib/store';
import { baseUrl } from '@/lib/http';

const okId = v => /^[A-Za-z0-9-]{8,64}$/.test(v || '');
// The customer comes back here from the Moyasar form. The redirect itself is never trusted: the order becomes paid
// only through the webhook, or through a server-side fetch when a secret key is configured.
async function settle(no, t, id) {
  const [o] = await sql`select * from orders where no=${no || ''} and token=${t || ''} and pay_method='moyasar'`;
  if (!o) return null;
  if (o.pay_status !== 'paid' && okId(id)) {
    await sql`update orders set pay_ref=${id} where id=${o.id} and pay_status<>'paid'`;
    const s = await getSettings();
    if (s.moyasar_sk) {
      const p = await moyasarPayment(id);
      if (p.status === 'paid' && p.currency === 'SAR' && p.amount === Math.round(num(o.total) * 100) && p.metadata?.order_no === o.no) await markPaid(o.id, p.id);
    }
  }
  return o;
}
export async function GET(req) {
  const q = new URL(req.url).searchParams;
  const o = await settle(q.get('no'), q.get('t'), q.get('id')).catch(e => (console.error('moyasar return', e.message), null));
  const st = q.get('status') === 'paid' ? 'pending' : 'failed';
  return NextResponse.redirect(o ? `${baseUrl(req)}/order/${o.no}?t=${o.token}&pay=${st}` : `${baseUrl(req)}/`, 303);
}
export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  await settle(String(b.no || ''), String(b.t || ''), String(b.id || '')).catch(e => console.error('moyasar save', e.message));
  return NextResponse.json({ ok: true });
}
