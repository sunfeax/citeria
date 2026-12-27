# Citeria frontend

The Angular application of [Citeria](../../README.md). It talks to the Spring Boot API in `apps/backend`; the contract is in [docs/API.md](../../docs/API.md).

## Commands

| Command | What it does |
|---|---|
| `npm ci` | Install dependencies |
| `npm start` | Development server on `http://localhost:4200`; needs the API on port 8082 |
| `npm run build` | Production build into `dist/` |
| `npm run lint` | ESLint for TypeScript and templates, including accessibility rules |
| `npm run format` | Prettier |

`npm test` runs Vitest, but there are no test files yet, so it fails.

## Structure

| Path | Contents |
|---|---|
| `src/app/core` | Configuration, guards, HTTP interceptors, application-wide services |
| `src/app/features/<feature>` | One folder per feature: `pages`, `components`, `services`, `models` |
| `src/app/shared` | Layout, dialogs, shared components, services and utilities |
| `src/styles.scss`, `src/styles` | Design tokens, Angular Material theme and shared styles |
| `src/environments` | API address and Google client ID |

## Conventions

- Components are standalone, and change detection is zoneless.
- State lives in signals. Server data is loaded through `rxResource` or `httpResource`; RxJS handles events over time.
- Components call services and never use `HttpClient` directly.
- HTTP errors are converted to `AppError` in an interceptor. Failed actions show a toast; pages show their own error state with a retry button.
- Colors, spacing, radii and fonts come only from the tokens. The rules are in [docs/DESIGN.md](../../docs/DESIGN.md).
