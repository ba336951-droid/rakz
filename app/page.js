import { PromoApply } from '@/components/Shop';
import Link from 'next/link';
import { sql, getSettings, publicSettings } from '@/lib/db';
import { listProducts, listCategories } from '@/lib/store';
import { Grid, Section, Trust, PayStrip } from '@/components/Bits';
import { Star } from '@/components/icons';
import Hero from '@/components/Hero';
import { Benefits, Testimonials, AppPreview } from '@/components/Marketing';

export default async function Home() {
  const s = publicSettings(await getSettings());
  const [banners, cats, sale, featured, best, fresh, reviews] = await Promise.all([
    sql`select * from banners where active order by sort, id`, listCategories(),
    listProducts({ onSale: true, sort: 'off', limit: 8 }), listProducts({ featured: true, limit: 8 }),
    listProducts({ sort: 'best', limit: 8 }), listProducts({ sort: 'new', limit: 8 }),
    sql`select r.name, r.rating, r.body, p.name product, p.slug from reviews r join products p on p.id=r.product_id where r.approved and r.rating>=4 and length(r.body)>10 order by r.created_at desc limit 6`,
  ]);
  const [promo] = await sql`select code, value from coupons where code='SA5' and active and type='percent' and (expires_at is null or expires_at > now())`;
  const buy = fresh.length === 1 ? `/p/${fresh[0].slug}` : '/products';
  const slides = banners.length ? banners : [
    ...(promo ? [{ theme: 'studio', art: 'camera', kicker: 'عرض خاص', title: `خصم ${Number(promo.value)}% على طلبك بالكود ${promo.code}`, subtitle: `اكتب الكود ${promo.code} في خانة «كود الخصم» في السلة قبل الدفع، وينخصم من الإجمالي مباشرة.`, cta_text: 'اطلبها بالخصم', cta_link: buy }] : []),
    { theme: 'studio', art: 'camera', kicker: 'بدون كهرباء · بدون واي فاي', title: 'راقب مكانك من جوالك وأنت في بيتك', subtitle: 'كاميرا على الطاقة الشمسية بشريحة 4G — تركّبها في المزرعة أو الاستراحة وتشتغل من نفسها.', cta_text: 'اطلبها الآن', cta_link: buy },
    { theme: 'studio', art: 'camera', kicker: '★★★★★ تقييم العملاء', title: '«مر عليها مطر وعجاج فوق السنة ولا تأثرت»', subtitle: 'أبو سعد — عميل اشترى الكاميرا. اقرأ بقية تقييمات عملائنا.', cta_text: 'اقرأ التقييمات', cta_link: '/#reviews' },
    { theme: 'studio', art: 'camera', kicker: 'وش تحصل عليه مع الكاميرا', title: 'عدستين، لوح شمسي، وراحة بال', points: ['تشتغل بدون كهرباء ولا تمديدات', 'ما تحتاج واي فاي — شريحة 4G', 'تشوف مكانك من جوالك وين ما كنت', 'عدستان: ثابتة ومتحركة', 'تتحمّل المطر والعجاج', 'نشرح لك التركيب ونبقى معك'], cta_text: 'اطلبها الآن', cta_link: buy },
    ...(s.pay.tamara ? [{ theme: 'light', kicker: 'اشترِ الآن وادفع لاحقًا', title: 'قسّطها على 4 دفعات مع تمارا', subtitle: 'بدون فوائد وبدون رسوم — اختر تمارا عند الدفع.', cta_text: 'تسوّق بالتقسيط', cta_link: '/products' }] : []),
  ];
  const empty = !fresh.length;
  const ld = { '@context': 'https://schema.org', '@type': 'Store', name: s.name, description: s.description || s.tagline, telephone: s.phone || undefined, email: s.email || undefined, image: s.logo || undefined };
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
    <h1 className="sr-only">{s.name} — كاميرا مراقبة بالطاقة الشمسية وشريحة 4G</h1>
    <Hero slides={slides} />
    {promo && <div className="container-x mt-4 sm:mt-5"><div className="rounded-2xl bg-amber-400 text-ink px-5 py-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-center"><span className="text-lg sm:text-xl font-extrabold">خصم {Number(promo.value)}% على طلبك</span><span className="text-sm sm:text-base font-semibold">استخدم الكود</span><span dir="ltr" className="rounded-xl border-2 border-dashed border-ink bg-white px-4 py-1.5 text-lg font-extrabold tracking-widest">{promo.code}</span><span className="text-sm sm:text-base font-semibold">في السلة قبل الدفع</span><PromoApply code={promo.code} className="rounded-xl bg-ink text-white px-4 py-2 text-sm font-bold disabled:opacity-80" /></div></div>}
    <PayStrip s={s} />
    <div className="mt-5 sm:mt-7"><Trust s={s} /></div>
    {featured.length > 0 && <Section title="اختيارنا لك" sub="منتجات مميزة ننصحك بها" href="/products"><Grid products={featured} lowStock={s.low_stock} /></Section>}
    <AppPreview href={buy} />
    <Testimonials />
    <Benefits />
    {cats.length > 0 && <Section title="تسوّق حسب القسم">
      <div className="flex sm:grid sm:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">{cats.map(c => <Link key={c.id} href={`/products?cat=${c.slug}`} className="group shrink-0 w-28 sm:w-auto text-center">
        <div className="aspect-square rounded-3xl bg-brand-soft overflow-hidden grid place-items-center text-3xl font-extrabold text-brand group-hover:shadow-lg transition">{c.image ? <img src={c.image} alt={c.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition duration-500" /> : [...c.name][0]}</div>
        <div className="mt-2.5 font-semibold text-sm">{c.name}</div><div className="text-xs text-slate-400">{c.count} منتج</div>
      </Link>)}</div>
    </Section>}
    {sale.some(p => !featured.find(f => f.id === p.id)) && <div className="bg-gradient-to-b from-rose-50 to-transparent mt-4"><Section title="العروض" sub="خصومات على منتجات مختارة" href="/products?sale=1"><Grid products={sale} lowStock={s.low_stock} /></Section></div>}
    {best.length > 0 && best.some(p => p.sold > 0) && <Section title="الأكثر مبيعًا" sub="ما يحبه عملاؤنا" href="/products?sort=best"><Grid products={best.filter(p => p.sold > 0)} lowStock={s.low_stock} /></Section>}
    {fresh.some(p => !featured.find(f => f.id === p.id)) && <Section title="وصل حديثًا" href="/products?sort=new"><Grid products={fresh} lowStock={s.low_stock} /></Section>}
    {empty && <section className="container-x py-8 text-center"><div className="card max-w-xl mx-auto p-10"><div className="text-2xl font-extrabold">نجهّز لك تشكيلتنا</div><p className="mt-3 text-slate-500 leading-8">منتجاتنا في الطريق إليك. تابعنا لتكون أول من يعرف عند الإطلاق.</p></div></section>}
    {reviews.length > 0 && <Section title="تقييمات المنتجات" sub="تقييمات حقيقية من مشترين">
      <div className="grid md:grid-cols-3 gap-4">{reviews.map((r, i) => <figure key={i} className="card p-5"><div className="flex">{[1, 2, 3, 4, 5].map(n => <Star key={n} on={n <= r.rating} />)}</div><blockquote className="mt-3 text-slate-700 leading-7 line-clamp-4">{r.body}</blockquote><figcaption className="mt-3 text-sm"><b>{r.name}</b> <span className="text-slate-400">— <Link href={`/p/${r.slug}`} className="hover:text-brand">{r.product}</Link></span></figcaption></figure>)}</div>
    </Section>}
  </>;
}
