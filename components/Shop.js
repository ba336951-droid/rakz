'use client';
import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Bag, X, Plus, Minus, Trash, Truck, Tag, Whats, Check } from './icons';

import { money } from '@/lib/fmt';
export { money };
const Ctx = createContext(null);
export const useShop = () => useContext(Ctx);
const LS = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const keyOf = i => i.id + '|' + JSON.stringify(i.opts || {});

function getVid() {
  let v = LS.get('vid');
  if (!v) { v = (crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2) + 'xxxxxxxx').slice(0, 36); LS.set('vid', v); }
  return v;
}
function getUtm() {
  const saved = LS.get('utm', null);
  const q = new URLSearchParams(location.search), u = {};
  for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'ttclid', 'gclid', 'sc_click_id']) if (q.get(k)) u[k] = q.get(k).slice(0, 120);
  if (Object.keys(u).length) { LS.set('utm', u); return u; }
  return saved;
}
// Ad pixels: mapped once here so every part of the store reports the same standard events.
function pixel(type, d = {}) {
  const w = window, v = { value: d.value, currency: 'SAR', content_ids: d.ids, content_type: 'product' };
  const map = { pageview: ['PageView'], product_view: ['ViewContent', 'ViewContent', 'VIEW_CONTENT', 'view_item'], add_to_cart: ['AddToCart', 'AddToCart', 'ADD_CART', 'add_to_cart'],
    checkout_start: ['InitiateCheckout', 'InitiateCheckout', 'START_CHECKOUT', 'begin_checkout'], purchase: ['Purchase', 'CompletePayment', 'PURCHASE', 'purchase'], search: ['Search', 'Search', 'SEARCH', 'search'], lead: ['Lead', 'SubmitForm', 'SIGN_UP', 'generate_lead'] }[type];
  if (!map) return;
  try {
    if (type === 'pageview') { w.fbq?.('track', 'PageView'); w.ttq?.page(); w.snaptr?.('track', 'PAGE_VIEW'); return; }
    w.fbq?.('track', map[0], v, d.event_id ? { eventID: d.event_id } : undefined);
    w.ttq?.track(map[1], { value: d.value, currency: 'SAR', contents: (d.ids || []).map(id => ({ content_id: String(id), content_type: 'product' })) });
    w.snaptr?.('track', map[2], { price: d.value, currency: 'SAR', item_ids: d.ids, transaction_id: d.event_id });
    w.gtag?.('event', map[3], { value: d.value, currency: 'SAR', transaction_id: d.event_id, items: (d.ids || []).map(id => ({ item_id: String(id) })) });
    w.dataLayer?.push({ event: map[3], ecommerce: { value: d.value, currency: 'SAR', transaction_id: d.event_id } });
  } catch {}
}

export function ShopProvider({ settings, children }) {
  const [items, setItems] = useState([]);
  const [cart, setCart] = useState(null);
  const [coupon, setCouponState] = useState('');
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [bump, setBump] = useState(0);
  const pathname = usePathname();
  const isAdmin = pathname.startsWith('/admin');

  const track = useCallback((type, data, extra = {}) => {
    if (location.pathname.startsWith('/admin')) return;
    pixel(type, data);
    const payload = JSON.stringify({ vid: getVid(), type, path: location.pathname + location.search, title: document.title, data, ref: document.referrer && !document.referrer.includes(location.host) ? document.referrer : '', utm: getUtm(), ...extra });
    if (type === 'leave' && navigator.sendBeacon) navigator.sendBeacon('/api/track', new Blob([payload], { type: 'application/json' }));
    else fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true }).catch(() => {});
  }, []);

  useEffect(() => { setItems(LS.get('cart', [])); setCouponState(LS.get('coupon', '')); setLoaded(true); }, []);
  useEffect(() => { if (!isAdmin) { const t = setTimeout(() => track('pageview'), 80); return () => clearTimeout(t); } }, [pathname, isAdmin, track]);
  useEffect(() => {
    if (isAdmin) return;
    const ping = setInterval(() => { if (document.visibilityState === 'visible') track('ping'); }, 25000);
    const leave = () => { if (document.visibilityState === 'hidden') track('leave'); };
    document.addEventListener('visibilitychange', leave);
    return () => { clearInterval(ping); document.removeEventListener('visibilitychange', leave); };
  }, [isAdmin, track]);

  const seq = useRef(0);
  const reprice = useCallback(async (its, cp, extra = {}) => {
    const n = ++seq.current;
    try {
      const r = await fetch('/api/cart', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: its, coupon: cp, vid: getVid(), ...extra }) });
      const c = await r.json();
      if (n === seq.current) setCart(c);
      return c;
    } catch { return null; }
  }, []);
  useEffect(() => { if (!loaded || isAdmin) return; LS.set('cart', items); const t = setTimeout(() => reprice(items, coupon), 150); return () => clearTimeout(t); }, [items, coupon, loaded, isAdmin, reprice]);

  const add = (p, qty = 1, opts = {}, silent) => {
    setItems(prev => { const k = keyOf({ id: p.id, opts }); const f = prev.find(i => keyOf(i) === k); return f ? prev.map(i => (keyOf(i) === k ? { ...i, qty: Math.min(99, i.qty + qty) } : i)) : [...prev, { id: p.id, qty, opts }]; });
    setBump(b => b + 1); if (!silent) setOpen(true);
    track('add_to_cart', { id: p.id, name: p.name, value: p.price * qty, ids: [p.id], qty });
  };
  const setQty = (line, qty) => setItems(prev => prev.map(i => (keyOf(i) === keyOf(line) ? { ...i, qty: Math.max(1, Math.min(99, qty)) } : i)));
  const remove = line => { setItems(prev => prev.filter(i => keyOf(i) !== keyOf(line))); track('remove_from_cart', { id: line.id, name: line.name }); };
  const clear = () => { setItems([]); setCouponState(''); LS.set('coupon', ''); LS.set('cart', []); };
  const setCoupon = c => { setCouponState(c); LS.set('coupon', c); if (c) track('coupon', { code: c }); };
  const count = loaded ? items.reduce((a, i) => a + i.qty, 0) : 0;

  return <Ctx.Provider value={{ settings, items, cart, coupon, setCoupon, add, setQty, remove, clear, count, open, setOpen, track, reprice, bump, loaded, vid: getVid, utm: getUtm }}>{children}</Ctx.Provider>;
}

export function FreeShipBar({ cart }) {
  if (!cart || !cart.freeMin || !cart.lines?.length) return null;
  const pct = Math.min(100, Math.round(((cart.freeMin - cart.toFree) / cart.freeMin) * 100));
  return <div className="rounded-xl bg-brand-soft p-3 text-sm">
    <div className="flex items-center gap-2 font-medium text-brand-dark"><Truck className="w-4 h-4" />{cart.toFree > 0 ? <span>أضف <b>{money(cart.toFree)}</b> واحصل على شحن مجاني</span> : <span>مبروك! طلبك مؤهل للشحن المجاني</span>}</div>
    <div className="mt-2 h-1.5 rounded-full bg-white overflow-hidden"><div className="h-full rounded-full bg-brand transition-all duration-500" style={{ width: pct + '%' }} /></div>
  </div>;
}

export function PromoApply({ code, className = '' }) {
  const { coupon, cart, setCoupon } = useShop();
  const on = coupon === code && !cart?.couponError;
  return <button type="button" onClick={() => setCoupon(code)} disabled={on} className={className}>{on ? '✓ الخصم مفعّل في سلتك' : 'فعّل الخصم بضغطة'}</button>;
}
export function CouponBox() {
  const { coupon, setCoupon, cart } = useShop();
  const [v, setV] = useState('');
  if (coupon && cart?.coupon) return <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"><span className="flex items-center gap-2"><Tag className="w-4 h-4" />تم تطبيق الكود <b dir="ltr">{cart.coupon}</b></span><button onClick={() => setCoupon('')} className="underline">إزالة</button></div>;
  return <div>
    <form onSubmit={e => { e.preventDefault(); if (v.trim()) setCoupon(v.trim().toUpperCase()); }} className="flex gap-2">
      <input value={v} onChange={e => { setV(e.target.value); if (coupon && cart?.couponError) setCoupon(''); }} placeholder="كود الخصم" className="input !py-2.5" dir="ltr" style={{ textAlign: 'right' }} aria-label="كود الخصم" />
      <button className="btn btn-ghost !py-2.5 shrink-0">تطبيق</button>
    </form>
    {coupon && cart?.couponError && <p className="mt-1.5 text-sm text-rose-600">{cart.couponError}</p>}
  </div>;
}

export function CartLine({ l, compact }) {
  const { setQty, remove } = useShop();
  return <div className="flex gap-3 py-3">
    <Link href={`/p/${l.slug}`} className="w-18 h-18 shrink-0 rounded-xl bg-slate-100 overflow-hidden" style={{ width: 72, height: 72 }}>{l.image && <img src={l.image} alt="" className="w-full h-full object-cover" />}</Link>
    <div className="flex-1 min-w-0">
      <Link href={`/p/${l.slug}`} className="font-medium text-sm leading-6 line-clamp-2">{l.name}</Link>
      {Object.keys(l.opts || {}).length > 0 && <div className="text-xs text-slate-500">{Object.entries(l.opts).map(([k, v]) => `${k}: ${v}`).join(' · ')}</div>}
      {!compact && <div className="text-xs text-slate-500 mt-0.5">{money(l.price)} للقطعة{l.compare_price > l.price && <span className="line-through text-slate-400 mr-1.5">{money(l.compare_price)}</span>}</div>}
      <div className="mt-1.5 flex items-center justify-between">
        {compact ? <span className="text-xs text-slate-500">الكمية: {l.qty}</span> : <div className="flex items-center rounded-lg border border-slate-200">
          <button aria-label="إنقاص" className="p-1.5" disabled={l.qty <= 1} onClick={() => setQty(l, l.qty - 1)}><Minus className={`w-4 h-4 ${l.qty <= 1 ? 'opacity-30' : ''}`} /></button>
          <span className="w-7 text-center text-sm font-semibold">{l.qty}</span>
          <button aria-label="زيادة" className="p-1.5" onClick={() => setQty(l, l.qty + 1)}><Plus className="w-4 h-4" /></button>
        </div>}
        <span className="flex items-center gap-2"><b className="text-sm">{money(l.total)}</b>{!compact && <button aria-label="حذف من السلة" title="حذف" className="p-1.5 text-rose-500 rounded-lg hover:bg-rose-50" onClick={() => remove(l)}><Trash className="w-4 h-4" /></button>}</span>
      </div>
    </div>
  </div>;
}

export function CartDrawer() {
  const { open, setOpen, cart, count, settings, coupon, setCoupon } = useShop();
  const saved = (cart?.lines || []).reduce((a, l) => a + (l.compare_price > l.price ? (l.compare_price - l.price) * l.qty : 0), 0);
  useEffect(() => { if (!open && coupon && cart?.couponError) setCoupon(''); }, [open]); // eslint-disable-line
  const pathname = usePathname();
  useEffect(() => { setOpen(false); }, [pathname, setOpen]);
  useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; }, [open]);
  return <div className={`fixed inset-0 z-50 ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open}>
    <div className={`absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`} onClick={() => setOpen(false)} />
    <aside role="dialog" aria-label="سلة التسوق" className={`absolute top-0 bottom-0 left-0 w-full max-w-md bg-white flex flex-col transition-transform duration-300 ease-out ${open ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}`}>
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100"><h2 className="font-bold text-lg">سلة التسوق {count > 0 && <span className="text-slate-400 font-normal text-sm">({count})</span>}</h2><button onClick={() => setOpen(false)} aria-label="إغلاق" className="p-2 -m-2"><X /></button></div>
      {!cart?.lines?.length ? <div className="flex-1 grid place-items-center text-center p-8"><div><div className="mx-auto w-20 h-20 rounded-full bg-brand-soft grid place-items-center text-brand"><Bag className="w-9 h-9" /></div><p className="mt-4 font-semibold">سلتك فارغة</p><p className="text-sm text-slate-500 mt-1">ابدأ التسوق وأضف ما يعجبك</p><Link href="/products" className="btn btn-brand mt-5" onClick={() => setOpen(false)}>تصفّح المنتجات</Link></div></div> : <>
        <div className="flex-1 overflow-y-auto px-5">
          <div className="pt-4"><FreeShipBar cart={cart} /></div>
          {cart.issues?.map((m, i) => <p key={i} className="mt-3 rounded-lg bg-amber-50 text-amber-800 text-sm px-3 py-2">{m}</p>)}
          <div className="divide-y divide-slate-100">{cart.lines.map(l => <CartLine key={keyOf(l)} l={l} />)}</div>
        </div>
        <div className="border-t border-slate-100 p-5 space-y-3">
          <CouponBox />
          <div className="space-y-1 text-sm">
            <div className="flex justify-between text-slate-600"><span>المجموع</span><span>{money(cart.subtotal)}</span></div>
            {cart.discount > 0 && <div className="flex justify-between text-emerald-700"><span>الخصم</span><span>- {money(cart.discount)}</span></div>}
            <div className="flex justify-between text-slate-600"><span>الشحن</span><span>{cart.shipping ? money(cart.shipping) : 'مجاني'}</span></div>
            <div className="flex justify-between font-bold text-base pt-1"><span>الإجمالي</span><span>{money(cart.total)}</span></div>
            {saved > 0 && <div className="flex justify-between text-emerald-700 font-semibold"><span>وفّرت</span><span>{money(saved)}</span></div>}
            <p className="text-xs text-slate-400">الأسعار شاملة ضريبة القيمة المضافة</p>
          </div>
          <Link href="/checkout" className="btn btn-brand w-full !py-3.5 text-base" onClick={() => setOpen(false)}>إتمام الطلب <Check className="w-5 h-5" /></Link>
          {settings.pay.tamara && cart.total >= 100 && <p className="text-center text-xs text-slate-500">أو قسّمها على 4 دفعات بقيمة <b>{money(cart.total / 4)}</b> مع تمارا</p>}
        </div></>}
    </aside>
  </div>;
}

export function CartButton() {
  const { count, setOpen, bump } = useShop();
  return <button onClick={() => setOpen(true)} aria-label={`سلة التسوق، ${count} منتج`} className="relative p-2.5 rounded-xl hover:bg-slate-100 transition">
    <Bag className="w-6 h-6" />{count > 0 && <span key={bump} className="pop absolute -top-0.5 -left-0.5 min-w-5 h-5 px-1 rounded-full bg-brand text-white text-xs font-bold grid place-items-center">{count}</span>}
  </button>;
}

export function AddButton({ product, className = '', label = 'أضف للسلة' }) {
  const { add } = useShop();
  const router = useRouter();
  if (!product.in_stock) return <button disabled className={`btn btn-ghost w-full !py-2 text-sm ${className}`}>نفدت الكمية</button>;
  const needs = (product.options || []).some(o => o?.values?.length);
  return <button onClick={e => { e.preventDefault(); needs ? router.push(`/p/${product.slug}`) : add(product, 1); }} className={`btn btn-brand w-full !py-2 text-sm ${className}`}>{needs ? 'اختر المواصفات' : label}</button>;
}

export function WhatsFab() {
  const { settings, track } = useShop();
  const pathname = usePathname();
  if (!settings.whatsapp || /^\/(admin|checkout|account)/.test(pathname)) return null;
  const n = String(settings.whatsapp).replace(/\D/g, '').replace(/^0/, '966');
  return <a href={`https://wa.me/${n}?text=${encodeURIComponent('السلام عليكم، عندي سؤال عن كاميرا 4G')}`} target="_blank" rel="noopener" onClick={() => track('whatsapp')} aria-label="تواصل عبر واتساب" className={`fixed bottom-5 left-5 z-40 w-12 h-12 md:w-14 md:h-14 rounded-full bg-[#25D366] text-white grid place-items-center shadow-lg hover:scale-105 transition max-md:bottom-20 ${settings.ai ? '!bottom-24 max-md:!bottom-36' : ''}`}><Whats className="w-6 h-6 md:w-7 md:h-7" /></a>;
}

export function ArValid() {
  useEffect(() => {
    const inv = e => { const t = e.target, v = t.validity; if (!t.setCustomValidity || !v) return; t.setCustomValidity(v.valueMissing ? 'عبّئ هذه الخانة' : v.tooShort ? `اكتب ${t.minLength} أحرف على الأقل` : 'القيمة غير صحيحة، تأكد منها'); };
    const inp = e => e.target.setCustomValidity?.('');
    document.addEventListener('invalid', inv, true); document.addEventListener('input', inp, true);
    return () => { document.removeEventListener('invalid', inv, true); document.removeEventListener('input', inp, true); };
  }, []);
  return null;
}

export function LeadPopup() {
  const { settings, track, setCoupon, vid, items, open } = useShop();
  const pathname = usePathname();
  const [show, setShow] = useState(false);
  const busy = useRef(false); busy.current = open || items.length > 0;
  useEffect(() => { if (!show) return; const k = e => { if (e.key === 'Escape') { setShow(false); LS.set('lead', 1); } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [show]);
  const [v, setV] = useState(''); const [msg, setMsg] = useState(null); const [done, setDone] = useState(null);
  useEffect(() => {
    if (!settings.popup || LS.get('lead')) return;
    const t = setTimeout(() => { if (!busy.current && !/^\/(admin|checkout|order|account)/.test(location.pathname)) setShow(true); }, 18000);
    return () => clearTimeout(t);
  }, [settings.popup]);
  if (!show || open || /^\/(admin|checkout|order)/.test(pathname)) return null;
  const close = () => { setShow(false); LS.set('lead', 1); };
  const submit = async e => {
    e.preventDefault(); setMsg(null);
    const r = await fetch('/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contact: v, vid: vid() }) });
    const j = await r.json();
    if (!r.ok) return setMsg(j.error);
    LS.set('lead', 1); track('lead'); setDone(j.coupon || ''); if (j.coupon) setCoupon(j.coupon);
  };
  return <div className="fixed inset-0 z-[60] grid place-items-end sm:place-items-center p-0 sm:p-4">
    <div className="absolute inset-0 bg-slate-900/50" onClick={close} />
    <div className="fade-up relative w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-7 text-center">
      <button onClick={close} aria-label="إغلاق" className="absolute top-3 left-3 p-2 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"><X /></button>
      <div className="mx-auto w-14 h-14 rounded-2xl bg-brand-soft text-brand grid place-items-center"><Tag className="w-7 h-7" /></div>
      {done === null ? <>
        <h3 className="mt-4 text-xl font-bold">{settings.popup_title}</h3>
        <p className="mt-2 text-slate-600">{settings.popup_text}</p>
        <form onSubmit={submit} className="mt-5 space-y-3">
          <input className="input text-center" inputMode="tel" dir="ltr" placeholder="05XXXXXXXX" value={v} onChange={e => setV(e.target.value)} aria-label="رقم الجوال" />
          {msg && <p className="text-sm text-rose-600">{msg}</p>}
          <button className="btn btn-brand w-full">احصل على العرض</button>
          <p className="text-xs text-slate-400">بتسجيلك توافق على استلام عروضنا. يمكنك إلغاء الاشتراك في أي وقت.</p>
        </form></> : <>
        <h3 className="mt-4 text-xl font-bold">تم تسجيلك بنجاح</h3>
        {done ? <><p className="mt-2 text-slate-600">كود الخصم الخاص بك، وتم تطبيقه على سلتك تلقائيًا:</p><div dir="ltr" className="mt-3 text-2xl font-bold tracking-widest text-brand border-2 border-dashed border-brand rounded-xl py-3">{done}</div></> : <p className="mt-2 text-slate-600">سنوافيك بأحدث عروضنا أولًا بأول.</p>}
        <button onClick={close} className="btn btn-brand w-full mt-5">متابعة التسوق</button></>}
    </div>
  </div>;
}
