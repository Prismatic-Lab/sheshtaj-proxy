# شش تاج — Railway proxy

یه پروکسی ساده (بدون وابستگی) که همه‌ی درخواست‌ها و WebSocket بازی رو می‌فرسته به سرور اصلی شش تاج.

## راه‌اندازی روی Railway
1. Railway → New Project → Deploy from GitHub repo → همین ریپو.
2. Settings → Networking → **Generate Domain** (یه آدرس `*.up.railway.app` می‌گیری).
3. اختیاری: متغیر `TARGET` (پیش‌فرض `https://6taaj.sivrsc-dev.workers.dev`).

بعد آدرس رو باز کن: سایت بازی همون‌جا بالا میاد. توی اپ هم: تنظیمات → سرور بازی → آدرس جدید.

- `/__health` → `ok` (برای health check).
- پورت رو Railway خودش با `PORT` می‌ده.
