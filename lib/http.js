import { NextResponse } from 'next/server';
export const json = (d, status = 200) => NextResponse.json(d, { status, headers: { 'Cache-Control': 'no-store' } });
export const bad = (msg, status = 400) => json({ error: msg }, status);
export function baseUrl(req) {
  const h = req.headers, host = h.get('x-forwarded-host') || h.get('host');
  return `${h.get('x-forwarded-proto') || (host?.startsWith('localhost') ? 'http' : 'https')}://${host}`;
}
export async function body(req) { try { return await req.json(); } catch { return {}; } }
export const str = (v, max = 300) => (v == null ? '' : String(v).trim().slice(0, max));
