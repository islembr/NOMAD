"use client";
import type { Packet, Scenario } from "@nomad/contracts";
import { useSentinel } from "./use-sentinel";
import { sensorStatus } from "./sensor-status";
import css from "./sentinel.module.css";
const scenarios: [Scenario, string][] = [
  ["normal", "Normal expedition"],
  ["heat", "Extreme heat"],
  ["exhaustion", "Physical exhaustion"],
  ["immobility", "Prolonged immobility"],
  ["battery", "Low battery"],
  ["sensor", "Sensor failure"],
  ["loss", "Communication loss"],
  ["recovery", "Recovery"],
];
const metrics = [
  ["heart", "Heart rate", "bpm", 45, 185],
  ["temperature", "Ambient temperature", "°C", 15, 48],
  ["humidity", "Relative humidity", "%", 0, 100],
  ["movement", "Movement", "%", 0, 100],
  ["battery", "Battery reserve", "%", 0, 100],
] as const;
function trace(
  history: Packet[],
  key: (typeof metrics)[number][0],
  min: number,
  max: number,
  interval: number,
) {
  const end = history.at(-1)?.time ?? 0,
    span = interval * 119;
  let previous: number | undefined;
  let path = "";
  for (const packet of history) {
    const v = packet[key];
    if (v === null) {
      previous = undefined;
      continue;
    }
    if (packet.time < end - span) continue;
    const x = 200 * (1 - (end - packet.time) / span),
      y = 33 - (30 * (v - min)) / (max - min);
    path +=
      (previous === undefined || packet.time - previous > interval * 1.8
        ? "M"
        : "L") +
      x.toFixed(1) +
      " " +
      y.toFixed(1) +
      " ";
    previous = packet.time;
  }
  return path;
}
const clock = (n: number) => new Date(n).toISOString().slice(11, 19);
export function Dashboard() {
  const { twin, link, error, busy, control, retry } = useSentinel();
  const p = twin?.packet,
    risk = twin?.severity ?? "—";
  const active = (
    twin?.incidents.filter((i) => i.resolved === null) ?? []
  ).sort(
    (a, b) =>
      Number(b.severity === "CRITICAL") - Number(a.severity === "CRITICAL"),
  );
  const confirmedOnly =
    !!twin && (!twin.radio || twin.missed > 0 || link !== "Live");
  const markers: Record<string, number[] | undefined> = {
    temperature: twin?.limits.heat,
    heart: twin?.limits.pulse,
    battery: twin?.limits.battery,
    movement: [5],
  };
  return (
    <div className={css.shell} data-risk={risk}>
      <div className={css.top}>
        <div>
          <span className={css.kicker}>Explorer wearable · Digital twin</span>
          <h1>Sentinel S-01</h1>
        </div>
        <span className={css.badge}>Simulated data</span>
      </div>
      <p className={css.intro}>
        A fictional autonomous wearable worn on an explorer’s wrist during
        extreme expeditions. Its digital twin simulates heart rate, ambient
        temperature, humidity, movement and battery reserve to track exposure,
        activity and device health. This prototype runs without physical
        hardware.
      </p>
      {error && (
        <p role="alert" className={css.error}>
          {error}{" "}
          {link === "Offline" && <button onClick={retry}>Reconnect</button>}
        </p>
      )}
      <section className={css.hero} aria-label="Wearable status">
        <div className={css.instrument}>
          <div className={css.watch}>
            <span>{confirmedOnly ? "LAST CONFIRMED" : "SENTINEL"}</span>
            <strong>{p?.heart ?? "—"}</strong>
            <small>BPM</small>
            <b>{twin?.operating ?? "Connecting"}</b>
          </div>
        </div>
        <div className={css.info}>
          <span className={css.kicker}>Wearable S–01</span>
          <h2>
            {confirmedOnly ? "Last confirmed · " : ""}
            {twin?.operating ?? "Connecting to wearable…"}
          </h2>
          <p className={css.risk} role="status">
            Gateway risk · {risk} · Console {link} · Radio{" "}
            {twin ? (twin.radio ? "connected" : "lost") : "pending"}
          </p>
          <dl>
            {Object.entries({
              "Console link": link,
              "Device radio": twin
                ? twin.radio
                  ? "Connected"
                  : "Signal lost"
                : "—",
              "Pulse sensor": p?.sensor ?? "—",
              "Power mode": twin
                ? twin.powerSave
                  ? "Power saving"
                  : "Standard"
                : "—",
              "Last packet": p
                ? clock(p.time) + " UTC · #" + p.seq
                : "Awaiting sample",
              "Packet age": twin
                ? Math.max(0, (twin.updated - twin.packet.time) / 1000).toFixed(
                    1,
                  ) +
                  " s at gateway · " +
                  twin.missed +
                  " missed"
                : "—",
              Freshness: twin
                ? link !== "Live"
                  ? "Unverified"
                  : twin.stale
                    ? "Stale data"
                    : twin.radio
                      ? "Current"
                      : "Awaiting packet"
                : "—",
            }).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <section
        className={css.panel}
        aria-label="Threshold demonstration and active incidents"
      >
        <div className={css.demo}>
          <div>
            <h2>Threshold demonstration</h2>
            <p>
              {confirmedOnly
                ? "Restore both links and wait for a fresh packet."
                : "Force one critical heat reading and observe the SOS reaction."}
            </p>
          </div>
          <button
            className={css.force}
            disabled={busy || !twin || confirmedOnly}
            onClick={() => control("threshold")}
          >
            Simulate Threshold Violation`r`n          </button>
        </div>
        <h3 className={css.activeTitle} aria-live="polite">
          Active incidents · {active.length}
        </h3>
        {active.length > 0 ? (
          <ul>
            {active.map((a) => (
              <li key={a.id}>
                <b>
                  {a.severity} · {a.rule} · {a.domain}
                </b>
                <span>{a.evidence}</span>
                <small>
                  Opened {clock(a.opened)} UTC · Active · {a.reaction}
                </small>
              </li>
            ))}
          </ul>
        ) : (
          <p>{twin ? "No active incidents." : "Awaiting gateway state."}</p>
        )}
      </section>
      <div className={css.heading}>
        <h2>Sensor traces</h2>
        <small>
          {twin
            ? Math.round((119 * twin.intervalMs) / 1000) + " s window"
            : "Waiting for stream"}
        </small>
      </div>
      <div className={css.metrics}>
        {metrics.map(([key, label, unit, min, max]) => (
          <article key={key} data-status={sensorStatus(key, twin, link)}>
            <h3>{label}</h3>
            <strong>
              {p?.[key]?.toFixed(key === "heart" ? 0 : 1) ?? "—"}{" "}
              <small>{unit}</small>
            </strong>
            <svg
              viewBox="0 0 202 36"
              preserveAspectRatio="none"
              role="img"
              aria-label={
                label + " history, " + min + " to " + max + " " + unit
              }
            >
              {(markers[key] ?? []).map((limit) => (
                <line
                  key={limit}
                  x1="0"
                  x2="202"
                  y1={33 - (30 * (limit - min)) / (max - min)}
                  y2={33 - (30 * (limit - min)) / (max - min)}
                  stroke="#9c9f89"
                  strokeDasharray="3 4"
                >
                  <title>
                    {label} threshold {limit} {unit}
                  </title>
                </line>
              ))}
              <path d="M0 34H202" stroke="#46514e" />
              <path
                d={trace(
                  twin?.history ?? [],
                  key,
                  min,
                  max,
                  twin?.intervalMs ?? 1000,
                )}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              />
            </svg>
            <small>
              {sensorStatus(key, twin, link)} · {min}–{max} {unit}
              {markers[key]?.length ? (
                <span className={css.marker}>
                  Thresholds: {markers[key]?.join(" / ")} {unit}
                </span>
              ) : null}
            </small>
          </article>
        ))}
      </div>
      <section className={css.panel}>
        <div className={css.heading}>
          <h2>Scenario controls</h2>
          <button
            className={css.reset}
            disabled={busy || link !== "Live"}
            onClick={() => control("reset")}
          >
            Reset twin
          </button>
        </div>
        <div className={css.controls}>
          {scenarios.map(([id, label]) => (
            <button
              key={id}
              aria-pressed={twin?.scenario === id}
              disabled={busy || link !== "Live"}
              onClick={() => control(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </section>
      <section className={css.panel}>
        <div className={css.heading}>
          <h2>Incident history</h2>
          <small>{active.length} active</small>
        </div>
        {twin?.incidents.length ? (
          <ul>
            {twin.incidents.map((a) => (
              <li key={a.id}>
                <b>
                  {a.rule} · {a.severity}
                </b>
                <span>
                  {a.domain} · {a.message}
                </span>
                <small>
                  Opened {clock(a.opened)} UTC ·{" "}
                  {a.resolved === null
                    ? "Active"
                    : "Resolved " + clock(a.resolved) + " UTC"}
                </small>
              </li>
            ))}
          </ul>
        ) : (
          <p>
            {twin ? "No incidents recorded." : "Waiting for simulation state…"}
          </p>
        )}
      </section>
      <details className={css.panel}>
        <summary>How Sentinel works</summary>
        <p>
          Virtual sensors feed a stateful simulation, then the gateway evaluates
          risk. REST provides an initial snapshot and SSE streams changes to
          every dashboard.
        </p>
        <p>
          One shared backend retains 120 packets at{" "}
          {twin ? twin.intervalMs + " ms per tick" : "a default 1 s interval"}.
          Progressive risks require {twin?.limits.persist ?? 2} qualifying
          evaluations and clear after {twin?.limits.clear ?? 4} normal ones.
          Critical explorer incidents activate SOS. Low reserve enables power
          saving.
        </p>
        <p>
          The wireless link is simulated. After {twin?.limits.lost[0] ?? 3}{" "}
          missed packets the gateway marks the last reading stale. REST and SSE
          are real HTTP connections.
        </p>
      </details>
      <p className={css.note}>
        Demonstration thresholds are fictional and have no medical validation.
      </p>
    </div>
  );
}
