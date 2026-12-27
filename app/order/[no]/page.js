import Link from 'next/link';
import { notFound } from 'next/navigation';
import { sql, num, getSettings, publicSettings } from '@/lib/db';
import { STATUS, PAY } from '@/lib/store';
import { money } from '@/lib/fmt';
import OrderDone from '@/components/OrderDone';
import { PayWatch } from '@/components/MoyasarPay';
import { Check, Whats } from '@/components/icons';

export const metadata = { title: 'تفاصيل الطلب', robots: { index: false } };
const STEPS = ['new', 'processing', 'shipped', 'delivered'];
export default async function OrderPage({ params, searchParams }) {
  const { no } = await params; const { t, pay } = await searchParams;
  const [o] = await sql`select * from orders where no=${no} and token=${t || ''}`;
  if (!o) notFound();
  const s = publicSettings(await getSettings());
  const dead = ['cancelled', 'returned'].includes(o.status), waiting = o.status === 'awaiting_payment';
  const step = STEPS.indexOf(o.status);
  const wa = s.whatsapp && `https://wa.me/${String(s.whatsapp).replace(/\D/g, '').replace(/^0/, '966')}?text=${encodeURIComponent(`استفسار عن الطلب رقم ${o.no}`)}`;
  return <div className="container-x py-8 sm:py-12 max-w-3xl">
    <OrderDone no={o.no} total={num(o.total)} ids={o.items.map(l => l.id)} counted={!waiting && !dead} />
    <div className="card p-6 sm:p-8 text-center">
      {waiting && o.pay_method === 'moyasar' ? (pay === 'pending'
        ? <><PayWatch /><div className="mx-auto w-12 h-12 rounded-full border-4 border-slate-200 border-t-emerald-500 animate-spin" /><h1 className="mt-4 text-2xl font-extrabold">جارٍ تأكيد الدفع...</h1><p className="mt-2 text-slate-600">ننتظر تأكيد البنك، وتتحدّث الصفحة تلقائيًا خلال لحظات. لا تدفع مرة ثانية.</p></>
        : <><h1 className="text-2xl font-extrabold">{pay === 'failed' ? 'ما تمت عملية الدفع' : 'لم يكتمل الدفع بعد'}</h1><p className="mt-2 text-slate-600">{pay === 'failed' ? 'رفض البنك العملية أو تم إلغاؤها، وما انخصم منك شي. جرّب مرة ثانية أو ببطاقة أخرى.' : 'طلبك محفوظ وينتظر الدفع.'}</p><Link href={`/pay/${o.no}?t=${o.token}`} className="btn btn-brand mt-5">ادفع الآن</Link></>)
        : waiting ? <><h1 className="text-2xl font-extrabold">لم يكتمل الدفع بعد</h1><p className="mt-2 text-slate-600">لم نستلم تأكيد الدفع لهذا الطلب. إن كنت دفعت فسيتحدث الطلب خلال لحظات، أو أعد الطلب من السلة.</p><Link href="/checkout" className="btn btn-brand mt-5">العودة لإتمام الطلب</Link></>
        : dead ? <><h1 className="text-2xl font-extrabold">الطلب {STATUS[o.status]}</h1><p className="mt-2 text-slate-600">تواصل معنا إن كان لديك أي استفسار.</p></>
        : <><div className="mx-auto w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 grid place-items-center"><Check className="w-9 h-9" /></div>
          <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold">شكرًا لك {o.name.split(' ')[0]}، تم استلام طلبك</h1>
          <p className="mt-2 text-slate-600">سنتواصل معك على الجوال <span dir="ltr">{o.phone}</span> لتأكيد الشحن. التوصيل خلال {s.delivery_days} أيام عمل.</p></>}
      <div className="mt-5 inline-flex items-center gap-3 rounded-2xl bg-slate-50 border border-slate-200 px-5 py-3"><span className="text-sm text-slate-500">رقم الطلب</span><b dir="ltr" className="text-xl tracking-wider">{o.no}</b></div>
      <p className="text-xs text-slate-400 mt-2">احتفظ برقم الطلب لتتبّعه لاحقًا من صفحة «تتبّع طلبك»</p>
    </div>
    {!waiting && !dead && <div className="card p-6 mt-4"><ol className="flex items-start justify-between">{STEPS.map((k, i) => <li key={k} className="flex-1 text-center relative">
      {i > 0 && <span className={`absolute top-4 right-1/2 w-full h-0.5 ${i <= step ? 'bg-brand' : 'bg-slate-200'}`} />}
      <span className={`relative mx-auto w-8 h-8 rounded-full grid place-items-center text-sm font-bold ${i <= step ? 'bg-brand text-white' : 'bg-slate-200 text-slate-500'}`}>{i < step ? <Check className="w-4 h-4" /> : i + 1}</span>
      <div className={`mt-2 text-xs sm:text-sm ${i <= step ? 'font-bold' : 'text-slate-400'}`}>{STATUS[k]}</div></li>)}</ol>
      {o.tracking_no && <p className="mt-5 text-center text-sm rounded-xl bg-brand-soft py-3">رقم الشحنة{o.carrier && ` (${o.carrier})`}: <b dir="ltr">{o.tracking_no}</b>{String(o.track_url || '').startsWith('https://') && <> — <a className="underline font-semibold" href={o.track_url} target="_blank" rel="noreferrer">تتبّع الشحنة</a></>}</p>}
    </div>}
    <div className="card p-6 mt-4">
      <h2 className="font-bold mb-3">تفاصيل الطلب</h2>
      <div className="divide-y divide-slate-100">{o.items.map((l, i) => <div key={i} className="flex gap-3 py-3 items-center"><div className="w-14 h-14 rounded-xl bg-slate-100 overflow-hidden shrink-0">{l.image && <img src={l.image} alt="" className="w-full h-full object-cover" />}</div><div className="flex-1 min-w-0"><div className="text-sm font-medium truncate">{l.name}</div><div className="text-xs text-slate-500">الكمية {l.qty}{Object.entries(l.opts || {}).map(([k, v]) => ` · ${k}: ${v}`)}</div></div><b className="text-sm">{money(l.total)}</b></div>)}</div>
      <div className="border-t border-slate-100 pt-3 space-y-1.5 text-sm">
        <div className="flex justify-between text-slate-600"><span>المجموع</span><span>{money(o.subtotal)}</span></div>
        {num(o.discount) > 0 && <div className="flex justify-between text-emerald-700"><span>الخصم {o.coupon && `(${o.coupon})`}</span><span>- {money(o.discount)}</span></div>}
        <div className="flex justify-between text-slate-600"><span>الشحن</span><span>{num(o.shipping) ? money(o.shipping) : 'مجاني'}</span></div>
        <div className="flex justify-between font-extrabold text-base pt-1"><span>الإجمالي</span><span>{money(o.total)}</span></div>
        <div className="flex justify-between text-slate-600 pt-2"><span>طريقة الدفع</span><span>{PAY[o.pay_method]} {o.pay_status === 'paid' && <b className="text-emerald-600">· مدفوع</b>}</span></div>
        <div className="flex justify-between text-slate-600"><span>العنوان</span><span className="text-left max-w-[60%]">{o.city}{o.district && ` - ${o.district}`}، {o.address}</span></div>
      </div>
      {o.pay_method === 'bank' && o.pay_status !== 'paid' && s.bank_details && <div className="mt-4 rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm"><b>بيانات التحويل البنكي:</b><div className="prose-ar mt-1">{s.bank_details}</div><p className="mt-1">بعد التحويل أرسل الإيصال مع رقم الطلب عبر واتساب.</p></div>}
    </div>
    <div className="mt-6 flex flex-wrap gap-3 justify-center"><Link href="/products" className="btn btn-brand">متابعة التسوق</Link>{wa && <a href={wa} target="_blank" rel="noopener" className="btn btn-ghost"><Whats className="w-5 h-5 text-[#25D366]" />استفسار عن الطلب</a>}</div>
  </div>;
}
