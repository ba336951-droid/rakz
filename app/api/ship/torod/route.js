import { sql, ready, getSettings } from '@/lib/db';
import { torodHookOk, torodHookShape, torodReady, okUrl } from '@/lib/ship';
import { json, str } from '@/lib/http';

// Torod's status webhook. It only ever moves an order forward (shipped, then delivered) and fills in the tracking details;
// a notification that does not prove it came from Torod changes nothing.
export async function POST(req) {
  const rawBody = await req.text();
  let ev; try { ev = JSON.parse(rawBody); } catch { return json({ error: 'bad' }, 400); }
  try {
    await ready();
    const s = await getSettings();
    if (!torodHookOk(s, rawBody, req.headers.get('x-torod-signature'), ev, req.headers.get('authorization'))) {
      // Says why, never what: which proof arrived and whether keys are saved, so a refused notification can be diagnosed from the logs.
      console.warn('torod hook refused', JSON.stringify({ keys: torodReady(s), signed: !!req.headers.get('x-torod-signature'), auth: !!req.headers.get('authorization'), bodySecret: !!ev?.client_secret_key, shape: torodHookShape(s, ev), fields: Object.keys(ev || {}).slice(0, 30) }));
      return json({ error: 'unauthorized' }, 401);
    }
    const oid = str(ev.order_id, 40), tr = str(ev.tracking_id, 60);
    if (!oid && !tr) return json({ ok: true });
    const [o] = await sql`select * from orders where (${oid} <> '' and torod_order = ${oid}) or (${tr} <> '' and tracking_no = ${tr}) order by id desc limit 1`;
    if (!o) return json({ ok: true });
    const up = { updated_at: new Date() };
    if (tr && !o.tracking_no) up.tracking_no = tr;
    if (ev.courier_name && !o.carrier) up.carrier = str(ev.courier_name, 40);
    const label = okUrl(ev.aws_label), track = okUrl(ev.torod_shipment_tracking_url);
    if (label && (!o.label_url || o.label_url === 'pending')) up.label_url = label;
    if (track && !o.track_url) up.track_url = track;
    const st = [ev.shipment_status, ev.status].map(v => String(v || '').trim().toUpperCase());
    if (st.includes('DELIVERED') && ['new', 'processing', 'shipped'].includes(o.status)) { up.status = 'delivered'; if (o.pay_method === 'cod') up.pay_status = 'paid'; }
    else if (tr && ['new', 'processing'].includes(o.status) && !st.some(v => /CANCEL|RETURN|FAIL/.test(v))) up.status = 'shipped';
    await sql`update orders set ${sql(up)} where id=${o.id}`;
  } catch (e) { console.error('torod hook', e.message); return json({ error: 'retry' }, 500); }
  return json({ ok: true });
}
