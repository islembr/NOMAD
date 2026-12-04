# Sentinel wearable digital twin

Open **Monitoring** at `/monitoring` for the Ctrl+Alt+Lab demonstration. S–01 is a fictional wrist instrument worn by a single explorer. All five measurements, link faults, battery behavior and device reactions are simulated. Thresholds are demonstration settings with no medical validation.

## Run
From the repository root run `npm ci` on a fresh checkout, then `npm run dev`. Open http://localhost:3000/monitoring in two tabs to see both clients follow the same wearable. `npm test` runs the deterministic model and HTTP/SSE tests. Use `npm run typecheck`, `npm run lint` and `npm run build` for the full project checks.

## From sensor to screen

1. One Express process owns one seeded Sentinel instance. Its timer advances the model even when no browsers are connected. Set `SENTINEL_INTERVAL_MS` in the root environment file (default 1000, range 50–60000). Each tick represents one demonstration step. Changing the interval changes playback speed.
2. Ambient temperature and movement approach scenario targets gradually. Pulse follows exertion and excess heat with additional lag. Humidity falls as heat rises. A fixed-seed generator adds small, bounded disturbances. Battery drains during operation. The low-battery scenario accelerates depletion toward a 7% reserve and never raises a lower charge. Ordinary and recovery packets consume 0.03 percentage points per step, or 0.01 at or below 25%. This accelerated model demonstrates low-power behavior during a short presentation. Radio loss freezes the last reported charge. Reset initializes a new session at 90%.
3. The gateway evaluates received packets, counts missing packets and manages incidents. Temperature is in °C, humidity in % RH, pulse in bpm, movement in normalized activity %, and battery in % charge. Sequence increments per delivered packet. Times are Unix milliseconds, displayed in UTC. Optical failure invalidates pulse only.
4. REST bootstraps the dashboard. EventSource then receives a fresh authoritative snapshot and live changes. Traces use packet timestamps, leave gaps for missing readings, and show up to 120 packets. Independently reconnecting clients resynchronize from a current snapshot.
5. During radio loss the wearable delivers **zero packets**. Sequence, packet timestamp and history freeze. Gateway status events continue over the console link. A console transport failure instead shows Reconnecting and marks readings as last known.

## Demo script

Start each independent scenario using **Reset twin** so its effect is easy to see. At the default interval, allow roughly 5–30 seconds for each abnormal state to develop.

| Control | Observe |
| --- | --- |
| Normal expedition | Bounded activity, stable pulse and gradual battery drain. Use after a stressor to return to survey targets. |
| Extreme heat | Rising air temperature, falling humidity and delayed pulse rise. Persistent heat escalates to SOS. |
| Physical exhaustion | Movement rises first, then pulse crosses warning and critical levels. |
| Prolonged immobility | Movement decays below 5%. The stationary-packet counter eventually triggers SOS. |
| Low battery | Falling reserve activates warning and simulated power saving. A critical device fault keeps the explorer SOS separate. |
| Sensor failure | Pulse becomes unavailable. Other channels continue and the optical fault is logged. |
| Communication loss | Compare packet number and timestamp across both tabs. The radio disconnects, then the gateway marks the packet stale and raises a radio incident. |
| Recovery | Radio and pulse sensing resume, movement and air temperature return toward baseline, and charge continues to fall gradually. Environmental and radio incidents resolve after the clearance window. A depleted battery keeps its incident and power-saving state until reset. |
| Reset twin | Clears incidents, resets the seed, sequence and history, and synchronizes connected clients immediately. |

## Risk and reactions

Adjust the exported `limits` object in `apps/api/src/features/iot/risk.ts` and restart the API to change the demonstration profile. Warning/critical thresholds are 36/41 °C, 123/149 bpm, 5/10 stationary packets, 25/12% battery remaining and 3/7 missed packets. Staleness starts at three misses. Sensor failure has warning severity.

Two consecutive evaluations at the same abnormal level open or escalate an incident. Four consecutive normal evaluations close it. An active incident retains its highest severity until resolution. The gateway keeps one open incident per rule, records opening and closing times, and retains up to 60 incidents. Missing pulse prevents assessment of pulse risk. During radio loss only the link rule is evaluated. Pre-existing explorer incidents stay visible.

Explorer critical incidents activate SOS. Other wearable faults activate a warning indicator. A radio incident activates a gateway warning and leaves the last confirmed wearable operating state intact. Low battery engages simulated power saving and the model reduces ordinary battery drain at low charge. Recovery preserves history, while reset starts a new run.

## HTTP interface

| Method and path | Result |
| --- | --- |
| GET /api/simulation/sentinel | Full Twin with latest packet, recent history, incidents, link status and reactions |
| POST /api/simulation/sentinel/threshold | Immediately inject a marked critical heat packet. Returns the full Twin, or HTTP 409 when the radio is unavailable or awaiting its first resumed packet. No body required. |
| POST /api/simulation/sentinel | Accepts JSON with a single scenario value, returns the resulting Twin or HTTP 400 for an unknown command |
| GET /api/telemetry/sentinel | Simulated latest packet with gateway stale flag |
| GET /api/alerts/sentinel | Simulated incident collection, including resolved incidents |
| GET /api/telemetry/sentinel/stream | SSE named events as described below |

Send `{"scenario":"heat"}` to start extreme heat. Accepted values are `normal`, `heat`, `exhaustion`, `immobility`, `battery`, `sensor`, `loss`, `recovery`, and `reset`. Scenario selection takes effect immediately and sensor values evolve on subsequent ticks.

The stream emits `snapshot` on connection, `telemetry` when a new packet is available (also after reset), and `status` when only gateway or scenario state changes. Snapshot and telemetry events carry the complete bounded Twin. Status events omit packet and history. Shared declarations are in `packages/contracts/src/sentinel.d.ts`. The original station telemetry, idle simulation and alert fixtures remain available at their original URLs.

## Operating limits

The model represents one wearable and one active scenario in one API process. Simulation state lives in memory and resets on restart. Scenario commands are shared by all visitors and the last accepted command wins. Production with independent teams, authentication, multiple API replicas, durable storage, actual wearable radios or medical interpretation would require additional work. The bounded full snapshots simplify reconnection at demonstration scale; high-rate deployments would benefit from deltas and downsampling.

## Jury walkthrough

1. Open Monitoring in two tabs and select **Reset twin**. Identify the wrist-worn Sentinel S-01 and the five sensor traces.
2. Press **Simuler un dépassement**. The API issues one new packet at the greater of its current temperature and the configured critical limit plus 1 °C (42 °C from baseline). The packet has a new sequence, timestamp and `forcedHeat: true`. The ongoing scenario continues. Both clients receive the same SSE telemetry event.
3. Inspect the Heat incident beside the wearable. The gateway records the triggering value, configured limit, evaluation evidence, opening time and SOS reaction. This explicit command bypasses the heat persistence window for that packet only. Other rules do not count the repeated values in the injected packet as independent observations. Press again while active to verify the same incident ID. After resolution a later exceedance opens a new incident.
4. Select **Communication loss**. Packet number and measurements freeze. Packet age and missed-count rise, the threshold button becomes unavailable, and a separate gateway incident appears. Select **Recovery** to resume readings and retain incident history. Try **Low battery** followed by **Recovery** to verify charge conservation.

## Challenge compliance matrix

| Jury criterion | Visible demonstration |
| --- | --- |
| Relevance to the national subject (5) | An autonomous wrist wearable monitors an explorer’s environmental exposure, physical activity and device health on an extreme expedition. |
| Simulation credibility (4) | Seeded, correlated and bounded signals evolve gradually. Null pulse, radio silence and conserved battery reserve have distinct behavior. |
| Visualization and readability (4) | Five live, independently labeled traces show units, range and applicable threshold guides. Packet age and missed count distinguish stale measurements from gateway updates. |
| Threshold reactions (4) | Progressive incidents retain persistence filtering. The exact French button demonstrates immediate critical heat, an auditable incident and simulated SOS through the same risk engine. |
| Originality, interaction and finish (3) | Synchronized wrist display, critical-first active incidents, progressive scenario controls and a keyboard-accessible architecture disclosure. |

## Validation of this refinement

17 automated tests passed, including actual HTTP and SSE exchanges on loopback sockets, matching immediate responses across two subscribers, repeated injection, outage rejection, sensor-specific status and charge conservation. Both applications passed type checks, lint and production builds. In the desktop browser, clicking the French button produced 42.0 °C, one active critical Heat incident and SOS. Radio loss disabled the button and showed four missed packets while the console stayed live. Recovery resumed packets and preserved incident history. This browser check covered the main demonstration sequence.
