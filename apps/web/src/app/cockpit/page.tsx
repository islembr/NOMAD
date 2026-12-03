import Link from "next/link";
import { StationReadings } from "../../components/telemetry";
export default function Cockpit() {
  return (
    <>
      <header>
        <span>Field operations</span>
        <b>/</b> Cockpit
      </header>
      <div className="content">
        <h1>Mission cockpit</h1>
        <p className="intro">Expedition overview and station readings.</p>
        <section className="survey" aria-label="Simulated survey map">
          <div className="survey-copy">
            <span className="code">EXP-026 · SIMULATED</span>
            <h2>Tassili survey</h2>
            <p>Tassili n’Ajjer plateau</p>
            <Link href="/expedition">View expedition</Link>
          </div>
        </section>
        <StationReadings />
        <section>
          <div className="section-head">
            <h2>Field workspace</h2>
          </div>
          <div className="shortcuts">
            <Link href="/checklist">
              <strong>Mission checklist</strong>
              <span>Review field preparations</span>
            </Link>
            <Link href="/documents">
              <strong>Document library</strong>
              <span>Browse expedition records</span>
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
