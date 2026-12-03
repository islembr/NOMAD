import { ModulePage } from "../../components/module-page";
import { StationReadings } from "../../components/telemetry";
export default function Page() {
  return (
    <ModulePage
      title="Monitoring"
      description="Simulated measurements from Station 01."
    >
      <StationReadings />
    </ModulePage>
  );
}
