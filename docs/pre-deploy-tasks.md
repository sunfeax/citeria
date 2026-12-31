# Project plan

Ship the core first, then add one finished feature at a time to the live site. Tick items off as they are done.

Domain: `https://citeria.sunfeax.com`, with the API at `https://citeria.sunfeax.com/api`.

## Decisions

| Topic | Decision |
|---|---|
| Hosting | One VPS: Docker Compose, Postgres and a reverse proxy with automatic HTTPS |
| API domain | Same origin as the frontend, under `/api` |
| Demo data | The `demo` profile: 20 fictional specialists nobody can sign in to. A visitor gets a personal demo account through **Try the demo** on the home, login and register pages, as a client or a specialist, and can switch roles; the fictional side replies by itself. No admin demo |
| Backups | None: migrations recreate the catalog, and visitor accounts live for 24 hours |
| Data cleanup | Every visitor account, demo and registered, is deleted after 24 hours; the register page says so |
| Public catalog | Guests browse active offerings; booking actions require login |
| Phone | Optional |
| Admin | No admin panel |
| Email registration | Signs the user in immediately, without a trip to the login page |
| Specialist onboarding | Optional. An empty state on My services suggests adding an offering and working hours; a specialist can do nothing |
| Account roles | One account, one role. Specialists do not book other specialists |
| Bookings page | One list with status and date filters for both roles; no Upcoming/Past tabs and no week board in version 1 |
| Specialist profile | Optional "About" text |
| Payment | Demo payment in version 1, clearly labeled; Stripe sandbox after launch |
| Google registration | Two steps on login and register: Google first, then a dialog with the account type. The account is created only after confirmation |
| Password reset | After launch: inside the backend, by email; no separate service |
| Notifications | After launch: email for booking events; no email for chat messages |
| Chat | After launch: WebSocket; a conversation opens after the first booking request |
| Help | After launch: static FAQ with a support email link; no form |
| Swagger | Closed in production |

# Version 1

## 1. Booking

- [x] Optional `About` field for specialists: database, API and profile settings.
- [x] Public specialist page `/specialists/:id`: photo, name, About, offerings, working hours. Add it to the public routes, security rules and `isOnPublicPage`. Catalog `Book` opens this page.
- [x] Booking panel on that page: offering, day strip, free times. `GET /offerings/{id}/slots?from&to`
- [x] Create a booking; login is required at this step. `POST /appointments`
- [x] Hide booking actions from specialists. The backend already limits booking to clients.

## 2. My bookings

- [x] One page for both roles: list with status and date filters, sorting, pagination. `GET /appointments?status&from&to`
- [x] Card actions by role and status: pay before the deadline, cancel; accept, decline, mark as done.
- [x] Sidebar badge with the number of bookings waiting for the user.
- [x] Demo payment, clearly labeled. `POST /appointments/{id}/pay`

## 3. Specialist pages

- [x] Sidebar by role. Client: Find specialists, My bookings. Specialist: My bookings, My services.
- [x] My services: list including inactive, create, edit, deactivate, restore. Empty state suggests the first offering and working hours.
- [x] Working hours by weekday on the same page. `GET/POST/PATCH/DELETE /working-hours`

## 4. Finish the product

- [x] Email registration signs the user in. The backend already returns a session; the frontend needs to start it. Clients go to the catalog or return path; specialists go to My services.
- [x] Mobile navigation: a bottom bar on phones.
- [x] Remove the disabled "Messages" item until chat exists.
- [x] Use one support address: the forgot password page and the FAQ show different ones.
- [x] Not found page for unknown URLs.
- [x] Show booking times in the booking time zone. My bookings uses the browser time zone, the booking panel does not.
- [x] Normalize `HttpErrorResponse` into one app error type.
- [x] Global interceptor: 5xx, network errors and 403 show a toast for actions; page loads show their own error state with Retry.

## 5. Backend hardening

- [x] Run production with the `demo` profile, not `dev`: set in `compose.prod.yaml`.
- [x] Production demo seed, with a periodic reset so visitors do not pile up data. The `demo` profile adds the catalog, personal demo accounts, automatic replies and hourly cleanup.
- [x] Set `app.jwt.refreshCookieSecure=true`.
- [x] Set `app.cors.allowed-origin` for the production origin, or remove CORS there since the API is same-origin.
- [x] Remove `/h2-console/**` from the `permitAll` list. H2 is not used.
- [x] Close Swagger in production.
- [x] Rate limit `POST /auth/google` together with login and registration.
- [x] Remove the default datasource username from `application.properties`.
- [x] Fix `EXPOSE 8080` in the backend Dockerfile. The app listens on `8082`.
- [x] Set the booking zone: `Europe/Madrid` by default, `APP_BOOKING_ZONE` overrides it.

## 6. Deploy

- [x] Set `baseUrl` in `environment.prod.ts` to `/api`.
- [x] Production compose without Adminer and with no open backend or database ports: `compose.prod.yaml`.
- [x] Start it on the VPS by [DEPLOY.md](DEPLOY.md).
- [x] Add the domain to the shared Caddy on the server, which provides HTTPS for all projects.
- [x] DNS record for `citeria.sunfeax.com` in Cloudflare.
- [x] Reverse proxy (Caddy inside `citeria-web`): `/api` to the backend, `X-Forwarded-For`, and static frontend with fallback to `index.html`.
- [ ] New production secrets, never the ones used in development: `APP_JWT_SECRET`, database password, `GOOGLE_CLIENT_ID`.
- [x] CI on push: lint and build the frontend, test the backend, build both images.
- [ ] Deployment from GitHub Actions: the job is written, the repository secrets are missing.
- [ ] Google: sign-in works locally with the real Client ID. Left: production origin in Google Cloud Console, OAuth app moved from Testing to Production.
- [ ] Smoke test in production: **Try the demo** for both roles and the role switch, register, log in, browse, book, pay, cancel, upload an avatar, sign in with Google.
- [x] README for visitors: live demo, recordings, diagrams, engineering decisions and setup.

# After launch

Each item ships on its own, in this order.

## 7. Stripe payments (sandbox)

- [ ] Stripe account with a sandbox and test API keys. No live mode and no real money.
- [ ] `POST /appointments/{id}/checkout`: create a Checkout Session for `AWAITING_PAYMENT`, with the amount taken from the server.
- [ ] Public webhook with signature verification: `checkout.session.completed` confirms the appointment and handles repeated events safely.
- [ ] Remove the mock `POST /appointments/{id}/pay`.
- [ ] Expire the Checkout Session when the payment window ends.
- [ ] Refund in the sandbox when a paid appointment is cancelled.
- [ ] Frontend: `Pay` redirects to Checkout; success and cancel return pages; visible test mode label with a test card.
- [ ] Register the production webhook endpoint and add the Stripe secrets to the server. Local webhooks go through the Stripe CLI.

## 8. Chat

- [ ] Schema: `conversations` (client and specialist) and `messages`.
- [ ] REST: conversation list, paginated history, sending. Access for participants only, after the first booking request.
- [ ] Real time: WebSocket with STOMP, JWT authentication on connect, reconnection on the client, WebSocket upgrade in the reverse proxy.
- [ ] Unread count in the sidebar and read state.
- [ ] "Message" action on bookings and "Messages" in the sidebar.

Out of scope: attachments, group chats, typing indicators, email notifications.

## 9. Google registration

Done before launch.

- [x] `POST /auth/google` signs in known users only. For a new user it answers "registration required" and creates nothing.
- [x] `POST /auth/google/register` verifies the credential again and creates the account with the chosen type.
- [x] Dialog after the Google button for new users: account type, what comes next, and an explicit "Get started". Closing it leaves nothing in the database. On the register page the type is preselected.
- [x] A client continues to the catalog or the page they came from; a specialist goes to My services to add services and working hours.
- [x] Remove the implicit `CLIENT` account creation.

## 10. Password reset and email notifications

- [ ] Email delivery through a transactional email provider; verify the sending domain with SPF and DKIM.
- [ ] `POST /auth/forgot-password` always answers the same way; a random one-time token is stored as a hash with an expiry.
- [ ] `POST /auth/reset-password` sets the password, consumes the token and revokes refresh tokens. Rate limit both endpoints.
- [ ] Frontend: request form and new password page; restore the "Forgot password" link.
- [ ] Notifications sent after the transaction commits and asynchronously, so a mail failure never breaks a booking.
- [ ] Events: new request to the specialist; accepted with payment link and deadline, rejected and payment expired to the client; confirmed to both; cancelled to the other party.
- [ ] Skip demo addresses such as `@citeria.test`.

## 11. Help

- [x] Static FAQ describing the working flow, with a support email link.

# Done

- [x] Avatars: upload, replace and delete in the profile page.
- [x] Public home page with responsive header, footer and light and dark themes.
- [x] Public catalog with filters and sorting.
- [x] Rate limits on login, registration and public catalog reads; the client address comes from the servlet container, so the reverse proxy must set `X-Forwarded-For`.
