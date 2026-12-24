import Link from 'next/link';
import { Star, Shield, Check } from './icons';

// Customer wording kept as written; names shortened for privacy. Source: the store's own Salla and Haraj review pages.
export const TESTIMONIALS = [
  { n: 'عميل من حراج', src: 'حراج', cam: true, t: 'تم شراء كاميرا على الطاقة الشمسية قبل شهرين أو ثلاثة، والصراحة المنتج ممتاز جدًا. حسب تجربتي لكاميرات الطاقة الشمسية ومقارنة مع الكاميرات اللي قبل، هذي أفضل كاميرا استخدمتها.' },
  { n: 'أبو سعد', src: 'حراج', cam: true, t: 'الكاميرا لها فوق السنة عندي، مر عليها مطر وعجاج ولا تأثرت ما شاء الله على جودتها، وخدمة العملاء جدًا مميزة.' },
  { n: 'سعد', src: 'حراج', cam: true, t: 'شريت منه كاميرا وكانت مرة ممتازة ومميزاتها مرة حلوة بالنسبة لسعرها وجودتها عالية جدًا. وأي استفسار يرد عليك ما يقصر.' },
  { n: 'أبو محارب', src: 'حراج', cam: true, t: 'أنصح بالتعامل معه وبشدة. الكاميرا جودتها عالية وسعره جدًا أرخص من السوق مقارنة بالجودة اللي يقدمها.' },
  { n: 'أبو عبدالله', src: 'حراج', cam: true, t: 'تم شراء كاميرا على الطاقة، كما هي في الوصف. البائع مهتم ومتابع للزبون ورغبته، رجل صادق.' },
  { n: 'أبو سطام', src: 'حراج', cam: true, t: 'يستاهل أكثر من 5 نجوم. خدمة وجودة على أعلى مستوى، شريت منه مرتين والسعر أرخص من المحلات.' },
  { n: 'عميل من حراج', src: 'حراج', cam: true, t: 'تم التعامل معه ورجل أخلاق. أخذت منه كاميرا على الطاقة وشرح لي كل شي وما قصّر.' },
  { n: 'رزقي على الله', src: 'حراج', cam: true, t: 'الكاميرا ممتازة وأنصح بالتعامل مع هذا البائع.' },
  { n: 'مؤيد م.', src: 'سلة', t: 'ممتاز وتسليم سريع.' },
  { n: 'ابن مشبب', src: 'سلة', t: 'متجر توايس أطلق متجر على وجه التاريخ، أنصحكم فيه. مصداقية 100٪.' },
  { n: 'خالد ف.', src: 'سلة', t: 'شكرًا لكم على سرعة التنفيذ وعلى الاحترافية في التعامل الراقي، وهذا أول ولن يكون الأخير بإذن الله.' },
  { n: 'سالم ش.', src: 'سلة', t: 'خدمة عملاء امتياز، الله يجزاهم خير.' },
];

const BENEFITS = [
  ['تركّبها في أي مكان', 'تشتغل على الطاقة الشمسية — لا كهرباء ولا تمديدات. مزرعتك، استراحتك، حلالك أو عمارتك تحت الإنشاء.'],
  ['ما تحتاج واي فاي', 'تشتغل بشريحة 4G، فتغطي الأماكن اللي ما يوصلها الإنترنت الأرضي.'],
  ['تطمّن وأنت بعيد', 'تشوف مكانك من جوالك وأنت في بيتك أو مسافر، بدل ما تروح تتأكد بنفسك.'],
  ['تغطية أوسع بكاميرا وحدة', 'عدستان في كاميرا واحدة: وحدة ثابتة ووحدة متحركة، بدل ما تشتري كاميرتين.'],
  ['تتحمّل جوّنا', 'عميل كتب لنا: «مر عليها مطر وعجاج فوق السنة ولا تأثرت».'],
  ['ما نتركك بعد الشراء', 'نشرح لك التركيب والتشغيل ونرد على استفساراتك — وهذا أكثر شي يذكره عملاؤنا في تقييماتهم.'],
];

export const BENEFITS_TEXT = BENEFITS.map(([t, d]) => `- ${t}: ${d}`).join('\n');

export function Benefits() {
  return <section className="container-x py-8 sm:py-12">
    <div className="text-center max-w-2xl mx-auto"><h2 className="text-2xl sm:text-3xl font-extrabold">وش تستفيد من الكاميرا؟</h2><p className="text-slate-500 mt-2">مو مواصفات — هذا اللي يتغيّر عندك من أول يوم.</p></div>
    <div className="mt-7 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{BENEFITS.map(([t, d], i) => <div key={i} className="card p-5 sm:p-6 flex gap-4">
      <span className="shrink-0 w-10 h-10 rounded-full bg-ink text-white grid place-items-center"><Check className="w-5 h-5" /></span>
      <div><h3 className="font-bold text-lg">{t}</h3><p className="text-slate-600 mt-1.5 leading-7 text-[15px]">{d}</p></div>
    </div>)}</div>
  </section>;
}

export function Proof() {
  return <section className="container-x py-4 sm:py-6">
    <div className="rounded-3xl bg-[radial-gradient(120%_140%_at_85%_10%,#1f2937_0%,#0b0f19_60%,#000_100%)] text-white p-7 sm:p-12 grid md:grid-cols-[1fr_auto] gap-6 items-center">
      <div><div className="flex gap-1 text-amber-400">{[1, 2, 3, 4, 5].map(n => <Star key={n} className="w-7 h-7" />)}</div>
        <h2 className="mt-4 text-2xl sm:text-4xl font-extrabold leading-tight">عملاؤنا قيّمونا 5 من 5</h2>
        <p className="mt-3 text-white/75 leading-8 max-w-xl">تقييمات مكتوبة بعد الشراء على منصتي سلة وحراج. اقرأها بنفسك قبل ما تطلب.</p></div>
      <Link href="#reviews" className="btn bg-white !text-ink !px-7 !py-3.5 text-base justify-self-start md:justify-self-end">اقرأ التقييمات</Link>
    </div>
  </section>;
}

export function Testimonials() {
  return <section id="reviews" className="container-x py-8 sm:py-12 scroll-mt-24">
    <div className="flex flex-wrap items-end justify-between gap-3 mb-6"><div><h2 className="text-2xl sm:text-3xl font-extrabold">وش قالوا عملاؤنا</h2><p className="text-slate-500 text-sm mt-1">كلامهم كما كتبوه بعد الشراء — من سلة وحراج</p></div>
      <div className="flex items-center gap-2 text-sm font-semibold"><Shield className="w-5 h-5 text-emerald-600" />تقييمات بعد شراء فعلي</div></div>
    <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 [&>*]:mb-4">{TESTIMONIALS.map((r, i) => <figure key={i} className="card p-5 break-inside-avoid">
      <div className="flex items-center justify-between"><div className="flex text-amber-400">{[1, 2, 3, 4, 5].map(n => <Star key={n} />)}</div><span className="text-xs rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-600">{r.src}</span></div>
      <blockquote className="mt-3 text-slate-700 leading-7">{r.t}</blockquote>
      <figcaption className="mt-3 text-sm font-bold">{r.n}{r.cam && <span className="font-normal text-slate-400"> — اشترى كاميرا</span>}</figcaption>
    </figure>)}</div>
  </section>;
}
