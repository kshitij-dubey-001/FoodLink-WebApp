<img width="1917" height="977" alt="image" src="https://github.com/user-attachments/assets/241a3759-11ca-4cd0-b230-b06ec59f4fc1" />
<img width="1322" height="912" alt="image" src="https://github.com/user-attachments/assets/75924fdd-2a0b-4a0d-8744-06eda7be46a2" />


# FoodLink

**Rescue good food. Feed the community.**

FoodLink is a community food-rescue platform that connects local food donors with NGOs. Donors can list surplus food, NGOs can find and claim nearby listings, and both can follow each handoff through delivery.

## Features

- Role-based accounts for **Donors**, **NGOs**, and **Admins**
- Create and browse surplus-food listings by search and city
- Claim listings and track their progress from **Posted** to **Claimed**, **Picked Up**, and **Delivered**
- Account dashboards and admin account management
- Secure password hashing and signed, HttpOnly session cookies
- Responsive React interface with sample listings available when the database is not connected

> Email ownership verification and OTP login are not currently implemented. Authentication uses email and password.

## Technology

- React 18 and Vite
- Node.js and Express
- MongoDB Atlas and Mongoose
- JWT sessions in HttpOnly cookies
- Helmet, rate limiting, MongoDB input sanitization, and role-based authorization

## Run locally

### Requirements

- Node.js 20.19 or later
- MongoDB Atlas database, or another MongoDB connection string

### Setup

1. Clone the repository and open its folder in a terminal.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a local environment file by copying `.env.example` to `.env`.
4. Set at least these values in `.env`:

   ```env
   MONGODB_URI=your_mongodb_connection_string
   JWT_SECRET=your_long_random_secret
   ```

   Generate a secret locally with:

   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

5. Start the API and Vite development server:

   ```bash
   npm run dev
   ```

6. Open the local URL printed by Vite in your terminal.

The site can display sample listings without MongoDB. Signup, login, and saved donation actions require a valid `MONGODB_URI` and `JWT_SECRET`.

## Admin account

Public signup cannot create an Admin. To seed the first Admin, set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in your private `.env`, then run:

```bash
npm run seed
```

Use a unique, strong password. Never commit `.env` or share database credentials.

## Production build

Build the frontend and start the Express server:

```bash
npm run build
npm start
```

Express serves the built React app and API from the same origin. For a Render Web Service, use:

- **Build command:** `npm install && npm run build`
- **Start command:** `npm start`
- **Environment variables:** `NODE_ENV=production`, `MONGODB_URI`, and a unique `JWT_SECRET`

Add production secrets through the hosting provider’s private environment settings—not in GitHub. Configure MongoDB Atlas Network Access to allow the host to connect.

## API overview

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Check API and database status |
| `POST` | `/api/auth/register` | Create a Donor or NGO account |
| `POST` | `/api/auth/login` | Sign in |
| `POST` | `/api/auth/logout` | Sign out |
| `GET` | `/api/auth/me` | Get the current account |
| `GET` | `/api/donations?q=&city=` | Search available listings |
| `GET` | `/api/donations/mine` | Get account activity |
| `POST` | `/api/donations` | Create a food listing |
| `PATCH` | `/api/donations/:id/claim` | Claim a listing |
| `PATCH` | `/api/donations/:id/status` | Update pickup or delivery status |
| `DELETE` | `/api/donations/:id` | Remove an eligible listing |
| `GET` | `/api/admin/users` | List accounts (Admin only) |
| `PATCH` | `/api/admin/users/:id/active` | Activate or suspend an account (Admin only) |

## Security notes

Passwords are hashed before storage. Session tokens are signed and stored in HttpOnly cookies. Authorization is enforced by the server, and public signup cannot grant Admin privileges. These protections are a foundation for a learning project; add email verification, password recovery, automated tests, monitoring, and an independent security review before relying on the app for sensitive production use.
