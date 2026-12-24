import { sql, ready } from '@/lib/db';
export async function GET(_req, { params }) {
  const { id } = await params;
  await ready();
  const [r] = await sql`select mime, data from images where id=${id}`;
  if (!r) return new Response('Not found', { status: 404 });
  return new Response(r.data, { headers: { 'Content-Type': r.mime, 'Cache-Control': 'public, max-age=31536000, immutable' } });
}
