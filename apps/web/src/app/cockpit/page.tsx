import { CockpitPanel } from "../../features/expedition/panels";
export default function Cockpit() {
  return (
    <>
      <header>
        <span>Field operations</span>
        <b>/</b> Cockpit
      </header>
      <div className="content">
        <h1>Mission cockpit</h1>
        <p className="intro">Shared mission decisions and Sentinel status.</p>
        <CockpitPanel />
      </div>
    </>
  );
}
