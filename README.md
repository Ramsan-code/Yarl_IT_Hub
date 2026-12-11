# Yarl Volunteer Works

A public volunteer gallery and private administration dashboard built with Next.js 15, TypeScript, Prisma, PostgreSQL, Auth.js, and Cloudinary.

## Local setup

Use Node.js 20.19 or newer and a PostgreSQL database. Copy the example environment file, configure your connection and bootstrap credentials, then run:

```bash
npm ci
cp .env.example .env.local
node --env-file=.env.local ./node_modules/prisma/build/index.js migrate deploy
node --env-file=.env.local --import tsx prisma/seed.ts
npm run dev
```

Open `http://localhost:3000/login`. The seed creates the first super administrator from `ADMIN_EMAIL` and `ADMIN_PASSWORD`, plus sample gallery records. Use at least 12 characters and at most 72 UTF-8 bytes for the bootstrap password. If the admin already exists, seeding leaves its credentials and role intact. Use the Security panel to change its password.

For a database already created from the original repository schema via `prisma db push`, back it up and verify that it matches the original schema before recording the baseline:

```bash
node --env-file=.env.local ./node_modules/prisma/build/index.js migrate resolve --applied 20261211000000_baseline
node --env-file=.env.local ./node_modules/prisma/build/index.js migrate deploy
```

On an empty database, run `migrate deploy` directly. The admin migration publishes existing events automatically and new events start as drafts. Use `SEED_DEMO=0` when creating the first administrator without sample gallery content.

## Configuration

- `DATABASE_URL` is the PostgreSQL connection URL.
- `AUTH_SECRET` signs the Auth.js session and protects encrypted authenticator secrets. Generate it with `openssl rand -base64 32`. Keep it stable across deployments.
- `AUTH_TRUST_HOST` enables Auth.js host handling behind a trusted reverse proxy. The proxy should strip and set forwarded headers.
- `NEXT_PUBLIC_APP_URL` is the deployed site's origin.
- `ADMIN_EMAIL` and `ADMIN_PASSWORD` are used by the seed.
- `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` enable Cloudinary uploads and asset management. Keep the API secret server-side.
- `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` enable Google sign-in for an active account with a verified matching address. `AUTH_GITHUB_ID` and `AUTH_GITHUB_SECRET` enable GitHub sign-in for accounts explicitly linked in Prisma's `Account` model by their GitHub account ID. Register `/api/auth/callback/google` or `/api/auth/callback/github` under your public origin with the corresponding provider.
- An account with TOTP enabled signs in with its password and authenticator code. Keep access to your authenticator when enrolling.

Set the environment on the deployment host and apply migrations before serving requests. Use a different database and Cloudinary cloud for tests. The dashboard creates invitation links for super administrators to share. Links expire after 48 hours.

## Roles

- **Viewer** can read dashboard data, export inbox and analytics reports, and manage their own account security.
- **Editor** can also manage events, media, taxonomy, testimonials, team members, and messages.
- **Super admin** can also configure site settings, manage accounts and roles, export gallery data, and clear gallery content.

Middleware redirects anonymous users away from admin routes. Administrative server actions and API routes check the current role, account status, and session version with the database. Password changes and session revocation invalidate existing sessions. The public contact form and first-party analytics use local rate limits backed by PostgreSQL. In a long-running installation, periodically delete expired records from the `RateLimit` table.

## Admin routes

- `/admin` shows KPIs, date filters, charts, recent uploads, and activity.
- `/admin/events` lists events. Open a row to edit or use `/admin/events/new` to create an event. The editor saves unsaved drafts on the current browser and uses the selected schedule to gate public publication.
- `/admin/media` uploads and manages images. Uploads use signed Cloudinary parameters and organize files under `volunteer/{event-slug}/` or `volunteer/unassigned/`. Replacing an image keeps the old file available in the unused media view.
- `/admin/categories`, `/admin/testimonials`, and `/admin/team` manage content and profiles.
- `/admin/messages` reads, triages, and exports contact submissions.
- `/admin/analytics` reports first-party page and image traffic. Visitor counts use a first-party pseudonymous cookie. The tracker respects Do Not Track and Global Privacy Control.
- `/admin/activity` lists admin changes and sign-ins.
- `/admin/settings` manages appearance, metadata, cloud configuration, users, personal security, exports, and data deletion. The gallery deletion action retains admin accounts and audit history.

Use Ctrl or Command + K, or /, to search. Editors and super admins can use N for a new event and U for uploads. Press ? to see the shortcuts.

## Validation

```bash
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Set `E2E_ADMIN_EMAIL` and `E2E_ADMIN_PASSWORD` to an admin seeded into an isolated PostgreSQL database to enable authenticated browser tests. Set `E2E_CLOUDINARY=1` with credentials for a dedicated test cloud to exercise real upload and deletion. Set `E2E_PORT` if port 3000 is occupied, or `E2E_CHROME_CHANNEL=chrome` to use installed Google Chrome.
