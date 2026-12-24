'use client';
import { useState } from 'react';
import { api, useLoad, money, dt, ago, dur, waLink, Modal, Field, Card, Empty, Badge, Table, Td, Bars, Save } from './ui';

export const ST = { awaiting_payment: ['بانتظار الدفع', 'slate'], new: ['جديد', 'blue'], processing: ['قيد التجهيز', 'amber'], shipped: ['تم الشحن', 'violet'], delivered: ['تم التوصيل', 'green'], cancelled: ['ملغي', 'red'], returned: ['مسترجع', 'red'] };
const PM = { moyasar: 'ميسر', tamara: 'تمارا', cod: 'عند الاستلام', bank: 'تحويل بنكي' };
const EV = { pageview: ['تصفّح', '👁'], product_view: ['شاهد منتجًا', '🛍'], add_to_cart: ['أضاف للسلة', '➕'], remove_from_cart: ['حذف من السلة', '➖'], checkout_start: ['بدأ إتمام الطلب', '💳'], purchase: ['اشترى', '✅'], search: ['بحث', '🔎'], coupon: ['استخدم كوبون', '🏷'], leave: ['غادر المتجر', '🚪'], whatsapp: ['ضغط واتساب', '💬'], lead: ['سجّل رقمه', '📱'] };
const srcOf = v => v.utm?.utm_source || (v.referrer ? v.referrer.replace(/^https?:\/\/(www\.)?/, '').split('/')[0] : 'مباشر');
const pct = (a, b) => (b ? ((a / b) * 100).toFixed(1) + '%' : '—');

export function Overview({ go }) {
  const [days, setDays] = useState(30);
  const [d] = useLoad(`overview?days=${days}`, [], 30000);
  if (!d) return <Empty>جارٍ تحميل الإحصائيات...</Empty>;
  const { kpi: k, funnel: f, pending: p } = d;
  const KPI = ({ label, value, sub }) => <div className="card p-4"><div className="text-xs text-slate-500">{label}</div><div className="text-2xl font-extrabold mt-1">{value}</div>{sub && <div className="text-xs text-slate-400 mt-1">{sub}</div>}</div>;
  const steps = [['زاروا المتجر', f.visitors], ['شاهدوا منتجًا', f.viewed], ['أضافوا للسلة', f.carted], ['بدأوا الدفع', f.checkout], ['اشتروا', f.purchased]];
  const todo = [p.products === 0 && ['أضف أول منتج لمتجرك', 'products'], p.fresh > 0 && [`${p.fresh} طلب جديد بانتظار التجهيز`, 'orders'], p.carts > 0 && [`${p.carts} سلة متروكة يمكن استرجاعها`, 'carts'], p.reviews > 0 && [`${p.reviews} تقييم بانتظار موافقتك`, 'reviews'], d.low.length > 0 && [`${d.low.length} منتج مخزونه منخفض`, 'products']].filter(Boolean);
  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <button onClick={() => go('visitors')} className="flex items-center gap-2 rounded-full bg-white border border-slate-200 px-4 py-2 text-sm font-semibold"><span className="relative flex w-2.5 h-2.5"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" /></span>{d.live} زائر في المتجر الآن</button>
      <div className="flex rounded-xl bg-white border border-slate-200 p-1 text-sm">{[[1, 'اليوم'], [7, '7 أيام'], [30, '30 يومًا'], [90, '90 يومًا']].map(([n, l]) => <button key={n} onClick={() => setDays(n)} className={`px-3 py-1.5 rounded-lg ${days === n ? 'bg-ink text-white' : ''}`}>{l}</button>)}</div>
    </div>
    {todo.length > 0 && <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">{todo.map(([t, to]) => <button key={t} onClick={() => go(to)} className="text-right rounded-2xl border border-amber-200 bg-amber-50 text-amber-900 px-4 py-3 text-sm font-semibold hover:bg-amber-100">{t} ←</button>)}</div>}
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <KPI label="المبيعات" value={money(k.revenue)} sub={`اليوم: ${money(k.today_rev)}`} /><KPI label="الطلبات" value={k.orders} sub={`اليوم: ${k.today_orders}`} />
      <KPI label="متوسط قيمة الطلب" value={money(k.aov)} /><KPI label="معدل التحويل" value={pct(f.purchased, f.visitors)} sub={`${f.visitors} زائر`} />
    </div>
    <div className="grid lg:grid-cols-2 gap-4">
      <Card title="المبيعات اليومية"><Bars data={d.series} k="revenue" label="المبيعات اليومية" fmt={money} /></Card>
      <Card title="الزوار يوميًا"><Bars data={d.series} k="visitors" label="الزوار يوميًا" color="#6366f1" /></Card>
    </div>
    <Card title="قمع التحويل — أين يخرج العملاء؟">
      <div className="space-y-2.5">{steps.map(([l, v], i) => <div key={l}><div className="flex justify-between text-sm mb-1"><span className="font-semibold">{l}</span><span>{v} {i > 0 && <span className="text-slate-400 text-xs">({pct(v, steps[i - 1][1])} من الخطوة السابقة)</span>}</span></div><div className="h-3 rounded-full bg-slate-100 overflow-hidden"><div className="h-full rounded-full bg-brand" style={{ width: `${f.visitors ? Math.max(1, (v / f.visitors) * 100) : 0}%`, opacity: 1 - i * 0.14 }} /></div></div>)}</div>
      <p className="text-xs text-slate-400 mt-3 leading-6">أكبر هبوط بين خطوتين هو أول ما تصلحه: هبوط عند «شاهدوا منتجًا» يعني الصور والأسعار، عند «أضافوا للسلة» يعني الوصف والثقة، وعند «بدأوا الدفع» يعني الشحن وطرق الدفع.</p>
    </Card>
    <div className="grid lg:grid-cols-3 gap-4">
      <Card title="مصادر الزيارات">{!d.sources.length ? <Empty>لا زيارات بعد</Empty> : <div className="space-y-2">{d.sources.map(s => <div key={s.src} className="flex justify-between text-sm"><span dir="auto" className="truncate">{s.src}</span><span className="whitespace-nowrap">{s.visitors} زائر · <b className="text-emerald-600">{s.buyers} مشترٍ</b></span></div>)}</div>}</Card>
      <Card title="الأكثر مبيعًا">{!d.top.length ? <Empty>لا مبيعات بعد</Empty> : <div className="space-y-2">{d.top.map(t => <div key={t.name} className="flex justify-between text-sm gap-2"><span className="truncate">{t.name}</span><span className="whitespace-nowrap">{t.qty} قطعة · <b>{money(t.revenue)}</b></span></div>)}</div>}</Card>
      <Card title="المدن والأجهزة والدفع"><div className="space-y-2 text-sm">{d.cities.map(c => <div key={c.city} className="flex justify-between"><span>{c.city}</span><span>{c.c} طلب</span></div>)}<div className="border-t border-slate-100 pt-2 flex flex-wrap gap-1.5">{d.devices.map(x => <Badge key={x.device}>{x.device}: {x.c}</Badge>)}{d.pays.map(x => <Badge key={x.pay_method} tone="blue">{PM[x.pay_method]}: {x.c}</Badge>)}</div></div></Card>
    </div>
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

function CustomerModal({ id, onClose, openVisitor }) {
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
  </Modal>;
}
export function Customers({ openVisitor }) {
  const [q, setQ] = useState(''); const [rows] = useLoad(`customers?q=${encodeURIComponent(q)}`); const [open, setOpen] = useState(null);
  const seg = c => (c.orders_count >= 3 ? ['عميل وفي', 'violet'] : c.orders_count === 2 ? ['عائد', 'green'] : Date.now() - new Date(c.last_seen) > 60 * 864e5 ? ['خامل', 'slate'] : ['جديد', 'blue']);
  return <Card title={`قاعدة العملاء ${rows ? `(${rows.length})` : ''}`} action={<div className="flex gap-2"><input className="input !py-2 !w-44" placeholder="بحث بالاسم أو الجوال" value={q} onChange={e => setQ(e.target.value)} /><a className="btn btn-ghost !py-2 text-sm" href="/api/admin/customers/export">تصدير Excel</a></div>}>
    {!rows ? <Empty>جارٍ التحميل...</Empty> : !rows.length ? <Empty>كل من يطلب من متجرك يُحفظ هنا تلقائيًا: اسمه، جواله، عنوانه، مشترياته، ومن أين جاء.</Empty> : <Table head={['العميل', 'الجوال', 'المدينة', 'الطلبات', 'المشتريات', 'الشريحة', 'آخر ظهور']}>{rows.map(c => <tr key={c.id} className="cursor-pointer hover:bg-slate-50" onClick={() => setOpen(c.id)}>
      <Td><b>{c.name}</b></Td><Td><span dir="ltr">{c.phone}</span></Td><Td>{c.city}</Td><Td>{c.orders_count}</Td><Td><b>{money(c.total_spent)}</b></Td><Td><Badge tone={seg(c)[1]}>{seg(c)[0]}</Badge></Td><Td className="text-slate-500">{ago(c.last_seen)}</Td></tr>)}</Table>}
    {open && <CustomerModal id={open} onClose={() => setOpen(null)} openVisitor={openVisitor} />}
  </Card>;
}

export function Journey({ id, onClose }) {
  const [d] = useLoad('visitors/' + id, [], 10000);
  if (!d) return <Modal title="رحلة الزائر" onClose={onClose}><Empty>جارٍ التحميل...</Empty></Modal>;
  const v = d.visitor;
  return <Modal title={v.customer ? `رحلة ${v.customer}` : 'رحلة الزائر'} onClose={onClose} wide>
    <div className="flex flex-wrap gap-2 text-sm"><Badge tone="blue">{v.device} · {v.os} · {v.browser}</Badge>{(v.city || v.country) && <Badge>{[v.city, v.country].filter(Boolean).join('، ')}</Badge>}<Badge tone="violet">المصدر: {srcOf(v)}</Badge>{v.utm?.utm_campaign && <Badge tone="violet">الحملة: {v.utm.utm_campaign}</Badge>}{Number(v.cart_value) > 0 && <Badge tone="amber">في سلته {money(v.cart_value)}</Badge>}{v.phone && <a href={waLink(v.phone)} target="_blank"><Badge tone="green">واتساب {v.phone}</Badge></a>}</div>
    <div className="mt-2 text-sm text-slate-500">دخل {dt(v.first_seen)} من صفحة <span dir="ltr">{decodeURI(v.landing || '/')}</span> · آخر نشاط {ago(v.last_seen)} · {v.pages} صفحة</div>
    <ol className="mt-5 relative border-r-2 border-slate-100 pr-5 space-y-4">{d.events.map((e, i) => { const [label, icon] = EV[e.type] || [e.type, '•']; return <li key={i} className="relative"><span className="absolute -right-[31px] top-0 w-5 h-5 rounded-full bg-white border-2 border-slate-200 grid place-items-center text-[10px]">{icon}</span>
      <div className="text-sm"><b className={e.type === 'purchase' ? 'text-emerald-600' : e.type === 'leave' ? 'text-slate-400' : ''}>{label}</b> <span className="text-slate-600">{e.data?.name || e.data?.q || e.data?.code || (e.type === 'purchase' ? `طلب #${e.data?.no} بقيمة ${money(e.data?.total)}` : e.title?.split('|')[0])}</span></div>
      <div className="text-xs text-slate-400"><span dir="ltr">{decodeURI(e.path || '')}</span> · {dt(e.created_at)}</div></li>; })}</ol>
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
