# اتصال به MongoDB Atlas (قدم‌به‌قدم)

1. در Atlas یک Cluster (رایگان M0 کافی است) بسازید.
2. **Database Access** ← یک کاربر با رمز بسازید (رمز را بدون کاراکترهای خاص انتخاب کنید یا در URI آن را URL-encode کنید).
3. **Network Access** ← برای تست محلی آی‌پی خودتان، برای Vercel مقدار `0.0.0.0/0` را اضافه کنید.
4. **Connect ← Drivers** ← رشته‌ی اتصال را کپی کنید و بعد از `.mongodb.net/` نام دیتابیس را بنویسید:
   `mongodb+srv://USER:PASS@CLUSTER.mongodb.net/dental?retryWrites=true&w=majority`
5. محلی: `cp .env.example .env.local` ← `MONGODB_URI` و `JWT_SECRET` (حداقل ۱۶ کاراکتر، مثلاً `openssl rand -hex 32`) را پر کنید.
6. `npm install` ← `npm run seed` (رمزهای تصادفی مدیر/پزشک در خروجی چاپ می‌شود؛ ذخیره کنید) ← `npm run dev`.
7. Vercel: Settings ← Environment Variables ← همان `MONGODB_URI` و `JWT_SECRET` (و `NEXT_PUBLIC_*` و در صورت نیاز `ZARINPAL_*`, `KAVENEGAR_API_KEY`, `CRON_SECRET`, `NEXT_PUBLIC_SITE_URL`) ← Redeploy.
8. بعد از اولین deploy، یک بار `npm run seed` را **از کامپیوتر خودتان** (با همان `MONGODB_URI`) اجرا کنید تا حساب مدیر/پزشک ساخته شود.

## اگر وصل نشد
- «اتصال به پایگاه داده برقرار نشد»: آی‌پی در Network Access، رمز کاربر و نام دیتابیس در URI را بررسی کنید.
- `bad auth`: رمز یا نام کاربر اشتباه است.
- روی Vercel بعد از تغییر env حتماً Redeploy بزنید (build cache را خاموش کنید).
