'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { money, useShop } from '@/components/Shop';

export default function Account() {
  const [me, setMe] = useState(undefined); const [orders, setOrders] = useState([]);
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', phone: '', password: '', email: '', code: '' }); const [verify, setVerify] = useState(null); const [reset, setReset] = useState(null);
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [showPw, setShowPw] = useState(false); const [fromBuy, setFromBuy] = useState(false);
  const { settings } = useShop();
  const wa = settings.whatsapp && `https://wa.me/${String(settings.whatsapp).replace(/\D/g, '').replace(/^0/, '966')}?text=${encodeURIComponent('السلام عليكم، نسيت كلمة المرور لحسابي')}`;
  const load = () => fetch('/api/account').then(r => r.json()).then(j => { setMe(j.customer); setOrders(j.orders || []); }).catch(() => setMe(null));
  useEffect(() => { load(); if (new URLSearchParams(location.search).get('next')) { setFromBuy(true); setMode('register'); } }, []);
  const next = () => { const n = new URLSearchParams(location.search).get('next'); return n && n.startsWith('/') && !n.startsWith('//') ? n : null; };
  const submit = async e => {
    e.preventDefault(); if (busy) return; setErr(''); setBusy(true);
    try {
      const r = await fetch('/api/account', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, action: verify ? 'verify' : reset ? (reset.to ? 'reset' : 'forgot') : mode }) });
      const j = await r.json();
      if (!r.ok) { setErr(j.error || 'حدث خطأ، حاول مرة أخرى'); setBusy(false); return; }
      if (j.verify) { setVerify(j.to); setBusy(false); return; }
      if (j.reset) { setReset({ to: j.to }); setF(v => ({ ...v, password: '', code: '' })); setBusy(false); return; }
      const n = next(); if (n) { location.href = n; return; }
      await load(); setBusy(false);
    } catch { setErr('تعذّر الاتصال، تحقق من الإنترنت وحاول مرة أخرى'); setBusy(false); }
  };
  const logout = async () => { await fetch('/api/account', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'logout' }) }); location.href = '/'; };
  const set = k => e => setF({ ...f, [k]: e.target.value });

  if (me === undefined) return <div className="container-x py-24 text-center text-slate-400">جارٍ التحميل...</div>;
  if (!me) return <div className="container-x py-10 sm:py-16 max-w-md"><title>حسابي</title>
    <div className="card p-6 sm:p-7">
      {fromBuy && <p className="mb-4 rounded-xl bg-amber-50 text-amber-900 text-sm font-semibold px-4 py-3 text-center">باقي خطوة لإكمال طلبك: أنشئ حسابك أو سجّل دخولك، وسلتك محفوظة.</p>}
      <h1 className="text-2xl font-extrabold text-center">{reset ? 'استعادة كلمة المرور' : mode === 'login' ? 'تسجيل الدخول' : 'إنشاء حساب'}</h1>
      <p className="text-slate-500 text-center mt-2 text-sm">{reset ? 'نرسل لك رمزًا على بريدك وتحط كلمة مرور جديدة' : mode === 'login' ? 'ادخل ببريدك الإلكتروني وكلمة المرور' : 'حساب واحد لطلباتك وتتبّعها'}</p>
      <div hidden={!!reset} className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 text-sm font-semibold">
        {[['login', 'تسجيل الدخول'], ['register', 'حساب جديد']].map(([k, t]) => <button key={k} type="button" onClick={() => { setMode(k); setErr(''); }} className={`rounded-lg py-2.5 transition ${mode === k ? 'bg-white shadow-sm' : 'text-slate-500'}`}>{t}</button>)}
      </div>
      {err && <div role="alert" className="mt-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 text-sm font-medium">{err}</div>}
      {reset ? <form onSubmit={submit} className="mt-5 space-y-4">
        {reset.to ? <>
          <p className="text-sm text-slate-600 text-center leading-7">إذا البريد مسجّل عندنا، وصلك رمز من 6 أرقام على <b dir="ltr">{reset.to}</b><br />اكتبه هنا مع كلمة المرور الجديدة. (شيّك على الرسائل غير المرغوبة لو ما لقيته)</p>
          <input className="input text-center text-xl tracking-widest" dir="ltr" inputMode="numeric" autoComplete="one-time-code" autoFocus required maxLength={6} placeholder="------" value={f.code} onChange={set('code')} aria-label="رمز الاستعادة" />
          <label className="block"><span className="text-sm font-semibold mb-1.5 block">كلمة المرور الجديدة</span><span className="relative block"><input className="input" required type={showPw ? 'text' : 'password'} dir="ltr" style={{ textAlign: 'right' }} minLength={8} maxLength={100} autoComplete="new-password" value={f.password} onChange={set('password')} /><button type="button" onClick={() => setShowPw(!showPw)} className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500">{showPw ? 'إخفاء' : 'إظهار'}</button></span><span className="text-xs text-slate-400 mt-1 block">8 أحرف على الأقل</span></label>
          <button disabled={busy} className="btn btn-brand w-full !py-3.5">{busy ? 'لحظة...' : 'تغيير كلمة المرور والدخول'}</button>
          <button type="button" className="block mx-auto text-sm text-slate-500 underline" onClick={() => { setReset({}); setErr(''); setF({ ...f, code: '', password: '' }); }}>تعديل البريد أو إعادة إرسال الرمز</button>
        </> : <>
          <label className="block"><span className="text-sm font-semibold mb-1.5 block">البريد الإلكتروني</span><input className="input" type="email" dir="ltr" style={{ textAlign: 'right' }} required maxLength={120} autoComplete="email" placeholder="name@example.com" value={f.email} onChange={set('email')} /><span className="text-xs text-slate-400 mt-1 block">اكتب البريد اللي سجّلت به حسابك</span></label>
          <button disabled={busy} className="btn btn-brand w-full !py-3.5">{busy ? 'لحظة...' : 'أرسل الرمز على بريدي'}</button>
        </>}
        <button type="button" className="block mx-auto text-sm text-slate-500 underline" onClick={() => { setReset(null); setErr(''); setF({ ...f, code: '', password: '' }); }}>رجوع لتسجيل الدخول</button>
      </form> : verify ? <form onSubmit={submit} className="mt-5 space-y-4">
        <p className="text-sm text-slate-600 text-center leading-7">أرسلنا رمز تحقق من 6 أرقام إلى <b dir="ltr">{verify}</b><br />اكتبه هنا لتفعيل حسابك. (شيّك على الرسائل غير المرغوبة لو ما لقيته)</p>
        <input className="input text-center text-xl tracking-widest" dir="ltr" inputMode="numeric" autoFocus required maxLength={6} placeholder="------" value={f.code} onChange={set('code')} aria-label="رمز التحقق" />
        <button disabled={busy} className="btn btn-brand w-full !py-3.5">{busy ? 'لحظة...' : 'تأكيد وتفعيل الحساب'}</button>
        <button type="button" className="block mx-auto text-sm text-slate-500 underline" onClick={() => { setVerify(null); setErr(''); setF({ ...f, code: '' }); }}>تعديل البريد أو إعادة الإرسال</button>
      </form> : <form onSubmit={submit} className="mt-5 space-y-4">
        {mode === 'register' && <label className="block"><span className="text-sm font-semibold mb-1.5 block">الاسم الكامل</span><input className="input" required minLength={3} maxLength={80} autoComplete="name" value={f.name} onChange={set('name')} /></label>}
        <label className="block"><span className="text-sm font-semibold mb-1.5 block">البريد الإلكتروني</span><input className="input" type="email" dir="ltr" style={{ textAlign: 'right' }} required maxLength={120} autoComplete="email" placeholder="name@example.com" value={f.email} onChange={set('email')} />{mode === 'register' && settings.mail && <span className="text-xs text-slate-400 mt-1 block">نرسل لك عليه رمز تحقق لتفعيل الحساب</span>}</label>
        {mode === 'register' && <label className="block"><span className="text-sm font-semibold mb-1.5 block">رقم الجوال <span className="font-normal text-slate-400">(للتوصيل والتواصل بخصوص طلبك)</span></span><input className="input" required inputMode="tel" dir="ltr" style={{ textAlign: 'right' }} placeholder="05XXXXXXXX" autoComplete="tel" value={f.phone} onChange={set('phone')} /></label>}
        <label className="block"><span className="text-sm font-semibold mb-1.5 block">كلمة المرور</span><span className="relative block"><input className="input" required type={showPw ? 'text' : 'password'} dir="ltr" style={{ textAlign: 'right' }} minLength={mode === 'register' ? 8 : 1} maxLength={100} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={f.password} onChange={set('password')} /><button type="button" onClick={() => setShowPw(!showPw)} className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500">{showPw ? 'إخفاء' : 'إظهار'}</button></span>{mode === 'register' && <span className="text-xs text-slate-400 mt-1 block">8 أحرف على الأقل</span>}</label>
        <button disabled={busy} className="btn btn-brand w-full !py-3.5">{busy ? 'لحظة...' : mode === 'login' ? 'دخول' : 'إنشاء الحساب'}</button>
        {mode === 'register' ? <p className="text-xs text-slate-500 text-center">بإنشاء الحساب توافق على <Link href="/page/terms" className="underline">الشروط والأحكام</Link> و<Link href="/page/privacy" className="underline">سياسة الخصوصية</Link>.</p>
          : settings.mail ? <p className="text-sm text-center text-slate-500">نسيت كلمة المرور؟ <button type="button" onClick={() => { setReset({}); setErr(''); setF({ ...f, password: '', code: '' }); }} className="underline font-semibold text-slate-700">نرسل لك رمزًا على بريدك</button> وتغيّرها بنفسك.</p>
          : wa && <p className="text-sm text-center text-slate-500">نسيت كلمة المرور؟ <a href={wa} target="_blank" rel="noopener" className="underline font-semibold text-slate-700">راسلنا على واتساب</a> ونرجّعها لك.</p>}
      </form>}
    </div>
  </div>;

  return <div className="container-x py-8 sm:py-12 max-w-3xl"><title>حسابي</title>
    <div className="card p-5 sm:p-6 flex items-center gap-4">
      <span className="w-14 h-14 rounded-full bg-brand text-white grid place-items-center text-2xl font-extrabold shrink-0">{[...me.name][0]}</span>
      <div className="flex-1 min-w-0"><h1 className="text-xl font-extrabold truncate">{me.name}</h1><div className="text-slate-500 text-sm" dir="ltr" style={{ textAlign: 'right' }}>{me.phone}</div></div>
      <button onClick={logout} className="btn !py-2 !px-4 text-sm border border-slate-200">تسجيل الخروج</button>
    </div>
    <h2 className="font-bold text-lg mt-8 mb-3">طلباتي</h2>
    {!orders.length ? <div className="card p-10 text-center"><p className="font-semibold">لا توجد طلبات بعد</p><p className="text-sm text-slate-500 mt-1">طلباتك وحالتها تظهر هنا.</p><Link href="/products" className="btn btn-brand mt-5">تصفّح المنتجات</Link></div>
      : <div className="space-y-3">{orders.map(o => <Link key={o.no} href={`/order/${o.no}?t=${o.token}`} className="card p-4 sm:p-5 flex items-center gap-4 hover:border-slate-300 transition">
        <div className="flex-1 min-w-0"><div className="font-bold">طلب #{o.no}</div><div className="text-sm text-slate-500 mt-0.5">{new Date(o.created_at).toLocaleDateString('ar-SA-u-ca-gregory', { year: 'numeric', month: 'long', day: 'numeric' })} · {o.n} منتج</div></div>
        <div className="text-left"><div className="font-extrabold">{money(o.total)}</div><div className="text-xs mt-1 inline-block rounded-full bg-slate-100 px-2.5 py-1 font-semibold">{o.status_label}</div></div>
      </Link>)}</div>}
  </div>;
}
