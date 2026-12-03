# Success Luxury Hair — Full-Stack E-Commerce Plan

## Context
The user is building a full-stack e-commerce site for Success Luxury Hair (wigs and hair products, Nigeria), per the spec in `/root/.claude/uploads/697cfb0e-004e-5c3d-8fe4-a6619b958307/467665ed-Success_Luxury_Hair_Full_Stack_Website_Prompt_1.md`. The working directory `/home/user` is empty and not a git repo, so this is a greenfield build. The user's answers to the three planning questions did not come through. The defaults below are recommendations and are easy to change at approval.

Environment: Node 22, npm 10, PostgreSQL 16 client available. Server-side PostgreSQL is needed for running and tests (Docker Compose or a local install).

## Defaults chosen (confirm or change)
1. **Payments: mobile transfer** (bank or mobile money transfer, paid by the customer, confirmed by admin). No Paystack or Flutterwave integration in this build. The order shows the business transfer details, and admin marks the payment confirmed after checking the bank or app notification. Cash on delivery is optional and toggled by admin. A payment provider can be added later behind a payment interface.
2. **Scope: full spec, built in stages**, each stage runnable and tested.
3. **Location: monorepo in `/home/user`**, with `client/` and `server/`, a `docker-compose.yml` for PostgreSQL, and a root README. No GitHub push unless asked.

## Added: hair service booking
Customers can also book salon services alongside buying products. Services are a separate catalogue (`Service` model: name, description, price in kobo, duration minutes, active flag), not Products, so they never enter stock or shipping logic.

Starting services and prices (₦, stored as kobo):
- Hair washing: ₦2,000
- Cornrows: ₦2,000
- Ponytail: ₦8,000
- 5x5 closure installation: ₦15,000
- Full frontal installation: ₦25,000

Hair washing was corrected to ₦2,000 by the user. The seed uses these prices and they are easy to change in the admin Services page.

Booking flow: customer picks a service, a date and time slot, and enters name, phone and notes (guest or signed in). The server checks slot availability, creates a `Booking` (status: pending, confirmed, completed, cancelled) with a mobile transfer payment record (awaiting confirmation until admin verifies), or marks it pay-on-visit. Admin manages services, sees a booking calendar, and updates booking status. Booking confirmation goes through the configured email or WhatsApp channel only if credentials are set.

Added models: `Service`, `Booking`, `BookingSlot` (or availability rules per day/time with a unique constraint on slot start to prevent double booking).
Added API: `GET /services`, `GET /services/availability?date=`, `POST /bookings`, `GET /bookings/me`, admin `/admin/services` and `/admin/bookings`.
Added frontend: `/book` page with service picker and slot picker, account "My bookings" tab, admin Services and Bookings pages.
Added tests: double-booking prevention, booking price comes from the server not the client, booking after an unpaid payment is not confirmed.

## Stack
- Frontend: React + TypeScript + Vite, Tailwind CSS, React Router, TanStack Query for API data.
- Backend: Node.js + Express + TypeScript, Prisma ORM, PostgreSQL, Zod for validation, JWT in httpOnly cookies, bcrypt/argon2 for passwords, express-rate-limit, helmet, cors, pino logging, multer or Cloudinary-style upload for product images (local disk in dev, behind a storage interface).
- API docs: OpenAPI spec served at `/api/docs` via swagger-ui-express.
- Tests: Vitest + Supertest for API flows; Playwright for one end-to-end shopping flow.

## Stages
1. **Structure and database.** Monorepo scaffold, `.env.example` files with placeholders only, Prisma schema for User, Address, Product, ProductImage, Category, Cart, CartItem, WishlistItem, Order, OrderItem, Payment, Review, DiscountCode, NewsletterSubscriber. Money stored as integer kobo. Initial migration, seed script with Nigerian Naira sample categories and products.
2. **Backend API.** Modules: auth, products/categories (search, filters, pagination), cart and wishlist, checkout and orders, payments (Paystack initialize plus verify endpoint and HMAC-verified webhook; orders are marked paid only on server verification), reviews, discount codes, contact/newsletter, admin (products, inventory, orders, sales summary). Role-based middleware on every admin route. Central error handler and consistent response envelope.
3. **Frontend storefront.** Home, shop and category pages, product detail, cart, checkout (guest or signed-in), account (orders, addresses, wishlist), informational pages. Loading, empty, success and error states on every data view. Gold/cream/black/beige theme, responsive at phone width.
4. **Admin dashboard.** Protected routes with backend authorization. Product CRUD, image upload, stock, featured/best-seller flags, order and delivery status updates, discount codes, review moderation, summary cards.
5. **Testing and docs.** API tests for auth, cart totals, checkout, payment verification and admin access. One Playwright run of browse, cart, checkout. README with install, migrate, seed and run steps, and payment credential setup.

## Key files (to be created)
- `server/prisma/schema.prisma`, `server/src/modules/{auth,products,cart,orders,payments,admin}/`, `server/src/middleware/{auth,rbac,rateLimit,error}.ts`, `server/src/app.ts`
- `client/src/pages/`, `client/src/components/`, `client/src/api/`, `client/src/routes.tsx`
- `docker-compose.yml`, `README.md`, `server/.env.example`, `client/.env.example`

## Verification
- `npx prisma migrate dev` and `npm run seed` succeed against a local PostgreSQL.
- `npm test` passes API tests for auth, cart totals in kobo, checkout, payment verification (mocked Paystack), and admin route denial for customers.
- `npm run dev` for both packages; manual pass through browse, filter, cart, guest checkout and order tracking at phone and desktop widths.
- Playwright smoke run of the shopping flow.
- No live payment is claimed as working without real Paystack keys; the README says so.
