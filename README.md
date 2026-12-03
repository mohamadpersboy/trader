# Trader

Next.js 16 · Tailwind CSS 4 · Framer Motion · Mongoose 9 · MongoDB (local)

## شروع سریع

```bash
docker compose up -d        # MongoDB روی 127.0.0.1:27017
cp .env.example .env.local
npm install
npm run dev                 # http://localhost:3000
```

سلامت سرویس: `GET /api/health`

## اسکریپت‌ها

| دستور               | کار                                                 |
| ------------------- | --------------------------------------------------- |
| `npm run lint`      | ESLint                                              |
| `npm run typecheck` | `next typegen` + `tsc --noEmit`                     |
| `npm test`          | Vitest (نیاز به MongoDB لوکال و `MONGODB_URI_TEST`) |
| `npm run build`     | Build production                                    |
| `npm run verify`    | همه موارد بالا پشت‌سرهم                             |

## اجرای امن تست‌ها

تست‌ها فقط با متغیر **صریح** `MONGODB_URI_TEST` اجرا می‌شوند؛ هیچ Fallbackی به `MONGODB_URI` وجود ندارد:

```bash
export MONGODB_URI_TEST=mongodb://127.0.0.1:27017/trader_test
npm test          # یا npm run verify
```

قبل از اتصال (و قبل از هر پاک‌سازی) Guard این موارد را بررسی می‌کند و در صورت نقض، کل اجرا متوقف می‌شود:

- URI باید معتبر و از نوع `mongodb://` باشد.
- Host فقط `127.0.0.1` یا `localhost`.
- نام دیتابیس دقیقاً `trader_test`.
- پاک‌سازی فقط محتوای Collectionهای همان دیتابیس را حذف می‌کند (بدون `dropDatabase`).
- هیچ Flagی برای غیرفعال‌کردن Guard وجود ندارد.

## CI

`.github/workflows/ci.yml` روی Push به `main` و هر Pull Request اجرا می‌شود:
`npm ci` → `lint` → `typecheck` → `test` (با سرویس `mongo:8` و `trader_test`) → `build`.
فقط Verification است؛ Deploy یا Secret ندارد.

## Health

`GET /api/health` فقط `{"status":"ok"}` (HTTP 200) یا `{"status":"degraded"}` (HTTP 503) برمی‌گرداند؛
جزئیات خطا فقط در Log سرور (با حذف URL/اعتبارنامه) ثبت می‌شود.

برای جزئیات معماری و قوانین کاری، `CLAUDE.md` را ببین.
