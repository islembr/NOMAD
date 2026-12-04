"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { mountPingu } from "./game";
import "./pingu.css";
export function ExpeditionGame({ children, intro }: { children: ReactNode; intro: ReactNode }) {
  const [visible, setVisible] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (visible && root.current) return mountPingu(root.current);
  }, [visible]);
  return (
    <div ref={root} className="pingu-page">
      <div data-pingu-platform="base">{intro}</div>
      <div className="field-links" aria-label="Expedition resources">
        <Link data-pingu-platform="ledge" href="/checklist">
          Field checklist
        </Link>
        <Link data-pingu-platform="ledge" href="/documents">
          Expedition documents
        </Link>
        <Link data-pingu-platform="ledge" href="/monitoring">
          Station monitoring
        </Link>
      </div>
      {children}
      <div className="pingu-tools" aria-label="Pingu controls">
        <button onClick={() => setVisible(!visible)}>
          {visible ? "Hide Pingu" : "Show Pingu"}
        </button>
        {visible && (
          <>
            <span id="hud" role="status" />
            <span id="lives" aria-label="Lives and defeated bears" />
            <button id="pausebtn">Pause</button>
            <button id="restartbtn">Restart</button>
            <button id="mutebtn">Mute</button>
          </>
        )}
      </div>
      {visible && (
        <>
          <p className="pingu-help">
            Pingu is visiting the expedition. Collect the fish on the field
            links. Move ← → or A/D · Jump ↑ or W · Drop ↓ or S · Throw X · Pause
            Esc. Links remain usable.
          </p>
          <div id="site" aria-hidden="true" />
          <div id="pingu" role="img" aria-label="Pingu" />
          <div id="msg" role="region" aria-label="Pingu menu" />
          <button id="dialog">
            <span id="dlg-who" />
            <span id="dlg-text" />
            <span id="dlg-next">Continue</span>
          </button>
          <div id="touch">
            {[
              ["ArrowLeft", "◀", "Move left"],
              ["ArrowRight", "▶", "Move right"],
              ["ArrowUp", "▲", "Jump"],
              ["ArrowDown", "▼", "Drop through"],
              ["x", "❄", "Throw snowball"],
            ].map(([key, label, name]) => (
              <button key={key} data-k={key} aria-label={name}>
                {label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
