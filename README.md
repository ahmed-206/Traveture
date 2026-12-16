# Traveture

[![CI](https://github.com/ahmed-206/Traveture/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ahmed-206/Traveture/actions/workflows/ci.yml)

A full-stack tour discovery and booking platform. Users can explore tours, save favourites, leave reviews, and book and pay for tours online.

**[Live Demo](https://traveture.vercel.app)**

### Demo Accounts

| Role  | Email                | Password   |
| ----- | -------------------- | ---------- |
| Admin | `admin@traveture.io` | `test1234` |
| User  | `loulou@example.com` | `test1234` |

*These credentials are for evaluating the demo only.*

## Tech Stack

**Frontend:** React 19, TypeScript, Vite, Tailwind CSS, TanStack Query, React Hook Form, Zod, React Leaflet

**Backend:** Node.js, Express 5, MongoDB, Mongoose

**Auth & Payments:** JWT in HTTP-only cookies, refresh token rotation, Stripe Checkout and webhooks

**Testing:** Vitest, Supertest

**DevOps:** Docker (multi-stage builds), Docker Compose, Nginx, GitHub Actions, Vercel

**Other:** Nodemailer

## Features

- Browse tours with filtering, sorting, pagination, interactive maps, ratings and reviews
- Signup, login, logout, password reset and profile management
- Role-based access for users, lead guides and administrators
- Favourite tours
- Booking with per-start-date availability and capacity limits
- Stripe Checkout payments, confirmed through webhooks
- Cancellations with automatic refunds when required

## Architecture

- **Backend:** MVC structure (models, controllers, routes) with a service layer for business logic.
- **Querying:** Filtering, sorting and pagination run on the server.
- **Sessions:** Short-lived access tokens and rotating refresh tokens, both stored in HTTP-only cookies.
- **Data:** MongoDB with Mongoose, modelling users, tours, bookings and reviews.

### Booking & Payments

Bookings are built to stay consistent under concurrent requests, duplicate webhooks and payment failures:

- The database is the source of truth. A booking is confirmed only after a verified Stripe webhook, never from the `success_url`.
- State changes use conditional (compare-and-set) updates.
- Stripe API calls happen outside MongoDB transactions.
- Duplicate requests and webhook events are handled idempotently.

Details, including how race conditions are handled, are in [docs/booking-payments.md](docs/booking-payments.md).

## Testing

Backend tests use Vitest and Supertest and cover:

- Authentication (signup, login, logout, invalid input)
- Authorization and role-based access
- Bookings (API behaviour and validation)
- Favourites

In CI the tests run against a local MongoDB replica set, so no database secrets are needed.

```bash
cd server
npm run test:run
```

## CI/CD

### Continuous Integration (GitHub Actions)

The pipeline runs on pushes to `main`, `ci/**` and `test/**`, and on pull requests to `main`.

- **Backend:** install dependencies, run Vitest + Supertest tests against a MongoDB replica set container (the booking and webhook flows use transactions)
- **Frontend:** ESLint and production build (TypeScript + Vite)
- **Docker:** validate the Compose files, build the production images, and run a smoke test that starts the full stack (MongoDB, backend, Nginx) and checks that the frontend and the API respond

### Deployment (Vercel)

Vercel deploys the app and creates preview deployments for pull requests. The Docker setup is not used by the Vercel deployment.

### Branch Protection

`main` is protected with GitHub Rulesets: pull requests are required, the CI checks must pass, and force pushes and deletion are blocked.

## Getting Started

### Prerequisites

- Node.js 22 (LTS)
- MongoDB (local instance or Atlas)
- Stripe account and Stripe CLI (for local webhook testing)
- Docker with Compose v2.24+ (optional)

### Installation

```bash
git clone https://github.com/ahmed-206/Traveture.git
cd Traveture

cd client && npm install
cd ../server && npm install
```

### Environment Variables

Copy the example file and fill in your own values:

```bash
cp server/.env.example server/.env
```

Never commit `.env` files.

### Run Locally

```bash
# terminal 1
cd server && npm start

# terminal 2
cd client && npm run dev
```

### Test Stripe Webhooks Locally

```bash
stripe listen --forward-to localhost:3000/api/v1/stripe/webhook
```

## Run with Docker

Docker is used for local development, for trying a production-like build locally, and in CI to build the images and smoke-test the full stack.

| File                       | Purpose                                                                             |
| -------------------------- | ----------------------------------------------------------------------------------- |
| `docker-compose.yml`       | Shared service definitions (backend, frontend)                                      |
| `docker-compose.dev.yml`   | Local MongoDB, hot reload, exposed ports                                            |
| `docker-compose.prod.yml`  | Production build targets; the backend is reached only via Nginx                     |
| `docker-compose.smoke.yml` | CI only: adds a MongoDB replica set and test environment values for the smoke test  |

Always run the base file together with one of the others.

**Development**

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
```

**Production-like build**

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d
```

The app is then served at `http://localhost:8080`. This setup reads `DATABASE` from `server/.env`, so point it at a test database, not live data.

**Useful commands**

```bash
# show the merged configuration
docker compose -f docker-compose.yml -f docker-compose.dev.yml config

# follow backend logs
docker compose -f docker-compose.yml -f docker-compose.dev.yml logs -f backend

# stop everything
docker compose -f docker-compose.yml -f docker-compose.dev.yml down
```

> **Note:** The booking and webhook flows use MongoDB transactions, which require a replica set. A standalone MongoDB container does not support them, so use an Atlas database (or a local replica set) when testing bookings.
