import postgres from 'postgres';

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
export const hasDb = !!url;
const g = globalThis;
export const sql = g.__sql || (g.__sql = url ? postgres(url, {
  max: 5, idle_timeout: 20, prepare: false,
  ssl: /localhost|127\.0\.0\.1/.test(url) ? false : 'require',
  onnotice: () => {},
}) : null);

const SCHEMA = `
create table if not exists settings(key text primary key, value jsonb not null);
create table if not exists admins(id serial primary key, username text unique not null, pass_hash text not null, created_at timestamptz default now());
create table if not exists images(id text primary key, mime text not null, data bytea not null, created_at timestamptz default now());
create table if not exists categories(id serial primary key, name text not null, slug text unique not null, image text, sort int default 0, active boolean default true);
create table if not exists products(id serial primary key, name text not null, slug text unique not null, description text default '',
  price numeric(12,2) not null default 0, compare_price numeric(12,2), cost numeric(12,2), sku text, stock int default 0, track_stock boolean default true,
  category_id int references categories(id) on delete set null, images jsonb default '[]', options jsonb default '[]', badge text,
  featured boolean default false, active boolean default true, sold int default 0, views int default 0, seo_title text, seo_desc text, created_at timestamptz default now());
create table if not exists customers(id serial primary key, name text, phone text unique not null, email text, city text, address text,
  orders_count int default 0, total_spent numeric(12,2) default 0, marketing boolean default true, source text, notes text,
  first_seen timestamptz default now(), last_seen timestamptz default now());
alter table customers add column if not exists pass text;
create table if not exists orders(id serial primary key, no text unique not null, token text not null, customer_id int references customers(id) on delete set null,
  name text, phone text, email text, city text, district text, address text, notes text, items jsonb not null,
  subtotal numeric(12,2), discount numeric(12,2) default 0, shipping numeric(12,2) default 0, vat numeric(12,2) default 0, total numeric(12,2),
  coupon text, pay_method text, pay_status text default 'pending', pay_ref text, status text default 'new', visitor_id text, utm jsonb,
  tracking_no text, carrier text, created_at timestamptz default now(), updated_at timestamptz default now());
create table if not exists coupons(id serial primary key, code text unique not null, type text not null default 'percent', value numeric(12,2) default 0,
  min_total numeric(12,2) default 0, max_uses int, used int default 0, expires_at timestamptz, active boolean default true);
create table if not exists banners(id serial primary key, title text, subtitle text, cta_text text, cta_link text, image text, theme text default 'brand', sort int default 0, active boolean default true);
create table if not exists reviews(id serial primary key, product_id int references products(id) on delete cascade, name text, rating int, body text, approved boolean default false, created_at timestamptz default now());
create table if not exists visitors(id text primary key, first_seen timestamptz default now(), last_seen timestamptz default now(), referrer text, landing text, utm jsonb,
  device text, browser text, os text, country text, city text, customer_id int, pages int default 0, current_path text, cart_value numeric(12,2) default 0, left_at timestamptz);
create table if not exists events(id bigserial primary key, visitor_id text not null, type text not null, path text, title text, data jsonb, created_at timestamptz default now());
create index if not exists events_visitor on events(visitor_id, created_at);
create index if not exists events_time on events(created_at);
create index if not exists visitors_seen on visitors(last_seen);
create table if not exists carts(visitor_id text primary key, items jsonb, total numeric(12,2), name text, phone text, reached_checkout boolean default false, recovered boolean default false, updated_at timestamptz default now());
create table if not exists leads(id serial primary key, contact text unique not null, source text, visitor_id text, created_at timestamptz default now());
create table if not exists pages(slug text primary key, title text not null, body text default '');
insert into pages(slug,title,body) values
 ('about','من نحن',''),('shipping','الشحن والتوصيل',''),('returns','الاستبدال والاسترجاع',''),('privacy','سياسة الخصوصية',''),('terms','الشروط والأحكام','')
 on conflict do nothing;
with m as (insert into settings(key,value) values('_seed_camera','true') on conflict do nothing returning 1)
insert into products(name,slug,description,price,compare_price,stock,images,badge,featured,seo_desc)
select 'كاميرا مراقبة بالطاقة الشمسية 4G – توايس ون','solar-camera-4g',
 'كاميرا مراقبة تشتغل على الطاقة الشمسية وبشريحة 4G، فما تحتاج كهرباء ولا واي فاي.\n\n• تركّبها في أي مكان: مزرعة، استراحة، حلال أو عمارة تحت الإنشاء.\n• تشوف مكانك من جوالك وأنت في بيتك أو مسافر.\n• عدستان في كاميرا واحدة لتغطية أوسع.\n• لوح شمسي مرفق مع الكاميرا.\n• نشرح لك التركيب والتشغيل ونبقى معك بعد الشراء.',
 319,349,50,'["/camera.webp"]'::jsonb,'الأكثر طلبًا',true,'كاميرا مراقبة بالطاقة الشمسية وشريحة 4G من توايس ون — بدون كهرباء وبدون واي فاي.'
from m on conflict (slug) do nothing;
`;

export function ready() {
  if (!sql) return Promise.reject(new Error('NO_DB'));
  return g.__schema || (g.__schema = sql.unsafe(SCHEMA).catch(e => { g.__schema = null; throw e; }));
}

export const DEFAULTS = {
  name: 'توايس ون', tagline: 'راقب مكانك من جوالك — بدون كهرباء وبدون واي فاي', description: 'توايس ون — كاميرات مراقبة على الطاقة الشمسية بشريحة 4G. تركيب سهل، توصيل سريع، ودعم بعد الشراء.', logo: '/logo.png', color: '#0b0f19', accent: '#f59e0b',
  announcement: '', whatsapp: '0581502177', phone: '', email: '', instagram: '', tiktok: '', snapchat: '', x: '',
  cr: '', vat_no: '', vat_rate: 15, shipping_fee: 25, free_shipping_min: 300, delivery_days: '2-5',
  cod: true, cod_fee: 0, bank: false, bank_details: '',
  moyasar_pk: '', moyasar_sk: '', tamara_token: '', tamara_sandbox: false, tamara_notif: '',
  meta_pixel: '', tiktok_pixel: '', snap_pixel: '', ga4: '', gtm: '', gsc: '',
  popup: true, popup_title: 'خصم خاص لطلبك الأول', popup_text: 'سجّل رقم جوالك واحصل على كود الخصم فورًا', popup_coupon: '',
  low_stock: 5, reviews_auto: false, secret: '',
};
export const SECRET_KEYS = ['moyasar_sk', 'tamara_token', 'tamara_notif', 'secret'];

let cache = { t: 0, v: null };
export async function getSettings(fresh) {
  if (!fresh && cache.v && Date.now() - cache.t < 20000) return cache.v;
  await ready();
  const rows = await sql`select key, value from settings`;
  const v = { ...DEFAULTS };
  for (const r of rows) v[r.key] = r.value;
  v.moyasar_sk = process.env.MOYASAR_SECRET_KEY || v.moyasar_sk;
  v.moyasar_pk = process.env.MOYASAR_PUBLISHABLE_KEY || v.moyasar_pk;
  v.tamara_token = process.env.TAMARA_API_TOKEN || v.tamara_token;
  if (!v.secret) {
    v.secret = process.env.APP_SECRET || crypto.randomUUID() + crypto.randomUUID();
    await sql`insert into settings(key,value) values('secret', ${sql.json(v.secret)}) on conflict (key) do nothing`;
    const [r] = await sql`select value from settings where key='secret'`;
    v.secret = r.value;
  }
  cache = { t: Date.now(), v };
  return v;
}
export async function saveSettings(obj) {
  for (const [k, val] of Object.entries(obj)) {
    if (!(k in DEFAULTS) || k === 'secret') continue;
    await sql`insert into settings(key,value) values(${k}, ${sql.json(val)}) on conflict (key) do update set value=excluded.value`;
  }
  cache = { t: 0, v: null };
}
export function publicSettings(s) {
  const o = { ...s };
  for (const k of SECRET_KEYS) delete o[k];
  o.ai = !!process.env.ANTHROPIC_API_KEY;
  o.pay = { moyasar: !!s.moyasar_sk, tamara: !!s.tamara_token, cod: !!s.cod, bank: !!s.bank && !!s.bank_details };
  return o;
}
export const num = v => (v == null ? null : Number(v));
export function slugify(s) {
  return String(s || '').trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'item';
}
