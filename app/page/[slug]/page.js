import { notFound } from 'next/navigation';
import { sql } from '@/lib/db';
const get = async params => { const { slug } = await params; const [p] = await sql`select * from pages where slug=${slug}`; return p; };
export async function generateMetadata({ params }) { const p = await get(params); return { title: p?.title || 'غير موجود' }; }
export default async function InfoPage({ params }) {
  const p = await get(params); if (!p) notFound();
  return <div className="container-x py-10 max-w-3xl"><h1 className="text-3xl font-extrabold">{p.title}</h1><div className="card p-6 sm:p-8 mt-6 prose-ar">{p.body || 'سيتم إضافة المحتوى قريبًا.'}</div></div>;
}
