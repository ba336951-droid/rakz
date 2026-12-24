import Link from 'next/link';
export default function NotFound() { return <div className="container-x py-24 text-center"><div className="text-7xl font-extrabold text-brand">404</div><h1 className="mt-4 text-2xl font-bold">الصفحة غير موجودة</h1><p className="text-slate-500 mt-2">ربما تم نقل الصفحة أو حذفها.</p><Link href="/" className="btn btn-brand mt-6">العودة للرئيسية</Link></div>; }
