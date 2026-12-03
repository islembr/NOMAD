"use client";
import { useEffect, useState } from "react";
import type { Telemetry } from "@nomad/contracts";
import { subscribeTelemetry } from "../lib/api";
export function StationReadings() {
  const [sample, setSample] = useState<Telemetry>();
  const [status, setStatus] = useState("Connecting");
  useEffect(
    () =>
      subscribeTelemetry(
        (envelope) => {
          setSample(envelope.data);
          setStatus("Simulated");
        },
        () => setStatus("Reconnecting"),
      ),
    [],
  );
  return (
    <section>
      <div className="section-head">
        <h2>Station telemetry</h2>
        <span role="status" className="tag">
          {status}
        </span>
      </div>
      <div className="readings">
        {[
          ["Air temperature", sample?.temperatureC, "°C"],
          ["Wind speed", sample?.windKph, "km/h"],
          ["Elevation", sample?.elevationM, "m"],
        ].map(([label, value, unit]) => (
          <article key={label}>
            <div className="metric-label">{label}</div>
            <div className="value">
              {value ?? "—"} <small>{unit}</small>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
