"use client";
import { useCallback, useEffect, useState } from "react";
import type { ExpeditionSnapshot } from "@nomad/contracts";
export function useExpedition() {
  const [data, setData] = useState<ExpeditionSnapshot>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(async () => {
    try { const response = await fetch("/api/expedition", { cache: "no-store" }); if (!response.ok) throw Error(`HTTP ${response.status}`); setData(await response.json()); setError(""); }
    catch (cause) { setError(String(cause)); }
  }, []);
  useEffect(() => {
    const stream = new EventSource("/api/expedition/stream");
    stream.addEventListener("expedition", event => { setData(JSON.parse(event.data)); setError(""); });
    stream.onerror = () => setError("Mission stream reconnecting…");
    return () => stream.close();
  }, [refresh]);
  const mutate = async (path: string, method: "POST" | "PATCH", body?: object) => {
    setBusy(true);
    try { const response = await fetch("/api/expedition/" + path, { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
      const result = await response.json(); if (!response.ok) throw Error(result.error ?? `HTTP ${response.status}`); setData(result); setError(""); }
    catch (cause) { setError(String(cause)); } finally { setBusy(false); }
  };
  return { data, error, busy, mutate, refresh };
}
