'use client';
import { useEffect } from 'react';
import { useShop } from './Shop';
// Fires the purchase event exactly once per order (deduplicated in localStorage) and empties the cart after an online payment.
export default function OrderDone({ no, total, ids, counted }) {
  const { clear, loaded } = useShop();
  useEffect(() => {
    if (!loaded || !counted) return;
    if (sessionStorage.getItem('paying')) { sessionStorage.removeItem('paying'); clear(); }
    const k = 'pur_' + no; if (localStorage.getItem(k)) return; localStorage.setItem(k, '1');
    try { const w = window; const v = { value: total, currency: 'SAR', content_ids: ids, content_type: 'product' };
      w.fbq?.('track', 'Purchase', v, { eventID: no }); w.ttq?.track('CompletePayment', { value: total, currency: 'SAR' }); w.snaptr?.('track', 'PURCHASE', { price: total, currency: 'SAR', transaction_id: no });
      w.gtag?.('event', 'purchase', { transaction_id: no, value: total, currency: 'SAR' }); w.dataLayer?.push({ event: 'purchase', ecommerce: { transaction_id: no, value: total, currency: 'SAR' } }); } catch {}
  }, [loaded]); // eslint-disable-line
  return null;
}
