import { ModulePage } from "../../components/module-page";
import { MissionSummary } from "../../components/mission-summary";
export default function Page() {
  return (
    <ModulePage
      title="Expedition"
      description="Mission planning and explorer assignments."
    >
      <MissionSummary />
    </ModulePage>
  );
}
