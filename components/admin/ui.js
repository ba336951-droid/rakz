'use client';
import { useEffect, useState, useCallback } from 'react';
export { money } from '@/lib/fmt';

export async function api(path, { method = 'GET', body, raw } = {}) {
  const r = await fetch('/api/admin/' + path, { method, headers: { 'x-admin': '1', ...(raw ? { 'Content-Type': raw.type } : body ? { 'Content-Type': 'application/json' } : {}) }, body: raw || (body ? JSON.stringify(body) : undefined) });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== 'login') { window.dispatchEvent(new Event('adm-logout')); throw new Error('انتهت الجلسة'); }
  if (!r.ok) throw new Error(j.error || 'حدث خطأ');
  return j;
}
export function useLoad(path, deps = [], every) {
  const [data, setData] = useState(null); const [err, setErr] = useState('');
  const load = useCallback(() => api(path).then(d => { setData(d); setErr(''); }).catch(e => setErr(e.message)), [path]);
  useEffect(() => { setData(null); load(); if (every) { const t = setInterval(load, every); return () => clearInterval(t); } }, [load, every, ...deps]); // eslint-disable-line
  return [data, load, err];
}
export const dt = d => new Date(d).toLocaleString('ar-SA-u-nu-latn-ca-gregory', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
export const ago = d => { const s = Math.max(0, (Date.now() - new Date(d)) / 1000); return s < 60 ? 'الآن' : s < 3600 ? `قبل ${Math.floor(s / 60)} د` : s < 86400 ? `قبل ${Math.floor(s / 3600)} س` : `قبل ${Math.floor(s / 86400)} يوم`; };
export const dur = s => (s < 60 ? `${s} ث` : s < 3600 ? `${Math.floor(s / 60)} د` : `${Math.floor(s / 3600)} س ${Math.floor((s % 3600) / 60)} د`);
export const waLink = (phone, text) => `https://wa.me/966${String(phone).replace(/^0/, '')}${text ? '?text=' + encodeURIComponent(text) : ''}`;

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => { const k = e => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [onClose]);
  return <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"><div className="absolute inset-0 bg-slate-900/50" onClick={onClose} />
    <div className={`relative bg-white w-full ${wide ? 'sm:max-w-3xl' : 'sm:max-w-xl'} max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl`}>
      <div className="sticky top-0 z-10 bg-white flex items-center justify-between px-5 py-4 border-b border-slate-100"><h3 className="font-bold text-lg">{title}</h3><button onClick={onClose} className="text-slate-400 text-2xl leading-none" aria-label="إغلاق">×</button></div>
      <div className="p-5">{children}</div></div></div>;
}
export const Field = ({ label, hint, children, className = '' }) => <label className={`block ${className}`}><span className="text-sm font-semibold mb-1.5 block">{label}</span>{children}{hint && <span className="text-xs text-slate-400 mt-1 block leading-5">{hint}</span>}</label>;
export const Toggle = ({ label, checked, onChange, hint }) => <label className="flex items-start gap-3 cursor-pointer py-1"><input type="checkbox" className="mt-1 w-4 h-4 accent-[var(--brand)]" checked={!!checked} onChange={e => onChange(e.target.checked)} /><span><span className="text-sm font-semibold">{label}</span>{hint && <span className="block text-xs text-slate-400 leading-5">{hint}</span>}</span></label>;
export const Card = ({ title, action, children, className = '' }) => <div className={`card p-4 sm:p-5 ${className}`}>{(title || action) && <div className="flex items-center justify-between mb-3 gap-2"><h3 className="font-bold">{title}</h3>{action}</div>}{children}</div>;
export const Empty = ({ children }) => <div className="text-center text-slate-400 py-10 text-sm leading-7">{children}</div>;
export const Badge = ({ tone = 'slate', children }) => <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${{ slate: 'bg-slate-100 text-slate-700', green: 'bg-emerald-100 text-emerald-700', amber: 'bg-amber-100 text-amber-800', red: 'bg-rose-100 text-rose-700', blue: 'bg-sky-100 text-sky-700', violet: 'bg-violet-100 text-violet-700' }[tone]}`}>{children}</span>;
export const Table = ({ head, children }) => <div className="overflow-x-auto -mx-4 sm:mx-0"><table className="w-full text-sm min-w-[640px]"><thead><tr className="text-right text-slate-500 border-b border-slate-100">{head.map(h => <th key={h} className="font-medium py-2.5 px-3 whitespace-nowrap">{h}</th>)}</tr></thead><tbody className="divide-y divide-slate-50">{children}</tbody></table></div>;
export const Td = ({ children, className = '' }) => <td className={`py-2.5 px-3 align-middle ${className}`}>{children}</td>;

// Resize in the browser before upload: keeps the store fast and the database small.
async function shrink(file, max = 1400) {
  const img = await createImageBitmap(file); const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  for (const [type, q] of [['image/webp', 0.84], ['image/jpeg', 0.84], ['image/jpeg', 0.7]]) { const b = await new Promise(r => c.toBlob(r, type, q)); if (b && b.size < 1.4e6) return b; }
  throw new Error('الصورة كبيرة جدًا');
}
export function Images({ value = [], onChange, multiple = true, max }) {
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const pickFiles = async e => {
    setErr(''); setBusy(true); const out = [...value];
    try { for (const f of [...e.target.files]) { const b = await shrink(f, max); const { url } = await api('upload', { method: 'POST', raw: b }); if (multiple) out.push(url); else out.splice(0, out.length, url); } onChange(out); }
    catch (x) { setErr(x.message); } setBusy(false); e.target.value = '';
  };
  return <div><div className="flex flex-wrap gap-2.5">
    {value.map((u, i) => <div key={u} className="relative w-20 h-20 rounded-xl overflow-hidden border border-slate-200 group"><img src={u} alt="" className="w-full h-full object-cover" />
      <button type="button" onClick={() => onChange(value.filter(x => x !== u))} className="absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-black/60 text-white text-sm" aria-label="حذف">×</button>
      {multiple && i > 0 && <button type="button" onClick={() => onChange([u, ...value.filter(x => x !== u)])} className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[10px] py-0.5">رئيسية</button>}</div>)}
    <label className="w-20 h-20 rounded-xl border-2 border-dashed border-slate-300 grid place-items-center text-slate-400 cursor-pointer hover:border-brand hover:text-brand text-xs text-center">{busy ? '...' : '+ صورة'}<input type="file" accept="image/*" multiple={multiple} hidden onChange={pickFiles} /></label>
  </div>{err && <p className="text-xs text-rose-600 mt-1">{err}</p>}</div>;
}
export function Bars({ data, k, label, fmt = v => v, color = 'var(--brand)' }) {
  const max = Math.max(1, ...data.map(d => d[k]));
  return <div><div className="flex items-end gap-[2px] h-36" role="img" aria-label={label}>{data.map((d, i) => <div key={i} className="flex-1 group relative h-full flex items-end">
    <div className="w-full rounded-t-sm transition-all" style={{ height: `${Math.max(2, (d[k] / max) * 100)}%`, background: color, opacity: d[k] ? 1 : 0.15 }} />
    <div className="hidden group-hover:block absolute bottom-full mb-1 left-1/2 -translate-x-1/2 bg-ink text-white text-xs rounded-md px-2 py-1 whitespace-nowrap z-10">{String(d.day).slice(5, 10)} · {fmt(d[k])}</div></div>)}</div>
    <div className="flex justify-between text-[11px] text-slate-400 mt-1"><span>{String(data[0]?.day).slice(5, 10)}</span><span>{String(data.at(-1)?.day).slice(5, 10)}</span></div></div>;
}
export function Save({ onSave, label = 'حفظ', className = '' }) {
  const [st, setSt] = useState('');
  return <div className={`flex items-center gap-3 ${className}`}><button type="button" disabled={st === 'busy'} className="btn btn-brand" onClick={async () => { setSt('busy'); try { await onSave(); setSt('ok'); setTimeout(() => setSt(''), 2000); } catch (e) { setSt(e.message); } }}>{st === 'busy' ? 'جارٍ الحفظ...' : label}</button>
    {st === 'ok' && <span className="text-emerald-600 text-sm font-semibold">تم الحفظ ✓</span>}{st && st !== 'ok' && st !== 'busy' && <span className="text-rose-600 text-sm">{st}</span>}</div>;
}
