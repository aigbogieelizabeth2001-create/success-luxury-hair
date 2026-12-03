# Success Luxury Hair — progress notes

## Where we are
- **Frontend is the current focus**, built step by step with the owner.
- **Storefront preview** (single file, approved look): `preview/storefront.html`. Published privately at https://claude.ai/artifact/C5wEvWjDgkvLoRAAaEwrY7
- **Database:** `server/prisma/schema.prisma` covers all entities in the spec plus Service and Booking. Money in kobo. Migration `init` applied to local `slh_dev`. Seed (`server/prisma/seed.ts`) loads categories, 9 sample products, 11 services with the owner's prices, and demo code SLH10. Safe to re-run.
- **Frontend:** `client/` (React, TypeScript, Vite, Tailwind, React Router). Pages: Home, Shop, Book, Bag and checkout, Track (demo). Uses sample data in `client/src/lib/data.ts`. Type-check and build pass. Smoke test: all pages load at phone width, no console errors.
- **Backend API:** not written yet.

## Frontend steps (agreed order)
1. Review the current frontend with the owner and collect changes. (done for the first pass)
2. Product detail page: built (gallery placeholders, length/colour options, quantity, add to cart, buy now, wishlist demo, sample reviews, related products). Waiting for the owner's review.
3. Information pages (next): About, Contact, FAQ, shipping and delivery, returns, privacy and terms (owner's wording).
4. Customer account: built as a demo (sign up, log in, forgot password, addresses, sample order history, wishlist saved in the browser). Real security and real orders need the backend.
5. Admin dashboard: owner is building this too. Screens can start with sample data (products, orders, bookings, services, discount codes, reviews, summary), then connect to the backend.

## Then the backend
- Express API replacing `client/src/lib/data.ts`: products, services, cart, orders, bookings, mobile-transfer payment confirmation, admin.

## Waiting on from the owner
- Delivery fees (placeholders: ₦3,000 standard, ₦6,000 express).
- Whether cash on delivery is available (hidden for now).
- Discount code rules (SLH10 is a demo).
- Exact TikTok @handle (link currently goes to tiktok.com).
- Facebook page name.
- Real product photos, stock levels, and the About/policy wording.

## Run locally
- Start the database: `service postgresql start`
- Client: `cd client && npm install && npm run dev` (then open http://localhost:5173)
- Server: `cd server && npm install && npm run seed`

## Local-only notes
- `server/.env` holds local development settings, including a dev database password. It is git-ignored and must not be committed.
- The project is not a git repository yet.

## Backend progress (updated)
- Step 1 DONE: API starts and answers at http://localhost:4000/api/health.
- Step 2 DONE: PostgreSQL 18 running on the Mac, database slh_dev created, tables created, sample data loaded (8 categories, 10 products, 11 services, code SLH10). The database password is only in server/.env on the Mac, never in chat or the zip.
- Step 3 DONE: GET /api/products reads from the database. Shop page loads from it, with a fallback to sample products if the server is off.
- Next: product detail page from the API, then orders and bookings saved to the database, then real admin sign-in.
- Note: this Mac copy (~/Downloads/slh-final/success-luxury-hair) is now the working copy. The sandbox copy is no longer updated.
- Step 4 DONE: GET /api/products/:slug feeds the product page (sample data as fallback).
- Step 5 DONE: POST /api/bookings saves bookings to the database. The price comes from the database, and a double booking for the same time is refused. The booking form on the website uses it.
- Next: orders (checkout saved to the database), then admin screens that read real bookings and orders, then real admin sign-in.
- Step 6 DONE: POST /api/orders saves orders to the database. Prices, discount codes and delivery fees are checked on the server, stock is taken out in the same step, and a payment record is created as pending. The checkout page uses it. Test orders were removed and their stock restored.
- Next: admin screens that read real bookings and orders from the database, then real admin sign-in.
- Step 7 DONE: admin API (GET and PATCH for orders and bookings) protected by a temporary admin password in server/.env (ADMIN_PASSWORD). Admin screens for Orders and Bookings now read and save to the database. Dashboard counts come from the database.
- Still demo in admin: products, services and prices, discount codes, reviews. These need database routes next.
- Still to do before launch: real admin accounts with hashed passwords, a stronger admin password, product/service/discount admin routes, reviews in the database, email or WhatsApp notifications, and removing the demo notes.
- Step 8 DONE: real reviews. Customers review after delivery (order number and email must match), admins approve, approved reviews show on product pages with the average rating.
- Step 9 DONE: admin products (add, edit, archive, delete unordered products) save to the database and show in the shop.
- Step 10 DONE: services and prices come from the database (booking page and admin). Discount codes are checked on the server (bag and checkout) and managed in admin.
- Product cards and product pages load install prices and related products from the database.
- Still demo: none of the admin sections. Remaining before launch: real admin accounts (replace the shared admin password), notifications, removing the temporary admin password from the browser, and final wording.
- Step 11 DONE: admin sign-in uses email and password (bcrypt hash, 8-hour session token, 10 sign-in attempts per 15 minutes). The shared admin password was removed.
- Step 12 DONE (security check): security headers (helmet), request size limit (100 KB), form limits (30 per 15 minutes on bookings, orders and reviews; 60 on discount checks), no passwords left in the code, session key is random.
- Open security item: 4 high-severity warnings, all in the Prisma tool package (dev tool). Fix needs a major Prisma upgrade (6 to 7). Do this as a separate tested step before going live.
- Before going live: set CORS_ORIGIN to the real website address, use HTTPS, and set a new JWT_SECRET on the live server.

- Step 13 DONE: Prisma upgraded from 6 to 7 (new database connection adapter, client generated into server/src/generated). Booking, order, discount and admin routes tested after the upgrade. Server audit: 0 known vulnerabilities (the effect package is pinned to 3.22.6). Website packages still show moderate warnings to review later.
- Step 14 DONE: WhatsApp messages from admin (manual, ready-to-send links for orders and bookings).
- Step 15 DONE: email module (Resend) built: order confirmation with bank details and status emails. Off until RESEND_API_KEY is set. No verified domain yet, so only the Resend account owner's email receives messages until a domain is set up.
- Step 16 DONE: order tracking on the Track page uses real orders (order number + email). Admin orders and bookings refresh every 30 seconds. Website product and service lists refresh every minute.
- Pending: Resend key and domain; automatic WhatsApp (Meta developer sites were unreachable from the owner's network); email field on the booking form; hosting.
- Step 17 DONE: customer emails now send through the business Gmail account (successluxuryhair22@gmail.com, app password in server/.env). Test email received. Resend stays as a backup (used only if Gmail is not set up).
- Gmail limits: about 500 emails a day, and emails show the Gmail address. Move to a verified domain later for a professional sender.
- Booking emails still need an email field on the booking form.
- Step 18: booking form requires an email (booking emails sent). Sundays closed for bookings (server and form). Please-wait message while pages and requests load.
- Email sender now: successluxuryhair18@gmail.com (Gmail, app password in server/.env as SMTP_PASS). The earlier Gmail (successluxuryhair22) was disabled by Google. Brevo removed from settings. New Gmail emails land in spam at first; ask customers to check spam.
- Pending: business domain for professional email; hosting; final wording; real product photos.
