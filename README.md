# FoodLink

FoodLink connects food donors with NGOs that can collect and distribute surplus food. This project is written to be readable for someone learning full-stack development: each backend responsibility has its own small file and comments explain why it exists.

## Stack

- React + Vite for the website
- Tailwind CSS foundation plus project-specific CSS for the visual design
- Node.js + Express for the REST API
- MongoDB Atlas + Mongoose for saved users and donations
- JWT sessions stored in HttpOnly cookies

## Backend folders, in plain English

```text
server/
  index.js                 Starts Express, adds security middleware, connects the routes and MongoDB
  middleware/auth.js       Checks the signed-in user and checks their role
  models/User.js           Defines user fields and hashes passwords before saving
  models/Donation.js       Defines a food listing and its status history
  routes/auth.js           Register, login, logout, and current-user endpoints
  routes/donations.js      Search, post, claim, update status, and delete listings
  routes/admin.js          Admin-only account management endpoints
  seed.js                  Creates the first admin from private environment variables
```

## Run it locally

1. Install Node.js 20.19 or later.
2. Make a free MongoDB Atlas account and create a Free cluster. Create a database user and allow your current IP for development.
3. Copy `.env.example` to a new file named `.env`.
4. Replace the placeholders in `.env`:
   - `MONGODB_URI`: Atlas connection string. URL-encode special characters in the database password.
   - `JWT_SECRET`: create a random secret with the command shown in `.env.example`.
5. From this folder, run:

   ```bash
   npm install
   npm run dev
   ```

6. Open the Vite URL shown in the terminal.

The page can still show its labeled sample listings without MongoDB. Real signup, login, posting, claiming, and saved records require a working `MONGODB_URI` and `JWT_SECRET`.

## How the security pieces work

- Passwords are hashed with bcrypt before MongoDB stores them. The original password is never saved.
- After login, the API creates a signed JWT. The browser receives it in an `HttpOnly`, `SameSite=Lax` cookie; frontend JavaScript cannot read it or put it in localStorage.
- `requireAuth` checks that cookie and reloads the account from MongoDB. The server—not the browser—decides the user's role.
- `allowRoles('donor')` and `allowRoles('ngo')` protect actions. Public signup only accepts Donor or NGO; it cannot create an Admin.
- Login and signup have rate limits. Helmet adds browser security headers. Mongo input sanitization and server-side validation reduce common bad-input attacks.
- NGO claiming is an atomic database update, so two NGOs cannot both claim the same Posted listing.
- Status changes are checked on the server: Claimed → Picked Up → Delivered. The claiming NGO or an Admin can advance the status.
- The `.env` file is ignored by Git. Never commit it or share the Atlas password in a public repository.

These are solid learning-project protections, not a guarantee that the site is ready for sensitive real-world data. Before a public production launch, add automated tests, email verification, password reset, monitoring, and a professional security review.

## First Admin

Public signup must never create an Admin. Set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` privately in `.env`, then run:

```bash
npm run seed
```

The seed script creates the Admin only if that email is not already present.

## API routes

- `POST /api/auth/register` — create Donor or NGO account
- `POST /api/auth/login` — sign in and set the HttpOnly session cookie
- `POST /api/auth/logout` — clear the session cookie
- `GET /api/auth/me` — return the signed-in account
- `GET /api/donations?q=&city=` — search Posted listings
- `GET /api/donations/mine` — show the signed-in user's activity (Admins can review all)
- `POST /api/donations` — create a listing (Donor or Admin)
- `PATCH /api/donations/:id/claim` — claim a listing (NGO or Admin)
- `PATCH /api/donations/:id/status` — advance pickup status (claiming NGO or Admin)
- `DELETE /api/donations/:id` — remove an unclaimed own listing or an Admin listing
- `GET /api/admin/users` — list accounts (Admin only)
- `PATCH /api/admin/users/:id/active` — activate or suspend an account (Admin only)
- `GET /api/health` — report API and database connection state

## Build for hosting

```bash
npm run build
npm start
```

Express serves the React build and API from the same origin. That is the simplest setup for HttpOnly cookies. Set `NODE_ENV=production`, `MONGODB_URI`, and a unique `JWT_SECRET` in the hosting provider's secret settings. Do not upload `.env` to GitHub.
