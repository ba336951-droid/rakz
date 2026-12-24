'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useShop } from './Shop';
import { X } from './icons';

const HELLO = 'هلا والله 👋 أنا مساعد المتجر الذكي. اسألني عن الكاميرا، التركيب، الشحن أو طلبك.';
const QUICK = ['وش تفيدني الكاميرا؟', 'كم يوم يوصل الطلب؟', 'كيف أطلب؟'];

export default function Assistant() {
  const { settings: s, track } = useShop();
  const pathname = usePathname();
  const [open, setOpen] = useState(false); const [msgs, setMsgs] = useState([]); const [q, setQ] = useState(''); const [busy, setBusy] = useState(false);
  const end = useRef(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [msgs, busy, open]);
  if (!s.ai || pathname.startsWith('/admin') || pathname.startsWith('/checkout')) return null;
  const send = async text => {
    text = String(text || '').trim().slice(0, 600); if (!text || busy) return;
    const next = [...msgs, { role: 'user', content: text }]; setMsgs(next); setQ(''); setBusy(true);
    if (!msgs.length) track('assistant_start');
    try {
      const r = await fetch('/api/assist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: next }) });
      const j = await r.json();
      setMsgs([...next, r.ok ? { role: 'assistant', content: j.reply } : { role: 'assistant', content: j.error || 'تعذّر الرد الآن، جرّب بعد قليل.', err: true }]);
    } catch { setMsgs([...next, { role: 'assistant', content: 'تعذّر الاتصال، تحقق من الإنترنت.', err: true }]); }
    setBusy(false);
  };
  if (!open) return <button onClick={() => setOpen(true)} aria-label="المساعد الذكي" className="fixed bottom-5 left-5 max-md:bottom-20 z-40 h-14 px-5 rounded-full bg-ink text-white font-bold shadow-xl hover:scale-105 transition flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />اسأل المساعد</button>;
  return <div role="dialog" aria-label="المساعد الذكي" className="fixed z-50 inset-0 sm:inset-auto sm:bottom-5 sm:left-5 sm:w-[380px] sm:h-[560px] sm:rounded-3xl bg-white shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
    <div className="bg-ink text-white px-5 py-4 flex items-center justify-between"><div><div className="font-bold">مساعد {s.name}</div><div className="text-xs text-white/70">مساعد ذكاء اصطناعي — قد يخطئ أحيانًا</div></div><button onClick={() => setOpen(false)} aria-label="إغلاق" className="p-2 -m-2"><X /></button></div>
    <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50" aria-live="polite">
      <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-white border border-slate-200 px-4 py-2.5 leading-7">{HELLO}</div>
      {msgs.map((m, i) => <div key={i} className={`max-w-[85%] rounded-2xl px-4 py-2.5 leading-7 whitespace-pre-wrap break-words ${m.role === 'user' ? 'mr-auto rounded-tl-sm bg-ink text-white' : `rounded-tr-sm bg-white border ${m.err ? 'border-rose-200 text-rose-700' : 'border-slate-200'}`}`}>{m.content}</div>)}
      {busy && <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-white border border-slate-200 px-4 py-2.5 text-slate-400">يكتب...</div>}
      {!msgs.length && <div className="flex flex-wrap gap-2 pt-1">{QUICK.map(t => <button key={t} onClick={() => send(t)} className="rounded-full border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold hover:border-ink">{t}</button>)}</div>}
      <div ref={end} />
    </div>
    <form onSubmit={e => { e.preventDefault(); send(q); }} className="p-3 border-t border-slate-100 flex gap-2"><input value={q} onChange={e => setQ(e.target.value)} maxLength={600} placeholder="اكتب سؤالك..." aria-label="سؤالك" className="input flex-1" /><button disabled={busy || !q.trim()} className="btn btn-brand !px-5">إرسال</button></form>
  </div>;
}
