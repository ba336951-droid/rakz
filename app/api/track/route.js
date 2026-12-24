import { sql, ready } from '@/lib/db';
import { json, body, str } from '@/lib/http';
import { limited, ipOf } from '@/lib/auth';

const TYPES = new Set(['pageview', 'product_view', 'add_to_cart', 'remove_from_cart', 'checkout_start', 'search', 'coupon', 'leave', 'ping', 'whatsapp']);
function ua(u = '') {
  const device = /ipad|tablet/i.test(u) ? 'تابلت' : /mobi|iphone|android/i.test(u) ? 'جوال' : 'كمبيوتر';
  const os = /iphone|ipad|ios/i.test(u) ? 'iOS' : /android/i.test(u) ? 'Android' : /windows/i.test(u) ? 'Windows' : /mac os/i.test(u) ? 'macOS' : /linux/i.test(u) ? 'Linux' : 'أخرى';
  const browser = /edg\//i.test(u) ? 'Edge' : /instagram/i.test(u) ? 'Instagram' : /tiktok|musical_ly/i.test(u) ? 'TikTok' : /snapchat/i.test(u) ? 'Snapchat' : /fban|fbav/i.test(u) ? 'Facebook' : /chrome|crios/i.test(u) ? 'Chrome' : /safari/i.test(u) ? 'Safari' : /firefox/i.test(u) ? 'Firefox' : 'أخرى';
  return { device, os, browser, bot: /bot|crawl|spider|headless|lighthouse|preview|monitor/i.test(u) };
}
export async function POST(req) {
  const b = await body(req);
  const vid = str(b.vid, 40), type = str(b.type, 30);
  if (!/^[a-z0-9-]{16,40}$/i.test(vid) || !TYPES.has(type)) return json({ ok: false });
  const u = ua(req.headers.get('user-agent') || '');
  if (u.bot || limited('t:' + ipOf(req), 240, 60000)) return json({ ok: false });
  await ready();
  const path = str(b.path, 300), title = str(b.title, 200);
  const utm = b.utm && typeof b.utm === 'object' && Object.keys(b.utm).length ? Object.fromEntries(Object.entries(b.utm).slice(0, 8).map(([k, v]) => [str(k, 30), str(v, 120)])) : null;
  const dec = v => { try { return decodeURIComponent(v || ''); } catch { return v || ''; } };
  const isPage = type === 'pageview' || type === 'product_view';
  await sql`insert into visitors(id, referrer, landing, utm, device, browser, os, country, city, pages, current_path)
    values(${vid}, ${str(b.ref, 300) || null}, ${path}, ${utm ? sql.json(utm) : null}, ${u.device}, ${u.browser}, ${u.os},
      ${req.headers.get('x-vercel-ip-country') || null}, ${dec(req.headers.get('x-vercel-ip-city')) || null}, ${type === 'pageview' ? 1 : 0}, ${path})
    on conflict (id) do update set last_seen=now(),
      left_at=${type === 'leave' ? sql`now()` : null},
      pages=visitors.pages+${type === 'pageview' ? 1 : 0},
      current_path=${isPage ? path : sql`visitors.current_path`},
      utm=coalesce(visitors.utm, excluded.utm)`;
  if (type !== 'ping') {
    const data = b.data && typeof b.data === 'object' ? JSON.parse(JSON.stringify(b.data).slice(0, 1500).replace(/[^}\]"\d]*$/, '') || '{}') : null;
    await sql`insert into events(visitor_id, type, path, title, data) values(${vid}, ${type}, ${path}, ${title}, ${data ? sql.json(data) : null})`.catch(() => {});
    if (type === 'product_view' && b.data?.id) await sql`update products set views=views+1 where id=${parseInt(b.data.id) || 0}`;
  }
  return json({ ok: true });
}
