import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap mt-20 text-center">
      <h1 className="text-3xl font-extrabold">الصفحة غير موجودة</h1>
      <p className="mt-3 text-muted">ربما نُقل المعلم أو أُرشف. اختر من أين تكمل.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/explore" className="btn btn-primary">افتح الخريطة</Link>
        <Link href="/" className="btn btn-outline">الصفحة الرئيسية</Link>
        <Link href="/passport" className="btn btn-outline">جواز السفر</Link>
      </div>
    </div>
  );
}
