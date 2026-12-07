# CLAUDE.md — پروژه Trader

> این فایل منبع حقیقت وضعیت پروژه است. قبل از هر کدنویسی یا پیشنهاد، آن را بخوان و بعد از هر تغییر مهم به‌روزرسانی کن.

## قوانین کاری

- پاسخ‌ها همیشه به فارسی است.
- Commit و Push مستقیم روی `main` توسط Claude انجام می‌شود (مالک پروژه شخصاً Commit/Push نمی‌کند).
- ایمیل Commit همیشه `persboy.dev@gmail.com` است.
- قبل از هر Push باید این‌ها همه موفق باشند، بدون error و warning: `npm run lint`، `npm run typecheck`، `npm test`، `npm run build` (یا یکجا: `npm run verify`).
- بعد از هر تغییر مهم، همین فایل را به‌روزرسانی کن (وضعیت، تصمیمات، TODO).
- برای کارهای روتین (پیاده‌سازی، رفع باگ، ادامه Featureها) سؤال تأیید غیرضروری نپرس؛ مستقیم اجرا کن و گزارش بده. فقط برای تصمیمات معماری با اثر گسترده بپرس.
- Token و رمزها هرگز در مخزن ذخیره نمی‌شوند.

## استک

| بخش                                               | نسخه        |
| ------------------------------------------------- | ----------- |
| Next.js (App Router, Turbopack, Cache Components) | 16.4.6      |
| React                                             | 19.3        |
| Tailwind CSS (v4، CSS-first)                      | 4.3         |
| Framer Motion                                     | 14.14       |
| Mongoose                                          | 9.13        |
| TypeScript                                        | 5.9         |
| تست                                               | Vitest 5    |
| MongoDB                                           | 8.x (لوکال) |

## معماری

- `src/lib/env.ts` — خواندن `MONGODB_URI`. در development به `mongodb://127.0.0.1:27017/trader` برمی‌گردد؛ در production الزامی است.
- `src/lib/db/connect.ts` — `connectDB()`: اتصال Mongoose با Cache روی `globalThis` (امن برای HMR)، `bufferCommands: false`، اشتراک یک Promise بین فراخوانی‌های هم‌زمان، و ریست Cache هنگام خطا. فقط سمت سرور (`server-only`).
- `src/lib/db/status.ts` — `getDbStatus()`: اتصال + ping؛ هرگز throw نمی‌کند و فقط `{ ok: boolean }` برمی‌گرداند (جزئیات خطا فقط در Log سرور).
- `src/lib/log.ts` — `describeError()`/`redactSecrets()`: خطا را بدون URL/اعتبارنامه (حتی رمز دارای فاصله/نقل‌قول/`@` و `user:pass@host` بدون Scheme) و بدون stack برای Log آماده می‌کند.
- `src/models/` — مدل‌ها با الگوی `models.X ?? model(...)`؛ `Note` فقط نمونه است.
- `src/app/api/health/route.ts` — Health check عمومی: فقط `{status:"ok"}` (200) یا `{status:"degraded"}` (503)؛ بدون Host، نام DB یا پیام خطا.
- `src/app/page.tsx` — صفحه اصلی؛ `Hero` (Framer Motion، Client Component) + `DbStatusCard` داخل `Suspense`.
- `tests/` — تست‌های Vitest روی MongoDB واقعی لوکال. فقط با `MONGODB_URI_TEST` صریح اجرا می‌شوند (بدون Fallback)؛ `tests/helpers/test-db-guard.ts` فقط `mongodb://` با Host `127.0.0.1`/`localhost` ، Port ۲۷۰۱۷ (یا حذف Port) و دیتابیس دقیقاً `trader_test` را می‌پذیرد، قبل از اتصال (`global-setup.ts` و `setup.ts`) و قبل از پاک‌سازی اجرا می‌شود و Bypass ندارد. پاک‌سازی (`clearTestCollections`) ابتدا اتصال زنده (نام DB، Host، Port و `db.databaseName`) را دوباره بررسی می‌کند و سپس با `listCollections` همه‌ی Collectionهای غیر-سیستمی موجود در `trader_test` (حتی ثبت‌نشده در Mongoose) را با `deleteMany({})` خالی می‌کند؛ هرگز Drop نمی‌کند و `system.*`/Viewها را نمی‌خواند.
- `.github/workflows/ci.yml` — CI فقط-Verification: `npm ci` → lint → typecheck → test (سرویس `mongo:8`) → build؛ Actionها با SHA کامل Pin شده‌اند.

### نکات مهم Next.js 16

- `cacheComponents` فعال است: هر کدی که به DB/درخواست وابسته است باید بعد از `await connection()` اجرا شود و در UI داخل `<Suspense>` قرار بگیرد. در Route Handlerها هم `await connection()` بزن.
- Tailwind از `@tailwindcss/turbopack` در `next.config.ts` استفاده می‌کند (بدون `postcss.config`).
- `LayoutProps` و `PageProps` تایپ‌های سراسری‌اند که با `next typegen` ساخته می‌شوند؛ اسکریپت `typecheck` آن را خودکار اجرا می‌کند.
- فونت Google استفاده نشده (Build بدون اینترنت هم کار کند)؛ فونت‌ها system stack هستند.
- `AGENTS.md` را `next dev` تولید می‌کند و همراه پروژه Commit می‌شود. قبل از نوشتن کد، راهنمای مرتبط را در `node_modules/next/dist/docs/` بخوان.

## اجرای لوکال

1. MongoDB: `docker compose up -d` (یا `mongod` نصب‌شده روی `127.0.0.1:27017`).
2. `cp .env.example .env.local`
3. `npm install && npm run dev`
4. تست‌ها: `export MONGODB_URI_TEST=mongodb://127.0.0.1:27017/trader_test` سپس `npm test` / `npm run verify`
5. بررسی: `http://localhost:3000/api/health`

## وضعیت فعلی

- [x] اسکلت خام پروژه با Next.js 16 + Tailwind 4 + Framer Motion + Mongoose 9
- [x] `connectDB` با الگوی Global Cache
- [x] Health route و صفحه اصلی با نمایش وضعیت DB
- [x] Phase 0 (ممیزی) تأیید شد
- [x] Phase 1 (پایدارسازی) روی branch `phase-1/repository-stabilization` پیاده‌سازی شد — **در انتظار بازبینی مالک؛ Push/PR انجام نشده**
- [x] Guard ایمنی دیتابیس تست، Health امن، تست‌های مسیر شکست، CI (جزئیات و نتایج اجرا در گزارش Phase 1)

## تصمیمات

- ۲۰۲۶-۱۲-۰۱: استفاده از `framer-motion` (طبق درخواست) به‌جای بسته `motion`.
- ۲۰۲۶-۱۲-۰۱: تست‌ها به‌جای Mock روی MongoDB واقعی لوکال اجرا می‌شوند (فقط `next/server` در تست health Mock است).
- ۲۰۲۶-۱۲-۰۱: Vitest config با پسوند `.mts` تا هشدار ESM/CJS نداشته باشد.

- ۲۰۲۶-۱۲-۰۳ (Phase 1): تست‌ها فقط با `MONGODB_URI_TEST` اجرا می‌شوند؛ Host و نام DB با Allowlist دقیق؛ `dropDatabase` حذف شد؛ Bypass ممنوع.
- ۲۰۲۶-۱۲-۰۳ (Phase 1): پاسخ عمومی Health فقط وضعیت کلی است؛ Host/نام DB از UI هم حذف شد.
- ۲۰۲۶-۱۲-۰۳ (Phase 1): برای این Phase کار روی branch جداگانه و بدون Push/PR بدون تأیید صریح مالک است (جایگزین موقت قانون Push مستقیم روی `main`). Token هرگز در Prompt، کد یا Config نباید قرار بگیرد.
- ۲۰۲۶-۱۲-۰۳ (Phase 1 Final Hardening): Port تست فقط ۲۷۰۱۷؛ پاک‌سازی همه‌ی Collectionهای غیر-سیستمی موجود (نه فقط ثبت‌شده‌ها)؛ Redaction لاگ برای رمزهای دارای فاصله/نقل‌قول تقویت شد. `directConnection=true` (F4) و موارد F5–F8 عمداً انجام نشد.

## TODO

- [ ] تعریف دامنه واقعی پروژه (مدل‌ها و Featureها) و حذف مدل نمونه `Note`
- [ ] تأیید اجرای واقعی CI روی GitHub پس از Push (فقط روی لوکال بررسی شده)
- [ ] تعیین سیاست Authentication در صورت نیاز
