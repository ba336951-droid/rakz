'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
const THEMES = {
  brand: 'bg-gradient-to-bl from-brand to-brand-dark text-white', dark: 'bg-[radial-gradient(120%_120%_at_15%_20%,#1f2937_0%,#0b0f19_55%,#000_100%)] text-white',
  studio: 'bg-[linear-gradient(110deg,#d9dce1_0%,#f3f4f6_45%,#ffffff_100%)] text-ink',
  light: 'bg-gradient-to-bl from-brand-soft to-white text-ink', accent: 'bg-gradient-to-bl from-amber-400 to-orange-500 text-white',
};
function Lens() {
  return <div aria-hidden="true" className="absolute left-[-90px] sm:left-10 top-1/2 -translate-y-1/2 w-[340px] h-[340px] sm:w-[420px] sm:h-[420px] opacity-70 sm:opacity-100">
    <div className="absolute inset-0 rounded-full bg-[conic-gradient(from_210deg,#111827,#374151,#0b0f19,#4b5563,#111827)] shadow-[0_0_120px_-10px_rgba(245,158,11,.45)]" />
    <div className="absolute inset-[7%] rounded-full bg-[#05070c] border border-white/10" />
    <div className="absolute inset-[15%] rounded-full bg-[conic-gradient(from_30deg,#1f2937,#030712,#374151,#030712,#1f2937)]" />
    <div className="absolute inset-[26%] rounded-full bg-[radial-gradient(circle_at_35%_30%,#60a5fa_0%,#1e3a8a_28%,#0b1020_60%,#000_100%)] border border-white/10" />
    <div className="absolute inset-[40%] rounded-full bg-[radial-gradient(circle_at_40%_35%,#f59e0b_0%,#7c2d12_35%,#000_75%)]" />
    <div className="absolute left-[33%] top-[30%] w-[12%] h-[7%] rounded-full bg-white/60 blur-[2px] -rotate-45" />
    <div className="absolute -top-3 right-8 w-3 h-3 rounded-full bg-red-500 shadow-[0_0_14px_3px_rgba(239,68,68,.8)] animate-pulse" />
  </div>;
}
export default function Hero({ slides }) {
  const ref = useRef(null); const [i, setI] = useState(0); const hold = useRef(false);
  const go = n => { const el = ref.current; if (!el) return; const k = (n + slides.length) % slides.length; el.scrollTo({ left: -k * el.clientWidth, behavior: 'smooth' }); };
  const [stop, setStop] = useState(false); const pick = n => { setStop(true); go(n); };
  useEffect(() => { if (slides.length < 2 || stop) return; const t = setInterval(() => { if (!hold.current) go(i + 1); }, 7000); return () => clearInterval(t); });
  return <section className="container-x pt-4 sm:pt-6" onPointerEnter={() => (hold.current = true)} onPointerLeave={() => (hold.current = false)}>
    <div className="relative rounded-3xl overflow-hidden">
      <div ref={ref} onScroll={e => setI(Math.round(Math.abs(e.currentTarget.scrollLeft) / e.currentTarget.clientWidth))} className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar">
        {slides.map((b, k) => <div key={k} className={`relative snap-center shrink-0 w-full min-h-[340px] sm:min-h-[440px] flex items-center ${THEMES[b.theme] || THEMES.brand}`}>
          {b.image ? <><img src={b.image} alt="" className="absolute inset-0 w-full h-full object-cover" fetchPriority={k === 0 ? 'high' : 'auto'} /><div className="absolute inset-0 bg-gradient-to-l from-black/65 via-black/35 to-transparent" /></> : <>
            {b.art === 'camera' ? <img src="/camera.webp" alt="" fetchPriority="high" className="hidden sm:block absolute left-6 lg:left-16 top-1/2 -translate-y-1/2 h-[400px] w-auto mix-blend-multiply pointer-events-none" /> : b.art === 'lens' ? <Lens /> : <><div className="absolute -left-20 -top-24 w-96 h-96 rounded-full bg-white/10" /><div className="absolute left-32 -bottom-32 w-80 h-80 rounded-full bg-white/10" /><div className="absolute left-10 top-10 w-24 h-24 rounded-3xl rotate-12 bg-white/10" /></>}</>}
          <div className={`relative px-12 py-7 sm:p-14 max-w-2xl ${b.image ? 'text-white' : ''}`}>
            {b.art === 'camera' && !b.image && <img src="/camera.webp" alt="" className="sm:hidden h-52 w-auto mx-auto mb-5 mix-blend-multiply" />}
            {b.kicker && <span className={`inline-block rounded-full ${b.theme === 'studio' ? 'bg-ink text-white' : 'bg-white/20'} backdrop-blur px-3.5 py-1.5 text-xs sm:text-sm font-semibold mb-4`}>{b.kicker}</span>}
            <h2 className="text-3xl sm:text-5xl font-extrabold leading-tight sm:leading-[1.2]">{b.title}</h2>
            {b.subtitle && <p className="mt-3 sm:mt-4 text-base sm:text-xl opacity-90 leading-8">{b.subtitle}</p>}
            {b.points && <ul className="mt-4 sm:mt-5 grid sm:grid-cols-2 gap-x-6 gap-y-2.5 text-[15px] sm:text-lg font-semibold">{b.points.map(t => <li key={t} className="flex items-start gap-2.5"><span className="mt-1 shrink-0 w-5 h-5 rounded-full bg-amber-400 text-ink grid place-items-center text-xs">✓</span>{t}</li>)}</ul>}
            {b.cta_text && <Link href={b.cta_link || '/products'} className={`btn mt-6 sm:mt-8 ${b.theme === 'studio' ? 'bg-ink !text-white' : 'bg-white !text-ink'} !px-7 !py-3.5 text-base shadow-xl hover:scale-[1.03]`}>{b.cta_text}</Link>}
          </div>
        </div>)}
      </div>
      {slides.length > 1 && <>
        <button aria-label="الشريحة السابقة" onClick={() => pick(i - 1)} className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/90 text-ink shadow grid place-items-center text-xl font-bold hover:bg-white" dir="ltr">›</button>
        <button aria-label="الشريحة التالية" onClick={() => pick(i + 1)} className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/90 text-ink shadow grid place-items-center text-xl font-bold hover:bg-white" dir="ltr">‹</button>
        <div className="absolute bottom-4 inset-x-0 flex justify-center gap-2">{slides.map((_, k) => <button key={k} aria-label={`الشريحة ${k + 1}`} onClick={() => pick(k)} className={`h-2.5 rounded-full transition-all ${k === i ? 'w-8 bg-ink' : 'w-2.5 bg-ink/35'} ring-1 ring-white/60`} />)}</div></>}
    </div>
  </section>;
}
