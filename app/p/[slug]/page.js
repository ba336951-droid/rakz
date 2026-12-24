import { PromoApply } from '@/components/Shop';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { sql, getSettings, publicSettings } from '@/lib/db';
import { getProduct, listProducts } from '@/lib/store';
import { Grid, Section, Price, Stars } from '@/components/Bits';
import { Gallery, Buy, ReviewForm } from '@/components/ProductBuy';
import { Truck, Shield, Refresh, Star, Clock } from '@/components/icons';
import { TESTIMONIALS } from '@/components/Marketing';
import { ReviewCards } from '@/components/AllReviews';

const slugOf = async params => decodeURIComponent((await params).slug);
export async function generateMetadata({ params }) {
  const p = await getProduct(await slugOf(params)); if (!p) return { title: 'غير موجود' };
  const desc = p.seo_desc || p.description.replace(/\s+/g, ' ').slice(0, 160);
  return { title: p.seo_title || p.name, description: desc, alternates: { canonical: `/p/${p.slug}` }, openGraph: { title: p.name, description: desc, images: p.images?.slice(0, 4) || [], type: 'website' } };
}
export default async function ProductPage({ params }) {
  const p = await getProduct(await slugOf(params)); if (!p) notFound();
  const s = publicSettings(await getSettings());
  const [promo] = await sql`select code, value from coupons where code='SA5' and active and type='percent' and (expires_at is null or expires_at > now())`;
  const [reviews, related] = await Promise.all([
    sql`select name, rating, body, created_at from reviews where product_id=${p.id} and approved order by created_at desc limit 30`,
    listProducts({ cat: p.cat_slug || undefined, exclude: p.id, sort: 'best', limit: 4 }),
  ]);
  const cam = p.slug === 'solar-camera-4g' ? TESTIMONIALS.filter(r => r.cam) : [];
  const freeShip = Number(s.free_shipping_min) > 0 && p.price >= Number(s.free_shipping_min);
  const low = p.in_stock && p.track_stock && p.stock <= s.low_stock;
  const ld = { '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.description, image: p.images, sku: p.sku || String(p.id),
    offers: { '@type': 'Offer', price: p.price, priceCurrency: 'SAR', availability: `https://schema.org/${p.in_stock ? 'InStock' : 'OutOfStock'}`, url: `/p/${p.slug}` },
    ...(p.reviews ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: p.rating, reviewCount: p.reviews } } : {}) };
  const light = { id: p.id, name: p.name, slug: p.slug, price: p.price, options: p.options, in_stock: p.in_stock, track_stock: p.track_stock, stock: p.stock };
  return <div className="container-x py-5 sm:py-8 pb-24 md:pb-8">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
    <nav className="text-xs text-slate-400 mb-4"><Link href="/">الرئيسية</Link> / {p.cat_slug && <><Link href={`/products?cat=${p.cat_slug}`}>{p.cat_name}</Link> / </>}<span>{p.name}</span></nav>
    <div className="grid md:grid-cols-2 gap-6 lg:gap-12">
      <div className="md:sticky md:top-32 self-start"><Gallery images={p.images || []} name={p.name} /></div>
      <div>
        <div className="flex flex-wrap gap-2 mb-3">{p.off > 0 && <span className="rounded-full bg-rose-600 text-white text-xs font-bold px-3 py-1">وفّر {p.off}%</span>}{p.badge && <span className="rounded-full bg-ink text-white text-xs font-semibold px-3 py-1">{p.badge}</span>}{p.sold >= 10 && <span className="rounded-full bg-amber-100 text-amber-800 text-xs font-semibold px-3 py-1">اشتراه {p.sold}+ عميل</span>}</div>
        <h1 className="text-2xl sm:text-3xl font-extrabold leading-snug">{p.name}</h1>
        <div className="mt-2"><a href="#reviews"><Stars value={p.rating} count={p.reviews} size="w-4 h-4" /></a></div>
        <div className="mt-4"><Price p={p} big /><p className="text-xs text-slate-400 mt-1">السعر شامل ضريبة القيمة المضافة</p></div>
        {p.in_stock && <p className="mt-3 text-sm font-semibold text-emerald-700">✓ متوفر{freeShip && ' · الشحن مجاني'}</p>}
        {promo && <p className="mt-3 inline-flex flex-wrap items-center gap-2 rounded-xl bg-amber-100 text-amber-900 text-sm font-bold px-3.5 py-2">خصم {Number(promo.value)}% إضافي بالكود <span dir="ltr" className="rounded-md border border-dashed border-amber-700 bg-white px-2 py-0.5 tracking-widest">{promo.code}</span> <PromoApply code={promo.code} className="rounded-md bg-amber-900 text-white px-2.5 py-1 text-xs font-bold disabled:opacity-80" /></p>}
        {p.slug === 'solar-camera-4g' && <p className="mt-3 text-sm font-semibold text-emerald-700">🔥 تم طلب أكثر من 100 حبة</p>}
        {low && <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-amber-50 text-amber-800 text-sm font-semibold px-3 py-1.5"><Clock className="w-4 h-4" />سارع بالطلب — باقي {p.stock} فقط في المخزون</p>}
        <div className="mt-6"><Buy p={light} /></div>
        <ul className="mt-6 grid gap-2.5 text-sm text-slate-600">
          <li className="flex items-center gap-2.5"><Truck className="w-5 h-5 text-brand" />التوصيل خلال {s.delivery_days} أيام عمل{freeShip ? ' · الشحن مجاني لهذا المنتج' : Number(s.free_shipping_min) > 0 && <> · شحن مجاني فوق {s.free_shipping_min} ر.س</>}</li>
          <li className="flex items-center gap-2.5"><Shield className="w-5 h-5 text-brand" />دفع آمن ومشفّر{s.pay.cod && ' · متاح الدفع عند الاستلام'}</li>
          <li className="flex items-center gap-2.5"><Refresh className="w-5 h-5 text-brand" /><Link href="/page/returns" className="underline decoration-dotted">سياسة الاستبدال والاسترجاع</Link></li>
        </ul>
        {p.description && <div className="mt-8 border-t border-slate-200 pt-6"><h2 className="font-bold text-lg mb-2">تفاصيل المنتج</h2><div className="prose-ar">{p.description}</div></div>}
      </div>
    </div>
    <section id="reviews" className="mt-12 scroll-mt-32">
      <h2 className="text-xl font-extrabold mb-4">تقييمات العملاء {p.reviews + cam.length > 0 && <span className="text-slate-400 font-normal text-base">({p.reviews + cam.length})</span>}</h2>
      {cam.length > 0 && <div className="mb-5"><ReviewCards list={cam} /></div>}
      {reviews.length > 0 ? <div className="grid md:grid-cols-2 gap-3 mb-5">{reviews.map((r, i) => <div key={i} className="card p-4"><div className="flex items-center justify-between"><b className="text-sm">{r.name}</b><div className="flex">{[1, 2, 3, 4, 5].map(n => <Star key={n} on={n <= r.rating} />)}</div></div>{r.body && <p className="mt-2 text-sm text-slate-600 leading-7">{r.body}</p>}</div>)}</div> : !cam.length && <p className="text-slate-500 text-sm mb-4">لا توجد تقييمات بعد. كن أول من يقيّم هذا المنتج.</p>}
      <ReviewForm productId={p.id} />
    </section>
    {related.length > 0 && <div className="-mx-4"><Section title="قد يعجبك أيضًا"><Grid products={related} lowStock={s.low_stock} /></Section></div>}
  </div>;
}
