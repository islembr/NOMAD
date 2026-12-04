"use client";
import { useEffect, useState } from "react";
import type { Scenario, Twin } from "@nomad/contracts";
const endpoint = "/api/simulation/sentinel";
export function useSentinel() {
  const [twin, setTwin] = useState<Twin>();
  const [link, setLink] = useState("Connecting");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    let stream: EventSource | undefined;
    async function open() {
      try {
        const res = await fetch(endpoint, {
          cache: "no-store",
          signal: abort.signal,
        });
        if (!res.ok) throw Error();
        const initial: Twin = await res.json();
        if (abort.signal.aborted) return;
        setTwin(initial);
        setError("");
        stream = new EventSource("/api/telemetry/sentinel/stream");
        const receive = (event: MessageEvent) => {
          setTwin(JSON.parse(event.data));
          setLink("Live");
        };
        stream.addEventListener("snapshot", receive);
        stream.addEventListener("telemetry", receive);
        stream.addEventListener("status", (event) => {
          const patch = JSON.parse(event.data);
          setTwin((current) => (current ? { ...current, ...patch } : current));
          setLink("Live");
        });
        stream.onerror = () => setLink("Reconnecting");
      } catch {
        if (!abort.signal.aborted) {
          setError("Cannot reach the simulation server.");
          setLink("Offline");
        }
      }
    }
    void open();
    return () => {
      abort.abort();
      stream?.close();
    };
  }, [attempt]);
  async function control(scenario: Scenario | "reset" | "threshold") {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(
        scenario === "threshold" ? endpoint + "/threshold" : endpoint,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body:
            scenario === "threshold" ? undefined : JSON.stringify({ scenario }),
        },
      );
      if (res.status === 409) {
        setError("Restore the wearable radio before forcing a measurement.");
        return;
      }
      if (!res.ok) throw Error();
    } catch {
      setError("Scenario command failed. Retry when connected.");
    } finally {
      setBusy(false);
    }
  }
  return {
    twin,
    link,
    error,
    busy,
    control,
    retry: () => setAttempt((a) => a + 1),
  };
}
