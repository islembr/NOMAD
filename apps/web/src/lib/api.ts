import type { Demo, Resources } from "@nomad/contracts";

export async function readResource<K extends keyof Resources>(
  key: K,
  signal?: AbortSignal,
): Promise<Demo<Resources[K]>> {
  const response = await fetch("/api/" + key, { signal, cache: "no-store" });
  if (!response.ok) throw new Error("API returned " + response.status);
  return response.json();
}
export function subscribeTelemetry(
  onSample: (sample: Demo<Resources["telemetry"]>) => void,
  onError: () => void,
) {
  const stream = new EventSource("/api/telemetry/stream");
  stream.addEventListener("telemetry", (event) =>
    onSample(JSON.parse(event.data)),
  );
  stream.onerror = onError;
  return () => stream.close();
}
