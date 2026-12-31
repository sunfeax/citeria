# Deployment

The site runs on a server shared with other projects. One Caddy container on that server owns ports 80 and 443, obtains the HTTPS certificates and forwards each domain to its project over the Docker network `web`. Citeria publishes no ports of its own.

```
browser → shared Caddy ─┬─ citeria.sunfeax.com → citeria-web ─┬─ static files
        (server)        │                                     └─ /api → citeria-backend → citeria-db
                        └─ other domains → other projects
```

The configuration of the shared Caddy lives on the server, not in this repository.

| File | Purpose |
|---|---|
| `compose.prod.yaml` | Production services: `citeria-web`, `citeria-backend`, `citeria-db` |
| `deploy/Caddyfile` | The Caddy inside `citeria-web`: static files, `/api`, caching and security headers |
| `.env.example` | Variables to fill in on the server |

The backend runs with the `demo` profile: a fictional catalog, personal demo accounts and deletion of visitor accounts after 24 hours. See [API.md](API.md#fictional-accounts-and-automatic-replies).

## Requirements

- A Linux server with a public IP address, Docker and the Compose plugin. The images are built on the server, so plan for at least 2 GB of memory plus swap.
- A shared Caddy with ports 80 and 443, attached to the external Docker network `web`.

## First deployment

1. In Cloudflare, add an `A` record for `citeria` with the server address. Set it to **DNS only**, so that Caddy can obtain its certificate directly.

2. In Google Cloud Console, open the OAuth client, add `https://citeria.sunfeax.com` to **Authorized JavaScript origins**, and publish the app so that it leaves the Testing state.

3. On the server, get the code and create the settings file:

   ```bash
   git clone https://github.com/sunfeax/citeria.git
   cd citeria
   cp .env.example .env
   chmod 600 .env
   ```

4. Fill in the empty values in `.env`. Generate new ones instead of copying them from a development machine.

   | Variable | Value |
   |---|---|
   | `POSTGRES_PASSWORD` | Output of `openssl rand -hex 24` |
   | `APP_JWT_SECRET` | Output of `openssl rand -base64 48` |
   | `GOOGLE_CLIENT_ID` | The same ID as `googleClientId` in `environment.prod.ts` |

5. Build and start:

   ```bash
   docker compose -f compose.prod.yaml up -d --build --wait
   ```

6. Add the site to the Caddyfile of the shared Caddy:

   ```
   citeria.sunfeax.com {
   	reverse_proxy citeria-web:80
   }
   ```

   Check and apply it without interrupting the other sites. Replace `<caddy>` with the container name from `docker ps`:

   ```bash
   docker exec <caddy> caddy validate --config /etc/caddy/Caddyfile
   docker exec <caddy> caddy reload --config /etc/caddy/Caddyfile
   ```

7. Open `https://citeria.sunfeax.com` and go through the check below.

## Check after a deployment

- **Try the demo** works for both roles, and the role switch opens the other account.
- As a client: book a visit, wait for it to be accepted, pay.
- As a specialist: accept a request, wait for the payment, mark the visit as done.
- Sign-up by email works; a new Google user sees the account type dialog.
- An avatar can be uploaded.
- Reloading `/bookings` opens the same page.

## Update

A push to `main` deploys by itself after all checks pass. To update by hand:

```bash
git pull
docker compose -f compose.prod.yaml up -d --build --wait
docker image prune -f
```

Database migrations run when the backend starts. The site is unavailable for about half a minute while it restarts.

## Automatic deployment

The `deploy` job in `.github/workflows/main.yml` connects over SSH and runs the same update. It needs these secrets in **Settings → Secrets and variables → Actions**:

| Secret | Value |
|---|---|
| `DEPLOY_HOST` | Server address |
| `DEPLOY_USER` | User that can run Docker |
| `DEPLOY_PATH` | Folder with the repository on the server, for example `/home/user/projects/citeria` |
| `DEPLOY_SSH_KEY` | Private key used only for deployment; its public part is in `~/.ssh/authorized_keys` on the server |
| `DEPLOY_KNOWN_HOSTS` | Output of `ssh-keyscan <server address>`, compared with the server's real host key |

## Logs and status

```bash
docker compose -f compose.prod.yaml ps
docker compose -f compose.prod.yaml logs -f citeria-backend
```

## Backups

There are none by design. Migrations recreate the catalog, and visitor accounts live for 24 hours. Set up `pg_dump` before keeping any account longer.
