import { headers } from 'next/headers';
import { sql, ready, hasDb } from '@/lib/db';
export const dynamic = 'force-dynamic';
export default async function sitemap() {
  const h = await headers(); const base = `https://${h.get('x-forwarded-host') || h.get('host')}`;
  if (!hasDb) return [{ url: base }];
  await ready();
  const [ps, cs] = await Promise.all([sql`select slug, created_at from products where active`, sql`select slug from categories where active`]);
  return [{ url: base, changeFrequency: 'daily', priority: 1 }, { url: `${base}/products`, changeFrequency: 'daily', priority: 0.9 },
    ...cs.map(c => ({ url: `${base}/products?cat=${encodeURIComponent(c.slug)}`, changeFrequency: 'daily', priority: 0.8 })),
    ...ps.map(p => ({ url: `${base}/p/${encodeURIComponent(p.slug)}`, lastModified: p.created_at, changeFrequency: 'weekly', priority: 0.7 })),
    ...['about', 'shipping', 'returns', 'privacy', 'terms'].map(x => ({ url: `${base}/page/${x}`, priority: 0.3 }))];
}
