<h1 align="center">Citeria</h1>

<p align="center">
  <strong>Book the hour that suits you.</strong><br>
  A booking platform where specialists publish services and working hours, and clients find a free time and book a visit.
</p>

<p align="center">
  <a href="https://github.com/sunfeax/citeria/actions/workflows/main.yml"><img src="https://github.com/sunfeax/citeria/actions/workflows/main.yml/badge.svg?branch=main" alt="CI/CD status"></a>
  <img src="https://img.shields.io/badge/Angular-22-0f0f11?logo=angular&logoColor=white" alt="Angular 22">
  <img src="https://img.shields.io/badge/Spring_Boot-4-6db33f?logo=springboot&logoColor=white" alt="Spring Boot 4">
  <img src="https://img.shields.io/badge/Java-21-e76f00" alt="Java 21">
  <img src="https://img.shields.io/badge/PostgreSQL-16-4169e1?logo=postgresql&logoColor=white" alt="PostgreSQL 16">
  <img src="https://img.shields.io/badge/Docker-Compose-2496ed?logo=docker&logoColor=white" alt="Docker Compose">
</p>

<h3 align="center"><a href="https://citeria.sunfeax.com">Open the live demo →</a></h3>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/home-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/images/home-light.png">
  <img src="docs/images/home-light.png" alt="Citeria home page with a week of example bookings">
</picture>

## Try it in one click

Open the [login page](https://citeria.sunfeax.com/login) and select **Try as a client** or **Try as a specialist**. You get your own account with sample bookings, no sign-up needed, and can switch between the two roles at any time.

The people in the catalog are fictional and reply by themselves, so you can walk through a whole booking alone. Payments are simulated. Google sign-in and sign-up by email work too. Every account is deleted after 24 hours.

## Contents

- [What it does](#what-it-does)
- [How a booking works](#how-a-booking-works)
- [Architecture](#architecture)
- [Engineering decisions](#engineering-decisions)
- [Stack](#stack)
- [Run it locally](#run-it-locally)
- [Tests, CI and deployment](#tests-ci-and-deployment)
- [Documentation](#documentation)

## What it does

### Find a specialist and request a visit

Search the catalog by service and price, open a profile, pick a day and one of the free times. Days without free times are disabled.

![A client enters the demo, searches for a service and requests a visit](docs/images/book-a-visit.gif)

### Get an answer and pay

The list refreshes by itself while a request waits for a reply. Once the specialist accepts, the client has up to 24 hours to pay.

![The request is accepted and the client pays for the visit](docs/images/accept-and-pay.gif)

### Manage services and working hours

A specialist adds services, hides them without losing the history, and sets hours for each weekday. Free times in the catalog follow from this schedule.

![A specialist adds a service and opens Saturday for bookings](docs/images/manage-services.gif)

### Handle requests

Accept or decline requests, see the payment arrive, and mark the visit as done.

![A specialist accepts a request and completes the visit](docs/images/handle-requests.gif)

### On a phone, in the dark

The layout adapts to phones, with a bottom navigation bar. Light and dark themes share one set of design tokens.

<p align="center">
  <img src="docs/images/mobile.gif" alt="Booking a yoga class on a phone in the dark theme" width="300">
</p>

## How a booking works

```mermaid
stateDiagram-v2
    [*] --> PENDING: client sends a request
    PENDING --> AWAITING_PAYMENT: specialist accepts
    PENDING --> REJECTED: specialist declines or accepts another request
    PENDING --> EXPIRED: start time has passed
    PENDING --> CANCELLED: either side cancels
    AWAITING_PAYMENT --> CONFIRMED: client pays
    AWAITING_PAYMENT --> EXPIRED: payment window closes
    AWAITING_PAYMENT --> CANCELLED: either side cancels
    CONFIRMED --> COMPLETED: specialist marks as done
    CONFIRMED --> CANCELLED: either side cancels
```

A request does not hold the time, so several clients can ask for the same hour. Accepting one of them declines the others.

## Architecture

```mermaid
flowchart LR
    B([Browser]) -->|HTTPS| P[Shared Caddy<br/>certificates and domains]
    P --> W
    subgraph Citeria
        W[citeria-web<br/>Caddy and the Angular build] -->|/api| A[citeria-backend<br/>Spring Boot]
        A --> D[(PostgreSQL)]
    end
    B -.->|sign-in| G[Google Identity Services]
    A -.->|public keys| G
```

The frontend and the API share one origin, so production needs no CORS and the session cookie stays first-party. Only the shared Caddy is reachable from the internet.

| Part | Structure |
|---|---|
| Frontend | One folder per feature (`auth`, `offering`, `specialist`, `appointment`, `cabinet`, `profile`), with `core` for guards and interceptors and `shared` for layout and utilities |
| Backend | Controllers, services and repositories, with separate normalizers, validators and mappers. Entities never leave the service layer; the API speaks in DTO records |
| Database | Versioned Flyway migrations for the schema, with seed data kept in separate folders for each profile |

## Engineering decisions

**Double booking is prevented by the database.** Two requests for the same hour can be accepted at the same moment, for example from two open tabs, and an application check alone would let both through. A PostgreSQL [exclusion constraint](apps/backend/src/main/resources/db/migration/V20260620160000__pending_does_not_block_slot.sql) on the time range makes the second one fail, and the API returns `409`. A [test](apps/backend/src/test/java/com/sunfeax/citeria/service/AppointmentRaceConditionTest.java) runs the race with two threads.

**Tokens are kept away from scripts and storage.** The access token lives for 15 minutes and only in memory. The refresh token is an `HttpOnly`, `Secure`, `SameSite=Lax` cookie; the database stores its SHA-256 hash, and each use [replaces it](apps/backend/src/main/java/com/sunfeax/citeria/service/RefreshTokenService.java), so an old token stops working. On the client, parallel requests [share one refresh call](apps/frontend/src/app/features/auth/services/auth.service.ts), and signing in or out in one tab updates the others.

**Google sign-in never guesses the account type.** The backend verifies the signature, issuer and audience of the Google token. An unknown user gets no account until they choose between client and specialist [in a dialog](apps/frontend/src/app/features/auth/components/google-register-dialog/google-register-dialog.component.ts), because the type cannot be changed later.

**Errors have one shape.** The API answers with RFC 7807 problem details and a stable code. An [interceptor](apps/frontend/src/app/core/interceptors/error.interceptor.ts) turns every failure into one `AppError` type: failed actions show a message, and pages show their own error state with a retry button.

**State is built on signals.** The frontend is zoneless. Server data loads through `rxResource`, derived values use `computed` and `linkedSignal`, and RxJS is left for events over time, such as polling and cancellation.

**Times belong to the place of the visit.** The API stores instants in UTC, while slots and working hours are calculated in the booking time zone. A client in another country sees the same hour as the specialist, with the zone named on the page.

**The demo is part of the product.** A [seeder](apps/backend/src/main/java/com/sunfeax/citeria/service/DemoDataSeeder.java) gives each visitor a separate account with believable data, a [scheduled job](apps/backend/src/main/java/com/sunfeax/citeria/service/DemoAutoReplyJob.java) plays the other side of the booking through the same rules as real users, and an hourly job removes old accounts. Nobody can sign in to the shared catalog accounts.

**Small things that matter in public.** Sign-in and catalog requests are rate limited by the real client address, which cannot be faked with a header. Uploaded photos are decoded, cropped and re-encoded, which also removes location data. Swagger is closed in production, and the backend container does not run as root.

## Stack

| Part | Technologies |
|---|---|
| Frontend | Angular 22 (standalone, zoneless, signals, Signal Forms), TypeScript, RxJS, Angular Material, SCSS design tokens |
| Backend | Java 21, Spring Boot 4, Spring Security, Spring Data JPA, Flyway, Bucket4j, springdoc |
| Database | PostgreSQL 16 |
| Infrastructure | Docker Compose, Caddy, GitHub Actions |

## Run it locally

You need Docker, and Node.js 24 with npm for the frontend.

1. Copy `.env.example` to `.env` and fill in the empty values:

   ```bash
   cp .env.example .env
   ```

   | Variable | Purpose |
   |---|---|
   | `POSTGRES_DB`, `POSTGRES_USER` | Database name and user |
   | `POSTGRES_PASSWORD` | Any password, for example from `openssl rand -hex 24` |
   | `APP_JWT_SECRET` | Key that signs access tokens. Generate it with `openssl rand -base64 48` |
   | `GOOGLE_CLIENT_ID` | OAuth client ID, the same as in `apps/frontend/src/environments`. Without it everything except Google sign-in works |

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

4. Open `http://localhost:4200` and use a demo button on the login page, or one of the [test accounts](docs/API.md#seed-accounts-dev-profile).

| Service | Address |
|---|---|
| App | `http://localhost:4200` |
| API | `http://localhost:8082/api` |
| Swagger UI | `http://localhost:8082/swagger-ui.html` |
| Adminer | `http://localhost:8081` |
| PostgreSQL | `127.0.0.1:5433` |

<details>
<summary><strong>Backend profiles and optional variables</strong></summary>

| Profile | Use | Data | Swagger | Account cleanup |
|---|---|---|---|---|
| `dev` | Local development, the default in `compose.yaml` | Fictional catalog and test accounts with a known password | On | Off |
| `demo` | The live site | Fictional catalog that nobody can sign in to | Off | Accounts older than 24 hours, every hour |
| none | Clean installation | Empty database | Off | Off |

Do not switch an existing database between `dev` and `demo`: they apply different migrations.

The backend also reads `APP_BOOKING_ZONE` (`Europe/Madrid` by default) and `APP_CORS_ALLOWED_ORIGIN` (empty by default, which turns CORS off). The Compose files do not pass these two.

</details>

## Tests, CI and deployment

Every push to `main` and every pull request runs the [workflow](.github/workflows/main.yml):

1. **Frontend:** formatting, ESLint with template accessibility rules, production build.
2. **Backend:** tests against a real PostgreSQL, including the concurrent booking test.
3. **Images:** both Docker images are built and the Caddy configuration is validated.
4. **Deploy,** only for `main`: the server pulls the code, rebuilds the containers, waits for their health checks, and the workflow then checks the live site.

The backend tests cover the riskiest part, simultaneous bookings. Frontend unit tests are not written yet.

Run the same checks locally:

```bash
cd apps/frontend
npm run lint
npm run build
```

`./mvnw test` in `apps/backend` needs an empty PostgreSQL database and the `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` and `APP_JWT_SECRET` variables.

## Documentation

| Document | Contents |
|---|---|
| [API](docs/API.md) | Endpoints, errors, booking lifecycle, demo behavior |
| [Design system](docs/DESIGN.md) | Tokens, components and rules |
| [Deployment](docs/DEPLOY.md) | Server setup and updates |
| [Project plan](docs/pre-deploy-tasks.md) | Decisions and tasks |
| [Seed data](apps/backend/src/main/resources/db/seed/README.md) | Fictional catalog and photo sources |

Next: Stripe payments in test mode, chat, password reset and email notifications.
