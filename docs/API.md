# NOMAD API

The additive DocAgent Express routes are documented in [DocAgent.md](DocAgent.md). They proxy to an internal FastAPI service; `GET /api/docagent/report-context` uses live Sentinel data and returns `expedition: null` until the committed Phase 3B mission service is integrated.
Express owns all endpoints. Use `http://localhost:4000` directly or the frontend origin through its `/api` rewrite. All listed endpoints use GET and return HTTP 200 on success. Unknown paths on the API return HTTP 404 with `{"error":"Resource not found"}`.

## Endpoints
| Path | Response | Meaning |
| --- | --- | --- |
| /api/health | `{"status":"ok","service":"nomad-api"}` | Process health |
| /api/mission | Demo<Mission> | Simulated expedition with empty roster |
| /api/telemetry | Demo<Telemetry> | One simulated station reading |
| /api/telemetry/stream | text/event-stream | Named telemetry events |
| /api/simulation | Demo<{status: "idle"}> | Simulation placeholder |
| /api/alerts | Demo<Alert[]> | Empty alert list |
| /api/checklist | Demo<ChecklistItem[]> | Empty task list |
| /api/docagent | Demo<Document[]> | Empty document list |
| /api/terminal | text/plain | Terminal challenge placeholder |

REST resources use JSON with a `mode` discriminator and a `data` field. Mission and telemetry use `simulated`. The other demo endpoints use `placeholder`. An empty collection is represented by `[]`.

## Shared types
The source of truth is `packages/contracts/src/index.d.ts`. All fields are required. IDs are strings.
| Contract | Fields |
| --- | --- |
| Mission | id, name and sector (strings), explorers (Explorer[]) |
| Explorer | id, name and role (strings) |
| Telemetry | id (station ID), recordedAt (UTC ISO 8601), temperatureC, windKph and elevationM (numbers) |
| Alert | id, message (string), severity (info, warning or critical) |
| ChecklistItem | id, label (string), complete (boolean) |
| Document | id, title and summary (strings) |

## Event stream
Subscribe with `subscribeTelemetry` from the frontend API client. The server emits immediately after connection, then every five seconds. Each event has a fresh timestamp and fixed simulated measurements. EventSource reconnects after a connection loss. Each connection starts with the latest sample. The client cleanup closes the stream and the server clears the connection timer.

```text
event: telemetry
data: {"mode":"simulated","data":{"id":"station-01","recordedAt":"2026-12-03T20:00:00.000Z","temperatureC":28.4,"windKph":12,"elevationM":842}}

```

The blank line terminates each event. The browser uses relative API paths so proxy routing, CORS configuration and deployment hostnames stay outside feature code.

## Sentinel wearable
The wearable uses scoped simulation, telemetry and alert routes. See [Sentinel HTTP and event contracts](Sentinel.md#http-interface).

The bodyless `POST /api/simulation/sentinel/threshold` command returns the resulting Twin and immediately emits a telemetry event on the existing Sentinel stream. With a lost radio or missed packets awaiting recovery, it returns 409 and leaves telemetry unchanged. Additive Sentinel fields include packet `forcedHeat` (optional), snapshot `missed` and `limits`, and incident `evidence` and `reaction`. Scenario names and legacy resource envelopes are unchanged.

For terminal clients, the same threshold POST returns `text/plain; charset=utf-8` with risk and incident status. JSON clients retain the Twin response. See [terminal commands](Terminal.md).

## Expedition management
`GET /api/expedition` and `/api/expedition/stream` expose a backend-authoritative mission snapshot and SSE updates. Equipment, task, excursion, resource and simulated day operations are documented in [Expedition.md](Expedition.md). Legacy `/api/mission` and `/api/checklist` now read the shared service. Sentinel remains authoritative for wearable telemetry and incidents.

`GET /api/expedition/report-snapshot` returns a versioned, read-only aggregation suitable for future DocAgent report generation. It includes manual verification history and current Sentinel telemetry and incident summaries without a second state store.
