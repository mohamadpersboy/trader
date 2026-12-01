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

| دستور               | کار                             |
| ------------------- | ------------------------------- |
| `npm run lint`      | ESLint                          |
| `npm run typecheck` | `next typegen` + `tsc --noEmit` |
| `npm test`          | Vitest (نیاز به MongoDB لوکال)  |
| `npm run build`     | Build production                |
| `npm run verify`    | همه موارد بالا پشت‌سرهم         |

تست‌ها از دیتابیس `trader_test` استفاده می‌کنند (قابل تغییر با `MONGODB_URI_TEST`).

برای جزئیات معماری و قوانین کاری، `CLAUDE.md` را ببین.
