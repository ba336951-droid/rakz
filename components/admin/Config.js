'use client';
import { useEffect, useState } from 'react';
import { api, useLoad, Field, Toggle, Card, Empty, Table, Td, Images, Save, waLink, dt } from './ui';

export function Settings({ tab, onSaved }) {
  const [s, setS] = useState(null);
  useEffect(() => { api('settings').then(setS); }, []);
  if (!s) return <Empty>جارٍ التحميل...</Empty>;
  const set = k => e => setS({ ...s, [k]: e?.target ? e.target.value : e });
  const T = (k, label, extra = {}) => <Field label={label} hint={extra.hint} className={extra.wide ? 'sm:col-span-2' : ''}>{extra.area ? <textarea className="input" rows={extra.area} value={s[k] ?? ''} onChange={set(k)} /> : <input className="input" type={extra.type || 'text'} dir={extra.ltr ? 'ltr' : undefined} placeholder={extra.ph} value={s[k] ?? ''} onChange={set(k)} />}</Field>;
  const save = <Save className="mt-5" onSave={async () => { await api('settings', { method: 'PUT', body: s }); onSaved?.(); }} />;
  if (tab === 'store') return <Card title="هوية المتجر"><div className="grid sm:grid-cols-2 gap-4">
    {T('name', 'اسم المتجر')}{T('tagline', 'الشعار النصي', { hint: 'جملة واحدة تقول لماذا يشتري العميل منك' })}
    {T('description', 'وصف المتجر', { wide: true, area: 2, hint: 'يظهر في قوقل وأسفل المتجر' })}
    <Field label="الشعار (Logo)"><Images multiple={false} max={500} value={s.logo ? [s.logo] : []} onChange={v => set('logo')(v[0] || '')} /></Field>
    <div className="grid grid-cols-2 gap-3"><Field label="اللون الأساسي"><input type="color" className="w-full h-12 rounded-xl border border-slate-200" value={s.color} onChange={set('color')} /></Field><Field label="اللون الثانوي"><input type="color" className="w-full h-12 rounded-xl border border-slate-200" value={s.accent} onChange={set('accent')} /></Field></div>
    {T('announcement', 'شريط الإعلان أعلى المتجر', { wide: true, ph: 'مثال: شحن مجاني للطلبات فوق 300 ر.س — لفترة محدودة', hint: 'اتركه فارغًا لإخفائه' })}
    {T('whatsapp', 'رقم واتساب', { ltr: true, ph: '05XXXXXXXX', hint: 'يظهر زر واتساب عائم للعملاء' })}{T('phone', 'هاتف التواصل', { ltr: true })}{T('email', 'البريد', { ltr: true })}
    {T('instagram', 'انستقرام (اسم الحساب)', { ltr: true })}{T('tiktok', 'تيك توك', { ltr: true })}{T('snapchat', 'سناب شات', { ltr: true })}{T('x', 'إكس', { ltr: true })}
    {T('cr', 'رقم السجل التجاري / وثيقة العمل الحر', { ltr: true, hint: 'إظهاره يرفع ثقة العميل' })}{T('vat_no', 'الرقم الضريبي', { ltr: true })}
  </div>{save}</Card>;
  if (tab === 'shipping') return <Card title="الشحن والضريبة"><div className="grid sm:grid-cols-2 gap-4">
    {T('shipping_fee', 'رسوم الشحن (ر.س)', { type: 'number', ltr: true })}{T('free_shipping_min', 'شحن مجاني للطلبات فوق (ر.س)', { type: 'number', ltr: true, hint: 'ضعه أعلى قليلًا من متوسط قيمة طلبك ليرفع العميل سلته. صفر = بدون شحن مجاني.' })}
    {T('delivery_days', 'مدة التوصيل (أيام)', { ltr: true, ph: '2-5' })}{T('vat_rate', 'نسبة الضريبة %', { type: 'number', ltr: true, hint: 'الأسعار المعروضة شاملة للضريبة' })}
    {T('low_stock', 'تنبيه «باقي X فقط» عند مخزون أقل من', { type: 'number', ltr: true })}
  </div>
    <h3 className="font-bold mt-7 mb-2">طرود — ربط شركات الشحن</h3>
    <p className="text-sm text-slate-500 mb-3 leading-7">من لوحة طرود: الإعدادات ← ربط المتجر ← الواجهة البرمجية والمطورون، انسخ <b>Client ID</b> و<b>Client Secret</b> والصقهما هنا واحفظ. بعدها يظهر في كل طلب زر «أسعار الشحن»: تختار شركة الشحن وسعرها، وتُخصم من محفظة طرود عند التأكيد فقط. فعّل «وضع التجربة» فقط إذا كانت المفاتيح من بيئة الاختبار.</p>
    <div className="grid sm:grid-cols-2 gap-4">{T('torod_id', 'Client ID', { ltr: true })}{T('torod_sk', 'Client Secret', { ltr: true })}
      {T('torod_warehouse', 'رمز المستودع في طرود', { ltr: true, ph: 'TW1', hint: 'نفس «رمز الفرع أو المستودع» الذي كتبته في عنوان الاستلام بطرود' })}{T('torod_weight', 'وزن كرتون المنتج الواحد (كجم)', { type: 'number', ltr: true, hint: 'يُضرب في عدد القطع ليحسب وزن الشحنة' })}
      <div><Toggle label="وضع التجربة (Sandbox)" checked={s.torod_test} onChange={set('torod_test')} /></div><TorodTest /></div>
    <p className="text-sm text-slate-500 mt-3 leading-7">ضع هذا الرابط في تطبيقك بلوحة طرود كرابط إشعارات (Webhook)، حتى تتحدث حالة الطلب تلقائيًا عند الشحن والتوصيل:<br /><b dir="ltr" className="break-all">{typeof location !== 'undefined' ? location.origin : ''}/api/ship/torod</b></p>
  {save}</Card>;
  if (tab === 'payment') return <div className="space-y-4">
    <Card title="بيلينك — مدى / فيزا / ماستركارد / Apple Pay"><p className="text-sm text-slate-500 mb-3 leading-7">من لوحة بيلينك my.paylink.sa: الإعدادات ← مفاتيح الربط API، انسخ <b>API ID</b> و<b>Secret Key</b> والصقهما هنا واحفظ. بعد الحفظ تظهر طريقة الدفع للعملاء تلقائيًا. فعّل «وضع التجربة» فقط إذا كانت المفاتيح من بيئة التجربة.</p>
      <div className="grid sm:grid-cols-2 gap-4">{T('paylink_id', 'API ID', { ltr: true, ph: 'APP_ID_...' })}{T('paylink_sk', 'المفتاح السري Secret Key', { ltr: true })}<div><Toggle label="وضع التجربة (Sandbox)" checked={s.paylink_test} onChange={set('paylink_test')} /></div></div>
      <p className="text-sm text-slate-500 mt-3 leading-7">في لوحة بيلينك ← الإعدادات ← Webhook، ضع هذا الرابط حتى يتأكد الطلب حتى لو أغلق العميل الصفحة بعد الدفع:<br /><b dir="ltr" className="break-all">{typeof location !== 'undefined' ? location.origin : ''}/api/pay/paylink</b></p></Card>
    <Card title="ميسر — مدى / فيزا / ماستركارد / Apple Pay"><p className="text-sm text-slate-500 mb-3 leading-7">من لوحة ميسر: الإعدادات ← مفاتيح API، انسخ <b>المفتاح العام Publishable Key</b> (زر النسخ جنبه) والصقه هنا واحفظ. ما تحتاج المفتاح السري ولا عناوين IP. بعد الحفظ تظهر طريقة الدفع للعملاء تلقائيًا.</p>
      <div className="grid sm:grid-cols-2 gap-4">{T('moyasar_pk', 'المفتاح العام Publishable Key', { ltr: true, ph: 'pk_live_...' })}</div><MoyasarHook /></Card>
    <Card title="تمارا — قسّطها على 4 دفعات"><p className="text-sm text-slate-500 mb-3 leading-7">بعد قبول متجرك في tamara.co يرسلون لك API Token. الصقه هنا. فعّل «وضع التجربة» فقط إذا كان المفتاح من بيئة Sandbox.</p>
      <div className="grid sm:grid-cols-2 gap-4">{T('tamara_token', 'API Token', { ltr: true })}<div className="pt-7"><Toggle label="وضع التجربة (Sandbox)" checked={s.tamara_sandbox} onChange={set('tamara_sandbox')} /></div></div></Card>
    <Card title="تابي — قسّطها على 4 دفعات"><p className="text-sm text-slate-500 mb-3 leading-7">بعد قبول متجرك في tabby.ai يعطونك المفتاح السري (Secret Key) ورمز المتجر (Merchant Code). الصقهما هنا وتظهر تابي للعملاء تلقائيًا.</p>
      <div className="grid sm:grid-cols-2 gap-4">{T('tabby_sk', 'المفتاح السري Secret Key', { ltr: true, ph: 'sk_...' })}{T('tabby_merchant', 'رمز المتجر Merchant Code', { ltr: true })}</div></Card>
    <Card title="طرق أخرى"><div className="grid sm:grid-cols-2 gap-4"><div><Toggle label="الدفع عند الاستلام" checked={s.cod} onChange={set('cod')} hint="يرفع عدد الطلبات لكنه يزيد المرتجعات — رسوم بسيطة تقلل الطلبات غير الجادة" />{T('cod_fee', 'رسوم الدفع عند الاستلام (ر.س)', { type: 'number', ltr: true })}</div>
      <div><Toggle label="تحويل بنكي" checked={s.bank} onChange={set('bank')} />{T('bank_details', 'بيانات الحساب البنكي', { area: 3, ph: 'اسم البنك، اسم صاحب الحساب، الآيبان' })}</div></div>{save}</Card>
  </div>;
  if (tab === 'pixels') return <Card title="بكسلات الإعلانات والتحليلات"><p className="text-sm text-slate-500 mb-4 leading-7">ضع رقم البكسل فقط. المتجر يرسل تلقائيًا أحداث: مشاهدة منتج، إضافة للسلة، بدء الدفع، شراء (مع القيمة) — وهي ما تحتاجه المنصات لتستهدف من يشبهون مشتريك وتحسب العائد على الإعلان.</p>
    <div className="grid sm:grid-cols-2 gap-4">{T('snap_pixel', 'Snapchat Pixel ID', { ltr: true })}{T('tiktok_pixel', 'TikTok Pixel ID', { ltr: true })}{T('meta_pixel', 'Meta Pixel ID (انستقرام وفيسبوك)', { ltr: true })}{T('ga4', 'Google Analytics 4', { ltr: true, ph: 'G-XXXXXXX' })}{T('gtm', 'Google Tag Manager', { ltr: true, ph: 'GTM-XXXXXX' })}{T('gsc', 'رمز توثيق Google Search Console', { ltr: true, hint: 'لتظهر في نتائج بحث قوقل أسرع' })}</div>{save}</Card>;
  if (tab === 'popup') return <Card title="نافذة جمع أرقام العملاء"><p className="text-sm text-slate-500 mb-4 leading-7">تظهر للزائر الجديد بعد 18 ثانية مرة واحدة. تحوّل الزائر الذي لم يشترِ إلى رقم تستطيع مراسلته لاحقًا.</p>
    <div className="grid sm:grid-cols-2 gap-4"><div className="sm:col-span-2"><Toggle label="تفعيل النافذة" checked={s.popup} onChange={set('popup')} /></div>{T('popup_title', 'العنوان')}{T('popup_coupon', 'كود الخصم الممنوح', { ltr: true, hint: 'أنشئ الكوبون أولًا من «الكوبونات» ثم اكتب كوده هنا' })}{T('popup_text', 'النص', { wide: true })}
      <div className="sm:col-span-2"><Toggle label="نشر التقييمات تلقائيًا بدون مراجعة" checked={s.reviews_auto} onChange={set('reviews_auto')} /></div></div>{save}</Card>;
  return null;
}
// Checks the saved Torod keys by asking Torod for the wallet balance. Save the keys first.
function TorodTest() {
  const [m, setM] = useState(null); const [busy, setBusy] = useState(false);
  return <div className="text-sm"><button type="button" className="btn btn-ghost !py-2 text-sm" disabled={busy} onClick={async () => { setBusy(true); setM(null); try { const j = await api('ship/test'); setM(['text-emerald-700', `الاتصال يعمل${j.balance != null ? ` — رصيد المحفظة: ${j.balance}` : ''}`]); } catch (e) { setM(['text-rose-600', e.message]); } setBusy(false); }}>{busy ? 'جارٍ الاختبار...' : 'اختبار الاتصال بعد الحفظ'}</button>{m && <p className={`mt-1.5 ${m[0]}`}>{m[1]}</p>}</div>;
}
export function Pages() {
  const [rows, reload] = useLoad('pages'); const [cur, setCur] = useState(null);
  if (!rows) return <Empty>جارٍ التحميل...</Empty>;
  const p = cur || rows[0];
  return <Card title="صفحات المتجر والسياسات"><p className="text-sm text-slate-500 mb-3 leading-7">سياسة الاسترجاع والشحن والخصوصية مطلوبة نظامًا ومن بوابات الدفع (ميسر وتمارا يراجعونها قبل التفعيل). اكتبها بوضوح.</p>
    <div className="flex gap-2 flex-wrap mb-4">{rows.map(r => <button key={r.slug} onClick={() => setCur(r)} className={`rounded-full px-4 py-1.5 text-sm border ${p.slug === r.slug ? 'bg-ink text-white border-ink' : 'border-slate-200'}`}>{r.title}</button>)}</div>
    <PageForm key={p.slug} p={p} reload={reload} /></Card>;
}
function PageForm({ p, reload }) {
  const [f, setF] = useState(p);
  return <div className="grid gap-4"><Field label="العنوان"><input className="input" value={f.title} onChange={e => setF({ ...f, title: e.target.value })} /></Field><Field label="المحتوى"><textarea className="input" rows={12} value={f.body} onChange={e => setF({ ...f, body: e.target.value })} /></Field>
    <Save onSave={async () => { await api('pages/' + p.slug, { method: 'PUT', body: f }); reload(); }} /></div>;
}
export function Leads() {
  const [rows] = useLoad('leads');
  return <Card title={`المشتركون ${rows ? `(${rows.length})` : ''}`}>{!rows ? <Empty>جارٍ التحميل...</Empty> : !rows.length ? <Empty>أرقام الزوار الذين سجّلوا في نافذة العروض تظهر هنا.</Empty> : <Table head={['الجوال', 'المصدر', 'التاريخ', '']}>{rows.map(l => <tr key={l.id}><Td><span dir="ltr">{l.contact}</span></Td><Td>{l.source}</Td><Td>{dt(l.created_at)}</Td><Td className="text-left"><a className="text-emerald-600 font-semibold" target="_blank" href={waLink(l.contact)}>واتساب</a></Td></tr>)}</Table>}</Card>;
}
export function LinkBuilder() {
  const [f, setF] = useState({ source: 'snapchat', medium: 'paid', campaign: '', path: '/' }); const [copied, setCopied] = useState(false);
  const url = typeof location === 'undefined' ? '' : `${location.origin}${f.path || '/'}${f.path.includes('?') ? '&' : '?'}utm_source=${encodeURIComponent(f.source)}&utm_medium=${encodeURIComponent(f.medium)}${f.campaign ? `&utm_campaign=${encodeURIComponent(f.campaign)}` : ''}`;
  return <Card title="منشئ روابط الحملات"><p className="text-sm text-slate-500 mb-4 leading-7">استخدم رابطًا مختلفًا لكل إعلان أو مؤثر. بعدها ترى في «الرئيسية» و«الزوار» بالضبط كم زائرًا ومشتريًا جاء من كل مصدر — فتعرف أين تضع ميزانيتك.</p>
    <div className="grid sm:grid-cols-4 gap-3"><Field label="المصدر"><select className="input" value={f.source} onChange={e => setF({ ...f, source: e.target.value })}>{['snapchat', 'tiktok', 'instagram', 'google', 'whatsapp', 'x', 'influencer', 'email', 'sms'].map(x => <option key={x}>{x}</option>)}</select></Field>
      <Field label="النوع"><select className="input" value={f.medium} onChange={e => setF({ ...f, medium: e.target.value })}><option value="paid">إعلان مدفوع</option><option value="influencer">مؤثر</option><option value="organic">منشور عادي</option><option value="bio">رابط البايو</option></select></Field>
      <Field label="اسم الحملة / المؤثر"><input className="input" dir="ltr" placeholder="ramadan-offer" value={f.campaign} onChange={e => setF({ ...f, campaign: e.target.value.replace(/\s+/g, '-') })} /></Field>
      <Field label="الصفحة المستهدفة"><input className="input" dir="ltr" value={f.path} onChange={e => setF({ ...f, path: e.target.value })} /></Field></div>
    <div className="mt-4 flex gap-2"><input readOnly dir="ltr" className="input !bg-slate-50 text-sm" value={url} /><button className="btn btn-brand shrink-0" onClick={() => { navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? 'تم النسخ ✓' : 'نسخ'}</button></div>
  </Card>;
}
export function Account() {
  const [f, setF] = useState({ current: '', next: '' }); const [me, setMe] = useState(null); const [email, setEmail] = useState('');
  useEffect(() => { api('me').then(j => { setMe(j); setEmail(j.email || ''); }).catch(() => {}); }, []);
  return <div className="space-y-4"><Card title="بريد المدير ورمز الدخول"><p className="text-sm text-slate-500 mb-3 leading-7">اكتب بريدك هنا، وعند كل تسجيل دخول للوحة يوصلك رمز تحقق على هذا البريد.{me && !me.mail && <b className="text-amber-700"> خدمة البريد غير مربوطة بعد، فالرمز ما ينرسل حتى تنربط.</b>}</p>
    <div className="max-w-md"><Field label="البريد الإلكتروني"><input className="input" type="email" dir="ltr" value={email} onChange={e => setEmail(e.target.value)} /></Field></div>
    <Save className="mt-4" onSave={async () => { await api('email', { method: 'POST', body: { email } }); }} label="حفظ البريد" /></Card>
  <Card title="تغيير كلمة المرور"><div className="grid sm:grid-cols-2 gap-4 max-w-xl"><Field label="الحالية"><input className="input" type="password" dir="ltr" value={f.current} onChange={e => setF({ ...f, current: e.target.value })} /></Field><Field label="الجديدة (10 أحرف على الأقل)"><input className="input" type="password" dir="ltr" value={f.next} onChange={e => setF({ ...f, next: e.target.value })} /></Field></div>
    <Save className="mt-4" onSave={async () => { await api('password', { method: 'POST', body: f }); setF({ current: '', next: '' }); }} label="تغيير كلمة المرور" /></Card></div>;
}

function MoyasarHook() {
  const [d, , ] = useLoad('moyasar', [], 5000); const [url, setUrl] = useState('');
  useEffect(() => { setUrl(location.origin + '/api/pay/moyasar/hook'); }, []);
  const Row = ({ l, v }) => <div className="flex items-center gap-2"><span className="text-xs text-slate-500 w-28 shrink-0">{l}</span><code dir="ltr" className="flex-1 min-w-0 truncate rounded-lg bg-white border border-slate-200 px-3 py-2 text-xs">{v}</code><button type="button" className="btn btn-ghost !py-1.5 !px-3 text-xs" onClick={() => navigator.clipboard?.writeText(v)}>نسخ</button></div>;
  const fresh = d?.code && Date.now() - d.at < 30 * 60000;
  return <div className="mt-5 rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
    <div><b className="text-sm">تأكيد الدفع (Webhook) — لازم مرة وحدة</b><p className="text-xs text-slate-500 leading-6 mt-1">بدون هذي الخطوة يبقى الطلب «بانتظار الدفع» حتى لو دفع العميل. من لوحة ميسر: الإعدادات ← Webhooks ← Add Webhook، ثم انسخ القيم التالية:</p></div>
    <Row l="Endpoint" v={url} />{d && <Row l="Secret Token" v={d.token} />}
    <p className="text-xs text-slate-500 leading-6">HTTP Method: <b>POST</b> · Events: اختر <b>payment_paid</b>. بعد الحفظ، إذا ظهر الـ Webhook «Unverified» اضغط Verify Webhook واكتب الرمز اللي يظهر هنا:</p>
    <div className={`rounded-xl px-4 py-3 text-center ${fresh ? 'bg-emerald-50 border border-emerald-200' : 'bg-white border border-dashed border-slate-300'}`}>{fresh ? <><div className="text-xs text-emerald-700">رمز التحقق من ميسر</div><div dir="ltr" className="text-2xl font-extrabold tracking-[0.3em] mt-1">{d.code}</div></> : <span className="text-xs text-slate-400">ننتظر رمز التحقق من ميسر... (يظهر هنا تلقائيًا)</span>}</div>
  </div>;
}
