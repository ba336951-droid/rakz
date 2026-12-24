import { notFound, redirect } from 'next/navigation';
import { sql, num, getSettings } from '@/lib/db';
import { money } from '@/lib/fmt';
import MoyasarPay from '@/components/MoyasarPay';

export const metadata = { title: 'إتمام الدفع', robots: { index: false } };
export default async function PayPage({ params, searchParams }) {
  const { no } = await params; const { t } = await searchParams;
  const [o] = await sql`select * from orders where no=${no} and token=${t || ''} and pay_method='moyasar'`;
  if (!o) notFound();
  const s = await getSettings();
  if (o.status !== 'awaiting_payment' || !s.moyasar_pk) redirect(`/order/${o.no}?t=${o.token}`);
  return <div className="container-x py-8 sm:py-12 max-w-xl">
    <div className="card p-6 sm:p-8">
      <h1 className="text-2xl font-extrabold text-center">إتمام الدفع</h1>
      <div className="mt-4 flex items-center justify-between rounded-2xl bg-slate-50 border border-slate-200 px-5 py-4"><div><div className="text-xs text-slate-500">طلب رقم</div><b dir="ltr" className="tracking-wider">{o.no}</b></div><div className="text-left"><div className="text-xs text-slate-500">المبلغ المطلوب</div><b className="text-xl">{money(o.total)}</b></div></div>
      <ul className="mt-3 text-sm text-slate-600 space-y-1">{o.items.map((l, i) => <li key={i} className="flex justify-between gap-3"><span className="truncate">{l.name} × {l.qty}</span><span className="whitespace-nowrap">{money(l.total)}</span></li>)}</ul>
      <div className="mt-6"><MoyasarPay pk={s.moyasar_pk} amount={Math.round(num(o.total) * 100)} no={o.no} token={o.token} name={s.name} /></div>
      <p className="mt-5 text-xs text-slate-400 text-center leading-6">الدفع آمن عبر بوابة ميسر. بيانات بطاقتك تُرسل مباشرة إلى ميسر ولا تُحفظ في المتجر.</p>
    </div>
  </div>;
}
