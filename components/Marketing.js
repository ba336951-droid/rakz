import Link from 'next/link';
import { Star, Shield, Check } from './icons';
import AllReviews from './AllReviews';

// Real customer reviews, wording kept; names shortened for privacy.
export const TESTIMONIALS = [
  { n: 'عميل', cam: true, t: 'تم شراء كاميرا على الطاقة الشمسية قبل شهرين أو ثلاثة، والصراحة المنتج ممتاز جدًا. حسب تجربتي لكاميرات الطاقة الشمسية ومقارنة مع الكاميرات اللي قبل، هذي أفضل كاميرا استخدمتها.' },
  { n: 'ثاني د.', t: 'تعاملت مع صاحب المتجر ويعطيه العافية، تعامل طيب جدًا وخدمات مرتبة. بالتوفيق.' },
  { n: 'مؤيد م.', t: 'ممتاز وتسليم سريع.' },
  { n: 'ريمان ز.', t: 'أفضل متجر وثقة.' },
  { n: 'ريمان ز.', t: 'مرة كويس.' },
  { n: 'السبيعي', t: 'سريعين في التعامل وأخلاقهم عسل، الله يرزقهم، وأسعارهم جدًا ممتازة.' },
  { n: 'أبو سعد', cam: true, t: 'الكاميرا لها فوق السنة عندي، مر عليها مطر وعجاج ولا تأثرت ما شاء الله على جودتها، وخدمة العملاء جدًا مميزة.' },
  { n: 'سلمان ع.', t: 'أفضل متجر من ناحية السرعة والمصداقية.' },
  { n: 'ابن مشبب', t: 'متجر توايس أطلق متجر على وجه التاريخ، أنصحكم فيه. مصداقية 100٪.' },
  { n: 'ناصر ز.', t: 'الله يعطيك العافية، سريع وأمين وأسعاركم يا بلاش.' },
  { n: 'محمد ش.', t: 'سرعة الرد شي يدرّس ما شاء الله، الله يوفقكم.' },
  { n: 'خلود ح.', t: 'سريعين مرة ويردون الخاطر، الله يعطيهم العافية ويرزقهم كل ما يتمنون.' },
  { n: 'سعد', cam: true, t: 'شريت منه كاميرا وكانت مرة ممتازة ومميزاتها مرة حلوة بالنسبة لسعرها وجودتها عالية جدًا. وأي استفسار يرد عليك ما يقصر.' },
  { n: 'فيصل ب.', t: 'ما يقصرون، الله يسعدكم على تعاملكم الجميل وسرعة الرد على العميل، شكرًا لكم.' },
  { n: 'ابن مشبب', t: 'شيء فنان.' },
  { n: 'سلمان ع.', t: 'أفضل منتج وأفضل متجر.' },
  { n: 'الحربي ع.', t: 'سريعين بالرد وإن شاء الله ما هي آخر مرة.' },
  { n: 'محمد ش.', t: 'ممتاز جدًا.' },
  { n: 'أبو محارب', cam: true, t: 'أنصح بالتعامل معه وبشدة. الكاميرا جودتها عالية وسعره جدًا أرخص من السوق مقارنة بالجودة اللي يقدمها.' },
  { n: 'سالم ش.', t: 'خدمة عملاء امتياز، الله يجزاهم خير.' },
  { n: 'حاتم ح.', t: 'أنصح بالتعامل معهم، موثوقين وسريعين في الجواب.' },
  { n: 'ثامر ز.', t: 'أحببتهم، سرعة في التعامل وأخلاق جدًا، ومو أول مرة أتعامل معهم.' },
  { n: 'بندر ش.', t: 'متجر ممتاز الصراحة، ولي أتعامل معاه 3 شهور وما يقصر ويستاهل.' },
  { n: 'ناصر ع.', t: 'مضمون ودعم 24 ساعة.' },
  { n: 'أبو عبدالله', cam: true, t: 'تم شراء كاميرا على الطاقة، كما هي في الوصف. البائع مهتم ومتابع للزبون ورغبته، رجل صادق.' },
  { n: 'مدى ج.', t: 'إن شاء الله مو آخر تعامل معهم، مرة رهيبين يعطيهم العافية. أسعار حلوة وخدمة سريعة.' },
  { n: 'عبدالله ز.', t: 'المنتج كويس ورخيص عن غيره.' },
  { n: 'عبدالله ز.', t: 'المتجر ممتاز، والشخص اللي تعاملت معه إنسان كويس ومحترم وجدًا موثوق فيه 100٪.' },
  { n: 'منصور ع.', t: 'تعامل سريع وأسلوب عسل ومتجر ثقة.' },
  { n: 'فهيد د.', t: 'ممتاز وتعامله طيب.' },
  { n: 'أبو سطام', cam: true, t: 'يستاهل أكثر من 5 نجوم. خدمة وجودة على أعلى مستوى، شريت منه مرتين والسعر أرخص من المحلات.' },
  { n: 'شايع خ.', t: 'سريعين جدًا، أشكرهم.' },
  { n: 'شايع خ.', t: 'ممتاز جدًا.' },
  { n: 'عايد ش.', t: '1000 شكر على القائمين على هذا الموقع، سريعين في الرد وتعامل راقي.' },
  { n: 'عايد ش.', t: 'أحلى متجر، المصداقية. ألف شكر.' },
  { n: 'زائر', t: 'مشكور على الخدمة السريعة وإنك حليت مشكلتي.' },
  { n: 'عميل', cam: true, t: 'تم التعامل معه ورجل أخلاق. أخذت منه كاميرا على الطاقة وشرح لي كل شي وما قصّر.' },
  { n: 'أحمد ز.', t: 'الله يعطيهم العافية، والله في 5 دقايق خلصوني. الله يسعدهم ويرزقهم يا رب.' },
  { n: 'علي أ.', t: 'ممتاز وسريع.' },
  { n: 'آلاء ع.', t: 'تقييم مستحق جدًا وممتن للخدمة المقدمة.' },
  { n: 'سلمان ع.', t: 'جميل وسريع.' },
  { n: 'سارة ع.', t: 'أطلق وأفخم موقع ممكن تتعامل معاه، غير إنه سريع ويعطيك المعلومات بسرعة. تعاملوا معاه ما رح تندموا.' },
  { n: 'رزقي على الله', cam: true, t: 'الكاميرا ممتازة وأنصح بالتعامل مع هذا البائع.' },
  { n: 'خالد ف.', t: 'شكرًا لكم على سرعة التنفيذ وعلى الاحترافية في التعامل الراقي، وهذا أول ولن يكون الأخير بإذن الله.' },
  { n: 'عبدالرحمن ع.', t: 'من الآخر شباب، وأشكره من قلب.' },
  { n: 'لين غ.', t: 'اشتريت منه وصراحة شكرًا على التعامل والسرعة وكل شي.' },
  { n: 'وعد', t: 'تعاملكم مرة سريع، شكرًا مرة.' },
  { n: 'وعد', t: 'مرة حلوين.' },
  { n: 'سامر ح.', t: 'سرعة الاستجابة.' },
  { n: 'سلطان', t: 'البطل أبو سعود خلوق ويخدمك باللي تريده، شكرًا أبو سعود.' },
  { n: 'فهد', t: 'الرجل قمة في الأخلاق وحريص على خدمة العميل، الله يوفقه ويبارك له.' },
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

function Card({ r }) {
  return <figure className="card p-3.5 w-[220px] sm:w-[250px] shrink-0 flex flex-col" dir="rtl">
    <div className="flex items-center justify-between"><div className="flex text-amber-400">{[1, 2, 3, 4, 5].map(n => <Star key={n} className="w-3.5 h-3.5" />)}</div></div>
    <blockquote className="mt-2 text-[13px] text-slate-700 leading-6 line-clamp-3 flex-1">{r.t}</blockquote>
    <figcaption className="mt-2 text-xs font-bold">{r.n}{r.cam && <span className="font-normal text-slate-400"> — اشترى كاميرا</span>}</figcaption>
  </figure>;
}

export function Testimonials() {
  const rows = [0, 1].map(k => TESTIMONIALS.filter((_, i) => i % 2 === k));
  return <section id="reviews" className="py-8 sm:py-12 scroll-mt-24">
    <div className="container-x flex flex-wrap items-end justify-between gap-3 mb-6">
      <div><div className="flex items-center gap-2"><div className="flex text-amber-400">{[1, 2, 3, 4, 5].map(n => <Star key={n} className="w-5 h-5" />)}</div><span className="font-bold">5 من 5</span></div>
        <h2 className="text-2xl sm:text-3xl font-extrabold mt-2">وش قالوا عملاؤنا</h2><p className="text-slate-500 text-sm mt-1">{TESTIMONIALS.filter(r => r.cam).length} تقييمات عن الكاميرا و{TESTIMONIALS.filter(r => !r.cam).length} رأي عن التعامل مع المتجر — كلامهم كما كتبوه</p></div>
      <div className="flex items-center gap-2 text-sm font-semibold"><Shield className="w-5 h-5 text-emerald-600" />كلام عملائنا كما كتبوه</div>
    </div>
    <div className="space-y-3 marquee-wrap" dir="ltr">{rows.map((row, k) => <div key={k} className="marquee">
      <div className="marquee-track" style={{ animationDuration: `${row.length * (6 + k)}s` }}>
        {[0, 1].map(c => <div key={c} className="flex gap-3 pr-3" aria-hidden={c === 1}>{row.map((r, i) => <Card key={i} r={r} />)}</div>)}
      </div></div>)}</div>
    <AllReviews cam={TESTIMONIALS.filter(r => r.cam)} other={TESTIMONIALS.filter(r => !r.cam)} />
  </section>;
}

export function AppPreview({ href = '/products' }) {
  return <section className="container-x py-8 sm:py-12">
    <div className="card overflow-hidden grid md:grid-cols-2 items-center">
      <div className="p-6 sm:p-10">
        <span className="inline-block rounded-full bg-amber-100 text-amber-800 text-xs font-bold px-3 py-1">عدستين في كاميرا واحدة</span>
        <h2 className="mt-3 text-2xl sm:text-3xl font-extrabold leading-snug">تشوف الصورتين مع بعض من جوالك</h2>
        <p className="mt-3 text-slate-600 leading-8">العدسة الثابتة تراقب المدخل طول الوقت، والعدسة المتحركة تلفّها من التطبيق وين ما تبي — والاثنتين قدامك في نفس الشاشة.</p>
        <ul className="mt-4 space-y-2.5 text-[15px]">{['بث مباشر من العدستين في نفس الوقت', 'تحرّك العدسة الثانية من جوالك يمين ويسار وفوق وتحت', 'ترجع للتسجيل وتشوف وش صار وأنت غايب'].map(t => <li key={t} className="flex gap-2.5"><Check className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />{t}</li>)}</ul>
        <Link href={href} className="btn btn-brand mt-6">اطلبها الآن</Link>
      </div>
      <div className="bg-slate-100 p-6 sm:p-10 grid place-items-center">
        <div className="w-[280px] rounded-[2.2rem] bg-slate-900 p-2.5 shadow-2xl" role="img" aria-label="شاشة التطبيق وفيها بث العدستين">
          <div className="relative rounded-[1.7rem] overflow-hidden bg-white">
            <img src="/app-screen.webp" alt="" loading="lazy" width="1178" height="1894" className="block w-full h-auto" />
            <span className="absolute top-2 right-2 flex items-center gap-1 rounded bg-black/55 px-1.5 py-0.5 text-[9px] font-bold text-white"><span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />العدسة الثابتة</span>
            <span className="absolute top-[36%] right-2 flex items-center gap-1 rounded bg-black/55 px-1.5 py-0.5 text-[9px] font-bold text-white"><span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />العدسة المتحركة</span>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-400">لقطة من داخل تطبيق الكاميرا — خففنا وضوحها حفاظًا على خصوصية المكان</p>
      </div>
    </div>
  </section>;
}
