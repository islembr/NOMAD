import { ExpeditionGame } from "../../features/pingu/expedition-game";
import { ModulePage } from "../../components/module-page";
import { ExpeditionIntro, ExpeditionPanel } from "../../features/expedition/panels";
export default function Page() {
  return (
    <ModulePage
      title="Expedition"
      description="Scientific autonomy and four-day field excursion."
    >
      <ExpeditionGame intro={<ExpeditionIntro />}>
        <ExpeditionPanel />
      </ExpeditionGame>
    </ModulePage>
  );
}
