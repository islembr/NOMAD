"use client";
import Link from "next/link";
import { useExpedition } from "./use-expedition";
import css from "./workspace.module.css";
const percent = (n: number) => `${n.toFixed(0)}%`;
function Status({ error }: { error: string }) { return error ? <p className={css.error} role="alert">{error}</p> : null; }
export function CockpitPanel() {
  const { data, error } = useExpedition();
  if (!data) return <p role="status">{error || "Loading shared mission state…"}</p>;
  const { mission: m, conditions: c, readiness: r } = data;
  return <div className={css.stack}>
    <Status error={error}/><section className={css.hero}><span className={css.kicker}>National mission · simulated operations</span><h2>{m.name}</h2><p>{m.explorer} · {m.sector} · day {m.currentDay} of {m.durationDays}</p><p>Four-day field excursion: {m.status} · Base camp: {m.baseCamp}</p><Link href="/expedition">Open mission control →</Link></section>
    <section className={css.grid} aria-label="Mission decisions">
      <article className={css.card}><h2>Departure · {r.decision}</h2><small>Demonstration logic, not safety guidance</small>{r.reasons.length ? <ul>{r.reasons.map(x => <li key={x}>{x}</li>)}</ul> : <p>All configured demo checks passed.</p>}</article>
      <article className={css.card}><h2>Field reserves</h2><p>Water {percent(c.water)} · Food {percent(c.food)}</p><p>Equipment energy {percent(c.equipmentEnergy)}</p><p>Wind {c.windKph} km/h · Visibility {c.visibilityKm} km</p><small>{c.outlook}</small></article>
      <article className={css.card}><h2>Sentinel & HQ</h2><p>Link: {data.hq.link} · Active risks: {data.hq.activeRisks}</p><p>{data.hq.vigilance}</p><small>Wearable battery and health are owned by Sentinel.</small><Link href="/monitoring">Open wearable →</Link></article>
      <article className={css.card}><h2>Preparation</h2><p>Equipment {data.progress}% · Tasks {data.taskProgress}%</p><Link href="/checklist">Review equipment and tasks →</Link></article>
    </section>
  </div>;
}
export function ChecklistPanel() {
  const { data, error, busy, mutate } = useExpedition();
  if (!data) return <p role="status">{error || "Loading equipment…"}</p>;
  return <div className={css.stack}><Status error={error}/><section className={css.card}><h2>Equipment · {data.progress}% prepared</h2><p>Manual verification records a human check, not a sensor reading.</p><p>Departure: {data.readiness.decision}</p><ul>{data.readiness.reasons.map(r => <li key={r}>{r}</li>)}</ul></section>
    <div className={css.grid}>{data.equipment.map(item => <article className={css.card} key={item.id}><h3>{item.label}</h3><p>{item.category} · {item.required ? "Required" : "Optional"}</p><label><input type="checkbox" checked={item.present} disabled={busy} onChange={e => void mutate(`equipment/${item.id}`, "PATCH", { present: e.target.checked })}/> Present</label><label><input type="checkbox" checked={item.operational} disabled={busy} onChange={e => void mutate(`equipment/${item.id}`, "PATCH", { operational: e.target.checked })}/> Operational</label><label><input type="checkbox" checked={item.verified} disabled={busy || !item.present || !item.operational} onChange={e => void mutate(`equipment/${item.id}`, "PATCH", { verified: e.target.checked })}/> Manually verified</label>{item.charge !== null && <label>Charge {item.charge}% <input type="range" min="0" max="100" value={item.charge} disabled={busy} onChange={e => void mutate(`equipment/${item.id}`, "PATCH", { charge: Number(e.target.value) })}/></label>}<small>{item.verifiedAt ? `Verified ${item.verifiedAt}` : "Not verified"}</small></article>)}</div>
    <section className={css.card}><h2>Scientific & maintenance tasks · {data.taskProgress}%</h2><p>Deterministic demonstration schedule by mission day.</p><div className={css.taskGrid}>{data.tasks.map(task => <div key={task.id}><strong>{task.label}</strong><span>Day {task.dueDay} · {task.status}</span><button disabled={busy || !!task.completedAt} onClick={() => void mutate(`tasks/${task.id}/complete`, "POST")}>{task.completedAt ? "Completed" : "Mark complete"}</button></div>)}</div></section>
  </div>;
}
export function ExpeditionIntro() {
  const { data, error } = useExpedition();
  if (!data) return <p role="status">{error || "Loading expedition…"}</p>;
  const m = data.mission;
  return <section className={css.hero}><span className={css.kicker}>{m.id} · simulated operations</span><h2>{m.name}</h2><p>{m.purpose}</p><p>{m.explorer} · {m.sector} · 121-day mission, with a planned four-day excursion.</p></section>;
}
export function ExpeditionPanel() {
  const { data, error, busy, mutate } = useExpedition();
  if (!data) return <p role="status">{error || "Loading expedition…"}</p>;
  const m = data.mission;
  return <div className={css.stack}><Status error={error}/><section className={css.card}><h2>Excursion control</h2><p>Mission day {m.currentDay} · excursion {m.status} · base camp {m.baseCamp}</p></section>
    <section className={css.card}><h2>Field resources · simulated</h2><p>Water {data.conditions.water}% · Food {data.conditions.food}% · Expedition energy {data.conditions.equipmentEnergy}%</p><p>Wind {data.conditions.windKph} km/h · Visibility {data.conditions.visibilityKm} km · {data.conditions.outlook}</p><div className={css.taskGrid}>{(["water", "food", "equipmentEnergy", "windKph", "visibilityKm"] as const).map(key => <label key={key}>{key} <input aria-label={key} type="number" min="0" max="100" defaultValue={data.conditions[key]} key={`${key}-${data.conditions[key]}`} disabled={busy} onBlur={e => { const value = Number(e.target.value); if (value !== data.conditions[key]) void mutate("conditions", "PATCH", { [key]: value }); }}/></label>)}</div><button disabled={busy || m.currentDay >= 121} onClick={() => void mutate("day", "PATCH", { day: m.currentDay + 1 })}>Advance simulated mission day</button></section>
    <section className={css.card}><h2>Departure decision · {data.readiness.decision}</h2><small>Fictional demonstration thresholds; not real safety advice.</small><ul>{data.readiness.reasons.map(r => <li key={r}>{r}</li>)}</ul><div className={css.actions}>{(["prepare", "depart", "return", "complete"] as const).map(action => <button key={action} disabled={busy || (action === "prepare" ? m.status !== "planning" || data.readiness.decision !== "GO" : action === "depart" ? m.status !== "ready" || data.readiness.decision !== "GO" : action === "return" ? m.status !== "active" : m.status !== "returned")} onClick={() => void mutate(`mission/${action}`, "POST")}>{action}</button>)}</div></section>
    <section className={css.card}><h2>Four-day route · fictional position</h2><p>{data.conditions.position}</p><ol>{m.route.map(x => <li key={x}>{x}</li>)}</ol></section>
    <section className={css.grid}><article className={css.card}><h2>QrX16</h2><p>Robotic mule · demonstration status: at base camp.</p></article><article className={css.card}><h2>CH2019</h2><p>Camp surveillance robot · demonstration status: monitoring, no independent incident feed.</p></article></section>
    <section className={css.card}><h2>HQ summary</h2><p>Link: {data.hq.link}; active Sentinel risks: {data.hq.activeRisks}.</p><p>{data.hq.vigilance}</p></section>
    <section className={css.card}><h2>Mission history</h2>{m.events.length ? <ul>{m.events.slice().reverse().map((e, i) => <li key={i}>{e.at} · {e.message}</li>)}</ul> : <p>No actions recorded yet.</p>}</section>
  </div>;
}
