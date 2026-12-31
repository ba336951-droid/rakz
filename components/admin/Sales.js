'use client';
import { useState } from 'react';
import { api, useLoad, money, dt, ago, dur, waLink, Modal, Field, Card, Empty, Badge, Table, Td, Bars, Save, Area, Icon } from './ui';

export const ST = { awaiting_payment: ['بانتظار الدفع', 'slate'], new: ['جديد', 'blue'], processing: ['قيد التجهيز', 'amber'], shipped: ['تم الشحن', 'violet'], delivered: ['تم التوصيل', 'green'], cancelled: ['ملغي', 'red'], returned: ['مسترجع', 'red'] };
const PM = { paylink: 'مدى / Apple Pay (بيلينك)', moyasar: 'مدى / Apple Pay', tamara: 'تمارا', tabby: 'تابي', cod: 'عند الاستلام', bank: 'تحويل بنكي' };
const EV = { pageview: ['تصفّح', '👁'], product_view: ['شاهد منتجًا', '🛍'], add_to_cart: ['أضاف للسلة', '➕'], remove_from_cart: ['حذف من السلة', '➖'], checkout_start: ['بدأ إتمام الطلب', '💳'], purchase: ['اشترى', '✅'], search: ['بحث', '🔎'], coupon: ['استخدم كوبون', '🏷'], leave: ['غادر المتجر', '🚪'], whatsapp: ['ضغط واتساب', '💬'], lead: ['سجّل رقمه', '📱'] };
const srcOf = v => v.utm?.utm_source || (v.referrer ? v.referrer.replace(/^https?:\/\/(www\.)?/, '').split('/')[0] : 'مباشر');
const pct = (a, b) => (b ? ((a / b) * 100).toFixed(1) + '%' : '—');

export function Overview({ go }) {
  const [days, setDays] = useState(30);
  const [d] = useLoad(`overview?days=${days}`, [], 30000);
  if (!d) return <Empty>جارٍ تحميل الإحصائيات...</Empty>;
  const { kpi: k, funnel: f, pending: p, prev: pv = {}, extra: x = {}, activity: a = {} } = d;
  const H = ({ children }) => <h3 className="text-sm font-bold text-slate-500 !mt-7">{children}</h3>;
  const Now = ({ label, value, sub }) => <div className="rounded-xl bg-white/10 px-4 py-3"><div className="text-xs text-white/70">{label}</div><div className="text-3xl font-extrabold mt-1">{value ?? 0}</div>{sub && <div className="text-[11px] text-white/60 mt-0.5">{sub}</div>}</div>;
  const Tiny = ({ label, value }) => <div className="rounded-lg bg-white/5 px-3 py-2 flex items-center justify-between gap-2"><span className="text-xs text-white/70 truncate">{label}</span><b>{value ?? 0}</b></div>;
  const delta = (a, b) => (b > 0 ? ((a - b) / b) * 100 : a > 0 ? null : 0);
  const KPI = ({ icon, tone, label, value, sub, cur, old }) => { const g = old === undefined ? undefined : delta(cur, old);
    return <div className="card p-4 sm:p-5"><div className="flex items-start justify-between gap-2"><span className={`grid place-items-center w-10 h-10 rounded-xl ${tone}`}><Icon n={icon} className="w-5 h-5" /></span>
      {g !== undefined && (g === null ? <span className="text-[11px] font-bold rounded-full px-2 py-0.5 bg-emerald-50 text-emerald-700">جديد</span> : <span dir="ltr" className={`text-[11px] font-bold rounded-full px-2 py-0.5 ${g > 0 ? 'bg-emerald-50 text-emerald-700' : g < 0 ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-500'}`}>{g > 0 ? '▲' : g < 0 ? '▼' : ''} {Math.abs(g).toFixed(0)}%</span>)}</div>
      <div className="text-[13px] text-slate-500 mt-3">{label}</div><div className="text-[26px] leading-tight font-extrabold mt-0.5">{value}</div>{sub && <div className="text-xs text-slate-400 mt-1">{sub}</div>}</div>; };
  const Mini = ({ icon, label, value, sub }) => <div className="card px-4 py-3 flex items-center gap-3"><span className="grid place-items-center w-9 h-9 rounded-lg bg-slate-100 text-slate-600 shrink-0"><Icon n={icon} /></span><div className="min-w-0"><div className="text-xs text-slate-500 truncate">{label}</div><div className="font-extrabold">{value}{sub && <span className="text-xs font-normal text-slate-400"> · {sub}</span>}</div></div></div>;
  const steps = [['زاروا المتجر', f.visitors], ['شاهدوا منتجًا', f.viewed], ['أضافوا للسلة', f.carted], ['بدأوا الدفع', f.checkout], ['اشتروا', f.purchased]];
  const todo = [p.products === 0 && ['أضف أول منتج لمتجرك', 'products'], p.fresh > 0 && [`${p.fresh} طلب جديد بانتظار التجهيز`, 'orders'], p.carts > 0 && [`${p.carts} سلة متروكة يمكن استرجاعها`, 'carts'], p.reviews > 0 && [`${p.reviews} تقييم بانتظار موافقتك`, 'reviews'], d.low.length > 0 && [`${d.low.length} منتج مخزونه منخفض`, 'products']].filter(Boolean);
  const cmp = days === 1 ? 'مقارنة بأمس' : `مقارنة بالـ ${days} يومًا السابقة`;
  const payMax = Math.max(1, ...d.pays.map(v => v.c));
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-xl font-extrabold">نظرة عامة على المتجر</h2><p className="text-sm text-slate-500 mt-0.5">{new Date().toLocaleDateString('ar-SA-u-nu-latn-ca-gregory', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · تتحدّث الأرقام تلقائيًا كل 30 ثانية</p></div>
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => go('visitors')} className="flex items-center gap-2 rounded-full bg-white border border-slate-200 px-4 py-2 text-sm font-semibold"><span className="relative flex w-2.5 h-2.5"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" /></span>{d.live} زائر الآن</button>
        <div className="flex rounded-xl bg-white border border-slate-200 p-1 text-sm">{[[1, 'اليوم'], [7, '7 أيام'], [30, '30 يومًا'], [90, '90 يومًا']].map(([n, l]) => <button key={n} onClick={() => setDays(n)} className={`px-3 py-1.5 rounded-lg font-medium ${days === n ? 'bg-ink text-white' : 'text-slate-600'}`}>{l}</button>)}</div>
      </div>
    </div>
    <div className="rounded-2xl bg-ink text-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3"><h3 className="font-extrabold flex items-center gap-2"><span className="relative flex w-2.5 h-2.5"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400" /></span>النشاط الآن</h3><span className="text-xs text-white/60">تظهر لك أنت فقط · أرقام اليوم بتوقيت الرياض</span></div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Now label="متصل الآن (آخر 5 دقائق)" value={a.online5} />
        <Now label="زاروا اليوم" value={a.today_visitors} sub={`${a.today_new || 0} منهم أول زيارة`} />
        <Now label="تسجيل دخول اليوم" value={a.logins} />
        <Now label="تسجيل خروج اليوم" value={a.logouts} />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 2xl:grid-cols-6 gap-2 mt-3">
        <Tiny label="صفحات تصفّحوها" value={a.pageviews} /><Tiny label="شاهدوا منتجًا" value={a.viewed} /><Tiny label="أضافوا للسلة" value={a.carted} />
        <Tiny label="بدأوا الدفع" value={a.checkout} /><Tiny label="طلبات اليوم" value={a.orders} /><Tiny label="حسابات جديدة" value={a.signups} />
      </div>
    </div>
    {todo.length > 0 && <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">{todo.map(([t, to]) => <button key={t} onClick={() => go(to)} className="text-right rounded-2xl border border-amber-200 bg-amber-50 text-amber-900 px-4 py-3 text-sm font-semibold hover:bg-amber-100">{t} ←</button>)}</div>}
    <H>ملخص الفترة المختارة</H>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      <KPI icon="money" tone="bg-emerald-50 text-emerald-600" label="المبيعات" value={money(k.revenue)} sub={`اليوم: ${money(k.today_rev)}`} cur={k.revenue} old={pv.revenue} />
      <KPI icon="orders" tone="bg-sky-50 text-sky-600" label="الطلبات" value={k.orders} sub={`اليوم: ${k.today_orders} · ${x.units || 0} قطعة مباعة`} cur={k.orders} old={pv.orders} />
      <KPI icon="trend" tone="bg-violet-50 text-violet-600" label="متوسط قيمة الطلب" value={money(k.aov)} sub={cmp} cur={k.aov} old={pv.aov} />
      <KPI icon="visitors" tone="bg-amber-50 text-amber-600" label="الزوار" value={f.visitors} sub={`معدل التحويل ${pct(f.purchased, f.visitors)}`} cur={f.visitors} old={pv.visitors} />
    </div>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      <Mini icon="customers" label="العملاء المسجّلون" value={x.customers || 0} sub={`+${x.new_customers || 0} جديد`} />
      <Mini icon="clock" label="طلبات لم يكتمل دفعها" value={x.awaiting || 0} sub={money(x.awaiting_sum)} />
      <Mini icon="tag" label="خصومات الكوبونات" value={money(x.discounts)} sub={`${x.with_coupon || 0} طلب`} />
      <Mini icon="x" label="ملغي / مسترجع" value={`${x.cancelled || 0} / ${x.returned || 0}`} />
    </div>
    <H>الاتجاه اليومي</H>
    <div className="grid lg:grid-cols-2 gap-4">
      <Card title="المبيعات"><Area data={d.series} k="revenue" label="المبيعات اليومية" fmt={money} color="#059669" /></Card>
      <Card title="الزوار"><Area data={d.series} k="visitors" label="الزوار يوميًا" color="#6366f1" /></Card>
    </div>
    <H>الطلبات والمخزون</H>
    <div className="grid lg:grid-cols-3 gap-4">
      <Card className="lg:col-span-2" title="آخر الطلبات" action={<button onClick={() => go('orders')} className="text-sm font-semibold text-slate-500 hover:text-ink">كل الطلبات ←</button>}>
        {!d.recent?.length ? <Empty>لا طلبات بعد. أول طلب يوصلك يظهر هنا.</Empty> : <Table head={['الطلب', 'العميل', 'المدينة', 'الدفع', 'الحالة', 'المبلغ', 'الوقت']}>{d.recent.map(o => <tr key={o.id} className="hover:bg-slate-50 cursor-pointer" onClick={() => go('orders')}>
          <Td className="font-bold" ><span dir="ltr">#{o.no}</span></Td><Td>{o.name}</Td><Td className="text-slate-500">{o.city}</Td><Td>{PM[o.pay_method] || o.pay_method} {o.pay_status === 'paid' && <span className="text-emerald-600 font-bold">✓</span>}</Td>
          <Td><Badge tone={ST[o.status]?.[1]}>{ST[o.status]?.[0] || o.status}</Badge></Td><Td className="font-bold whitespace-nowrap">{money(o.total)}</Td><Td className="text-slate-400 whitespace-nowrap">{ago(o.created_at)}</Td></tr>)}</Table>}
      </Card>
      <Card title="المخزون" action={<button onClick={() => go('products')} className="text-sm font-semibold text-slate-500 hover:text-ink">إدارة ←</button>}>
        {!d.stock?.length ? <Empty>لا منتجات بعد</Empty> : <div className="space-y-3">{d.stock.map(s => <div key={s.id}><div className="flex justify-between text-sm gap-2"><span className="truncate font-medium">{s.name}</span>{!s.active ? <Badge>مخفي</Badge> : !s.track_stock ? <Badge tone="blue">بدون تتبّع</Badge> : <Badge tone={s.stock <= 0 ? 'red' : s.stock <= 5 ? 'amber' : 'green'}>{s.stock <= 0 ? 'نفذ' : `${s.stock} قطعة`}</Badge>}</div>
          {s.track_stock && <div className="h-1.5 rounded-full bg-slate-100 mt-1.5 overflow-hidden"><div className={`h-full rounded-full ${s.stock <= 5 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(100, Math.max(3, s.stock * 2))}%` }} /></div>}</div>)}</div>}
      </Card>
    </div>
    <H>التحويل والصفحات</H>
    <div className="grid lg:grid-cols-3 gap-4">
    <Card className="lg:col-span-2" title="قمع التحويل — أين يخرج العملاء؟">
      <div className="grid sm:grid-cols-5 gap-3">{steps.map(([l, v], i) => <div key={l} className="rounded-xl bg-slate-50 p-3"><div className="text-xs text-slate-500">{l}</div><div className="text-xl font-extrabold mt-0.5">{v}</div>
        <div className="h-1.5 rounded-full bg-slate-200 mt-2 overflow-hidden"><div className="h-full rounded-full bg-brand" style={{ width: `${f.visitors ? Math.max(2, (v / f.visitors) * 100) : 0}%` }} /></div>
        <div className="text-[11px] text-slate-400 mt-1.5">{i === 0 ? 'نقطة البداية' : `${pct(v, steps[i - 1][1])} من السابقة`}</div></div>)}</div>
      <p className="text-xs text-slate-400 mt-3 leading-6">أكبر هبوط بين خطوتين هو أول ما تصلحه: هبوط عند «شاهدوا منتجًا» يعني الصور والأسعار، عند «أضافوا للسلة» يعني الوصف والثقة، وعند «بدأوا الدفع» يعني الشحن وطرق الدفع.</p>
    </Card>
    <Card title="أكثر الصفحات زيارة اليوم">{!d.pagesToday?.length ? <Empty>لا زيارات اليوم بعد</Empty> : <div className="space-y-2.5 text-sm">{d.pagesToday.map(pg => <div key={pg.path} className="flex justify-between gap-2"><span className="truncate" title={pg.path}>{pg.title || pg.path}</span><b className="shrink-0">{pg.c}</b></div>)}</div>}</Card>
    </div>
    <H>من أين يأتون وماذا يشترون</H>
    <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
      <Card title="مصادر الزيارات">{!d.sources.length ? <Empty>لا زيارات بعد</Empty> : <div className="space-y-2.5">{d.sources.map(s => <div key={s.src} className="flex justify-between text-sm gap-2"><span dir="auto" className="truncate">{s.src}</span><span className="whitespace-nowrap">{s.visitors} زائر · <b className="text-emerald-600">{s.buyers} مشترٍ</b></span></div>)}</div>}</Card>
      <Card title="الأكثر مبيعًا">{!d.top.length ? <Empty>لا مبيعات بعد</Empty> : <div className="space-y-2.5">{d.top.map((t, i) => <div key={t.name} className="flex justify-between text-sm gap-2"><span className="truncate"><span className="text-slate-400 font-bold ml-1.5">{i + 1}</span>{t.name}</span><span className="whitespace-nowrap">{t.qty} × · <b>{money(t.revenue)}</b></span></div>)}</div>}</Card>
      <Card title="طرق الدفع">{!d.pays.length ? <Empty>لا طلبات بعد</Empty> : <div className="space-y-3">{d.pays.map(v => <div key={v.pay_method}><div className="flex justify-between text-sm"><span className="font-medium">{PM[v.pay_method] || v.pay_method}</span><span>{v.c} طلب · <b>{money(v.r)}</b></span></div><div className="h-1.5 rounded-full bg-slate-100 mt-1.5 overflow-hidden"><div className="h-full rounded-full bg-sky-500" style={{ width: `${(v.c / payMax) * 100}%` }} /></div></div>)}</div>}</Card>
      <Card title="المدن والأجهزة">{!d.cities.length && !d.devices.length ? <Empty>لا بيانات بعد</Empty> : <div className="space-y-2.5 text-sm">{d.cities.map(c => <div key={c.city} className="flex justify-between gap-2"><span className="truncate">{c.city}</span><span className="whitespace-nowrap">{c.c} طلب · <b>{money(c.r)}</b></span></div>)}<div className={`flex flex-wrap gap-1.5 ${d.cities.length ? 'border-t border-slate-100 pt-2.5' : ''}`}>{d.devices.map(v => <Badge key={v.device}>{v.device}: {v.c}</Badge>)}</div></div>}</Card>
    </div>
  </div>;
}

// Torod: show each carrier's price for this order, then ship with the one the owner picks. Nothing is charged until the confirm button.
function Torod({ o, reload }) {
  const [rates, setRates] = useState(null); const [pick, setPick] = useState(null); const [busy, setBusy] = useState(''); const [err, setErr] = useState('');
  const run = (k, fn) => async () => { setBusy(k); setErr(''); try { await fn(); } catch (e) { setErr(e.message); } setBusy(''); };
  const link = u => typeof u === 'string' && u.startsWith('https://');
  if (o.tracking_no || o.label_url) return <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm flex flex-wrap items-center gap-2"><b>طرود</b>
    <span className="text-slate-500">{o.tracking_no ? 'تم إنشاء الشحنة.' : 'تم إرسال الطلب لطرود، ورقم الشحنة يصل تلقائيًا.'}</span>
    {link(o.label_url) && <a className="btn btn-ghost !py-1.5 text-sm" href={o.label_url} target="_blank" rel="noreferrer">طباعة البوليصة</a>}
    {link(o.track_url) && <a className="btn btn-ghost !py-1.5 text-sm" href={o.track_url} target="_blank" rel="noreferrer">صفحة التتبع</a>}</div>;
  if (['awaiting_payment', 'cancelled', 'returned'].includes(o.status)) return null;
  return <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm">
    <div className="flex flex-wrap items-center justify-between gap-2"><span><b>الشحن عبر طرود</b> <span className="text-slate-500">— اعرض الأسعار واختر شركة الشحن. لا يُخصم شيء قبل التأكيد.</span></span>
      <button type="button" className="btn btn-ghost !py-1.5 text-sm" disabled={!!busy} onClick={run('rates', async () => { setPick(null); setRates((await api(`ship/${o.id}/rates`, { method: 'POST', body: {} })).rates); })}>{busy === 'rates' ? 'جارٍ جلب الأسعار...' : rates ? 'تحديث الأسعار' : 'أسعار الشحن'}</button></div>
    {rates && !rates.length && <p className="mt-2 text-slate-500">لم ترجع طرود شركات شحن لهذا العنوان. تأكد من عنوان العميل ومن عنوان الاستلام في لوحة طرود.</p>}
    {rates && rates.length > 0 && <div className="mt-2 divide-y divide-slate-200">{rates.map(r => <label key={r.id + '-' + r.is_own} className="flex items-center justify-between gap-3 py-2 cursor-pointer">
      <span className="flex items-center gap-2"><input type="radio" name={'torod' + o.id} checked={pick === r} onChange={() => setPick(r)} /><span className="font-semibold">{r.name}</span>{r.days && <span className="text-slate-400">{r.days}</span>}</span><b className="whitespace-nowrap">{money(r.price)}</b></label>)}</div>}
    {pick && <button type="button" className="btn btn-brand mt-2 !py-2 text-sm" disabled={!!busy} onClick={run('go', async () => { await api(`ship/${o.id}/go`, { method: 'POST', body: { id: pick.id, is_own: pick.is_own, name: pick.name } }); reload(); })}>{busy === 'go' ? 'جارٍ إنشاء الشحنة...' : `تأكيد الشحن مع ${pick.name} — ${money(pick.price)} من محفظة طرود`}</button>}
    {err && <p className="mt-2 text-rose-600">{err}</p>}
  </div>;
}
function OrderModal({ o, onClose, reload }) {
  const [f, setF] = useState({ status: o.status, tracking_no: o.tracking_no || '', carrier: o.carrier || '', pay_status: o.pay_status });
  const msg = { processing: `مرحبًا ${o.name}، طلبك رقم ${o.no} قيد التجهيز الآن.`, shipped: `مرحبًا ${o.name}، تم شحن طلبك رقم ${o.no}${f.tracking_no ? ` — رقم الشحنة: ${f.tracking_no}${f.carrier ? ` (${f.carrier})` : ''}` : ''}.`, delivered: `مرحبًا ${o.name}، نتمنى أن طلبك رقم ${o.no} نال رضاك. يسعدنا تقييمك للمنتج.` }[f.status] || `مرحبًا ${o.name}، بخصوص طلبك رقم ${o.no}:`;
  return <Modal title={`طلب #${o.no}`} onClose={onClose} wide>
    <div className="grid sm:grid-cols-2 gap-5">
      <div className="space-y-1.5 text-sm"><div className="font-bold text-base">{o.name}</div><div dir="ltr" className="text-right">{o.phone}</div>{o.email && <div>{o.email}</div>}<div>{o.city}{o.district && ` - ${o.district}`}</div><div>{o.address}</div>{o.notes && <div className="rounded-lg bg-amber-50 p-2">ملاحظة: {o.notes}</div>}
        <div className="pt-1 text-slate-500">{dt(o.created_at)} · {PM[o.pay_method]} · {o.pay_status === 'paid' ? <b className="text-emerald-600">مدفوع</b> : 'غير مدفوع'}</div>
        {o.utm?.utm_source && <div className="text-slate-500">المصدر: {o.utm.utm_source}{o.utm.utm_campaign && ` / ${o.utm.utm_campaign}`}</div>}
        <div className="flex gap-2 pt-2"><a className="btn btn-ghost !py-2 text-sm" href={waLink(o.phone, msg)} target="_blank">واتساب للعميل</a><a className="btn btn-ghost !py-2 text-sm" href={`/order/${o.no}?t=${o.token}`} target="_blank">صفحة الطلب</a></div></div>
      <div><div className="divide-y divide-slate-100 text-sm">{o.items.map((l, i) => <div key={i} className="flex justify-between py-2 gap-2"><span>{l.name} × {l.qty}{Object.entries(l.opts || {}).map(([k, v]) => ` · ${k}: ${v}`)}</span><b className="whitespace-nowrap">{money(l.total)}</b></div>)}</div>
        <div className="border-t border-slate-100 pt-2 text-sm space-y-1"><div className="flex justify-between"><span>الشحن</span><span>{money(o.shipping)}</span></div>{Number(o.discount) > 0 && <div className="flex justify-between text-emerald-700"><span>خصم {o.coupon}</span><span>-{money(o.discount)}</span></div>}<div className="flex justify-between font-extrabold text-base"><span>الإجمالي</span><span>{money(o.total)}</span></div></div></div>
    </div>
    <div className="grid sm:grid-cols-4 gap-3 mt-5 pt-5 border-t border-slate-100">
      <Field label="حالة الطلب"><select className="input" value={f.status} onChange={e => setF({ ...f, status: e.target.value })}>{Object.entries(ST).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</select></Field>
      <Field label="حالة الدفع"><select className="input" value={f.pay_status} onChange={e => setF({ ...f, pay_status: e.target.value })}><option value="pending">غير مدفوع</option><option value="paid">مدفوع</option></select></Field>
      <Field label="شركة الشحن"><input className="input" value={f.carrier} onChange={e => setF({ ...f, carrier: e.target.value })} placeholder="سمسا، أرامكس..." /></Field>
      <Field label="رقم الشحنة"><input className="input" dir="ltr" value={f.tracking_no} onChange={e => setF({ ...f, tracking_no: e.target.value })} /></Field>
    </div>
    <Torod o={o} reload={reload} />
    <Save className="mt-4" onSave={async () => { await api('orders/' + o.id, { method: 'PATCH', body: f }); reload(); }} label="حفظ التغييرات" />
  </Modal>;
}
export function Orders() {
  const [status, setStatus] = useState(''); const [q, setQ] = useState(''); const [open, setOpen] = useState(null);
  const [rows, reload] = useLoad(`orders?status=${status}&q=${encodeURIComponent(q)}`, [], 30000);
  return <Card title="الطلبات" action={<a className="btn btn-ghost !py-2 text-sm" href="/api/admin/orders/export">تصدير Excel</a>}>
    <div className="flex flex-wrap gap-2 mb-3"><input className="input !py-2 !w-52" placeholder="رقم الطلب، الاسم، الجوال" value={q} onChange={e => setQ(e.target.value)} />
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">{[['', 'الكل'], ...Object.entries(ST).map(([k, v]) => [k, v[0]])].map(([k, l]) => <button key={k} onClick={() => setStatus(k)} className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm border ${status === k ? 'bg-ink text-white border-ink' : 'bg-white border-slate-200'}`}>{l}</button>)}</div></div>
    {!rows ? <Empty>جارٍ التحميل...</Empty> : !rows.length ? <Empty>لا توجد طلبات هنا بعد.</Empty> : <Table head={['الطلب', 'العميل', 'المدينة', 'الإجمالي', 'الدفع', 'الحالة', 'التاريخ']}>{rows.map(o => <tr key={o.id} className="cursor-pointer hover:bg-slate-50" onClick={() => setOpen(o)}>
      <Td><b dir="ltr">#{o.no}</b><div className="text-xs text-slate-400">{o.items.reduce((a, l) => a + l.qty, 0)} قطعة</div></Td><Td><div className="font-semibold">{o.name}</div><div className="text-xs text-slate-400" dir="ltr">{o.phone}</div></Td><Td>{o.city}</Td><Td><b>{money(o.total)}</b></Td>
      <Td>{PM[o.pay_method]} {o.pay_status === 'paid' && <Badge tone="green">مدفوع</Badge>}</Td><Td><Badge tone={ST[o.status][1]}>{ST[o.status][0]}</Badge></Td><Td className="text-slate-500 whitespace-nowrap">{dt(o.created_at)}</Td></tr>)}</Table>}
    {open && <OrderModal o={open} onClose={() => setOpen(null)} reload={() => { reload(); setOpen(null); }} />}
  </Card>;
}

function CustomerModal({ id, onClose, openVisitor, onDeleted }) {
  const [d] = useLoad('customers/' + id); const [notes, setNotes] = useState(null);
  if (!d) return <Modal title="العميل" onClose={onClose}><Empty>جارٍ التحميل...</Empty></Modal>;
  const c = d.customer;
  return <Modal title={c.name} onClose={onClose} wide>
    <div className="grid grid-cols-3 gap-3 text-center"><div className="card p-3"><div className="text-xs text-slate-500">الطلبات</div><b className="text-xl">{c.orders_count}</b></div><div className="card p-3"><div className="text-xs text-slate-500">إجمالي مشترياته</div><b className="text-xl">{money(c.total_spent)}</b></div><div className="card p-3"><div className="text-xs text-slate-500">عميل منذ</div><b>{String(c.first_seen).slice(0, 10)}</b></div></div>
    <div className="mt-4 text-sm space-y-1"><div dir="ltr" className="text-right">{c.phone}</div>{c.email && <div>{c.email}</div>}<div>{c.city} — {c.address}</div>{c.source && <div className="text-slate-500">أول مصدر: {c.source}</div>}<a className="btn btn-ghost !py-2 text-sm mt-2" href={waLink(c.phone, `مرحبًا ${c.name}،`)} target="_blank">مراسلة عبر واتساب</a></div>
    <h4 className="font-bold mt-5 mb-2">الطلبات</h4><div className="divide-y divide-slate-100 text-sm">{d.orders.map(o => <div key={o.id} className="flex justify-between py-2"><span>#{o.no} · {o.items.map(l => l.name).join('، ').slice(0, 50)}</span><span className="whitespace-nowrap"><Badge tone={ST[o.status][1]}>{ST[o.status][0]}</Badge> <b>{money(o.total)}</b></span></div>)}</div>
    {d.visits.length > 0 && <><h4 className="font-bold mt-5 mb-2">زياراته للمتجر</h4><div className="divide-y divide-slate-100 text-sm">{d.visits.map(v => <button key={v.id} className="w-full flex justify-between py-2 hover:text-brand" onClick={() => openVisitor(v.id)}><span>{dt(v.first_seen)} · {v.device} · {srcOf(v)}</span><span>{v.pages} صفحة ←</span></button>)}</div></>}
    <Field label="ملاحظاتك عن العميل" className="mt-5"><textarea className="input" rows={2} value={notes ?? c.notes ?? ''} onChange={e => setNotes(e.target.value)} /></Field>
    <Save className="mt-3" onSave={() => api('customers/' + id, { method: 'PATCH', body: { notes: notes ?? c.notes ?? '' } })} />
    <div className="mt-6 pt-4 border-t border-slate-100"><button type="button" className="text-sm font-semibold text-rose-600 underline" onClick={async () => { if (!confirm(`حذف حساب «${c.name}»${c.email ? ' (' + c.email + ')' : ''} نهائيًا؟ طلباته تبقى محفوظة، لكن الحساب ما يرجع.`)) return; try { await api('customers/' + id, { method: 'DELETE' }); onDeleted(); } catch (e) { alert(e.message || 'تعذّر الحذف'); } }}>حذف حساب العميل</button><p className="text-xs text-slate-400 mt-1">يحذف الحساب وبيانات الدخول فقط، وطلباته السابقة تبقى في قائمة الطلبات.</p></div>
  </Modal>;
}
export function Customers({ openVisitor }) {
  const [q, setQ] = useState(''); const [rows, reload] = useLoad(`customers?q=${encodeURIComponent(q)}`); const [open, setOpen] = useState(null);
  const seg = c => (c.orders_count >= 3 ? ['عميل وفي', 'violet'] : c.orders_count === 2 ? ['عائد', 'green'] : Date.now() - new Date(c.last_seen) > 60 * 864e5 ? ['خامل', 'slate'] : ['جديد', 'blue']);
  return <Card title={`قاعدة العملاء ${rows ? `(${rows.length})` : ''}`} action={<div className="flex gap-2"><input className="input !py-2 !w-44" placeholder="بحث بالاسم أو الجوال أو البريد" value={q} onChange={e => setQ(e.target.value)} /><a className="btn btn-ghost !py-2 text-sm" href="/api/admin/customers/export">تصدير Excel</a></div>}>
    {!rows ? <Empty>جارٍ التحميل...</Empty> : !rows.length ? <Empty>كل من يطلب من متجرك يُحفظ هنا تلقائيًا: اسمه، جواله، عنوانه، مشترياته، ومن أين جاء.</Empty> : <Table head={['العميل', 'الجوال', 'المدينة', 'الطلبات', 'المشتريات', 'الشريحة', 'آخر ظهور']}>{rows.map(c => <tr key={c.id} className="cursor-pointer hover:bg-slate-50" onClick={() => setOpen(c.id)}>
      <Td><b>{c.name}</b></Td><Td><span dir="ltr">{c.phone}</span></Td><Td>{c.city}</Td><Td>{c.orders_count}</Td><Td><b>{money(c.total_spent)}</b></Td><Td><Badge tone={seg(c)[1]}>{seg(c)[0]}</Badge></Td><Td className="text-slate-500">{ago(c.last_seen)}</Td></tr>)}</Table>}
    {open && <CustomerModal id={open} onClose={() => setOpen(null)} openVisitor={openVisitor} onDeleted={() => { setOpen(null); reload(); }} />}
  </Card>;
}

export function Journey({ id, onClose }) {
  const [d] = useLoad('visitors/' + id, [], 10000);
  if (!d) return <Modal title="رحلة الزائر" onClose={onClose}><Empty>جارٍ التحميل...</Empty></Modal>;
  const v = d.visitor, ev = [...d.events].reverse(), has = t => ev.some(e => e.type === t);
  const uniq = t => [...new Set(ev.filter(e => e.type === t).map(e => e.data?.name).filter(Boolean))];
  const secs = Math.max(0, Math.round((new Date(v.last_seen) - new Date(v.first_seen)) / 1000));
  const stages = [['دخل المتجر', true], ['شاهد منتجًا', has('product_view')], ['أضاف للسلة', has('add_to_cart')], ['بدأ الدفع', has('checkout_start')], ['اشترى', has('purchase')]];
  const reached = stages.filter(x => x[1]).length, lastPage = [...ev].reverse().find(e => e.path)?.path || v.current_path || v.landing || '/';
  const live = !v.left_at && Date.now() - new Date(v.last_seen) < 120000, buy = ev.find(e => e.type === 'purchase');
  const verdict = buy ? ['green', `اشترى — طلب #${buy.data?.no} بقيمة ${money(buy.data?.total)}`, 'عميل مكتمل. تابع شحن طلبه، وبعد التوصيل اطلب منه تقييمًا.']
    : has('checkout_start') ? ['red', 'وصل لصفحة الدفع وخرج بدون ما يدفع', 'أقرب زائر للشراء. الأسباب المعتادة: طريقة الدفع اللي يبيها مو موجودة، رسوم ظهرت فجأة، أو تعثّر الدفع. تواصل معه بسرعة إذا عنده رقم.']
    : has('add_to_cart') ? ['amber', 'أضاف للسلة وما بدأ الدفع', 'مهتم لكنه متردد. غالبًا يقارن الأسعار أو ما كان جاهز يسجّل حساب. كود خصم أو رسالة واتساب ترجّعه.']
    : has('product_view') ? ['blue', 'شاهد المنتج وخرج بدون إضافة للسلة', secs < 20 ? 'خرج بسرعة: السعر أو الصورة الأولى ما أقنعته، أو الإعلان جاب زائر غير مهتم.' : 'قرأ الصفحة وما اقتنع. راجع الوصف والمواصفات والتقييمات والضمان.']
    : ['slate', v.pages <= 1 ? 'دخل صفحة واحدة وخرج (ارتداد)' : 'تصفّح بدون ما يفتح منتجًا', 'ما وصل للمنتج. تأكد إن الواجهة توصّله للمنتج من أول شاشة، وإن مصدر الزيارة يجيب جمهور مهتم.'];
  const tone = { green: 'border-emerald-200 bg-emerald-50 text-emerald-900', red: 'border-rose-200 bg-rose-50 text-rose-900', amber: 'border-amber-200 bg-amber-50 text-amber-900', blue: 'border-sky-200 bg-sky-50 text-sky-900', slate: 'border-slate-200 bg-slate-50 text-slate-800' }[verdict[0]];
  const Stat = ({ l, c }) => <div className="rounded-xl bg-slate-50 px-3 py-2.5"><div className="text-[11px] text-slate-500">{l}</div><div className="font-bold text-sm mt-0.5 truncate">{c}</div></div>;
  const viewed = uniq('product_view'), carted = uniq('add_to_cart'), searches = [...new Set(ev.filter(e => e.type === 'search').map(e => e.data?.q).filter(Boolean))];
  return <Modal title={v.customer ? `رحلة ${v.customer}` : 'رحلة الزائر'} onClose={onClose} wide>
    <div className={`rounded-2xl border px-4 py-3.5 ${tone}`}><div className="flex items-center justify-between gap-2"><b className="text-base">{verdict[1]}</b>{live && <Badge tone="green">في المتجر الآن</Badge>}</div><p className="text-sm mt-1 leading-7 opacity-90">{verdict[2]}</p>
      {v.phone && !buy && <a href={waLink(v.phone)} target="_blank" className="inline-block mt-2 rounded-lg bg-emerald-600 text-white text-sm font-bold px-3 py-1.5">راسله واتساب</a>}</div>
    <div className="mt-4 flex items-center gap-1" dir="rtl">{stages.map(([l, ok], i) => <div key={l} className="flex-1 min-w-0"><div className={`h-2 rounded-full ${ok ? 'bg-emerald-500' : 'bg-slate-200'}`} /><div className={`text-[11px] mt-1.5 truncate ${ok ? 'font-bold text-slate-800' : 'text-slate-400'}`}>{ok ? '✓ ' : ''}{l}</div></div>)}</div>
    <div className="text-xs text-slate-500 mt-2">وصل للمرحلة {reached} من 5{reached < 5 && ` — توقّف قبل «${stages[reached][0]}»`}</div>
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
      <Stat l="مدة الزيارة" c={dur(secs)} /><Stat l="الصفحات" c={`${v.pages} صفحة`} /><Stat l="المصدر" c={srcOf(v)} /><Stat l="الجهاز" c={[v.device, v.os].filter(Boolean).join(' · ')} />
      <Stat l="وقت الدخول" c={dt(v.first_seen)} /><Stat l="آخر نشاط" c={ago(v.last_seen)} /><Stat l="الموقع" c={[v.city, v.country].filter(Boolean).join('، ') || '—'} /><Stat l="قيمة السلة" c={Number(v.cart_value) > 0 ? money(v.cart_value) : '—'} />
    </div>
    <div className="mt-3 text-sm text-slate-600 space-y-1 leading-7">
      <div>صفحة الدخول: <span dir="ltr" className="font-semibold">{decodeURI(v.landing || '/')}</span> ← صفحة الخروج: <span dir="ltr" className="font-semibold">{decodeURI(lastPage)}</span></div>
      {v.utm?.utm_campaign && <div>الحملة: <b>{v.utm.utm_campaign}</b></div>}
      {viewed.length > 0 && <div>شاهد: <b>{viewed.join('، ')}</b></div>}{carted.length > 0 && <div>أضاف للسلة: <b>{carted.join('، ')}</b></div>}{searches.length > 0 && <div>بحث عن: <b>{searches.join('، ')}</b></div>}
      {has('coupon') && <div>استخدم كود خصم: <b dir="ltr">{ev.filter(e => e.type === 'coupon').map(e => e.data?.code).filter(Boolean).join(', ')}</b></div>}{has('whatsapp') && <div>ضغط زر واتساب المتجر.</div>}
    </div>
    <h4 className="font-bold mt-6 mb-3">الرحلة خطوة بخطوة <span className="text-xs font-normal text-slate-400">(من الدخول إلى الخروج)</span></h4>
    {!ev.length ? <Empty>لا توجد خطوات مسجّلة لهذا الزائر.</Empty> : <ol className="relative border-r-2 border-slate-100 pr-5 space-y-4">{ev.map((e, i) => { const [label, icon] = EV[e.type] || [e.type, '•']; const gap = i ? Math.round((new Date(e.created_at) - new Date(ev[i - 1].created_at)) / 1000) : 0;
      return <li key={i} className="relative"><span className={`absolute -right-[31px] top-0 w-5 h-5 rounded-full bg-white border-2 grid place-items-center text-[10px] ${e.type === 'purchase' ? 'border-emerald-500' : 'border-slate-200'}`}>{icon}</span>
      <div className="text-sm"><span className="text-slate-400 text-xs ml-1.5">{i + 1}</span><b className={e.type === 'purchase' ? 'text-emerald-600' : e.type === 'leave' ? 'text-slate-400' : ''}>{label}</b> <span className="text-slate-600">{e.data?.name || e.data?.q || e.data?.code || (e.type === 'purchase' ? `طلب #${e.data?.no} بقيمة ${money(e.data?.total)}` : e.title?.split('|')[0])}</span></div>
      <div className="text-xs text-slate-400"><span dir="ltr">{decodeURI(e.path || '')}</span> · {dt(e.created_at)}{gap > 0 && <span className="text-slate-500"> · بعد {dur(gap)} من الخطوة السابقة</span>}</div></li>; })}</ol>}
  </Modal>;
}
export function Visitors({ openVisitor }) {
  const [f, setF] = useState(''); const [live] = useLoad('live', [], 8000); const [rows] = useLoad(`visitors?f=${f}`, [], 30000);
  return <div className="space-y-4">
    <Card title={<span className="flex items-center gap-2"><span className="relative flex w-2.5 h-2.5"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" /></span>في المتجر الآن ({live?.length ?? 0})</span>}>
      {!live ? <Empty>جارٍ التحميل...</Empty> : !live.length ? <Empty>لا يوجد زوار في هذه اللحظة. تتحدث القائمة تلقائيًا كل بضع ثوانٍ.</Empty> : <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{live.map(v => <button key={v.id} onClick={() => openVisitor(v.id)} className="text-right rounded-xl border border-slate-200 p-3 hover:border-brand transition">
        <div className="flex justify-between text-sm"><b>{v.customer || 'زائر'}</b><span className="text-xs text-slate-400">{v.device} · {v.city || v.country || ''}</span></div>
        <div className="text-sm text-brand mt-1 truncate" dir="ltr">{decodeURI(v.current_path || '/')}</div>
        <div className="flex justify-between text-xs text-slate-500 mt-1"><span>من: {srcOf(v)} · {v.pages} صفحة</span>{Number(v.cart_value) > 0 && <b className="text-amber-700">سلة {money(v.cart_value)}</b>}</div></button>)}</div>}
    </Card>
    <Card title="سجل الزوار" action={<div className="flex gap-1.5">{[['', 'الكل'], ['cart', 'لديهم سلة'], ['buyers', 'عملاء']].map(([k, l]) => <button key={k} onClick={() => setF(k)} className={`rounded-full px-3 py-1 text-sm border ${f === k ? 'bg-ink text-white border-ink' : 'border-slate-200'}`}>{l}</button>)}</div>}>
      {!rows ? <Empty>جارٍ التحميل...</Empty> : !rows.length ? <Empty>سيظهر هنا كل زائر: من أين جاء، ماذا شاهد، وأين خرج.</Empty> : <Table head={['الزائر', 'المصدر', 'الجهاز', 'الموقع', 'الصفحات', 'المدة', 'السلة', 'النتيجة', 'آخر نشاط']}>{rows.map(v => <tr key={v.id} className="cursor-pointer hover:bg-slate-50" onClick={() => openVisitor(v.id)}>
        <Td><b>{v.customer || 'زائر'}</b></Td><Td><span dir="auto">{srcOf(v)}</span></Td><Td>{v.device}</Td><Td>{v.city || v.country || '—'}</Td><Td>{v.pages}</Td><Td>{dur(v.secs)}</Td><Td>{Number(v.cart_value) > 0 ? money(v.cart_value) : '—'}</Td>
        <Td>{v.bought ? <Badge tone="green">اشترى</Badge> : Number(v.cart_value) > 0 ? <Badge tone="amber">ترك سلة</Badge> : v.pages <= 1 ? <Badge>خرج مباشرة</Badge> : <Badge tone="blue">تصفّح</Badge>}</Td><Td className="text-slate-500 whitespace-nowrap">{ago(v.last_seen)}</Td></tr>)}</Table>}
    </Card>
  </div>;
}
export function Carts({ openVisitor, storeName }) {
  const [rows] = useLoad('carts');
  const total = (rows || []).reduce((a, c) => a + Number(c.total), 0);
  return <Card title="السلات المتروكة">
    <p className="text-sm text-slate-500 mb-3 leading-7">عملاء أضافوا منتجات ثم غادروا دون شراء{rows?.length ? <> — قيمة قابلة للاسترجاع: <b className="text-ink">{money(total)}</b></> : ''}. من كتب رقم جواله في صفحة الدفع تستطيع مراسلته بضغطة واحدة؛ رسالة خلال ساعة مع كود خصم صغير تسترجع جزءًا جيدًا منهم.</p>
    {!rows ? <Empty>جارٍ التحميل...</Empty> : !rows.length ? <Empty>لا توجد سلات متروكة حاليًا.</Empty> : <Table head={['العميل', 'المنتجات', 'القيمة', 'وصل إلى', 'منذ', '']}>{rows.map(c => <tr key={c.visitor_id}>
      <Td><b>{c.name || 'زائر'}</b>{c.phone && <div className="text-xs" dir="ltr">{c.phone}</div>}</Td><Td className="max-w-xs">{c.items.map(l => `${l.name} ×${l.qty}`).join('، ')}</Td><Td><b>{money(c.total)}</b></Td>
      <Td>{c.reached_checkout ? <Badge tone="amber">صفحة الدفع</Badge> : <Badge>السلة</Badge>}</Td><Td className="text-slate-500 whitespace-nowrap">{ago(c.updated_at)}</Td>
      <Td className="whitespace-nowrap text-left">{c.phone && <a className="text-emerald-600 font-semibold px-2" target="_blank" href={waLink(c.phone, `مرحبًا ${c.name || ''} 👋\nلاحظنا أنك تركت منتجات في سلتك لدى ${storeName}: ${c.items.map(l => l.name).join('، ')}.\nطلبك محفوظ ويمكنك إكماله من هنا: ${location.origin}/checkout`)}>استرجاع بواتساب</a>}<button className="text-brand px-2" onClick={() => openVisitor(c.visitor_id)}>الرحلة</button></Td></tr>)}</Table>}
  </Card>;
}
