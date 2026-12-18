This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## New machine checklist

The same code runs on every machine; only DB user/password and secrets differ.

1. `npm ci` (Node.js 24+).
2. `cp .env.example .env.local`. Fill only:
   - `STOCK_DATABASE_{USERNAME,PASSWORD}` (and `STAFF_DATABASE_{USERNAME,PASSWORD}` for the
     read-only CENTRAL account). Keep the host-only `*_DATABASE_URL`; split parts need no URL-encoding.
     A full `mysql://user:pass@host/db` URL also works.
   - `RONALDO_IDENTITY_API_SECRET`: the same value as `IDENTITY_API_SECRET` in ronaldo-service.
   - `STOCK_SESSION_SECRET`: at least 32 random characters.
3. ronaldo-service must be running on `http://localhost:3000` (see its README checklist: it applies
   its own migrations with `npm run prisma:repair:deploy`; this app has no migrations of its own).
4. `npm run dev` serves this app on port 3000 by default; run it on 3001 with `npm run dev -- -p 3001`
   (production: `npm run build` then `npm start -- -p 3001`).
5. Sign in with `tester1` (staff 508, role user) or `tester2` (staff 1036, admin). Their passwords are `tester1` / `tester2`
   (`tester1/tester1`, `tester2/tester2`), built into ronaldo-service's code (no env var, not in this app).
   They are enabled only when ronaldo runs with `NODE_ENV=development|test` and `IDENTITY_PROVIDER=central`,
   and are always rejected in production.

Tests: `node --test lib/**/*.test.mjs`.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
