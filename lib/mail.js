import { createHash, randomInt } from 'node:crypto';
import { sql, getSettings } from './db';

export const mailReady = () => !!process.env.RESEND_API_KEY;
const hash = (code, secret) => createHash('sha256').update(code + ':' + secret).digest('hex');

export async function sendMail(to, subject, html) {
  const s = await getSettings();
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(15000),
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM || `${s.name} <no-reply@twiceone.store>`, to: [to], subject, html }),
  });
  if (!r.ok) throw new Error(`MAIL ${r.status}: ${(await r.text()).slice(0, 200)}`);
}
const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SITE = (process.env.SITE_URL || 'https://twiceone.store').replace(/\/$/, '');
// Branded shell shared by every store email: logo header, white card, contact footer. Tables + inline styles for mail clients.
export function layout(s, title, inner) {
  const logo = /^https?:/.test(s.logo || '') ? s.logo : SITE + (s.logo || '/logo.png');
  const wa = String(s.whatsapp || '').replace(/\D/g, '').replace(/^0/, '966');
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f1f5f9"><table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#f1f5f9"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:520px;font-family:Tahoma,Arial,sans-serif" dir="rtl">
<tr><td align="center" style="background:#ffffff;border-radius:18px 18px 0 0;padding:26px 24px 18px;border-bottom:3px solid ${esc(s.accent || '#f59e0b')}"><a href="${SITE}" style="text-decoration:none"><img src="${esc(logo)}" alt="${esc(s.name)}" height="46" style="height:46px;max-width:220px;border:0;display:inline-block"></a></td></tr>
<tr><td style="background:#ffffff;padding:28px 26px 30px;border-radius:0 0 18px 18px;text-align:right">
<h1 style="margin:0 0 14px;font-size:22px;line-height:1.5;color:#0b0f19">${esc(title)}</h1>${inner}</td></tr>
<tr><td align="center" style="padding:20px 16px 0;font-size:13px;line-height:2;color:#64748b">${esc(s.name)} — ${esc(s.tagline || '')}<br>
<a href="${SITE}" style="color:#0b0f19;font-weight:700;text-decoration:none">${SITE.replace(/^https?:\/\//, '')}</a>${wa ? ` &nbsp;·&nbsp; <a href="https://wa.me/${wa}" style="color:#0b0f19;font-weight:700;text-decoration:none">واتساب المتجر</a>` : ''}
<br><span style="font-size:12px;color:#94a3b8">رسالة آلية، لا ترد عليها.</span></td></tr>
</table></td></tr></table></body></html>`;
}
// One live code per (kind, ref); 10 minutes, 5 tries.
export async function sendCode(kind, ref, email, data = {}) {
  const s = await getSettings();
  const code = String(randomInt(100000, 1000000));
  await sql`delete from codes where (kind=${kind} and ref=${ref}) or expires_at < now()`;
  await sql`insert into codes(kind, ref, code_hash, data, expires_at) values(${kind}, ${ref}, ${hash(code, s.secret)}, ${sql.json(data)}, now() + interval '10 minutes')`;
  const title = kind === 'adm' ? 'رمز دخول لوحة التحكم' : kind === 'cusrst' ? 'رمز استعادة كلمة المرور' : 'رمز تفعيل حسابك';
  const lead = kind === 'adm' ? 'استخدم هذا الرمز لإكمال تسجيل الدخول إلى لوحة تحكم المتجر.' : kind === 'cusrst' ? `أهلًا${data.name ? ' ' + esc(data.name) : ''}، استخدم هذا الرمز لتعيين كلمة مرور جديدة لحسابك.` : `أهلًا${data.name ? ' ' + esc(data.name) : ''}، استخدم هذا الرمز لتفعيل حسابك وإكمال طلبك.`;
  await sendMail(email, `${code} رمز التحقق — ${s.name}`, layout(s, title, `
    <p style="margin:0 0 20px;font-size:16px;line-height:1.9;color:#334155">${lead}</p>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%"><tr><td align="center" style="background:#f8fafc;border:1px dashed #cbd5e1;border-radius:14px;padding:22px 10px">
      <div dir="ltr" style="font-family:Arial,Helvetica,sans-serif;font-size:38px;font-weight:700;letter-spacing:10px;color:#0b0f19">${code}</div>
      <div style="margin-top:8px;font-size:13px;color:#64748b">صالح لمدة 10 دقائق</div></td></tr></table>
    <p style="margin:20px 0 0;font-size:14px;line-height:1.9;color:#64748b">لا تشارك هذا الرمز مع أي أحد. فريق ${esc(s.name)} ما يطلبه منك أبدًا.<br>إذا ما طلبت الرمز أنت، تجاهل هذه الرسالة.</p>`));
}
export async function checkCode(kind, ref, code) {
  const s = await getSettings();
  const [r] = await sql`update codes set tries=tries+1 where kind=${kind} and ref=${ref} and expires_at > now() and tries < 5 returning *`;
  if (!r || r.code_hash !== hash(String(code || '').trim(), s.secret)) return null;
  await sql`delete from codes where id=${r.id}`;
  return r.data || {};
}
export const maskMail = e => String(e).replace(/^(.{2}).*(@.*)$/, '$1•••$2');
