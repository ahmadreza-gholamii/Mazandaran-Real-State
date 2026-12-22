# KhanehYar

KhanehYar is a Next.js property-listing application. Users can create and manage
listings, browse published properties, and administrators can review and publish
submitted listings.

Signed-in visitors who reveal a listing phone number or click its call link
create one private lead per listing and account. Listing owners manage lead
status, priority, notes, and follow-ups at `/dashboard/leads`; administrators
can inspect leads in a read-only view. Lead contact details come from the
visitor's account and are not independently verified. Anonymous contact
events are not saved as CRM leads.

Published listing pages show up to four explainable related listings, ranked
by transaction type, property type, city/neighborhood, price, area, and features.
Users can report a public listing while signed in; duplicate reports per
reporter/listing are blocked, submissions are rate-limited, and administrators
review reports at `/admin`. Reports never automatically unpublish a listing,
and reporter identities are not exposed in public views.

## Features

- Email/password registration and sign-in, role-gated admin tools, and secure
  password recovery with one-time, expiring reset links.
- Listing creation and editing with server-side validation, signed Cloudinary
  uploads, review/return/rejection, publication, sold, expired, and republish
  workflows.
- Public listing search, filters, favorites, listing detail pages, and
  published-only related recommendations.
- Privacy-conscious listing view/contact analytics, owner dashboards, and
  platform-level admin analytics.
- Saved searches with listing-match previews, plus an owner-only lead workflow
  for signed-in contact actions.
- Private listing reports with duplicate prevention and admin review history.
- Persian/English UI, RTL/LTR direction, light/dark themes, and
  `react-hot-toast` notifications.

## Architecture and stack

- Next.js App Router with server-rendered route pages and Route Handlers.
- React and JavaScript; Tailwind CSS v4 with local shadcn/Radix-based UI
  components.
- MongoDB and Mongoose models separated by domain under `src/models`.
- NextAuth Credentials with JWT sessions; password hashing uses `bcryptjs`.
- Server-side Cloudinary uploads and Resend email delivery.
- Shared validation, authorization, workflow, and query logic lives in
  `src/utils`; focused tests use Node's built-in test runner.

## Requirements

- Node.js 20.18.1 or newer
- npm
- A MongoDB replica set (for example, MongoDB Atlas; moderation and audit
  writes use transactions)

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGO_URL` | Yes | MongoDB connection string; use a replica set for transactional workflows. |
| `NEXTAUTH_SECRET` | Yes | NextAuth JWT signing and keyed visitor/rate-limit identifiers. |
| `NEXTAUTH_URL` | Yes in deployment | Public application origin used by NextAuth. |
| `NEXT_PUBLIC_SITE_URL` | Yes in deployment | Canonical HTTPS site origin for SEO and password reset links. |
| `CLOUDINARY_CLOUD_NAME` | For image uploads | Cloudinary cloud identifier. |
| `CLOUDINARY_API_KEY` | For image uploads | Server-side Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | For image uploads | Server-only Cloudinary API secret. |
| `RESEND_API_KEY` | For email | Server-only Resend API key. |
| `EMAIL_FROM` | For email | Sender address on a verified Resend domain. |
| `VERCEL_URL` | Optional | Used as a site-origin fallback on Vercel. |

Use `.env.example` as the variable-name reference. Keep private credentials in
the local environment or deployment secret manager; never prefix secrets with
`NEXT_PUBLIC_` or commit their values.

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and set the required values:

   ```dotenv
   MONGO_URL=mongodb+srv://...
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   NEXTAUTH_URL=http://localhost:3000
   NEXTAUTH_SECRET=<a-long-random-secret>
   RESEND_API_KEY=<resend-api-key>
   EMAIL_FROM=KhanehYar <noreply@your-verified-domain.example>
   CLOUDINARY_CLOUD_NAME=<cloud-name>
   CLOUDINARY_API_KEY=<api-key>
   CLOUDINARY_API_SECRET=<api-secret>
   ```

   Generate a strong NextAuth secret, for example with `openssl rand -base64 32`.
   Get the Cloudinary cloud name, API key, and API secret from your Cloudinary
   Console dashboard, then set them in
   `.env` (restart the dev server after changing it). Image uploads are signed
   by the server, so an unsigned upload preset is not required. Cloudinary
   credentials are required for listing image uploads. Listings
   support up to five raster image files (SVG is excluded), each up to 4 MB.
   Keep `.env` and all real credentials out of version control. Configure these
   variables as secrets in the deployment environment as well.
   Set `NEXT_PUBLIC_SITE_URL` to the canonical HTTPS origin of the production
   site (for example, `https://your-domain.example`) so metadata, canonical
   URLs, robots.txt, and the sitemap point to the deployed domain.
   Password recovery uses the official Resend SDK. Create a Resend API key and
   verify the sending domain in Resend, then set `EMAIL_FROM` to an address on
   that verified domain. Set `NEXT_PUBLIC_SITE_URL` to the public site origin;
   reset links are generated from this value and never from the incoming
   request host. For local development, `http://localhost:3000` is allowed.

3. **Prepare MongoDB.** Create a database and least-privilege application user,
   allow connections from the development/deployment environment, and use a
   replica set (Atlas provides one) for moderation and password-reset
   transactions. Mongoose schemas declare the unique, query, and TTL indexes;
   verify those indexes exist in the target database before production traffic.

4. Start the development server:

   ```bash
   npm run dev
   ```

   Visit [http://localhost:3000](http://localhost:3000).
   To test on a phone connected to the same network, start the server with
   `npm run dev -- --hostname 0.0.0.0`, then open the computer's LAN address
   (for example, `http://192.168.1.20:3000`). Set both `NEXTAUTH_URL` and
   `NEXT_PUBLIC_SITE_URL` in `.env` to that same LAN address before starting
   the server; restart the server after changing `.env`.

## UI components

The interface uses shadcn/ui with Radix primitives and its neutral light/dark
palette. Generated components live in `src/components/ui`; RTL support is
configured in `components.json`, icons use `react-icons`, and theme tokens plus
Persian font styles are defined in `src/app/globals.css`. Add components with:

```bash
npx shadcn@latest add button input select
```

## Quality checks and production build

```bash
npm test
npm run lint
npm run build
npm start
```

## Screenshots and live demo

- **Live demo:** Not configured yet. Add the public deployment URL here after
  production deployment and verify it uses the intended canonical domain.
- **Screenshots:** No product screenshots are currently committed. Capture
  public listing, search, and dashboard screens from a non-production test
  account before adding them here; do not include private lead data.

## Deployment

1. Configure the deployment's Node.js version for Next.js 16 and connect the
   repository to the platform (for example, Vercel).
2. Add `MONGO_URL`, `NEXTAUTH_SECRET`, `CLOUDINARY_CLOUD_NAME`,
   `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, and `NEXT_PUBLIC_SITE_URL`
   to the platform's
   environment settings for each required environment. Do not commit
   credentials or paste them into build logs.
   Also configure `RESEND_API_KEY` and an `EMAIL_FROM` address on a verified
   Resend sending domain for password recovery and password-change notices.
3. Ensure the MongoDB service allows connections from the deployment
   environment.
4. Deploy with `npm run build` as the build command and `npm start` as the
   start command (or use the platform's Next.js defaults).

For Netlify deployments, the image upload route is guarded by an Edge Function
that rejects declared request bodies above 4.5 MB before they reach the Next.js
function. Netlify also applies its non-configurable 6 MB buffered payload cap
(effectively 4.5 MB for binary uploads).

If any credential may have been committed or exposed, rotate it before
deployment.
