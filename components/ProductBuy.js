'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useShop, money } from './Shop';
import { Plus, Minus, Star, Check } from './icons';

export function Gallery({ images, name }) {
  const [i, setI] = useState(0);
  if (!images.length) return <div className="aspect-square rounded-3xl bg-slate-100 grid place-items-center text-slate-300">بدون صورة</div>;
  return <div>
    <div className="aspect-square rounded-3xl bg-slate-100 overflow-hidden"><img src={images[i]} alt={name} className="w-full h-full object-cover" fetchPriority="high" /></div>
    {images.length > 1 && <div className="flex gap-2.5 mt-3 overflow-x-auto no-scrollbar">{images.map((src, k) => <button key={k} onClick={() => setI(k)} aria-label={`صورة ${k + 1}`} className={`shrink-0 w-18 h-18 rounded-2xl overflow-hidden border-2 transition ${k === i ? 'border-brand' : 'border-transparent opacity-70'}`} style={{ width: 72, height: 72 }}><img src={src} alt="" loading="lazy" className="w-full h-full object-cover" /></button>)}</div>}
  </div>;
}

export function Buy({ p }) {
  const { add, track, settings } = useShop();
  const router = useRouter();
  const options = (p.options || []).filter(o => o?.name && o.values?.length);
  const [opts, setOpts] = useState({}); const [qty, setQty] = useState(1); const [err, setErr] = useState(''); const [added, setAdded] = useState(false);
  useEffect(() => { track('product_view', { id: p.id, name: p.name, value: p.price, ids: [p.id] }); }, [p.id]); // eslint-disable-line
  const max = p.track_stock ? p.stock : 99;
  const main = useRef(null); const [away, setAway] = useState(false);
  useEffect(() => { const el = main.current; if (!el || !('IntersectionObserver' in window)) return; const io = new IntersectionObserver(([e]) => setAway(!e.isIntersecting && e.boundingClientRect.top < 0)); io.observe(el); return () => io.disconnect(); }, []);
  const ok = () => { const miss = options.find(o => !opts[o.name]); if (miss) { setErr(`اختر ${miss.name}`); return false; } setErr(''); return true; };
  const doAdd = () => { if (!ok()) return; add(p, qty, opts); setAdded(true); setTimeout(() => setAdded(false), 1800); };
  const buyNow = () => { if (!ok()) return; add(p, qty, opts, true); router.push('/checkout'); };
  return <div className="space-y-5">
    {options.map(o => <div key={o.name}><div className="text-sm font-semibold mb-2">{o.name}{opts[o.name] && <span className="text-slate-500 font-normal">: {opts[o.name]}</span>}</div>
      <div className="flex flex-wrap gap-2">{o.values.map(v => <button key={v} onClick={() => { setOpts({ ...opts, [o.name]: v }); setErr(''); }} aria-pressed={opts[o.name] === v} className={`min-w-12 rounded-xl border px-4 py-2 text-sm font-medium transition ${opts[o.name] === v ? 'border-brand bg-brand-soft text-brand-dark ring-2 ring-brand/20' : 'border-slate-200 bg-white hover:border-slate-400'}`}>{v}</button>)}</div></div>)}
    {err && <p className="text-sm text-rose-600 font-medium">{err}</p>}
    {p.in_stock ? <>
      <div ref={main} className="flex items-center gap-3">
        <div className="flex items-center rounded-xl border border-slate-200 bg-white"><button aria-label="إنقاص" className="p-3" onClick={() => setQty(Math.max(1, qty - 1))}><Minus className="w-4 h-4" /></button><span className="w-8 text-center font-bold">{qty}</span><button aria-label="زيادة" className="p-3" onClick={() => setQty(Math.min(max, qty + 1))}><Plus className="w-4 h-4" /></button></div>
        <button onClick={doAdd} className="btn flex-1 !py-3.5 text-base bg-white border-2 border-ink text-ink hover:bg-slate-50">{added ? <><Check />تمت الإضافة</> : 'أضف للسلة'}</button>
      </div>
      <button onClick={buyNow} className="btn btn-brand w-full !py-4 text-lg">اشترِ الآن</button>
      {settings.pay.tamara && p.price >= 100 && <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">قسّمها على <b>4 دفعات بدون فوائد</b> بقيمة <b className="text-brand">{money(p.price / 4)}</b> مع <b>تمارا</b></div>}
    </> : <button disabled className="btn btn-ghost w-full !py-3.5">نفدت الكمية حاليًا</button>}
    {p.in_stock && away && <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-slate-200 p-3 flex items-center gap-3"><div className="shrink-0"><div className="text-xs text-slate-500">السعر</div><b>{money(p.price * qty)}</b></div><button onClick={doAdd} className="btn btn-brand flex-1">{added ? 'تمت الإضافة ✓' : 'أضف للسلة'}</button></div>}
  </div>;
}

export function ReviewForm({ productId }) {
  const [open, setOpen] = useState(false); const [rating, setRating] = useState(0); const [name, setName] = useState(''); const [text, setText] = useState(''); const [msg, setMsg] = useState(null); const [busy, setBusy] = useState(false);
  if (msg?.ok) return <p className="rounded-xl bg-emerald-50 text-emerald-800 px-4 py-3 text-sm">{msg.ok}</p>;
  if (!open) return <button onClick={() => setOpen(true)} className="btn btn-ghost">اكتب تقييمك</button>;
  const submit = async e => {
    e.preventDefault(); if (!rating) return setMsg({ err: 'اختر عدد النجوم أولًا' }); setBusy(true);
    const r = await fetch('/api/review', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ product_id: productId, rating, name, body: text }) });
    const j = await r.json(); setBusy(false);
    setMsg(r.ok ? { ok: j.pending ? 'شكرًا لك! سيظهر تقييمك بعد المراجعة.' : 'شكرًا لك! تم نشر تقييمك.' } : { err: j.error });
  };
  return <form onSubmit={submit} className="card p-5 space-y-3 max-w-lg">
    <div className="flex gap-1" role="radiogroup" aria-label="التقييم">{[1, 2, 3, 4, 5].map(n => <button type="button" key={n} onClick={() => setRating(n)} aria-label={`${n} نجوم`}><Star className="w-8 h-8" on={n <= rating} /></button>)}</div>
    <input className="input" placeholder="اسمك" value={name} onChange={e => setName(e.target.value)} required minLength={2} maxLength={60} />
    <textarea className="input" rows={3} placeholder="شاركنا تجربتك مع المنتج" value={text} onChange={e => setText(e.target.value)} maxLength={800} />
    {msg?.err && <p className="text-sm text-rose-600">{msg.err}</p>}
    <button disabled={busy} className="btn btn-brand">إرسال التقييم</button>
  </form>;
}
