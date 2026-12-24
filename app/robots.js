import { headers } from 'next/headers';
export const dynamic = 'force-dynamic';
export default async function robots() {
  const h = await headers();
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/checkout', '/order/'] }], sitemap: `https://${h.get('x-forwarded-host') || h.get('host')}/sitemap.xml` };
}
