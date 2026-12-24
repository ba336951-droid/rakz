'use client';
import { useState } from 'react';
import { api, useLoad, money, Modal, Field, Toggle, Card, Empty, Badge, Table, Td, Images, Save } from './ui';

function ProductForm({ item, cats, onDone, onClose }) {
  const [f, setF] = useState(item || { name: '', description: '', price: '', compare_price: '', cost: '', sku: '', stock: 0, track_stock: true, category_id: '', images: [], options: [], badge: '', featured: false, active: true, seo_title: '', seo_desc: '' });
  const set = k => e => setF({ ...f, [k]: e?.target ? e.target.value : e });
  const [optText, setOptText] = useState((f.options || []).map(o => `${o.name}: ${o.values.join('، ')}`).join('\n'));
  const save = async () => {
    const options = optText.split('\n').map(l => l.split(':')).filter(a => a.length > 1 && a[0].trim()).map(([n, ...v]) => ({ name: n.trim(), values: v.join(':').split(/[،,]/).map(x => x.trim()).filter(Boolean) })).filter(o => o.values.length);
    await api('products' + (item ? '/' + item.id : ''), { method: item ? 'PUT' : 'POST', body: { ...f, options, stock: parseInt(f.stock) || 0 } }); onDone();
  };
  const profit = f.price && f.cost ? Number(f.price) - Number(f.cost) : null;
  return <Modal title={item ? 'تعديل منتج' : 'منتج جديد'} onClose={onClose} wide>
    <div className="grid sm:grid-cols-2 gap-4">
      <Field label="اسم المنتج" className="sm:col-span-2" hint="اسم واضح يتضمن الكلمة التي يبحث عنها العميل، مثل: «عطر عود فاخر 100 مل»"><input className="input" value={f.name} onChange={set('name')} /></Field>
      <Field label="الصور" className="sm:col-span-2" hint="الصورة الأولى هي الرئيسية. يفضّل صور مربعة بخلفية نظيفة — الصورة أهم عامل في قرار الشراء."><Images value={f.images || []} onChange={set('images')} /></Field>
      <Field label="السعر (ر.س) شامل الضريبة"><input className="input" type="number" step="0.01" min="0" dir="ltr" value={f.price} onChange={set('price')} /></Field>
      <Field label="السعر قبل الخصم" hint="اتركه فارغًا إن لم يوجد خصم. يظهر مشطوبًا مع نسبة التوفير."><input className="input" type="number" step="0.01" min="0" dir="ltr" value={f.compare_price ?? ''} onChange={set('compare_price')} /></Field>
      <Field label="التكلفة عليك" hint={profit != null ? `ربحك في القطعة: ${money(profit)} (${Math.round((profit / f.price) * 100)}%)` : 'لا تظهر للعميل — لحساب أرباحك'}><input className="input" type="number" step="0.01" min="0" dir="ltr" value={f.cost ?? ''} onChange={set('cost')} /></Field>
      <Field label="القسم"><select className="input" value={f.category_id ?? ''} onChange={set('category_id')}><option value="">بدون قسم</option>{cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
      <Field label="الكمية في المخزون"><input className="input" type="number" dir="ltr" value={f.stock} onChange={set('stock')} disabled={!f.track_stock} /></Field>
      <Field label="رمز المنتج SKU"><input className="input" dir="ltr" value={f.sku ?? ''} onChange={set('sku')} /></Field>
      <Field label="الوصف" className="sm:col-span-2" hint="ابدأ بالفائدة للعميل ثم المواصفات: المقاس، الخامة، طريقة الاستخدام، محتويات العلبة."><textarea className="input" rows={5} value={f.description} onChange={set('description')} /></Field>
      <Field label="الخيارات (مقاس، لون...)" className="sm:col-span-2" hint="كل خيار في سطر بهذا الشكل — المقاس: S، M، L"><textarea className="input" rows={2} placeholder="المقاس: S، M، L" value={optText} onChange={e => setOptText(e.target.value)} /></Field>
      <Field label="شارة على الصورة" hint="مثل: جديد، حصري، الأكثر طلبًا"><input className="input" maxLength={20} value={f.badge ?? ''} onChange={set('badge')} /></Field>
      <div className="space-y-1 pt-6"><Toggle label="ظاهر في المتجر" checked={f.active} onChange={set('active')} /><Toggle label="منتج مميز (يظهر في «اختيارنا لك»)" checked={f.featured} onChange={set('featured')} /><Toggle label="تتبّع المخزون" checked={f.track_stock} onChange={set('track_stock')} hint="عند إيقافه يبقى المنتج متاحًا دائمًا" /></div>
      <details className="sm:col-span-2"><summary className="cursor-pointer text-sm font-semibold text-brand">إعدادات الظهور في قوقل (SEO)</summary><div className="grid gap-4 mt-3"><Field label="عنوان الصفحة في قوقل"><input className="input" maxLength={70} value={f.seo_title ?? ''} onChange={set('seo_title')} /></Field><Field label="وصف الصفحة في قوقل" hint="حتى 160 حرفًا"><textarea className="input" rows={2} maxLength={170} value={f.seo_desc ?? ''} onChange={set('seo_desc')} /></Field></div></details>
    </div>
    <Save onSave={save} className="mt-5" />
  </Modal>;
}
export function Products() {
  const [rows, reload] = useLoad('products'); const [cats] = useLoad('categories'); const [edit, setEdit] = useState(null); const [q, setQ] = useState('');
  const del = async p => { if (confirm(`حذف «${p.name}» نهائيًا؟`)) { await api('products/' + p.id, { method: 'DELETE' }); reload(); } };
  const list = (rows || []).filter(p => !q || p.name.includes(q) || (p.sku || '').includes(q));
  return <Card title={`المنتجات ${rows ? `(${rows.length})` : ''}`} action={<div className="flex gap-2"><input className="input !py-2 !w-40" placeholder="بحث..." value={q} onChange={e => setQ(e.target.value)} /><button className="btn btn-brand !py-2" onClick={() => setEdit({})}>+ منتج جديد</button></div>}>
    {!rows ? <Empty>جارٍ التحميل...</Empty> : !rows.length ? <Empty>لا توجد منتجات بعد.<br />اضغط «منتج جديد» لإضافة أول منتج — سيظهر في المتجر فورًا.</Empty> :
      <Table head={['المنتج', 'السعر', 'المخزون', 'المبيعات', 'المشاهدات', 'الحالة', '']}>{list.map(p => <tr key={p.id}>
        <Td><div className="flex items-center gap-3"><div className="w-11 h-11 rounded-lg bg-slate-100 overflow-hidden shrink-0">{p.images?.[0] && <img src={p.images[0]} alt="" className="w-full h-full object-cover" />}</div><div><div className="font-semibold">{p.name}</div><div className="text-xs text-slate-400">{p.cat_name || 'بدون قسم'}</div></div></div></Td>
        <Td><b>{money(p.price)}</b>{p.compare_price && <div className="text-xs text-slate-400 line-through">{money(p.compare_price)}</div>}</Td>
        <Td>{!p.track_stock ? '∞' : p.stock <= 0 ? <Badge tone="red">نفد</Badge> : p.stock <= 5 ? <Badge tone="amber">{p.stock}</Badge> : p.stock}</Td>
        <Td>{p.sold}</Td><Td>{p.views}{p.views > 20 && <div className="text-xs text-slate-400">تحويل {((p.sold / p.views) * 100).toFixed(1)}%</div>}</Td>
        <Td>{p.active ? <Badge tone="green">ظاهر</Badge> : <Badge>مخفي</Badge>}{p.featured && <> <Badge tone="violet">مميز</Badge></>}</Td>
        <Td className="whitespace-nowrap text-left"><a href={`/p/${p.slug}`} target="_blank" className="text-slate-500 px-2">عرض</a><button className="text-brand px-2 font-semibold" onClick={() => setEdit(p)}>تعديل</button><button className="text-rose-600 px-2" onClick={() => del(p)}>حذف</button></Td>
      </tr>)}</Table>}
    {edit && <ProductForm item={edit.id ? edit : null} cats={cats || []} onClose={() => setEdit(null)} onDone={() => { setEdit(null); reload(); }} />}
  </Card>;
}

// Generic editor for simple lists (categories, coupons, banners).
function Simple({ path, title, addLabel, blank, columns, form, empty }) {
  const [rows, reload] = useLoad(path); const [edit, setEdit] = useState(null);
  const F = ({ item }) => { const [f, setF] = useState(item); const set = k => e => setF({ ...f, [k]: e?.target ? e.target.value : e });
    return <Modal title={item.id ? 'تعديل' : addLabel} onClose={() => setEdit(null)}><div className="grid gap-4">{form(f, set)}</div><Save className="mt-5" onSave={async () => { await api(path + (item.id ? '/' + item.id : ''), { method: item.id ? 'PUT' : 'POST', body: f }); setEdit(null); reload(); }} /></Modal>; };
  return <Card title={title} action={<button className="btn btn-brand !py-2" onClick={() => setEdit(blank)}>+ {addLabel}</button>}>
    {!rows ? <Empty>جارٍ التحميل...</Empty> : !rows.length ? <Empty>{empty}</Empty> : <Table head={[...columns.map(c => c[0]), '']}>{rows.map(r => <tr key={r.id}>{columns.map(([h, fn]) => <Td key={h}>{fn(r)}</Td>)}
      <Td className="whitespace-nowrap text-left"><button className="text-brand px-2 font-semibold" onClick={() => setEdit(r)}>تعديل</button><button className="text-rose-600 px-2" onClick={async () => { if (confirm('تأكيد الحذف؟')) { await api(`${path}/${r.id}`, { method: 'DELETE' }); reload(); } }}>حذف</button></Td></tr>)}</Table>}
    {edit && <F item={edit} />}
  </Card>;
}
const onOff = r => (r.active ? <Badge tone="green">مفعّل</Badge> : <Badge>متوقف</Badge>);
export const Categories = () => <Simple path="categories" title="الأقسام" addLabel="قسم جديد" blank={{ name: '', image: '', sort: 0, active: true }} empty="أضف أقسامًا لتنظيم منتجاتك وتسهيل التصفح على العميل."
  columns={[['القسم', r => <div className="flex items-center gap-3"><div className="w-10 h-10 rounded-lg bg-slate-100 overflow-hidden">{r.image && <img src={r.image} alt="" className="w-full h-full object-cover" />}</div><b>{r.name}</b></div>], ['الترتيب', r => r.sort], ['الحالة', onOff]]}
  form={(f, set) => <><Field label="اسم القسم"><input className="input" value={f.name} onChange={set('name')} /></Field><Field label="صورة القسم"><Images multiple={false} max={600} value={f.image ? [f.image] : []} onChange={v => set('image')(v[0] || '')} /></Field><Field label="الترتيب" hint="الأصغر يظهر أولًا"><input className="input" type="number" dir="ltr" value={f.sort} onChange={set('sort')} /></Field><Toggle label="ظاهر في المتجر" checked={f.active} onChange={set('active')} /></>} />;
const CT = { percent: 'نسبة %', fixed: 'مبلغ ثابت', free_shipping: 'شحن مجاني' };
export const Coupons = () => <Simple path="coupons" title="كوبونات الخصم" addLabel="كوبون جديد" blank={{ code: '', type: 'percent', value: 10, min_total: 0, max_uses: '', expires_at: '', active: true }} empty="أنشئ كوبونًا للمؤثرين أو لاسترجاع السلات المتروكة أو للعميل الجديد. كل كوبون يُتتبّع عدد استخداماته."
  columns={[['الكود', r => <b dir="ltr">{r.code}</b>], ['الخصم', r => (r.type === 'percent' ? `${Number(r.value)}%` : r.type === 'fixed' ? money(r.value) : 'شحن مجاني')], ['الحد الأدنى', r => (Number(r.min_total) ? money(r.min_total) : '—')], ['الاستخدام', r => `${r.used}${r.max_uses ? ' / ' + r.max_uses : ''}`], ['ينتهي', r => (r.expires_at ? String(r.expires_at).slice(0, 10) : '—')], ['الحالة', onOff]]}
  form={(f, set) => <><Field label="الكود" hint="بالإنجليزية بدون مسافات، مثل WELCOME10"><input className="input" dir="ltr" value={f.code} onChange={set('code')} /></Field><Field label="نوع الخصم"><select className="input" value={f.type} onChange={set('type')}>{Object.entries(CT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
    {f.type !== 'free_shipping' && <Field label={f.type === 'percent' ? 'النسبة %' : 'المبلغ (ر.س)'}><input className="input" type="number" dir="ltr" value={f.value} onChange={set('value')} /></Field>}
    <Field label="الحد الأدنى للطلب" hint="يرفع متوسط قيمة الطلب: مثلًا خصم 10% للطلبات فوق 200 ر.س"><input className="input" type="number" dir="ltr" value={f.min_total} onChange={set('min_total')} /></Field>
    <Field label="أقصى عدد استخدامات" hint="اتركه فارغًا لعدد غير محدود"><input className="input" type="number" dir="ltr" value={f.max_uses ?? ''} onChange={set('max_uses')} /></Field>
    <Field label="تاريخ الانتهاء" hint="الموعد النهائي يحفّز الشراء"><input className="input" type="date" dir="ltr" value={f.expires_at ? String(f.expires_at).slice(0, 10) : ''} onChange={set('expires_at')} /></Field><Toggle label="مفعّل" checked={f.active} onChange={set('active')} /></>} />;
const TH = { brand: 'لون المتجر', dark: 'داكن', light: 'فاتح', accent: 'برتقالي' };
export const Banners = () => <Simple path="banners" title="بنرات الواجهة الرئيسية" addLabel="بنر جديد" blank={{ title: '', subtitle: '', cta_text: 'تسوّق الآن', cta_link: '/products', image: '', theme: 'brand', sort: 0, active: true }}
  empty={<>لا توجد بنرات — المتجر يعرض الآن بنرًا تلقائيًا باسم متجرك وشعاره.<br />أضف بنرًا لعرض أو موسم (مثل: خصم اليوم الوطني) مع زر يأخذ العميل للمنتجات مباشرة.</>}
  columns={[['البنر', r => <div className="flex items-center gap-3"><div className="w-16 h-10 rounded-lg bg-slate-100 overflow-hidden">{r.image && <img src={r.image} alt="" className="w-full h-full object-cover" />}</div><div><b>{r.title}</b><div className="text-xs text-slate-400">{r.subtitle}</div></div></div>], ['الزر', r => r.cta_text], ['الترتيب', r => r.sort], ['الحالة', onOff]]}
  form={(f, set) => <><Field label="العنوان الرئيسي" hint="جملة قصيرة قوية: الفائدة أو العرض"><input className="input" maxLength={60} value={f.title ?? ''} onChange={set('title')} /></Field><Field label="النص الفرعي"><input className="input" maxLength={120} value={f.subtitle ?? ''} onChange={set('subtitle')} /></Field>
    <div className="grid grid-cols-2 gap-3"><Field label="نص الزر"><input className="input" value={f.cta_text ?? ''} onChange={set('cta_text')} /></Field><Field label="رابط الزر"><input className="input" dir="ltr" value={f.cta_link ?? ''} onChange={set('cta_link')} /></Field></div>
    <Field label="صورة الخلفية (اختياري)" hint="صورة عريضة 1600×600 تقريبًا. بدون صورة يظهر بنر ملوّن أنيق."><Images multiple={false} max={1800} value={f.image ? [f.image] : []} onChange={v => set('image')(v[0] || '')} /></Field>
    <div className="grid grid-cols-2 gap-3"><Field label="اللون (بدون صورة)"><select className="input" value={f.theme} onChange={set('theme')}>{Object.entries(TH).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field><Field label="الترتيب"><input className="input" type="number" dir="ltr" value={f.sort} onChange={set('sort')} /></Field></div><Toggle label="مفعّل" checked={f.active} onChange={set('active')} /></>} />;
export function Reviews() {
  const [rows, reload] = useLoad('reviews');
  return <Card title="تقييمات العملاء">{!rows ? <Empty>جارٍ التحميل...</Empty> : !rows.length ? <Empty>لا توجد تقييمات بعد. التقييمات ترفع الثقة والمبيعات — اطلب من عملائك تقييم مشترياتهم بعد التوصيل.</Empty> :
    <Table head={['العميل', 'المنتج', 'التقييم', 'النص', 'الحالة', '']}>{rows.map(r => <tr key={r.id}><Td><b>{r.name}</b></Td><Td>{r.product}</Td><Td>{'★'.repeat(r.rating)}</Td><Td className="max-w-xs">{r.body}</Td><Td>{r.approved ? <Badge tone="green">منشور</Badge> : <Badge tone="amber">بانتظار الموافقة</Badge>}</Td>
      <Td className="whitespace-nowrap text-left"><button className="text-brand px-2 font-semibold" onClick={async () => { await api('reviews/' + r.id, { method: 'PUT', body: { approved: !r.approved } }); reload(); }}>{r.approved ? 'إخفاء' : 'نشر'}</button><button className="text-rose-600 px-2" onClick={async () => { if (confirm('حذف التقييم؟')) { await api('reviews/' + r.id, { method: 'DELETE' }); reload(); } }}>حذف</button></Td></tr>)}</Table>}</Card>;
}
