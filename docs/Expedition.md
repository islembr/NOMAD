# Seul dans le Namib — shared expedition demonstration

## National subject coverage

| Subject element | NOMAD implementation |
| --- | --- |
| Extreme-environment explorer assistance | Shared Cockpit decision summary and HQ status |
| Stéphane Lévin, Namib, 121 days | Mission identity and overall duration |
| Four-day excursion | Separate guarded excursion lifecycle and route |
| Scientific, medical and technological work | Scheduled field tasks and Sentinel wearable overview |
| Preparation and recurring maintenance | Equipment verification and day-based tasks |
| Environmental monitoring | Simulated wind, visibility and reserves; Sentinel owns heat and humidity |
| Remote assistance | Latest packet, connectivity, active risk and incident views |
| QrX16 and CH2019 | Labeled status cards; autonomous robot events are deferred |

The mission name, location, duration, excursion length and robot roles follow the supplied national-subject brief. Day 1, route, position, resources, forecast, charging levels and departure thresholds are **fictional demonstration values**. No medical or expedition safety claim is made.

## Shared ownership

Express holds one in-memory `ExpeditionService` and the existing Sentinel instance. The mission service owns identity, excursion lifecycle, equipment, task completion, water, food, expedition equipment energy, wind and visibility. Sentinel alone owns wearable battery, heart rate, ambient temperature, humidity, movement, radio, sensor health and wearable incidents. The mission readiness evaluator reads a Sentinel snapshot; it never copies health measurements into another simulation.

The state is shared by web and terminal clients connected to one backend process. It resets on process restart. Concurrent public visitors share demonstration actions. The web subscribes to `/api/expedition/stream`; mission changes and Sentinel events refresh the same snapshot.

Next.js resolves `API_ORIGIN` into production rewrite destinations during `npm run build`. Set it to the intended Express origin before building, then run the matching backend at that origin. The local default is `http://127.0.0.1:4000`.

## Equipment and readiness

The adapted teammate checklist includes required versus optional items, presence, operational condition, manual verification, verification time and charge where applicable. Loss of presence or condition clears manual verification. A required item with charge below 25% is not ready. The satellite phone is required communication equipment. Optional camera state does not block departure.

The demonstration GO decision requires all required equipment ready, water at least 50%, food at least 40%, expedition energy at least 25%, wind at most 45 km/h, visibility at least 2 km, a connected fresh Sentinel radio, healthy pulse sensor, wearable battery at least 25% and no active critical Sentinel risk. The exact reasons accompany NO-GO. `prepare` and `depart` are blocked on NO-GO. Only `planning → ready → active → returned → completed` is allowed.

Tasks are classified as scientific, maintenance, medical or operations and due on deterministic simulated mission days. Completion is recorded once with a timestamp; an unfinished task becomes overdue after its due day. Advancing the demonstration day does not advance real time. Vigilance is a movement-based prompt, not a consciousness or medical assessment.

## API and terminal

`GET /api/expedition` returns the full snapshot. `GET /api/expedition/stream` is SSE. `PATCH /api/expedition/equipment/:id` accepts validated `present`, `operational`, `verified` and `charge` fields. `POST /api/expedition/tasks/:id/complete` records a task. `POST /api/expedition/mission/:action` accepts `prepare`, `depart`, `return`, `complete`. `PATCH /api/expedition/conditions` accepts bounded simulated resources and weather; `PATCH /api/expedition/day` advances the demonstration day. Legacy `/api/mission` and `/api/checklist` expose the shared mission and equipment resources.

For future report generation, `GET /api/expedition/report-snapshot` returns a versioned structured snapshot: mission identity and progress, equipment and manual verification history, task completion, resources, readiness reasons, mission events, and a live Sentinel packet and incident summary. `generatedAt` identifies when the snapshot was assembled. It is read-only and derives Sentinel fields from the authoritative device instance; no report service maintains independent health data. This endpoint does not generate a document.

```sh
curl -sL https://YOUR-SITE/mission
curl -sL https://YOUR-SITE/checklist
curl -sL https://YOUR-SITE/carte
curl -sL -X PATCH https://YOUR-SITE/api/expedition/equipment/satellite -H 'Content-Type: application/json' -d '{"present":true,"operational":true,"verified":true}'
curl -sL -X POST https://YOUR-SITE/api/terminal/tasks/solar/complete
curl -sL -X POST https://YOUR-SITE/api/terminal/mission/prepare
```

All mutations use backend validation. Equipment PATCH returns JSON so web and curl can use the same route. Terminal mission and task commands return plain text. The terminal output remains capped at 80 visible columns.

## Attribution and limitations

The equipment categories, optionality, readiness and guarded mission progression adapt the teammate's NOMAD OS checklist and mission services preserved in the untracked `nomad-main.zip` and `work/nomad-main/NOMAD-OS/`. The original seed's 48-hour duration and static health/environment JSON are intentionally not carried over because they conflict with the national subject and Sentinel ownership. Robot statuses, weather and route are static fictional demonstrations. There is no persistence beyond the server process, authentication or external forecast service.

DocAgent remains a separate future integration. The Documents page and DocAgent feature folders are unchanged. The supplied `DocAgent.zip` must not be imported or committed as a whole: it contains local credentials, dependencies and generated documents. Any future report generator should consume the read-only snapshot endpoint instead of copying mission state.
