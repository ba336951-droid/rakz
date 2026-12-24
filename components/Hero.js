'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
const THEMES = {
  brand: 'bg-gradient-to-bl from-brand to-brand-dark text-white', dark: 'bg-gradient-to-bl from-slate-800 to-slate-950 text-white',
  light: 'bg-gradient-to-bl from-brand-soft to-white text-ink', accent: 'bg-gradient-to-bl from-amber-400 to-orange-500 text-white',
};
export default function Hero({ slides }) {
  const ref = useRef(null); const [i, setI] = useState(0); const hold = useRef(false);
  const go = n => { const el = ref.current; if (!el) return; const k = (n + slides.length) % slides.length; el.scrollTo({ left: -k * el.clientWidth, behavior: 'smooth' }); };
  useEffect(() => { if (slides.length < 2) return; const t = setInterval(() => { if (!hold.current) go(i + 1); }, 5500); return () => clearInterval(t); });
  return <section className="container-x pt-4 sm:pt-6" onPointerEnter={() => (hold.current = true)} onPointerLeave={() => (hold.current = false)}>
    <div className="relative rounded-3xl overflow-hidden">
      <div ref={ref} onScroll={e => setI(Math.round(Math.abs(e.currentTarget.scrollLeft) / e.currentTarget.clientWidth))} className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar">
        {slides.map((b, k) => <div key={k} className={`relative snap-center shrink-0 w-full min-h-[340px] sm:min-h-[440px] flex items-center ${THEMES[b.theme] || THEMES.brand}`}>
          {b.image ? <><img src={b.image} alt="" className="absolute inset-0 w-full h-full object-cover" fetchPriority={k === 0 ? 'high' : 'auto'} /><div className="absolute inset-0 bg-gradient-to-l from-black/65 via-black/35 to-transparent" /></> : <>
            <div className="absolute -left-20 -top-24 w-96 h-96 rounded-full bg-white/10" /><div className="absolute left-32 -bottom-32 w-80 h-80 rounded-full bg-white/10" /><div className="absolute left-10 top-10 w-24 h-24 rounded-3xl rotate-12 bg-white/10" /></>}
          <div className={`relative p-7 sm:p-14 max-w-2xl ${b.image ? 'text-white' : ''}`}>
            {b.kicker && <span className="inline-block rounded-full bg-white/20 backdrop-blur px-3.5 py-1.5 text-xs sm:text-sm font-semibold mb-4">{b.kicker}</span>}
            <h2 className="text-3xl sm:text-5xl font-extrabold leading-tight sm:leading-[1.2]">{b.title}</h2>
            {b.subtitle && <p className="mt-3 sm:mt-4 text-base sm:text-xl opacity-90 leading-8">{b.subtitle}</p>}
            {b.cta_text && <Link href={b.cta_link || '/products'} className="btn mt-6 sm:mt-8 bg-white !text-ink !px-7 !py-3.5 text-base shadow-xl hover:scale-[1.03]">{b.cta_text}</Link>}
          </div>
        </div>)}
      </div>
      {slides.length > 1 && <div className="absolute bottom-4 inset-x-0 flex justify-center gap-2">{slides.map((_, k) => <button key={k} aria-label={`الشريحة ${k + 1}`} onClick={() => go(k)} className={`h-2 rounded-full transition-all ${k === i ? 'w-7 bg-white' : 'w-2 bg-white/50'}`} />)}</div>}
    </div>
  </section>;
}
