'use client';
import { useState } from 'react';
import { Star } from './icons';
export function ReviewCards({ list }) {
  return <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{list.map((r, i) => <figure key={i} className="card p-4">
    <div className="flex text-amber-400" aria-label="5 من 5">{[1, 2, 3, 4, 5].map(n => <Star key={n} className="w-3.5 h-3.5" />)}</div>
    <blockquote className="mt-2 text-sm text-slate-700 leading-7">{r.t}</blockquote>
    <figcaption className="mt-2 text-xs font-bold">{r.n}</figcaption>
  </figure>)}</div>;
}
export default function AllReviews({ cam, other }) {
  const [open, setOpen] = useState(false);
  return <div className="container-x mt-6">
    <div className="text-center"><button onClick={() => setOpen(!open)} aria-expanded={open} className="btn btn-ghost">{open ? 'إخفاء القائمة' : 'اقرأ كل التقييمات كاملة'}</button></div>
    {open && <div className="mt-6 space-y-8">
      <div><h3 className="font-extrabold text-lg mb-3">تقييمات الكاميرا <span className="text-slate-400 font-normal text-sm">({cam.length})</span></h3><ReviewCards list={cam} /></div>
      <div><h3 className="font-extrabold text-lg mb-3">آراء عن التعامل مع المتجر <span className="text-slate-400 font-normal text-sm">({other.length})</span></h3><ReviewCards list={other} /></div>
    </div>}
  </div>;
}
