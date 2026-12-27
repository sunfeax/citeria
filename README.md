# Citeria

Citeria is a booking platform. Specialists publish services and working hours; clients find a specialist, pick a free time and book a visit.

It is a portfolio project: an Angular single-page application, a Spring Boot REST API and PostgreSQL in one repository.

![Home page](docs/images/home.png)

| Booking a visit | Client bookings | Specialist services |
|---|---|---|
| ![Specialist page with a calendar](docs/images/specialist.png) | ![List of bookings with statuses](docs/images/bookings.png) | ![List of services with prices](docs/images/my-services.png) |

## What it does

**Clients** search the catalog by service and price, open a specialist, choose a day and a free time, and follow each booking from request to visit.

**Specialists** manage services, prices and weekly working hours, and accept, decline or complete bookings.

A booking goes through these steps:

```
request → accepted by the specialist → paid by the client → completed
```

A request does not hold the time. When the specialist accepts one, other requests for the same time are declined, and the client has up to 24 hours to pay. A database constraint prevents two accepted bookings from overlapping, even when requests arrive at the same moment.

Also included: Google sign-in, avatars, light and dark themes, a mobile layout, and times shown in the booking time zone.

## Try it

There are three ways in, all available from the login page:

- **Demo account, no sign-up.** Select **Try as a client** or **Try as a specialist**. You get your own account with sample bookings and can switch between the two roles at any time.
- **Google.** Select **Continue with Google**.
- **Email.** Fill in the short sign-up form. No email confirmation is needed.

The specialists in the catalog are fictional and reply by themselves, so you can walk through a whole booking alone:

- **As a client,** send a request, wait about 15 seconds for it to be accepted, then pay.
- **As a specialist,** accept a request, wait for the client to pay, then mark the visit as done.

Payments are simulated and no money is charged. When the app runs with the `demo` profile, every account and its data are deleted after 24 hours.

## Stack

| Part | Technologies |
|---|---|
| Frontend | Angular 22 (standalone, zoneless, signals), TypeScript, RxJS, Angular Material, SCSS design tokens |
| Backend | Java 21, Spring Boot 4, Spring Security, Spring Data JPA, Flyway |
| Database | PostgreSQL 16 |
| Sign-in | Short-lived JWT access token and a rotating refresh token in an HttpOnly cookie; Google Identity Services |
| Infrastructure | Docker Compose, Caddy, GitHub Actions |

## Run it locally

You need Docker, and Node.js with npm for the frontend.

1. Copy `.example.env` to `.env` and replace the password and the JWT secret with your own values.

   ```bash
   cp .example.env .env
   ```

2. Start the database and the API:

   ```bash
   docker compose up -d --build
   ```

3. Start the frontend in a second terminal:

   ```bash
   cd apps/frontend
   npm ci
   npm start
   ```

4. Open `http://localhost:4200` and use a demo button on the login page, or one of the [seed accounts](docs/API.md#seed-accounts-dev-profile).

| Service | Address |
|---|---|
| App | `http://localhost:4200` |
| API | `http://localhost:8082/api` |
| Swagger UI | `http://localhost:8082/swagger-ui.html` |
| Adminer | `http://localhost:8081` |
| PostgreSQL | `127.0.0.1:5433` |

### Environment variables

| Variable | Purpose |
|---|---|
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | Database name and credentials |
| `POSTGRES_PORT` | Database port inside the Docker network, `5432` |
| `APP_JWT_SECRET` | Key that signs access tokens. Generate one with `openssl rand -base64 48` |
| `GOOGLE_CLIENT_ID` | OAuth client ID. Google sign-in returns an error without it. It must match `googleClientId` in `apps/frontend/src/environments` |
| `SPRING_PROFILES_ACTIVE` | Backend profile, `dev` by default |

The backend also reads `APP_BOOKING_ZONE` (`Europe/Madrid` by default) and `APP_CORS_ALLOWED_ORIGIN` (empty by default, which turns CORS off). `compose.yaml` does not pass these two.

### Backend profiles

| Profile | Use | Data | Swagger | Account cleanup |
|---|---|---|---|---|
| `dev` | Local development | Fictional catalog and test accounts with a known password | On | Off |
| `demo` | Public site | Fictional catalog that nobody can sign in to | Off | Accounts older than 24 hours, every hour |
| none | Clean installation | Empty database | Off | Off |

Demo accounts and automatic replies work with `dev` and `demo`. Do not switch an existing database between the two: they apply different migrations.

## Checks

```bash
cd apps/frontend
npm run lint
npm run build
```

The backend tests cover the application context and concurrent bookings. They need a running, empty PostgreSQL database and the `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` and `APP_JWT_SECRET` variables:

```bash
cd apps/backend
./mvnw test
```

There are no frontend tests yet.

## Repository

| Path | Contents |
|---|---|
| `apps/frontend` | Angular application, see its [README](apps/frontend/README.md) |
| `apps/backend` | Spring Boot API |
| [`docs/DEPLOY.md`](docs/DEPLOY.md) | Production setup and updates |
| [`docs/API.md`](docs/API.md) | API contract, seed accounts and demo behavior |
| [`docs/DESIGN.md`](docs/DESIGN.md) | Design system: tokens, components and rules |
| [`docs/pre-deploy-tasks.md`](docs/pre-deploy-tasks.md) | Project plan and decisions |
| [`apps/backend/src/main/resources/db/seed/README.md`](apps/backend/src/main/resources/db/seed/README.md) | Seed data and photo sources |

## Status

The product is ready and the deployment is being prepared. Planned after launch: Stripe payments in test mode, chat, password reset and email notifications.
