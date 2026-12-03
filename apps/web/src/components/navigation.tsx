"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
const routes = [
  [
    "cockpit",
    "Cockpit",
    "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  ],
  ["expedition", "Expedition", "m2 19 7-13 5 8 3-5 5 10z"],
  ["monitoring", "Monitoring", "M2 12h5l3-8 4 16 3-8h5"],
  ["checklist", "Checklist", "m3 6 2 2 4-5 M12 6h9 M3 14l2 2 4-5 M12 14h9"],
  ["documents", "Documents", "M5 3h9l5 5v13H5z M14 3v6h5 M8 13h8 M8 17h6"],
  ["casse-site", "Casse-site", "m8 6-6 6 6 6 m8-12 6 6-6 6 M14 3l-4 18"],
];
export function Navigation() {
  const path = usePathname();
  return (
    <aside>
      <Link className="brand" href="/" aria-label="NOMAD home">
        <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
          <path
            fill="currentColor"
            d="M2 30 17 4l6 10-5 8-2-4-7 12zm13 0 10-17 10 17h-8l-3-6-3 6z"
          />
        </svg>
        NOMAD
      </Link>
      <nav aria-label="Main navigation">
        {routes.map(([slug, label, icon]) => {
          const active =
            path === "/" + slug || (path === "/" && slug === "cockpit");
          return (
            <Link
              key={slug}
              aria-current={active ? "page" : undefined}
              href={"/" + slug}
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  d={icon}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </svg>
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="sidefoot">
        Nuit de l’Info
        <br />
        <strong>2026</strong>
      </div>
    </aside>
  );
}
