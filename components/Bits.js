import Link from 'next/link';
import { Star, Truck, Shield, Refresh, Card } from './icons';
import { AddButton } from './Shop';
import { money } from '@/lib/fmt';

export function Price({ p, big }) {
  return <div className="flex items-baseline gap-2 flex-wrap">
    <span className={`font-extrabold ${big ? 'text-3xl' : 'text-base'} ${p.off ? 'text-rose-600' : ''}`}>{money(p.price)}</span>
    {p.off > 0 && <span className={`text-slate-400 line-through ${big ? 'text-lg' : 'text-xs'}`}>{money(p.compare_price)}</span>}
  </div>;
}
export function Stars({ value = 0, count, size = 'w-3.5 h-3.5' }) {
  if (!count) return null;
  return <div className="flex items-center gap-1 text-xs text-slate-500"><div className="flex" aria-label={`التقييم ${value} من 5`}>{[1, 2, 3, 4, 5].map(i => <Star key={i} className={size} on={i <= Math.round(value)} />)}</div><span>({count})</span></div>;
}
export function ProductCard({ p, lowStock = 5 }) {
  return <article className="card group overflow-hidden flex flex-col hover:shadow-lg hover:-translate-y-0.5 transition duration-300">
    <Link href={`/p/${p.slug}`} className="relative block aspect-square bg-slate-100 overflow-hidden">
      {p.image ? <img src={p.image} alt={p.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition duration-500" /> : <div className="w-full h-full grid place-items-center text-slate-300 text-sm">بدون صورة</div>}
      <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5 items-start">
        {p.off > 0 && <span className="rounded-full bg-rose-600 text-white text-xs font-bold px-2.5 py-1">خصم {p.off}%</span>}
        {p.badge && <span className="rounded-full bg-ink text-white text-xs font-semibold px-2.5 py-1">{p.badge}</span>}
      </div>
      {!p.in_stock && <div className="absolute inset-0 bg-white/60 grid place-items-center"><span className="rounded-full bg-slate-800 text-white text-xs px-3 py-1.5">نفدت الكمية</span></div>}
    </Link>
    <div className="p-3 sm:p-4 flex flex-col gap-2 flex-1">
      <Link href={`/p/${p.slug}`} className="font-semibold text-sm leading-6 line-clamp-2 min-h-12 hover:text-brand">{p.name}</Link>
      <Stars value={p.rating} count={p.reviews} />
      <Price p={p} />
      {p.slug === 'solar-camera-4g' && <p className="text-xs font-semibold text-emerald-700">🔥 تم طلب أكثر من 100 حبة</p>}
      {p.in_stock && p.track_stock && p.stock <= lowStock && <p className="text-xs font-medium text-amber-700">باقي {p.stock} فقط</p>}
      <div className="mt-auto pt-1"><AddButton product={{ id: p.id, name: p.name, slug: p.slug, price: p.price, options: p.options, in_stock: p.in_stock }} /></div>
    </div>
  </article>;
}
export function Grid({ products, lowStock }) {
  return <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">{products.map(p => <ProductCard key={p.id} p={p} lowStock={lowStock} />)}</div>;
}
export function Section({ title, sub, href, children }) {
  return <section className="container-x py-8 sm:py-12">
    <div className="flex items-end justify-between mb-5 sm:mb-7"><div><h2 className="text-xl sm:text-2xl font-extrabold">{title}</h2>{sub && <p className="text-slate-500 text-sm mt-1">{sub}</p>}</div>{href && <Link href={href} className="text-sm font-semibold text-brand whitespace-nowrap">عرض الكل ←</Link>}</div>
    {children}
  </section>;
}
export function Trust({ s }) {
  const items = [
    [Truck, 'توصيل سريع', `خلال ${s.delivery_days} أيام عمل`],
    [Shield, 'دفع آمن 100%', 'مدى · Apple Pay'],
    s.pay.tamara || s.pay.tabby ? [Card, s.pay.tamara && s.pay.tabby ? 'قسّطها مع تمارا أو تابي' : s.pay.tamara ? 'قسّطها مع تمارا' : 'قسّطها مع تابي', '4 دفعات بدون فوائد'] : [Card, 'طرق دفع متعددة', s.pay.cod ? 'والدفع عند الاستلام' : 'ادفع بالطريقة التي تناسبك'],
    [Refresh, 'استبدال واسترجاع', 'خلال 7 أيام من الاستلام'],
  ];
  return <div className="container-x"><div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{items.map(([Ic, t, d], i) => <div key={i} className="card flex items-center gap-3 p-3.5 sm:p-4"><span className="w-11 h-11 shrink-0 rounded-xl bg-brand-soft text-brand grid place-items-center"><Ic className="w-5 h-5" /></span><div className="min-w-0"><div className="font-bold text-sm">{t}</div><div className="text-xs text-slate-500 truncate">{d}</div></div></div>)}</div></div>;
}
export function PayStrip({ s }) {
  const card = s.pay.moyasar || s.pay.paylink;
  const m = [card && 'مدى', card && 'Apple Pay', s.pay.tamara && 'تمارا', s.pay.tabby && 'تابي'].filter(Boolean);
  if (!m.length) return null;
  return <div className="container-x mt-4 sm:mt-5"><div className="card px-4 py-3 flex flex-wrap items-center justify-center gap-2 text-sm"><span className="font-bold ml-1">ادفع بالطريقة اللي تناسبك:</span>{m.map(x => <span key={x} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold" dir="auto">{x}</span>)}</div></div>;
}
export function Footer({ s, categories }) {
  const wa = s.whatsapp && `https://wa.me/${String(s.whatsapp).replace(/\D/g, '').replace(/^0/, '966')}`;
  const soc = [['instagram', 'انستقرام', 'https://instagram.com/'], ['tiktok', 'تيك توك', 'https://tiktok.com/@'], ['snapchat', 'سناب شات', 'https://snapchat.com/add/'], ['x', 'إكس', 'https://x.com/']].filter(([k]) => s[k]);
  return <footer className="mt-12 bg-ink text-slate-300 text-sm">
    <div className="container-x py-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
      <div><div className="text-white text-xl font-extrabold">{s.name}</div><p className="mt-3 leading-7 text-slate-400">{s.description || s.tagline}</p></div>
      <div><div className="text-white font-bold mb-3">تسوّق</div><ul className="space-y-2"><li><Link href="/products">كل المنتجات</Link></li><li><Link href="/products?sale=1">العروض</Link></li>{categories.slice(0, 5).map(c => <li key={c.id}><Link href={`/products?cat=${c.slug}`}>{c.name}</Link></li>)}</ul></div>
      <div><div className="text-white font-bold mb-3">خدمة العملاء</div><ul className="space-y-2"><li><Link href="/track">تتبّع طلبك</Link></li><li><Link href="/page/shipping">الشحن والتوصيل</Link></li><li><Link href="/page/returns">الاستبدال والاسترجاع</Link></li><li><Link href="/page/about">من نحن</Link></li><li><Link href="/page/privacy">سياسة الخصوصية</Link></li><li><Link href="/page/terms">الشروط والأحكام</Link></li></ul></div>
      <div><div className="text-white font-bold mb-3">تواصل معنا</div><ul className="space-y-2">
        {wa && <li><a href={wa} target="_blank" rel="noopener">واتساب: <span dir="ltr">{s.whatsapp}</span></a></li>}
        {s.phone && <li><a href={`tel:${s.phone}`}>هاتف: <span dir="ltr">{s.phone}</span></a></li>}
        {s.email && <li><a href={`mailto:${s.email}`}>{s.email}</a></li>}
        {soc.map(([k, label, base]) => <li key={k}><a href={base + String(s[k]).replace(/^@/, '')} target="_blank" rel="noopener">{label}</a></li>)}
      </ul></div>
    </div>
    <div className="border-t border-white/10"><div className="container-x py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
      <div>© {new Date().getFullYear()} {s.name}. جميع الحقوق محفوظة.{s.cr && <> · سجل تجاري: {s.cr}</>}{s.vat_no && <> · الرقم الضريبي: {s.vat_no}</>}</div>
      <div className="flex flex-wrap gap-1.5">{['مدى', 'Apple Pay', s.pay.tamara && 'تمارا', s.pay.tabby && 'تابي', s.pay.cod && 'عند الاستلام'].filter(Boolean).map(x => <span key={x} className="rounded-md bg-white/10 px-2 py-1">{x}</span>)}</div>
    </div></div>
  </footer>;
}
