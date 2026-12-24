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
export const Card = ({ title, action, children, className = '' }) => <div className={`card p-4 sm:p-5 min-w-0 ${className}`}>{(title || action) && <div className="flex items-center justify-between mb-3 gap-2"><h3 className="font-bold">{title}</h3>{action}</div>}{children}</div>;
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

// Smooth area chart with gridlines, peak label and hover read-out. Pure SVG, no chart library.
export function Area({ data, k, label, fmt = v => v, color = 'var(--brand)' }) {
  const [hi, setHi] = useState(null);
  const W = 600, H = 170, P = 6, n = data.length, max = Math.max(1, ...data.map(d => d[k]));
  const x = i => (n === 1 ? W / 2 : P + (i / (n - 1)) * (W - P * 2)), y = v => H - 8 - (v / max) * (H - 26);
  const pts = data.map((d, i) => [x(i), y(d[k])]);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const id = 'g' + k + String(color).replace(/\W/g, '');
  const cur = hi ?? n - 1, total = data.reduce((a, d) => a + d[k], 0);
  return <div>
    <div className="flex items-end justify-between mb-2"><div><div className="text-2xl font-extrabold">{fmt(total)}</div><div className="text-xs text-slate-400">الإجمالي في الفترة</div></div>
      <div className="text-left text-xs text-slate-500"><div dir="ltr">{String(data[cur]?.day).slice(0, 10)}</div><div className="font-bold text-slate-800 text-sm">{fmt(data[cur]?.[k] || 0)}</div></div></div>
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-44" preserveAspectRatio="none" role="img" aria-label={label} onMouseLeave={() => setHi(null)}
      onMouseMove={e => { const r = e.currentTarget.getBoundingClientRect(); setHi(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width) * (n - 1))))); }}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity="0.28" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      {[0.25, 0.5, 0.75, 1].map(t => <line key={t} x1="0" x2={W} y1={y(max * t)} y2={y(max * t)} stroke="#e2e8f0" strokeDasharray="3 5" vectorEffect="non-scaling-stroke" />)}
      {n > 1 && <path d={`${line} L${x(n - 1)} ${H} L${x(0)} ${H} Z`} fill={`url(#${id})`} />}
      {n > 1 && <path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
      <line x1={pts[cur][0]} x2={pts[cur][0]} y1="0" y2={H} stroke="#94a3b8" strokeDasharray="2 4" vectorEffect="non-scaling-stroke" />
      <circle cx={pts[cur][0]} cy={pts[cur][1]} r="4" fill="#fff" stroke={color} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
    </svg>
    <div className="flex justify-between text-[11px] text-slate-400 mt-1" dir="ltr"><span>{String(data[0]?.day).slice(5, 10)}</span><span>{String(data.at(-1)?.day).slice(5, 10)}</span></div></div>;
}
const IC = { home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10', orders: 'M6 2h12l1 5H5l1-5zM5 7h14v14H5zM9 11h6M9 15h6', visitors: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z', customers: 'M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 3a4 4 0 100 8 4 4 0 000-8zM22 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8',
  products: 'M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8', categories: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z', banners: 'M3 5h18v14H3zM3 15l5-5 4 4 3-3 6 6', reviews: 'M12 2l3 6.5 7 .9-5 4.8 1.3 7L12 17.8 5.700 21.2 7 14.200 2 9.400l7-.9z', pages: 'M6 2h9l5 5v15H6zM14 2v6h6M9 13h8M9 17h8',
  carts: 'M2 3h3l3 12h11l2-8H7M9 20a1 1 0 100 2 1 1 0 000-2zM18 20a1 1 0 100 2 1 1 0 000-2z', coupons: 'M20 12l-8 8-9-9V3h8zM7.500 7.500h.01', links: 'M10 14a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1M14 10a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1', pixels: 'M3 3v18h18M7 15l4-4 3 3 5-6', popup: 'M7 2h10v20H7zM11 18h2', leads: 'M4 4h16v16H4zM4 6l8 7 8-7',
  store: 'M3 9l1-5h16l1 5M4 9v11h16V9M9 20v-6h6v6', shipping: 'M1 5h13v11H1zM14 9h5l3 3v4h-8M5.500 16a2 2 0 100 4 2 2 0 000-4zM18.500 16a2 2 0 100 4 2 2 0 000-4z', payment: 'M2 5h20v14H2zM2 10h20M6 15h4', account: 'M12 3a4 4 0 100 8 4 4 0 000-8zM4 21a8 8 0 0116 0',
  money: 'M12 2v20M17 6H9.500a3.500 3.500 0 000 7h5a3.500 3.500 0 010 7H6', trend: 'M3 17l6-6 4 4 8-8M15 7h6v6', box: 'M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8', clock: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2', tag: 'M20 12l-8 8-9-9V3h8zM7.500 7.500h.01', x: 'M12 3a9 9 0 100 18 9 9 0 000-18zM9 9l6 6M15 9l-6 6' };
export const Icon = ({ n, className = 'w-[18px] h-[18px]' }) => <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={IC[n] || IC.home} /></svg>;
