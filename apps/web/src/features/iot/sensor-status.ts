import type { Twin } from "@nomad/contracts";
export function sensorStatus(
  key: string,
  twin: Twin | undefined,
  link: string,
) {
  if (!twin) return "Waiting";
  if (link !== "Live" || !twin.radio || twin.missed > 0)
    return "Last confirmed";
  if (key === "heart" && twin.packet.heart === null) return "Sensor fault";
  const rules: Record<string, string> = {
    heart: "Pulse",
    temperature: "Heat",
    movement: "Immobility",
    battery: "Battery",
  };
  return (
    twin.incidents.find((i) => i.rule === rules[key] && i.resolved === null)
      ?.severity ?? "Normal"
  );
}
