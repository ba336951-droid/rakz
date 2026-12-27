'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useShop, CartButton } from './Shop';
import { Search, Menu, X, Pin, User } from './icons';

export function Logo({ s, className = '' }) {
  const own = s.logo === '/logo.png';
  return <Link href="/" className={`flex items-center gap-3 font-extrabold tracking-tight ${className}`} aria-label={s.name}>
    {own ? <><img src="/logo.png" alt="" width="1626" height="446" className="h-7 sm:h-8 w-auto" />
      <span className="h-8 w-px bg-slate-200" aria-hidden="true" />
      <span className="leading-none"><span className="block text-[15px] sm:text-base">{s.name}</span><span className="block mt-1 text-[10px] font-bold tracking-[0.35em] text-amber-600" dir="ltr">ONE</span></span></>
      : s.logo ? <img src={s.logo} alt={s.name} className="h-11 sm:h-12 w-auto max-w-44 object-contain" />
      : <><span className="w-9 h-9 rounded-xl bg-brand text-white grid place-items-center text-lg">{[...s.name][0]}</span><span className="text-xl">{s.name}</span></>}
  </Link>;
}
// شريط الإعلان المتحرك: النص يتكرر في نصفين متطابقين حتى تكون الحركة متصلة بلا قفزة.
function Announcement({ text }) {
  const t = String(text || '').trim();
  if (!t) return null;
  const n = Math.min(40, Math.max(4, Math.ceil(520 / (t.length + 8))));
  const seconds = Math.round(n * (t.length * 7.5 + 60) / 55);
  const half = hidden => <div className="flex shrink-0" aria-hidden={hidden || undefined}>
    {Array.from({ length: n }, (_, i) => <span key={i} dir="rtl" aria-hidden={!hidden && i > 0 ? true : undefined} className="flex items-center whitespace-nowrap">
      <span className="px-5">{t}</span><span className="text-accent text-[10px]" aria-hidden="true">◆</span>
    </span>)}
  </div>;
  return <div className="ann bg-brand text-white text-sm font-medium py-2" dir="ltr" role="note">
    <div className="ann-track" style={{ animationDuration: `${seconds}s` }}>{half(false)}{half(true)}</div>
  </div>;
}
// شريط الخصم المتحرك أعلى المتجر: الضغط عليه يفعّل الكود في السلة.
function PromoStrip({ promo }) {
  const { coupon, cart, setCoupon } = useShop();
  const on = coupon === promo.code && !cart?.couponError;
  const pct = Number(promo.value);
  const n = 8;
  const half = hidden => <span className="flex shrink-0" aria-hidden={hidden || undefined}>
    {Array.from({ length: n }, (_, i) => <span key={i} dir="rtl" aria-hidden={!hidden && i > 0 ? true : undefined} className="flex items-center gap-2.5 whitespace-nowrap px-5">
      <span className="font-extrabold">خصم {pct}% على طلبك</span>
      <span>استخدم الكود</span>
      <span dir="ltr" className="rounded-lg border-2 border-dashed border-ink bg-white px-2.5 py-0.5 font-extrabold tracking-widest">{promo.code}</span>
      <span>في السلة قبل الدفع</span>
      <span className="rounded-lg bg-ink text-white px-2.5 py-1 text-xs font-bold">{on ? '✓ الخصم مفعّل في سلتك' : 'اضغط لتفعيل الخصم'}</span>
    </span>)}
  </span>;
  return <button type="button" onClick={() => { if (!on) setCoupon(promo.code); }} className="ann block w-full bg-amber-400 text-ink text-sm font-semibold py-2 cursor-pointer" dir="ltr">
    <span className="ann-track" style={{ animationDuration: '70s' }}>{half(false)}{half(true)}</span>
  </button>;
}
export function Header({ categories, promo }) {
  const { settings: s, track } = useShop();
  const pathname = usePathname(); const router = useRouter();
  const [menu, setMenu] = useState(false); const [q, setQ] = useState('');
  if (pathname.startsWith('/admin')) return null;
  const go = e => { e.preventDefault(); if (!q.trim()) return; track('search', { q: q.trim() }); setMenu(false); router.push(`/products?q=${encodeURIComponent(q.trim())}`); };
  const SearchBox = ({ cls }) => <form onSubmit={go} role="search" className={`relative ${cls}`}><input value={q} onChange={e => setQ(e.target.value)} placeholder="ابحث عن منتج..." aria-label="بحث" className="input !rounded-full !py-2.5 !pr-11 !bg-slate-50" /><Search className="w-5 h-5 absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" /></form>;
  return <>
    {promo ? <PromoStrip promo={promo} /> : <Announcement text={s.announcement} />}
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-100">
      <div className="container-x flex items-center gap-3 h-16">
        <button className="md:hidden p-2 -mr-2" onClick={() => setMenu(true)} aria-label="القائمة"><Menu className="w-6 h-6" /></button>
        <Logo s={s} />
        {SearchBox({ cls: 'hidden md:block flex-1 max-w-xl mx-auto' })}
        <div className="flex items-center gap-1 mr-auto md:mr-0">
          <button className="md:hidden p-2.5 rounded-xl hover:bg-slate-100" onClick={() => setMenu(true)} aria-label="بحث"><Search className="w-6 h-6" /></button>
          <Link href="/track" className="hidden sm:flex items-center gap-1.5 text-sm text-slate-600 hover:text-brand px-3 py-2"><Pin className="w-4 h-4" />تتبّع طلبك</Link>
          <Link href="/account" aria-label="حسابي" className="flex items-center gap-1.5 text-sm text-slate-600 hover:text-brand p-2.5 sm:px-3 rounded-xl hover:bg-slate-100 transition"><User className="w-6 h-6 sm:w-5 sm:h-5" /><span className="hidden sm:inline">حسابي</span></Link>
          <CartButton />
        </div>
      </div>
      <nav className="hidden md:block border-t border-slate-100"><div className="container-x flex gap-6 h-11 items-center text-sm font-medium overflow-x-auto no-scrollbar">
        <Link href="/products" className="hover:text-brand whitespace-nowrap">كل المنتجات</Link>
        <Link href="/products?sale=1" className="text-rose-600 whitespace-nowrap">العروض</Link>
        {categories.map(c => <Link key={c.id} href={`/products?cat=${c.slug}`} className="hover:text-brand whitespace-nowrap">{c.name}</Link>)}
      </div></nav>
    </header>
    {menu && <div className="fixed inset-0 z-50 md:hidden">
      <div className="absolute inset-0 bg-slate-900/40" onClick={() => setMenu(false)} />
      <div className="absolute top-0 bottom-0 right-0 w-[82%] max-w-sm bg-white p-5 overflow-y-auto fade-up">
        <div className="flex items-center justify-between"><Logo s={s} /><button onClick={() => setMenu(false)} aria-label="إغلاق"><X /></button></div>
        {SearchBox({ cls: 'mt-5' })}
        <div className="mt-4 flex flex-col text-base font-medium divide-y divide-slate-100" onClick={() => setMenu(false)}>
          <Link className="py-3.5" href="/products">كل المنتجات</Link>
          <Link className="py-3.5 text-rose-600" href="/products?sale=1">العروض</Link>
          {categories.map(c => <Link key={c.id} className="py-3.5" href={`/products?cat=${c.slug}`}>{c.name}</Link>)}
          <Link className="py-3.5" href="/account">حسابي وطلباتي</Link>
          <Link className="py-3.5" href="/track">تتبّع طلبك</Link>
          <Link className="py-3.5" href="/page/shipping">الشحن والتوصيل</Link>
          <Link className="py-3.5" href="/page/returns">الاستبدال والاسترجاع</Link>
          {s.whatsapp && <a className="py-3.5 text-emerald-700" href={`https://wa.me/${String(s.whatsapp).replace(/\D/g, '').replace(/^0/, '966')}`} target="_blank" rel="noopener">تواصل معنا واتساب</a>}
        </div>
      </div>
    </div>}
  </>;
}
export function HideOnAdmin({ children }) { return usePathname().startsWith('/admin') ? null : children; }
