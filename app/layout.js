import './globals.css';
import { IBM_Plex_Sans_Arabic } from 'next/font/google';
import { headers } from 'next/headers';
import { sql, getSettings, publicSettings, hasDb } from '@/lib/db';
import { listCategories } from '@/lib/store';
import Assistant from '@/components/Assistant';
import { ShopProvider, CartDrawer, WhatsFab, LeadPopup, ArValid } from '@/components/Shop';
import { Header, HideOnAdmin } from '@/components/Chrome';
import { Footer } from '@/components/Bits';
import Pixels from '@/components/Pixels';

const font = IBM_Plex_Sans_Arabic({ subsets: ['arabic', 'latin'], weight: ['400', '500', '600', '700'], variable: '--font-ar', display: 'swap' });
export const dynamic = 'force-dynamic';
const hex = v => (/^#[0-9a-f]{6}$/i.test(v || '') ? v : null);

async function load() {
  if (!hasDb) return null;
  try {
    const s = publicSettings(await getSettings());
    const [categories, [promo]] = await Promise.all([listCategories(), sql`select code, value from coupons where code='SA5' and active and type='percent' and (expires_at is null or expires_at > now())`]);
    return { s, categories, promo: promo ? { code: promo.code, value: Number(promo.value) } : null };
  } catch (e) { console.error(e); return null; }
}
export async function generateMetadata() {
  const d = await load(); if (!d) return { title: 'المتجر' };
  const h = await headers(); const host = h.get('x-forwarded-host') || h.get('host');
  const { s } = d;
  return { metadataBase: new URL(`https://${host}`), title: { default: `${s.name} — ${s.tagline}`, template: `%s | ${s.name}` }, description: s.description || s.tagline,
    openGraph: { siteName: s.name, locale: 'ar_SA', type: 'website', images: s.logo === '/logo.png' ? ['/camera.webp'] : s.logo ? [s.logo] : [] }, twitter: { card: 'summary_large_image' },
    verification: s.gsc ? { google: s.gsc } : undefined, icons: s.logo ? { icon: s.logo } : undefined };
}
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#ffffff' };

export default async function RootLayout({ children }) {
  const d = await load();
  if (!d) return <html lang="ar" dir="rtl"><body className={font.variable} style={{ fontFamily: 'system-ui', display: 'grid', placeItems: 'center', minHeight: '100vh', textAlign: 'center', padding: 24 }}><div><h1 style={{ fontSize: 26, fontWeight: 700 }}>المتجر قيد التجهيز</h1><p style={{ color: '#64748b', marginTop: 8 }}>لم يتم ربط قاعدة البيانات بعد.</p></div></body></html>;
  const { s, categories, promo } = d;
  return <html lang="ar" dir="rtl" className={font.variable} style={{ '--brand': hex(s.color) || '#0f766e', '--accent': hex(s.accent) || '#f59e0b' }}>
    <body className="font-sans antialiased min-h-screen flex flex-col">
      <ShopProvider settings={s}>
        <Header categories={categories} promo={promo} />
        <main className="flex-1">{children}</main>
        <HideOnAdmin><Footer s={s} categories={categories} /></HideOnAdmin>
        <CartDrawer /><WhatsFab /><Assistant /><LeadPopup /><ArValid />
      </ShopProvider>
      <Pixels s={s} />
    </body>
  </html>;
}
