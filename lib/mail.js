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
// One live code per (kind, ref); 10 minutes, 5 tries.
export async function sendCode(kind, ref, email, data = {}) {
  const s = await getSettings();
  const code = String(randomInt(100000, 1000000));
  await sql`delete from codes where (kind=${kind} and ref=${ref}) or expires_at < now()`;
  await sql`insert into codes(kind, ref, code_hash, data, expires_at) values(${kind}, ${ref}, ${hash(code, s.secret)}, ${sql.json(data)}, now() + interval '10 minutes')`;
  await sendMail(email, `رمز التحقق ${code} — ${s.name}`,
    `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;font-size:16px;color:#0f172a;line-height:1.9"><p>رمز التحقق الخاص بك في ${s.name}:</p><p style="font-size:32px;font-weight:700;letter-spacing:6px;margin:12px 0" dir="ltr">${code}</p><p>الرمز صالح لمدة 10 دقائق. إذا ما طلبته أنت تجاهل هذه الرسالة.</p></div>`);
}
export async function checkCode(kind, ref, code) {
  const s = await getSettings();
  const [r] = await sql`update codes set tries=tries+1 where kind=${kind} and ref=${ref} and expires_at > now() and tries < 5 returning *`;
  if (!r || r.code_hash !== hash(String(code || '').trim(), s.secret)) return null;
  await sql`delete from codes where id=${r.id}`;
  return r.data || {};
}
export const maskMail = e => String(e).replace(/^(.{2}).*(@.*)$/, '$1•••$2');
