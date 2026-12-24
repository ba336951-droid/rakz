import Link from 'next/link';
import { getSettings } from '@/lib/db';
import { listProducts, listCategories } from '@/lib/store';
import { Grid } from '@/components/Bits';

const SORTS = [['new', 'الأحدث'], ['best', 'الأكثر مبيعًا'], ['low', 'السعر: الأقل'], ['high', 'السعر: الأعلى'], ['off', 'أعلى خصم']];
export async function generateMetadata({ searchParams }) {
  const q = await searchParams; const cats = await listCategories(); const c = cats.find(x => x.slug === q.cat);
  return { title: q.q ? `نتائج البحث: ${q.q}` : c ? c.name : q.sale ? 'العروض' : 'كل المنتجات', robots: q.q ? { index: false } : undefined, alternates: { canonical: c ? `/products?cat=${c.slug}` : '/products' } };
}
export default async function Products({ searchParams }) {
  const q = await searchParams;
  const s = await getSettings();
  const [cats, products] = await Promise.all([listCategories(), listProducts({ cat: q.cat, q: q.q?.slice(0, 80), sort: q.sort, onSale: !!q.sale, limit: 120 })]);
  const c = cats.find(x => x.slug === q.cat);
  const suggest = products.length ? [] : await listProducts({ limit: 4 });
  const url = p => { const u = new URLSearchParams({ ...(q.cat && { cat: q.cat }), ...(q.q && { q: q.q }), ...(q.sale && { sale: '1' }), ...(q.sort && { sort: q.sort }), ...p }); for (const [k, v] of [...u]) if (!v) u.delete(k); return `/products${u.size ? '?' + u : ''}`; };
  const chip = on => `shrink-0 rounded-full px-4 py-2 text-sm font-medium border transition ${on ? 'bg-ink text-white border-ink' : 'bg-white border-slate-200 hover:border-brand'}`;
  return <div className="container-x py-6 sm:py-10">
    <nav className="text-xs text-slate-400 mb-3"><Link href="/">الرئيسية</Link> / <span>{c?.name || 'المنتجات'}</span></nav>
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl sm:text-3xl font-extrabold">{q.q ? `نتائج البحث عن «${q.q}»` : c ? c.name : q.sale ? 'العروض' : 'كل المنتجات'}</h1><p className="text-sm text-slate-500 mt-1">{products.length} منتج</p></div>
      {products.length > 1 && <div className="flex gap-2 overflow-x-auto no-scrollbar max-w-full">{SORTS.map(([k, l]) => <Link key={k} href={url({ sort: k })} className={chip((q.sort || 'new') === k)} scroll={false}>{l}</Link>)}</div>}
    </div>
    {cats.length > 0 && <div className="flex gap-2 overflow-x-auto no-scrollbar mt-5 -mx-4 px-4 sm:mx-0 sm:px-0">
      <Link href={url({ cat: '' })} className={chip(!q.cat)}>الكل</Link>{cats.map(x => <Link key={x.id} href={url({ cat: x.slug })} className={chip(q.cat === x.slug)}>{x.name}</Link>)}
    </div>}
    <div className="mt-6">{products.length ? <Grid products={products} lowStock={s.low_stock} /> : <div className="card p-12 text-center"><p className="font-bold text-lg">لا توجد منتجات مطابقة</p><p className="text-slate-500 mt-2">جرّب كلمة بحث أخرى أو تصفّح كل المنتجات.</p><Link href="/products" className="btn btn-brand mt-5">كل المنتجات</Link></div>}</div>
    {suggest.length > 0 && <div className="mt-8"><h2 className="text-xl font-extrabold mb-4">ممكن يهمك</h2><Grid products={suggest} lowStock={s.low_stock} /></div>}
  </div>;
}
