'use client';
import { useState } from 'react';
export default function Track() {
  const [no, setNo] = useState(''); const [phone, setPhone] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async e => { e.preventDefault(); setErr(''); setBusy(true);
    const r = await fetch('/api/order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ no, phone }) }); const j = await r.json();
    if (r.ok) location.href = j.url; else { setErr(j.error); setBusy(false); } };
  return <div className="container-x py-12 sm:py-20 max-w-md"><title>تتبّع طلبك</title>
    <div className="card p-7"><h1 className="text-2xl font-extrabold text-center">تتبّع طلبك</h1><p className="text-slate-500 text-center mt-2 text-sm">أدخل رقم الطلب ورقم الجوال المستخدم في الطلب</p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <input className="input text-center" dir="ltr" inputMode="numeric" placeholder="رقم الطلب" value={no} onChange={e => setNo(e.target.value)} required aria-label="رقم الطلب" />
        <input className="input text-center" dir="ltr" inputMode="tel" placeholder="05XXXXXXXX" value={phone} onChange={e => setPhone(e.target.value)} required aria-label="رقم الجوال" />
        {err && <p role="alert" className="text-sm text-rose-600 text-center">{err}</p>}
        <button disabled={busy} className="btn btn-brand w-full">{busy ? 'جارٍ البحث...' : 'تتبّع الطلب'}</button>
      </form></div></div>;
}
