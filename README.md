# Yarl Volunteer Works

A public volunteer portfolio and private administration dashboard built with Next.js 15, PostgreSQL, Prisma, Auth.js, and Cloudinary.

## Features

- Public home, masonry gallery, event detail, about, and contact routes
- Responsive warm community-led visual design
- Framed impact counters and motion-rich interactions
- Auth.js-protected `/admin` area
- Signed Cloudinary upload endpoint
- Prisma models for events, categories, images, testimonials, and authentication
- ISR public content, sitemap, robots, loading and not-found states

## Local setup

```bash
npm install
cp .env.example .env.local
npm run db:push
npm run db:seed
npm run dev
```

Open `http://localhost:3000`.

## Environment

- `DATABASE_URL`: PostgreSQL/Neon/Supabase connection string
- `AUTH_SECRET`: random secret (`openssl rand -base64 32`)
- `ADMIN_EMAIL` and `ADMIN_PASSWORD`: initial Auth.js credentials login
- `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`: Cloudinary cloud name
- `CLOUDINARY_API_KEY`: Cloudinary API key
- `CLOUDINARY_API_SECRET`: server-only Cloudinary API secret
- `NEXT_PUBLIC_APP_URL`: deployed public origin

Never expose `CLOUDINARY_API_SECRET` or database credentials to client code.

## Cloudinary

1. Create a Cloudinary account and obtain the cloud name, API key, and API secret.
2. Add the variables above to `.env.local`.
3. Signed uploads are created at `POST /api/upload/signature` and require an authenticated admin session.
4. Upload parameters organize assets under `volunteer/{event-slug}/`.
5. Request `f_auto,q_auto` delivery formats and store public IDs and metadata in Prisma.

## Database

```bash
npm run db:generate
npm run db:push
npm run db:seed
```

Use `npm run db:migrate` for migration-based development.

## Validation and quality

```bash
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build
```

## Deploy to Vercel

1. Import the GitHub repository in Vercel.
2. Set the environment variables listed above.
3. Set the build command to `npm run build` and install command to `npm ci`.
4. Provision a Neon or Supabase PostgreSQL database and run migrations.
5. Connect the production domain and set `NEXT_PUBLIC_APP_URL` to that origin.

GitHub Actions validates lint, types, unit tests, and build for pushes and pull requests.
