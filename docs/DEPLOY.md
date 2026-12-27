# Deployment

The site runs on one server with Docker Compose. Caddy serves the Angular application, forwards `/api` to the backend and obtains HTTPS certificates by itself. Only ports 80 and 443 are open to the internet.

```
browser → Caddy (web) ─┬─ static files
                       └─ /api → backend → PostgreSQL
```

| File | Purpose |
|---|---|
| `compose.prod.yaml` | Production services: `web`, `backend`, `db` |
| `deploy/Caddyfile` | HTTPS, routing, caching and security headers |
| `.example.prod.env` | Variables to fill in on the server |

The backend runs with the `demo` profile: a fictional catalog, personal demo accounts and deletion of visitor accounts after 24 hours. See [API.md](API.md#fictional-accounts-and-automatic-replies).

## Requirements

- A Linux server with a public IP address, Docker and the Compose plugin. The images are built on the server, so plan for at least 2 GB of memory plus swap.
- Ports 22, 80 and 443 open in the firewall.

## First deployment

1. In Cloudflare, add an `A` record for `citeria` with the server address. Set it to **DNS only** for the first start, so that Caddy can obtain its certificate directly.

2. In Google Cloud Console, open the OAuth client, add `https://citeria.sunfeax.com` to **Authorized JavaScript origins**, and publish the app so that it leaves the Testing state.

3. On the server, get the code and create the settings file:

   ```bash
   git clone https://github.com/sunfeax/citeria.git
   cd citeria
   cp .example.prod.env .env
   chmod 600 .env
   ```

4. Fill in `.env`. Never reuse values from `.example.env`: they are public.

   | Variable | Value |
   |---|---|
   | `POSTGRES_PASSWORD` | Output of `openssl rand -hex 24` |
   | `APP_JWT_SECRET` | Output of `openssl rand -base64 48` |
   | `GOOGLE_CLIENT_ID` | The same ID as `googleClientId` in `environment.prod.ts` |

5. Build and start:

   ```bash
   docker compose -f compose.prod.yaml up -d --build --wait
   ```

6. Open `https://citeria.sunfeax.com` and go through the check below.

To use the Cloudflare proxy, set the SSL/TLS mode to **Full (strict)** and then switch the record to **Proxied**. The Caddyfile already trusts the Cloudflare address ranges, so rate limits keep counting real visitors.

## Check after a deployment

- Both demo buttons work, and the role switch opens the other account.
- As a client: book a visit, wait for it to be accepted, pay.
- As a specialist: accept a request, wait for the payment, mark the visit as done.
- Sign-up by email works; a new Google user sees the account type dialog.
- An avatar can be uploaded.
- Reloading `/bookings` opens the same page.

## Update

```bash
git pull
docker compose -f compose.prod.yaml up -d --build --wait
docker image prune -f
```

Database migrations run when the backend starts. The site is unavailable for about half a minute while it restarts.

## Logs and status

```bash
docker compose -f compose.prod.yaml ps
docker compose -f compose.prod.yaml logs -f backend
```

## Backups

There are none by design. Migrations recreate the catalog, and visitor accounts live for 24 hours. Set up `pg_dump` before keeping any account longer.
