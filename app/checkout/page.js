'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useShop, money, CartLine, CouponBox, FreeShipBar } from '@/components/Shop';
import { Shield, Card, Truck } from '@/components/icons';

const CITIES = ['الرياض', 'جدة', 'مكة المكرمة', 'المدينة المنورة', 'الدمام', 'الخبر', 'الظهران', 'الأحساء', 'الطائف', 'بريدة', 'عنيزة', 'تبوك', 'حائل', 'أبها', 'خميس مشيط', 'جازان', 'نجران', 'الباحة', 'الجبيل', 'القطيف', 'ينبع', 'حفر الباطن', 'الخرج', 'عرعر', 'سكاكا', 'القريات', 'الرس', 'بيشة', 'الدوادمي', 'المجمعة', 'الزلفي', 'رابغ', 'القنفذة', 'محايل عسير', 'صبيا', 'شرورة', 'وادي الدواسر', 'مدينة أخرى'];
const METHODS = { paylink: ['مدى / Apple Pay / بطاقة ائتمانية', 'دفع فوري آمن عبر بيلينك'], moyasar: ['مدى / Apple Pay / بطاقة ائتمانية', 'دفع فوري آمن عبر ميسر'], tamara: ['قسّطها مع تمارا', 'على 4 دفعات بدون فوائد'], tabby: ['قسّطها مع تابي', 'على 4 دفعات بدون فوائد'], cod: ['الدفع عند الاستلام', 'ادفع نقدًا عند وصول طلبك'], bank: ['تحويل بنكي', 'حوّل المبلغ وأرسل الإيصال'] };

export default function Checkout() {
  const { cart, items, coupon, loaded, track, reprice, clear, settings: s, vid, utm } = useShop();
  const methods = Object.keys(METHODS).filter(k => s.pay[k]);
  const [f, setF] = useState({ name: '', phone: '', email: '', city: '', district: '', address: '', notes: '' });
  const [pay, setPay] = useState(methods[0] || '');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const started = useRef(false);
  const [me, setMe] = useState(undefined);
  useEffect(() => { fetch('/api/account').then(r => r.json()).then(j => { if (!j.customer) { location.replace('/account?next=/checkout'); return; } setMe(j.customer); setF(x => ({ ...x, name: x.name || j.customer.name || '', city: x.city || j.customer.city || '', address: x.address || j.customer.address || '', email: x.email || j.customer.email || '', phone: j.customer.phone })); }).catch(() => setMe(null)); }, []);
  useEffect(() => { try { const d = JSON.parse(localStorage.getItem('addr')); if (d) setF(x => ({ ...x, ...d, notes: '' })); } catch {} }, []);
  useEffect(() => { if (cart?.lines?.length && !started.current) { started.current = true; track('checkout_start', { value: cart.total, ids: cart.lines.map(l => l.id) }); } }, [cart, track]);
  // Re-price with the chosen payment method (COD fee) and save contact info so an abandoned checkout can be followed up.
  useEffect(() => { if (!loaded || !items.length) return; const t = setTimeout(() => reprice(items, coupon, { pay, checkout: true, name: f.name, phone: f.phone }), 500); return () => clearTimeout(t); }, [pay, f.name, f.phone, items, coupon, loaded, reprice]);
  const set = k => e => setF({ ...f, [k]: e.target.value });

  if (loaded && !items.length) return <div className="container-x py-20 text-center"><h1 className="text-2xl font-extrabold">سلتك فارغة</h1><p className="text-slate-500 mt-2">أضف منتجات إلى السلة لإتمام الطلب.</p><Link href="/products" className="btn btn-brand mt-6">تصفّح المنتجات</Link></div>;

  if (me === undefined) return <div className="container-x py-24 text-center text-slate-400">جارٍ التحميل...</div>;

  const submit = async e => {
    e.preventDefault(); if (busy) return; setErr(''); setBusy(true);
    try {
      localStorage.setItem('addr', JSON.stringify(f));
      const r = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, pay, items, coupon, total: cart?.total, vid: vid(), utm: utm() }) });
      const j = await r.json();
      if (j.login) { location.href = '/account?next=/checkout'; return; }
      if (!r.ok) { setErr(j.error || 'حدث خطأ، حاول مرة أخرى'); setBusy(false); if (j.cart) reprice(items, coupon, { pay }); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      if (j.redirect.startsWith('/')) clear(); else sessionStorage.setItem('paying', '1');
      location.href = j.redirect;
    } catch { setErr('تعذّر الاتصال، تحقق من الإنترنت وحاول مرة أخرى'); setBusy(false); }
  };
  const L = ({ label, children, opt }) => <label className="block"><span className="text-sm font-semibold mb-1.5 block">{label}{opt && <span className="text-slate-400 font-normal"> (اختياري)</span>}</span>{children}</label>;

  return <div className="container-x py-6 sm:py-10"><title>إتمام الطلب</title>
    <h1 className="text-2xl sm:text-3xl font-extrabold">إتمام الطلب</h1>
    <div className="flex items-center gap-2 text-sm text-slate-500 mt-1"><Shield className="w-4 h-4 text-emerald-600" />بياناتك محمية ومشفّرة</div>
    {err && <div role="alert" className="mt-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 font-medium">{err}</div>}
    <form onSubmit={submit} className="mt-6 grid lg:grid-cols-[1fr_400px] gap-6 items-start">
      <div className="space-y-5">
        <section className="card p-5 sm:p-6"><h2 className="font-bold text-lg mb-4">1. بيانات الاستلام</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {L({ label: 'الاسم الكامل', children: <input className="input" required minLength={3} maxLength={80} autoComplete="name" value={f.name} onChange={set('name')} /> })}
            {L({ label: 'رقم الجوال', children: <input dir="ltr" style={{ textAlign: 'right' }} readOnly aria-readonly="true" value={f.phone} className="input bg-slate-50 text-slate-500" /> })}
            {L({ label: 'المدينة', children: <select className="input" required value={f.city} onChange={set('city')}><option value="">اختر المدينة</option>{CITIES.map(c => <option key={c}>{c}</option>)}</select> })}
            {L({ label: 'الحي', opt: true, children: <input className="input" maxLength={80} value={f.district} onChange={set('district')} /> })}
            <div className="sm:col-span-2">{L({ label: 'العنوان بالتفصيل', children: <input className="input" required minLength={5} maxLength={300} placeholder="الشارع، رقم المبنى، أقرب معلم أو العنوان الوطني المختصر" autoComplete="street-address" value={f.address} onChange={set('address')} /> })}</div>
            {L({ label: 'البريد الإلكتروني', opt: true, children: <input className="input" type="email" dir="ltr" style={{ textAlign: 'right' }} autoComplete="email" value={f.email} onChange={set('email')} /> })}
            {L({ label: 'ملاحظات الطلب', opt: true, children: <input className="input" maxLength={500} value={f.notes} onChange={set('notes')} /> })}
          </div>
        </section>
        <section className="card p-5 sm:p-6"><h2 className="font-bold text-lg mb-4">2. طريقة الدفع</h2>
          {!methods.length ? <p className="text-rose-600">لا توجد طريقة دفع مفعّلة حاليًا.</p> : <div className="space-y-2.5">{methods.map(k => <label key={k} className={`flex items-center gap-3 rounded-xl border p-4 cursor-pointer transition ${pay === k ? 'border-brand bg-brand-soft ring-2 ring-brand/15' : 'border-slate-200 hover:border-slate-300'}`}>
            <input type="radio" name="pay" className="w-4 h-4 accent-[var(--brand)]" checked={pay === k} onChange={() => setPay(k)} />
            <div className="flex-1"><div className="font-semibold">{METHODS[k][0]}</div><div className="text-sm text-slate-500">{(k === 'tamara' || k === 'tabby') && cart ? `4 دفعات بقيمة ${money(cart.total / 4)} بدون فوائد` : k === 'cod' && Number(s.cod_fee) > 0 ? `رسوم إضافية ${money(s.cod_fee)}` : METHODS[k][1]}</div></div>
            <Card className="w-6 h-6 text-slate-400" /></label>)}</div>}
          {pay === 'bank' && <div className="mt-3 rounded-xl bg-slate-50 p-4 text-sm prose-ar">{s.bank_details}</div>}
        </section>
      </div>
      <aside className="card p-5 sm:p-6 lg:sticky lg:top-24">
        <h2 className="font-bold text-lg">ملخص الطلب</h2>
        {!cart ? <div className="py-10 text-center text-slate-400">جارٍ التحميل...</div> : <>
          {cart.issues?.map((m, i) => <p key={i} className="mt-3 rounded-lg bg-amber-50 text-amber-800 text-sm px-3 py-2">{m}</p>)}
          <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">{cart.lines.map(l => <CartLine key={l.id + JSON.stringify(l.opts)} l={l} />)}</div>
          <div className="space-y-3 pt-3 border-t border-slate-100"><FreeShipBar cart={cart} /><CouponBox />
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600"><span>المجموع</span><span>{money(cart.subtotal)}</span></div>
              {cart.discount > 0 && <div className="flex justify-between text-emerald-700"><span>الخصم</span><span>- {money(cart.discount)}</span></div>}
              <div className="flex justify-between text-slate-600"><span className="flex items-center gap-1"><Truck className="w-4 h-4" />الشحن</span><span>{cart.shipping ? money(cart.shipping) : 'مجاني'}</span></div>
              {cart.codFee > 0 && <div className="flex justify-between text-slate-600"><span>رسوم الدفع عند الاستلام</span><span>{money(cart.codFee)}</span></div>}
              <div className="flex justify-between font-extrabold text-lg pt-2 border-t border-slate-100"><span>الإجمالي</span><span>{money(cart.total)}</span></div>
              <p className="text-xs text-slate-400">شامل ضريبة القيمة المضافة ({money(cart.vat)})</p>
            </div>
            <button disabled={busy || !methods.length || !cart.lines.length} className="btn btn-brand w-full !py-4 text-base">{busy ? 'جارٍ تأكيد الطلب...' : pay === 'cod' || pay === 'bank' ? `تأكيد الطلب · ${money(cart.total)}` : `ادفع الآن · ${money(cart.total)}`}</button>
            <p className="text-xs text-center text-slate-400">بإتمام الطلب أنت توافق على <Link href="/page/terms" className="underline">الشروط والأحكام</Link> و<Link href="/page/returns" className="underline">سياسة الاسترجاع</Link></p>
          </div></>}
      </aside>
    </form>
  </div>;
}
