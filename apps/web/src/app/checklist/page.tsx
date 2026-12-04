import { ModulePage } from "../../components/module-page";
import { ChecklistPanel } from "../../features/expedition/panels";
export default function Page() {
  return (
    <ModulePage
      title="Checklist"
      description="Field preparation and mission readiness."
    ><ChecklistPanel /></ModulePage>
  );
}
