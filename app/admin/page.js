'use client';
import { useEffect, useState } from 'react';
import { api, Icon } from '@/components/admin/ui';
import { Overview, Orders, Customers, Visitors, Carts, Journey } from '@/components/admin/Sales';
import { Products, Categories, Coupons, Banners, Reviews } from '@/components/admin/Catalog';
import { Settings, Pages, Leads, LinkBuilder, Account } from '@/components/admin/Config';
import { useShop } from '@/components/Shop';

const NAV = [['', [['home', 'الرئيسية'], ['orders', 'الطلبات'], ['visitors', 'الزوار والمراقبة'], ['customers', 'العملاء']]],
  ['المتجر', [['products', 'المنتجات'], ['categories', 'الأقسام'], ['banners', 'البنرات والواجهة'], ['reviews', 'التقييمات'], ['pages', 'الصفحات والسياسات']]],
  ['التسويق', [['carts', 'السلات المتروكة'], ['coupons', 'الكوبونات'], ['links', 'روابط الحملات'], ['pixels', 'البكسلات'], ['popup', 'جمع الأرقام'], ['leads', 'المشتركون']]],
  ['الإعدادات', [['store', 'هوية المتجر'], ['shipping', 'الشحن والضريبة'], ['payment', 'طرق الدفع'], ['account', 'حسابي']]]];

function Forgot({ onDone, back }) {
  const [f, setF] = useState({ username: '', code: '', password: '' }); const [st, setSt] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const run = async e => { e.preventDefault(); setErr(''); setBusy(true);
    try { if (!st) setSt(await api('forgot', { method: 'POST', body: f })); else { await api('reset', { method: 'POST', body: f }); onDone(); return; } } catch (x) { setErr(x.message); } setBusy(false); };
  return <div className="min-h-screen grid place-items-center p-4 bg-slate-100"><form onSubmit={run} className="card w-full max-w-sm p-7 space-y-4">
    <div className="text-center"><img src="/logo.png" alt="" className="mx-auto h-12 object-contain" /><h1 className="mt-3 text-xl font-extrabold">استعادة حساب المدير</h1></div>
    <input className="input" dir="ltr" placeholder="اسم المستخدم" autoComplete="username" required minLength={3} readOnly={!!st?.sent} value={f.username} onChange={e => setF({ ...f, username: e.target.value })} />
    {st && <><p className="text-sm text-slate-600 leading-7">{st.sent ? <>أرسلنا رمزًا إلى بريدك <b dir="ltr">{st.to}</b>. اكتبه هنا مع كلمة المرور الجديدة.</> : st.envReady ? 'اكتب رمز الاستعادة اللي حطيته في Vercel (ADMIN_RESET_CODE) مع كلمة المرور الجديدة. اسم المستخدم المكتوب فوق يصير هو اسم حساب المدير.' : 'ما قدرنا نرسل رمزًا بالبريد لهذا الاسم. أضف المتغيّر ADMIN_RESET_CODE في إعدادات Vercel (رمز من اختيارك، 8 أحرف أو أكثر)، أعد النشر، ثم اكتبه هنا.'}</p>
      <input className="input" dir="ltr" placeholder="الرمز" required value={f.code} onChange={e => setF({ ...f, code: e.target.value })} />
      <input className="input" dir="ltr" type="password" placeholder="كلمة المرور الجديدة (10 أحرف+)" autoComplete="new-password" required minLength={10} value={f.password} onChange={e => setF({ ...f, password: e.target.value })} /></>}
    {err && <p role="alert" className="text-sm text-rose-600 text-center">{err}</p>}
    <button disabled={busy} className="btn btn-brand w-full">{busy ? '...' : st ? 'تغيير كلمة المرور والدخول' : 'متابعة'}</button>
    <button type="button" onClick={back} className="block mx-auto text-sm text-slate-500 underline">رجوع لتسجيل الدخول</button></form></div>;
}
function Auth({ setup, onDone }) {
  const [forgot, setForgot] = useState(false);
  const [f, setF] = useState({ username: '', password: '', store_name: '', email: '', code: '' }); const [otp, setOtp] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async e => { e.preventDefault(); setErr(''); setBusy(true); try { const r = await api(setup ? 'setup' : 'login', { method: 'POST', body: f }); if (r?.otp) { setOtp(r.to); setBusy(false); return; } onDone(); } catch (x) { setErr(x.message); setBusy(false); } };
  if (forgot) return <Forgot onDone={onDone} back={() => setForgot(false)} />;
  return <div className="min-h-screen grid place-items-center p-4 bg-slate-100"><form onSubmit={submit} className="card w-full max-w-sm p-7 space-y-4">
    <div className="text-center"><img src="/logo.png" alt="" className="mx-auto h-12 object-contain" /><h1 className="mt-3 text-xl font-extrabold">{setup ? 'إعداد لوحة التحكم' : 'دخول لوحة التحكم'}</h1>{setup && <p className="text-sm text-slate-500 mt-1">أنشئ حساب مدير المتجر — مرة واحدة فقط</p>}</div>
    {setup && <input className="input" placeholder="اسم المتجر" required value={f.store_name} onChange={e => setF({ ...f, store_name: e.target.value })} />}
    <input className="input" dir="ltr" placeholder="اسم المستخدم" autoComplete="username" required minLength={3} value={f.username} onChange={e => setF({ ...f, username: e.target.value })} />
    <input className="input" dir="ltr" type="password" placeholder={setup ? 'كلمة مرور قوية (10 أحرف+)' : 'كلمة المرور'} autoComplete={setup ? 'new-password' : 'current-password'} required minLength={setup ? 10 : 1} value={f.password} onChange={e => setF({ ...f, password: e.target.value })} />
    {err && <p role="alert" className="text-sm text-rose-600 text-center">{err}</p>}
    {setup && <input className="input" dir="ltr" type="email" placeholder="بريدك (لرمز الدخول)" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} />}
    {otp && <><p className="text-sm text-slate-600 text-center">أرسلنا رمز تحقق إلى <b dir="ltr">{otp}</b></p><input className="input text-center tracking-widest" dir="ltr" inputMode="numeric" autoFocus placeholder="رمز التحقق" required maxLength={6} value={f.code} onChange={e => setF({ ...f, code: e.target.value })} /></>}
    <button disabled={busy} className="btn btn-brand w-full">{busy ? '...' : setup ? 'إنشاء الحساب والدخول' : 'دخول'}</button>{!setup && <button type="button" onClick={() => setForgot(true)} className="block mx-auto text-sm text-slate-500 underline">نسيت كلمة المرور؟</button>}</form></div>;
}

export default function Admin() {
  const { settings } = useShop();
  const [state, setState] = useState(null); const [tab, setTab] = useState('home'); const [menu, setMenu] = useState(false); const [visitor, setVisitor] = useState(null);
  const check = () => api('state').then(setState).catch(() => setState({ error: true }));
  useEffect(() => { check(); const h = () => check(); addEventListener('adm-logout', h); const t = location.hash.slice(1); if (t) setTab(t); return () => removeEventListener('adm-logout', h); }, []);
  const go = t => { setTab(t); setMenu(false); history.replaceState(null, '', '#' + t); window.scrollTo(0, 0); };
  if (!state) return <div className="min-h-screen grid place-items-center text-slate-400">جارٍ التحميل...</div>;
  if (state.error) return <div className="min-h-screen grid place-items-center text-rose-600">تعذّر الاتصال بالخادم</div>;
  if (state.needsSetup || !state.admin) return <Auth setup={state.needsSetup} onDone={check} />;
  const title = NAV.flatMap(g => g[1]).find(x => x[0] === tab)?.[1];
  const V = { home: <Overview go={go} />, orders: <Orders />, visitors: <Visitors openVisitor={setVisitor} />, customers: <Customers openVisitor={setVisitor} />, products: <Products />, categories: <Categories />, banners: <Banners />, reviews: <Reviews />, pages: <Pages />,
    carts: <Carts openVisitor={setVisitor} storeName={settings.name} />, coupons: <Coupons />, links: <LinkBuilder />, leads: <Leads />, account: <Account /> }[tab] || <Settings key={tab} tab={tab} />;
  return <div className="min-h-screen bg-slate-100 lg:flex"><title>{`لوحة التحكم — ${settings.name}`}</title><meta name="robots" content="noindex" />
    <aside className={`fixed lg:sticky top-0 right-0 z-40 h-screen w-64 shrink-0 bg-ink text-slate-300 overflow-y-auto transition-transform ${menu ? '' : 'max-lg:translate-x-full'}`}>
      <div className="p-5 flex items-center gap-3 border-b border-white/10"><span className="grid place-items-center w-11 h-11 rounded-xl bg-white shrink-0 overflow-hidden"><img src={settings.logo || '/logo.png'} alt="" className="max-w-[36px] max-h-[36px] object-contain" /></span><div className="min-w-0"><div className="text-white font-extrabold text-lg leading-tight truncate">{settings.name}</div><div className="text-xs text-slate-400 mt-0.5">لوحة التحكم</div></div></div>
      <nav className="px-3 pt-4 pb-6">{NAV.map(([g, items]) => <div key={g} className="mb-3">{g && <div className="px-3 py-1.5 text-[11px] text-slate-500 font-semibold">{g}</div>}{items.map(([k, l]) => <button key={k} onClick={() => go(k)} className={`w-full flex items-center gap-3 text-right px-3 py-2.5 rounded-xl text-sm font-medium transition ${tab === k ? 'bg-white text-ink shadow' : 'hover:bg-white/5 hover:text-white'}`}><Icon n={k} />{l}</button>)}</div>)}
        <a href="/" target="_blank" className="block px-3 py-2.5 text-sm hover:text-white">عرض المتجر ↗</a><button className="w-full text-right px-3 py-2.5 text-sm text-rose-300" onClick={async () => { await api('logout', { method: 'POST' }); check(); }}>تسجيل الخروج</button></nav>
    </aside>
    {menu && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setMenu(false)} />}
    <div className="flex-1 min-w-0"><header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-slate-200 px-4 sm:px-6 h-14 flex items-center gap-3"><button className="lg:hidden text-2xl" onClick={() => setMenu(true)} aria-label="القائمة">☰</button><h1 className="font-extrabold text-lg">{title}</h1><div className="mr-auto flex items-center gap-2"><a href="/" target="_blank" className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold hover:border-ink">عرض المتجر ↗</a><span className="grid place-items-center w-9 h-9 rounded-full bg-ink text-white text-sm font-bold uppercase" title={state.admin.username}>{String(state.admin.username || 'م').slice(0, 1)}</span></div></header>
      <div className="p-4 sm:p-6 max-w-7xl overflow-x-clip">{V}</div></div>
    {visitor && <Journey id={visitor} onClose={() => setVisitor(null)} />}
  </div>;
}
