# NOMAD
Scientific expedition assistance platform for Nuit de l’Info 2026. This starter gives five challenge owners one application shell, one Express API, and shared TypeScript contracts.

## Local development
Use Node.js 22.13+ on the 22.x line, or Node.js 24 LTS, and npm. Run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open http://localhost:3000 in a browser. Express serves http://localhost:4000/api/health. Both processes reload source changes. Ctrl+C stops the pair. The default configuration starts without credentials or an environment file.

Copy `.env.example` to `.env` at the repository root for overrides. Use `Copy-Item .env.example .env` in PowerShell. Restart both processes after editing. `API_PORT` controls the Express listener. `API_ORIGIN` must point to that listener from Next.js. `CORS_ORIGINS` is a comma-separated list of permitted browser origins, including scheme and port.

## Repository map
```text
apps/
  web/                 Next.js App Router, React, TypeScript and Tailwind
    src/app/           Cockpit, expedition, monitoring, checklist, documents, casse-site
    src/components/    Navigation, shared page layout and station readings
    src/features/      Owner-specific UI and hooks
    src/lib/api.ts     Typed same-origin REST and EventSource clients
    public/            Local survey illustration
  api/                 Standalone Express service
    src/server.ts      CORS, health, terminal placeholder and route mounting
    src/routes/        REST fixtures and the telemetry stream
    src/features/      Owner-specific server logic
packages/contracts/    Shared declarations imported with import type
docs/API.md            Wire formats, fixtures, and stream lifecycle
```

## Working as a team
Each developer has a matching folder under both apps’ `src/features/`. Keep feature logic there. Connect UI through a thin page and mount Express handlers explicitly. Agree on contract changes first, then update the shared types, API documentation, and affected clients together.

| Challenge | Folder | First integration point |
| --- | --- | --- |
| IoT | `iot` | Monitoring page and telemetry REST/SSE |
| DocAgent | `docagent` | Documents page and DocAgent resource |
| Terminal | `terminal` | Plain-text response at the public root |
| Casse-site | `casse-site` | Dedicated Casse-site page |
| Pingu | `pingu` | Coordinate a cockpit or expedition entry point with the team |

The cockpit illustration and station measurements are simulated. Empty collections and idle status are placeholders. Use a feature branch per challenge and share changes through pull requests to the team's single GitHub repository. The local repository can be associated with the team's chosen remote when available.

## Checks and production
```sh
npm run typecheck
npm run lint
npm run build
npm start
```

Each check runs in both apps. For one app, use `npm run typecheck --prefix apps/api` (or `apps/web`). Install dependencies at the root and keep the root lockfile with dependency changes.

Expose the Next.js listener through a TLS reverse proxy. Express can remain on the private network. Next.js rewrites `/api/*` to Express and rewrites the exact public root to `/api/terminal` for curl user agents. Other root requests render the cockpit. The other page routes and static assets keep their normal representations. Set `API_ORIGIN` **before the frontend build** because production rewrites are recorded in the build. Set the API runtime variables on the Express host.

Forward the original User-Agent and bypass shared caches for the root. Disable proxy buffering and caching on the SSE route and allow long-lived responses. A production ingress may forward `/api/*` straight to Express while forwarding other paths to Next.js. Verify the same public origin with the commands below (use `curl.exe` in Windows PowerShell).

```sh
curl -i http://localhost:3000/
curl -i -A Mozilla/5.0 http://localhost:3000/
curl http://localhost:3000/api/health
curl -N http://localhost:3000/api/telemetry/stream
```

The first two requests return plain text and HTML respectively. Stop the event stream with Ctrl+C.

## Sentinel wearable
The Monitoring page hosts the Ctrl+Alt+Lab digital twin. See [the Sentinel guide](docs/Sentinel.md) for scenario controls and the test command.

## Terminal companion
`curl -sL http://localhost:3000/` opens the NOMAD terminal homepage; `/cockpit`, `/sante`, `/alertes`, and `/mission` show shared state. See [Terminal.md](docs/Terminal.md) for the threshold command and routing details.

## Expedition management
The Cockpit, Expedition and Checklist pages share one in-memory mission service with the terminal. See [Expedition.md](docs/Expedition.md) for the Seul dans le Namib context, demonstration readiness rules and API commands.
