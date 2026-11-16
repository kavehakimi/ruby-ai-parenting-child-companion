# روبی

قصه‌های تعاملی برای کودکان، راهنمایی هوشمند برای والدین

نسخه مرحله‌ای MVP دستیار داستان تعاملی کودک و راهنمای والد.

## وضعیت فعلی

- آماده‌سازی حداقلی React + TypeScript + Vite + Tailwind CSS
- رابط فارسی و RTL
- ثبت‌نام و ورود والد
- اتصال واقعی به پروژه مستقل Supabase Auth
- حالت Demo جایگزین در صورت نبود تنظیمات Supabase
- داشبورد اولیه والد و خروج از حساب

## اجرای محلی

```bash
npm install
cp .env.example .env.local
npm run dev
```

اگر اطلاعات Supabase وارد نشوند، برنامه به‌صورت خودکار در حالت نمایشی اجرا می‌شود.

## اتصال Supabase

مقادیر زیر را در `.env.local` وارد کنید:

```bash
VITE_SUPABASE_URL=https://PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
VITE_AUTH_MODE=supabase
```

## انتشار روی Vercel

این پروژه برای انتشار به‌عنوان یک برنامه Vite روی Vercel آماده شده است.

- Framework Preset: `Vite`
- Build Command: `npm run build`
- Output Directory: `dist`
- Install Command: `npm install`

سه متغیر فایل `.env.example` را در بخش Environment Variables پروژه Vercel تعریف کنید. فایل `vercel.json` مسیرهای داخلی React Router را به `index.html` هدایت می‌کند و از خطای 404 پس از Refresh جلوگیری می‌کند.

پس از اولین انتشار، آدرس Vercel را در تنظیمات URL Configuration سرویس Supabase Auth به فهرست Redirect URLs اضافه کنید.

در Supabase، مسیرهای محلی و Vercel باید در تنظیمات Redirect URLs مجاز شوند.

## محدوده این مرحله

این نسخه فقط آماده‌سازی حداقلی و اولین بخش Vertical Slice، یعنی ثبت‌نام و ورود والد، را پوشش می‌دهد. ایجاد پروفایل کودک در مرحله بعد انجام می‌شود.
