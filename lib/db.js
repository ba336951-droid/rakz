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
alter table orders add column if not exists torod_order text;
alter table orders add column if not exists label_url text;
alter table orders add column if not exists track_url text;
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
 339,399,50,'["/camera.webp"]'::jsonb,'بدون كهرباء وواي فاي',true,'كاميرا مراقبة بالطاقة الشمسية وشريحة 4G من توايس ون — بدون كهرباء وبدون واي فاي.'
from m on conflict (slug) do nothing;
with m as (insert into settings(key,value) values('_fix_v2','true') on conflict do nothing returning 1)
update products set compare_price=399, badge='بدون كهرباء وواي فاي' from m where slug='solar-camera-4g';
with m as (insert into settings(key,value) values('_fix_v4','true') on conflict do nothing returning 1),
 p as (update products set price=339 from m where slug='solar-camera-4g' returning 1),
 c as (insert into coupons(code,type,value) select 'SA5','percent',5 from m on conflict (code) do nothing returning 1)
insert into settings(key,value) select 'announcement','"خصم 5% على طلبك — اكتب الكود SA5 في السلة قبل الدفع"'::jsonb from m
 on conflict (key) do update set value=excluded.value where settings.value='""'::jsonb;
create table if not exists codes(id serial primary key, kind text not null, ref text not null, code_hash text not null, data jsonb, tries int default 0, expires_at timestamptz not null);
alter table admins add column if not exists email text;
alter table customers add column if not exists email_verified boolean default false;
with m as (insert into settings(key,value) values('_fix_v3','true') on conflict do nothing returning 1)
update settings set value='false' from m where key='cod';
update pages set body='نشحن طلباتك داخل المملكة العربية السعودية.\n\n• مدة التوصيل المتوقعة مكتوبة في صفحة المنتج، وتبدأ من تأكيد الطلب.\n• رسوم الشحن تظهر لك في السلة قبل الدفع، وإذا كان طلبك مؤهلًا للشحن المجاني يظهر ذلك في السلة.\n• بعد الشحن تقدر تتابع طلبك من صفحة «تتبّع طلبك» برقم الطلب ورقم الجوال.\n• إذا تأخر طلبك أو عندك سؤال عن التوصيل لمنطقتك، راسلنا على واتساب المتجر.' where slug='shipping' and body='';
update pages set body='يحق لك إرجاع المنتج خلال 7 أيام من تاريخ الاستلام، حسب نظام التجارة الإلكترونية في المملكة.\n\n• الشرط: المنتج بحالته الأصلية، غير مستخدم، ومعه علبته وملحقاته كاملة.\n• إذا وصلك المنتج فيه عيب أو غير اللي طلبته، نتحمل نحن تكلفة شحن الإرجاع ونبدله لك أو نرجع مبلغك.\n• في غير هذه الحالات تكلفة شحن الإرجاع على المشتري.\n• يرجع المبلغ بنفس وسيلة الدفع بعد ما نستلم المنتج ونفحصه.\n• لطلب الإرجاع أو الاستبدال راسلنا على واتساب المتجر واذكر رقم الطلب.' where slug='returns' and body='';
update pages set body='نجمع فقط البيانات اللي نحتاجها لتنفيذ طلبك وخدمتك.\n\nوش نجمع:\n• الاسم ورقم الجوال والعنوان عند إنشاء الحساب أو الطلب.\n• تفاصيل طلباتك.\n• بيانات تصفح عامة (الصفحات اللي زرتها ونوع الجهاز) لتحسين المتجر.\n\nكيف نستخدمها:\n• تجهيز الطلب وشحنه والتواصل معك بخصوصه.\n• خدمة العملاء والضمان والإرجاع.\n\nمع مين نشاركها:\n• شركة الشحن (الاسم والجوال والعنوان) لتوصيل الطلب.\n• بوابة الدفع لإتمام عملية الدفع. بيانات بطاقتك تُدخل عند بوابة الدفع مباشرة ولا تُحفظ عندنا.\n\nما نبيع بياناتك ولا نعطيها لأي جهة لأغراض تسويقية.\n\nتقدر تطلب تعديل بياناتك أو حذف حسابك بمراسلتنا على واتساب المتجر.' where slug='privacy' and body='';
update pages set body='باستخدامك للمتجر وإتمامك للطلب فأنت توافق على التالي:\n\n• الأسعار بالريال السعودي وشاملة ضريبة القيمة المضافة.\n• الطلب يُعتبر مؤكدًا بعد إتمام الدفع أو تأكيد الطلب في حالة الدفع عند الاستلام.\n• تقدر تلغي طلبك قبل شحنه بمراسلتنا على واتساب المتجر.\n• الإرجاع والاستبدال حسب صفحة «الاستبدال والاسترجاع».\n• نحرص على دقة وصف المنتجات وصورها، وإذا وصلك منتج يختلف عن الوصف فلك حق إرجاعه.\n• يلزم إدخال بيانات صحيحة (الاسم، الجوال، العنوان) حتى يوصلك الطلب.\n• تخضع هذه الشروط لأنظمة المملكة العربية السعودية.' where slug='terms' and body='';
update pages set body='توايس ون متجر سعودي متخصص في كاميرات المراقبة اللي تشتغل بالطاقة الشمسية وشريحة 4G.\n\nفكرتنا بسيطة: تراقب مزرعتك أو استراحتك أو حلالك من جوالك، بدون كهرباء وبدون واي فاي.\n\nنشرح لك التركيب والتشغيل، ونبقى معك بعد الشراء. لأي سؤال راسلنا على واتساب المتجر.' where slug='about' and body='';
with m as (insert into settings(key,value) values('_fix_v5','true') on conflict do nothing returning 1),
 t as (update pages set body='باستخدامك لمتجر توايس ون وإتمامك للطلب فأنت توافق على الشروط التالية. نرجو قراءتها قبل الشراء.\n\nأولًا: الطلب والأسعار\n• الأسعار بالريال السعودي وشاملة ضريبة القيمة المضافة.\n• الطلب يُعتبر مؤكدًا بعد إتمام الدفع بنجاح، ويوصلك رقم الطلب في صفحة التأكيد.\n• يلزم إنشاء حساب ببريد إلكتروني صحيح ورقم جوال صحيح، لأننا نتواصل معك عليهما بخصوص طلبك.\n• الكميات محدودة، وإذا نفذ المنتج بعد طلبك لأي سبب نبلغك ونرجع مبلغك كاملًا.\n• لنا الحق في إلغاء أي طلب فيه بيانات غير صحيحة أو محاولة دفع مشبوهة، مع إرجاع المبلغ إن كان مدفوعًا.\n\nثانيًا: الدفع والتقسيط\n• الدفع إلكتروني فقط عبر الوسائل المعروضة في صفحة الدفع (مثل مدى وApple Pay وخدمات التقسيط المتاحة). لا يوجد دفع عند الاستلام.\n• بيانات بطاقتك تُدخل عند بوابة الدفع مباشرة ولا تُحفظ عندنا.\n• عند اختيار خدمة تقسيط (مثل تمارا أو تابي) فالعلاقة في الأقساط ومواعيدها ورسوم التأخير تكون بينك وبين مزوّد الخدمة حسب شروطه، والموافقة على التقسيط قرار المزوّد.\n\nثالثًا: كود الخصم\n• كود الخصم يُكتب في السلة قبل الدفع، ولا يُطبّق على طلب تم دفعه.\n• كود واحد لكل طلب، ولا يُستبدل بنقد.\n• لنا الحق في إيقاف أي كود أو تعديله في أي وقت، والطلبات المدفوعة قبل الإيقاف لا تتأثر.\n\nرابعًا: شروط خاصة بكاميرا المراقبة (طاقة شمسية + شريحة 4G)\n• الكاميرا تعمل عن طريق شبكة الجوال، فتحتاج شريحة بيانات فعّالة وتغطية 4G في موقع التركيب. تأكد من تغطية الشبكة في مكانك قبل الشراء.\n• رسوم شريحة البيانات وباقتها عند مشغّل الاتصالات يتحمّلها العميل، وهي خارج سعر الكاميرا إلا إذا ذُكر غير ذلك في صفحة المنتج.\n• جودة البث والتنبيهات تعتمد على قوة الشبكة في الموقع، وضعف التغطية أو انقطاعها ليس عيبًا في الكاميرا.\n• الشحن بالطاقة الشمسية يعتمد على تعرّض اللوح لأشعة الشمس المباشرة. تركيب اللوح في الظل أو تراكم الغبار عليه يقلل الشحن، وهذا ليس عيبًا في المنتج.\n• التركيب مسؤولية العميل، ونساعدك بالشرح عبر واتساب. الضرر الناتج عن تركيب خاطئ أو سقوط أو كسر أو عبث أو فتح الجهاز لا يُعتبر عيب تصنيع.\n• المشاهدة والتحكم تتم عبر تطبيق الكاميرا على الجوال، وهو تطبيق من طرف ثالث قد تتغير واجهته أو مزاياه مع تحديثاته.\n• حافظ على بيانات دخول التطبيق، ولا تشارك الكاميرا إلا مع من تثق فيه. حماية حسابك في التطبيق مسؤوليتك.\n\nخامسًا: الاستخدام النظامي والخصوصية\n• الكاميرا مخصصة لمراقبة ممتلكاتك الخاصة (مزرعة، استراحة، حلال، مستودع، منزل).\n• يُمنع استخدامها لتصوير الآخرين أو أماكنهم الخاصة بدون علمهم وإذنهم، أو توجيهها على بيوت الجيران والأماكن التي يُتوقع فيها الخصوصية.\n• العميل وحده مسؤول عن الالتزام بأنظمة المملكة في استخدام كاميرات المراقبة وفي حفظ التسجيلات ونشرها، ولا يتحمل المتجر أي مسؤولية عن سوء الاستخدام.\n\nسادسًا: حدود المسؤولية\n• الكاميرا وسيلة مساعدة للمراقبة والتنبيه، وليست ضمانًا لمنع السرقة أو الضرر. لا يتحمل المتجر الخسائر الناتجة عن سرقة أو تلف أو فقدان، ولا عن انقطاع التسجيل بسبب الشبكة أو البطارية أو التطبيق.\n• مسؤولية المتجر في كل الأحوال لا تتجاوز قيمة المنتج المدفوعة.\n\nسابعًا: الإلغاء والإرجاع\n• تقدر تلغي طلبك قبل شحنه بمراسلتنا على واتساب المتجر، ونرجع لك المبلغ كاملًا.\n• الإرجاع والاستبدال بعد الاستلام حسب صفحة «الاستبدال والاسترجاع».\n\nثامنًا: أحكام عامة\n• نحرص على دقة وصف المنتج وصوره، وإذا وصلك منتج يختلف عن الوصف فلك حق إرجاعه.\n• التقييمات المنشورة آراء عملاء، وننشرها بعد مراجعتها.\n• قد نحدّث هذه الشروط، والنسخة المنشورة هنا وقت طلبك هي التي تسري عليه.\n• تخضع هذه الشروط لأنظمة المملكة العربية السعودية، ومنها نظام التجارة الإلكترونية.\n• لأي استفسار أو شكوى راسلنا على واتساب المتجر ونرد عليك بأسرع وقت.' from m where slug='terms' and (body='' or body like 'باستخدامك للمتجر وإتمامك للطلب فأنت توافق على التالي:%') returning 1)
update pages set body='يحق لك إرجاع المنتج أو استبداله خلال 7 أيام من تاريخ الاستلام، حسب نظام التجارة الإلكترونية في المملكة.\n\nأولًا: شروط الإرجاع\n• المنتج بحالته الأصلية: غير مستخدم وغير مركّب، وبدون خدوش أو ثقوب تثبيت.\n• معه علبته الأصلية وكل الملحقات (اللوح الشمسي، قاعدة التثبيت، الكيابل، وأي ملحق جاء في العلبة).\n• الأختام واللواصق سليمة.\n• تقديم الطلب خلال 7 أيام من الاستلام مع رقم الطلب.\n\nثانيًا: إذا وصلك المنتج فيه عيب أو غير اللي طلبته\n• افحص الكاميرا عند الاستلام وجرّبها قبل التثبيت النهائي.\n• بلّغنا على واتساب خلال 7 أيام من الاستلام مع صورة أو مقطع يوضّح المشكلة.\n• نتحمل نحن تكلفة شحن الإرجاع، ونبدّل لك المنتج أو نرجع مبلغك كاملًا حسب اختيارك.\n\nثالثًا: حالات لا يشملها الإرجاع\n• المنتج المستخدم أو المركّب إذا لم يكن فيه عيب تصنيع.\n• الضرر الناتج عن سوء الاستخدام أو السقوط أو الكسر أو التركيب الخاطئ أو فتح الجهاز والعبث به.\n• نقص العلبة أو أحد الملحقات.\n• ضعف البث أو انقطاعه بسبب تغطية شبكة الجوال في موقعك، أو ضعف الشحن بسبب تركيب اللوح في الظل. تأكد من التغطية ومكان التركيب قبل الشراء.\n• شريحة البيانات أو باقتها إذا تم تفعيلها.\n\nرابعًا: تكلفة الشحن\n• في حالة العيب أو الخطأ منا: الشحن علينا.\n• في حالة الإرجاع لتغيير الرأي: تكلفة شحن الإرجاع على المشتري، وتُخصم رسوم الشحن الأصلية إن وُجدت.\n\nخامسًا: استرجاع المبلغ\n• نفحص المنتج بعد ما نستلمه، ثم نرجع المبلغ بنفس وسيلة الدفع.\n• مدة ظهور المبلغ في حسابك تعتمد على البنك أو مزوّد الدفع.\n• الطلبات المدفوعة بالتقسيط (تمارا أو تابي) يُرجع مبلغها عن طريق المزوّد نفسه وتُعدّل أقساطك عنده.\n\nسادسًا: الاستبدال\n• الاستبدال بنفس المنتج حسب توفّر الكمية، وإذا ما توفّر نرجع لك المبلغ.\n\nسابعًا: طريقة الطلب\n• راسلنا على واتساب المتجر واذكر رقم الطلب وسبب الإرجاع، ونعطيك تعليمات الشحن.\n• لا ترسل المنتج قبل ما نأكد لك طلب الإرجاع.' from m where slug='returns' and (body='' or body like 'يحق لك إرجاع المنتج خلال 7 أيام من تاريخ الاستلام، حسب نظام%');
`;

export function ready() {
  if (!sql) return Promise.reject(new Error('NO_DB'));
  return g.__schema || (g.__schema = sql.unsafe(SCHEMA).catch(e => { g.__schema = null; throw e; }));
}

export const DEFAULTS = {
  name: 'توايس ون', tagline: 'راقب مكانك من جوالك — بدون كهرباء وبدون واي فاي', description: 'توايس ون — كاميرات مراقبة على الطاقة الشمسية بشريحة 4G. تركيب سهل، توصيل سريع، ودعم بعد الشراء.', logo: '/logo.png', color: '#0b0f19', accent: '#f59e0b',
  announcement: '', whatsapp: '0581502177', phone: '', email: '', instagram: '', tiktok: '', snapchat: '', x: '',
  cr: '', vat_no: '', vat_rate: 15, shipping_fee: 25, free_shipping_min: 300, delivery_days: '2-5',
  cod: false, cod_fee: 0, bank: false, bank_details: '',
  moyasar_pk: '', moyasar_sk: '', paylink_id: '', paylink_sk: '', paylink_test: false, tamara_token: '', tamara_sandbox: false, tamara_notif: '', tabby_sk: '', tabby_merchant: '',
  torod_id: '', torod_sk: '', torod_test: false, torod_warehouse: '', torod_weight: 2,
  meta_pixel: '', tiktok_pixel: '', snap_pixel: '', ga4: '', gtm: '', gsc: '',
  popup: false, popup_title: 'خصم خاص لطلبك الأول', popup_text: 'سجّل رقم جوالك واحصل على كود الخصم فورًا', popup_coupon: '',
  low_stock: 5, reviews_auto: false, secret: '',
};
export const SECRET_KEYS = ['moyasar_sk', 'paylink_sk', 'tamara_token', 'tamara_notif', 'tabby_sk', 'torod_sk', 'secret'];

let cache = { t: 0, v: null };
export async function getSettings(fresh) {
  if (!fresh && cache.v && Date.now() - cache.t < 20000) return cache.v;
  await ready();
  const rows = await sql`select key, value from settings`;
  const v = { ...DEFAULTS };
  for (const r of rows) v[r.key] = r.value;
  v.moyasar_sk = process.env.MOYASAR_SECRET_KEY || v.moyasar_sk;
  v.moyasar_pk = process.env.MOYASAR_PUBLISHABLE_KEY || v.moyasar_pk;
  v.paylink_id = process.env.PAYLINK_API_ID || v.paylink_id;
  v.paylink_sk = process.env.PAYLINK_SECRET_KEY || v.paylink_sk;
  v.tamara_token = process.env.TAMARA_API_TOKEN || v.tamara_token;
  v.tabby_sk = process.env.TABBY_SECRET_KEY || v.tabby_sk;
  v.torod_id = process.env.TOROD_CLIENT_ID || v.torod_id;
  v.torod_sk = process.env.TOROD_CLIENT_SECRET || v.torod_sk;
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
  o.mail = !!process.env.RESEND_API_KEY;
  delete o.torod_id;
  o.pay = { paylink: !!s.paylink_id && !!s.paylink_sk, moyasar: !!s.moyasar_pk, tamara: !!s.tamara_token, tabby: !!s.tabby_sk && !!s.tabby_merchant, cod: !!s.cod, bank: !!s.bank && !!s.bank_details };
  return o;
}
export const num = v => (v == null ? null : Number(v));
export function slugify(s) {
  return String(s || '').trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'item';
}
