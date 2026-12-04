# NOMAD

NOMAD is a scientific expedition assistance demonstration for Nuit de l'Info 2026. Its national subject is **Seul dans le Namib**: one explorer, Stéphane Lévin, undertaking a planned 121-day scientific mission in Namibia, with a separate four-day field excursion. All operational readings and routes in this repository are simulated demonstration data. NOMAD is not a medical or safety decision system.

## Architecture

```text
Browser or curl → Next.js :3000 → Express :4000 → FastAPI :8000 → Gemini (optional)
                                      │
                                      └→ Sentinel simulated device
```

Express owns mission and Sentinel state and the terminal interface. FastAPI handles document extraction, specialized AI agents and PDF/DOCX/TXT export. The browser uses same-origin `/api/*` requests; FastAPI has no public browser address. The final Phase 3B mission service is being developed in another branch; this branch's DocAgent report adapter uses live Sentinel data and explicitly marks missing mission fields until committed Phase 3B is integrated.

## Setup

Install Node.js 22.13+ and Python 3.11+ (a compatible `DOCAGENT_PYTHON` may be supplied). From the repository root:

```powershell
npm ci
python -m venv services/docagent/.venv
services/docagent/.venv/Scripts/python.exe -m pip install -r services/docagent/requirements.txt
Copy-Item .env.example .env
npm run dev
```

On Linux/macOS, use `services/docagent/.venv/bin/python` instead of `Scripts/python.exe`. `npm run dev` starts Next.js, Express and FastAPI. The website is at `http://localhost:3000`; health checks are `/api/health` and `/api/docagent/health`. Manual document editing, extraction and export work without `GEMINI_API_KEY`. To enable AI, put a **newly rotated** Gemini key in the ignored root `.env` file; never reuse the credential from the teammate archive. `GEMINI_MODEL` selects the provider model. Restart services after changing `.env`.

## Functionality and provenance

| Area | Current branch |
| --- | --- |
| Sentinel | Simulated wearable, live telemetry, autonomous risks, incidents and SOS |
| Pingu | Native expedition-page game with three stages |
| Terminal | Live plain-text screens and commands for curl on the same public URL |
| DocAgent | Document extraction, manual editing, specialized agents, chat, correction approval and exports; AI needs configured Gemini |
| Expedition management | Phase 3B branch pending committed integration |
| Casse-site | Not delivered; excluded from challenge claims |

The DocAgent Python agents, extraction/export services and original workspace design were adapted from the teammate's `DocAgent.zip`. The archive was not imported into Git. Existing Sentinel, Pingu and terminal attribution remains in [their guides](docs/Sentinel.md), [Pingu.md](docs/Pingu.md) and [Terminal.md](docs/Terminal.md). No teammate identity is asserted here.

## Checks and release

```powershell
npm test
npm run typecheck
npm run lint
npm run build
Push-Location services/docagent
./.venv/Scripts/python.exe -m unittest discover -s tests -v
Pop-Location
npm start
```

Set `API_ORIGIN` before building Next.js because Next.js records the API rewrite destination in the production build. `DOCAGENT_ORIGIN` is the internal FastAPI origin used by Express. A production reverse proxy should expose only Next.js through HTTPS and preserve `User-Agent`, `Accept`, query strings and SSE streaming. `curl -i <public-url>/` should be UTF-8 plain text while a browser receives the website from that same URL. See [DocAgent.md](docs/DocAgent.md) and [competition demo](docs/CompetitionDemo.md) for detailed operations and checks.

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
The application has no mandatory authentication for this public competition demonstration. State is shared and in memory. A public deployment must be verified at its actual external URL; a successful local build alone does not establish deployment.
