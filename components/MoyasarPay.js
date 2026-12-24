'use client';
import { useEffect, useRef, useState } from 'react';

// Official Moyasar payment form (moyasar-payment-form 2.3.4, served from /public/moyasar). Card data goes straight
// from the browser to Moyasar; the store only receives the payment id.
export default function MoyasarPay({ pk, amount, no, token, name }) {
  const [err, setErr] = useState(''); const done = useRef(false);
  useEffect(() => {
    if (done.current) return; done.current = true;
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = '/moyasar/moyasar.css'; document.head.appendChild(css);
    const js = document.createElement('script'); js.src = '/moyasar/moyasar.js'; js.async = true;
    js.onerror = () => setErr('تعذّر تحميل نموذج الدفع. حدّث الصفحة وحاول مرة أخرى.');
    js.onload = () => { try {
      const back = `${location.origin}/api/pay/moyasar?no=${encodeURIComponent(no)}&t=${encodeURIComponent(token)}`;
      window.Moyasar.init({
        element: '.mysr-form', language: 'ar', amount, currency: 'SAR', description: `طلب رقم ${no}`, publishable_api_key: pk, callback_url: back,
        metadata: { order_no: no }, methods: ['creditcard', 'applepay'], supported_networks: ['mada', 'visa', 'mastercard'],
        apple_pay: { country: 'SA', label: /^[\x20-\x7E]+$/.test(name || '') ? name : 'TWICE ONE', validate_merchant_url: 'https://api.moyasar.com/v1/applepay/initiate' },
        on_completed: async p => { try { await fetch('/api/pay/moyasar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ no, t: token, id: p.id }) }); } catch {} },
      });
    } catch (e) { setErr('تعذّر تشغيل نموذج الدفع: ' + e.message); } };
    document.body.appendChild(js);
  }, []); // eslint-disable-line
  return <div>{err && <p role="alert" className="text-sm text-rose-600 mb-3">{err}</p>}<div className="mysr-form" dir="rtl" /></div>;
}
export function PayWatch({ ms = 3000, max = 25 }) {
  const n = useRef(0);
  useEffect(() => { const t = setInterval(() => { if (++n.current > max) return clearInterval(t); location.reload(); }, ms); return () => clearInterval(t); }, []); // eslint-disable-line
  return null;
}
