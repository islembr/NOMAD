"use client";

import { useEffect, useState } from "react";
import type { Demo, Expedition } from "@nomad/contracts";
import { readResource } from "../lib/api";

export function MissionSummary() {
  const [mission, setMission] = useState<Demo<Expedition>>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const request = new AbortController();
    readResource("mission", request.signal)
      .then(setMission)
      .catch(() => {
        if (!request.signal.aborted) setFailed(true);
      });
    return () => request.abort();
  }, []);

  if (!mission)
    return (
      <p role="status">
        {failed ? "Mission data unavailable." : "Loading mission…"}
      </p>
    );
  return (
    <section className="empty">
      <span className="tag">
        {mission.data.id} · {mission.mode}
      </span>
      <h2>{mission.data.name}</h2>
      <p>{mission.data.sector}</p>
      <p>{mission.data.explorer} · {mission.data.durationDays} days</p>
    </section>
  );
}
