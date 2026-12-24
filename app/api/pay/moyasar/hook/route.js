import { NextResponse } from 'next/server';
import { timingSafeEqual, createHash } from 'node:crypto';
import { sql, num, ready, getSettings } from '@/lib/db';
import { moyasarHookToken } from '@/lib/pay';
import { markPaid } from '@/lib/store';

const h = v => createHash('sha256').update(String(v)).digest();
export async function POST(req) {
  const ev = await req.json().catch(() => null);
  if (!ev || typeof ev !== 'object') return NextResponse.json({ error: 'bad' }, { status: 400 });
  await ready();
  if (!timingSafeEqual(h(ev.secret_token || ''), h(await moyasarHookToken()))) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  try {
    if (ev.type === 'webhook_verification') {
      const code = String(ev.data?.verification_code || '').replace(/\D/g, '').slice(0, 6);
      await sql`insert into settings(key,value) values('_moyasar_code', ${sql.json({ code, at: Date.now() })}) on conflict (key) do update set value=excluded.value`;
    } else if (ev.type === 'payment_paid') {
      const p = ev.data || {}, s = await getSettings();
      // A test-mode payment must never settle an order while the store runs on a live key.
      if (String(s.moyasar_pk).startsWith('pk_live_') && ev.live === false) { console.error('moyasar hook: test payment ignored', p.id); return NextResponse.json({ ok: true }); }
      const [o] = await sql`select * from orders where pay_method='moyasar' and no=${String(p.metadata?.order_no || '')}`;
      if (!o) console.error('moyasar hook: no order for payment', p.id);
      else if (p.status === 'paid' && p.currency === 'SAR' && p.amount === Math.round(num(o.total) * 100)) { if (o.status === 'awaiting_payment') await markPaid(o.id, p.id); }
      else console.error('moyasar hook: mismatch', o.no, p.status, p.amount, p.currency);
    }
  } catch (e) { console.error('moyasar hook', e.message); return NextResponse.json({ error: 'retry' }, { status: 500 }); }
  return NextResponse.json({ ok: true });
}
