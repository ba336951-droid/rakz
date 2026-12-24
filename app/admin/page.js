'use client';
import { useEffect, useState } from 'react';
import { api } from '@/components/admin/ui';
import { Overview, Orders, Customers, Visitors, Carts, Journey } from '@/components/admin/Sales';
import { Products, Categories, Coupons, Banners, Reviews } from '@/components/admin/Catalog';
import { Settings, Pages, Leads, LinkBuilder, Account } from '@/components/admin/Config';
import { useShop } from '@/components/Shop';

const NAV = [['', [['home', 'الرئيسية'], ['orders', 'الطلبات'], ['visitors', 'الزوار والمراقبة'], ['customers', 'العملاء']]],
  ['المتجر', [['products', 'المنتجات'], ['categories', 'الأقسام'], ['banners', 'البنرات والواجهة'], ['reviews', 'التقييمات'], ['pages', 'الصفحات والسياسات']]],
  ['التسويق', [['carts', 'السلات المتروكة'], ['coupons', 'الكوبونات'], ['links', 'روابط الحملات'], ['pixels', 'البكسلات'], ['popup', 'جمع الأرقام'], ['leads', 'المشتركون']]],
  ['الإعدادات', [['store', 'هوية المتجر'], ['shipping', 'الشحن والضريبة'], ['payment', 'طرق الدفع'], ['account', 'حسابي']]]];

function Auth({ setup, onDone }) {
  const [f, setF] = useState({ username: '', password: '', store_name: '', email: '', code: '' }); const [otp, setOtp] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async e => { e.preventDefault(); setErr(''); setBusy(true); try { const r = await api(setup ? 'setup' : 'login', { method: 'POST', body: f }); if (r?.otp) { setOtp(r.to); setBusy(false); return; } onDone(); } catch (x) { setErr(x.message); setBusy(false); } };
  return <div className="min-h-screen grid place-items-center p-4 bg-slate-100"><form onSubmit={submit} className="card w-full max-w-sm p-7 space-y-4">
    <div className="text-center"><div className="mx-auto w-14 h-14 rounded-2xl bg-brand text-white grid place-items-center text-2xl font-extrabold">م</div><h1 className="mt-3 text-xl font-extrabold">{setup ? 'إعداد لوحة التحكم' : 'دخول لوحة التحكم'}</h1>{setup && <p className="text-sm text-slate-500 mt-1">أنشئ حساب مدير المتجر — مرة واحدة فقط</p>}</div>
    {setup && <input className="input" placeholder="اسم المتجر" required value={f.store_name} onChange={e => setF({ ...f, store_name: e.target.value })} />}
    <input className="input" dir="ltr" placeholder="اسم المستخدم" autoComplete="username" required minLength={3} value={f.username} onChange={e => setF({ ...f, username: e.target.value })} />
    <input className="input" dir="ltr" type="password" placeholder={setup ? 'كلمة مرور قوية (10 أحرف+)' : 'كلمة المرور'} autoComplete={setup ? 'new-password' : 'current-password'} required minLength={setup ? 10 : 1} value={f.password} onChange={e => setF({ ...f, password: e.target.value })} />
    {err && <p role="alert" className="text-sm text-rose-600 text-center">{err}</p>}
    {setup && <input className="input" dir="ltr" type="email" placeholder="بريدك (لرمز الدخول)" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} />}
    {otp && <><p className="text-sm text-slate-600 text-center">أرسلنا رمز تحقق إلى <b dir="ltr">{otp}</b></p><input className="input text-center tracking-widest" dir="ltr" inputMode="numeric" autoFocus placeholder="رمز التحقق" required maxLength={6} value={f.code} onChange={e => setF({ ...f, code: e.target.value })} /></>}
    <button disabled={busy} className="btn btn-brand w-full">{busy ? '...' : setup ? 'إنشاء الحساب والدخول' : 'دخول'}</button></form></div>;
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
      <div className="p-5 text-white font-extrabold text-lg">{settings.name}<div className="text-xs font-normal text-slate-400 mt-0.5">لوحة التحكم</div></div>
      <nav className="px-3 pb-6">{NAV.map(([g, items]) => <div key={g} className="mb-3">{g && <div className="px-3 py-1.5 text-[11px] text-slate-500 font-semibold">{g}</div>}{items.map(([k, l]) => <button key={k} onClick={() => go(k)} className={`w-full text-right px-3 py-2.5 rounded-xl text-sm font-medium transition ${tab === k ? 'bg-white/10 text-white' : 'hover:bg-white/5'}`}>{l}</button>)}</div>)}
        <a href="/" target="_blank" className="block px-3 py-2.5 text-sm hover:text-white">عرض المتجر ↗</a><button className="w-full text-right px-3 py-2.5 text-sm text-rose-300" onClick={async () => { await api('logout', { method: 'POST' }); check(); }}>تسجيل الخروج</button></nav>
    </aside>
    {menu && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setMenu(false)} />}
    <div className="flex-1 min-w-0"><header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-slate-200 px-4 sm:px-6 h-14 flex items-center gap-3"><button className="lg:hidden text-2xl" onClick={() => setMenu(true)} aria-label="القائمة">☰</button><h1 className="font-extrabold text-lg">{title}</h1></header>
      <div className="p-4 sm:p-6 max-w-7xl">{V}</div></div>
    {visitor && <Journey id={visitor} onClose={() => setVisitor(null)} />}
  </div>;
}
