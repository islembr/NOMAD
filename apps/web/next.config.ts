import { existsSync } from "node:fs";
import type { NextConfig } from "next";
if (existsSync("../../.env")) process.loadEnvFile("../../.env");
const origin = new URL(process.env.API_ORIGIN ?? "http://127.0.0.1:4000")
  .origin;
const config: NextConfig = {
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/",
          has: [
            { type: "header", key: "user-agent", value: ".*(?:curl|wget|HTTPie|PowerShell|python-requests).*" },
          ],
          destination: origin + "/api/terminal",
        },
        ...["cockpit", "sante", "alertes", "mission", "checklist", "carte"].map((name) => ({
          source: "/" + name,
          has: [{ type: "header" as const, key: "user-agent", value: ".*(?:curl|wget|HTTPie|PowerShell|python-requests).*" }],
          destination: origin + "/api/terminal/" + name,
        })),
        { source: "/api/:path*", destination: origin + "/api/:path*" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async headers() {
    return [
      {
        source: "/",
        headers: [
          { key: "Vary", value: "User-Agent, Accept" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
      ...["/cockpit", "/sante", "/alertes", "/mission", "/checklist", "/carte"].map((source) => ({ source, headers: [{ key: "Vary", value: "User-Agent, Accept" }, { key: "Cache-Control", value: "private, no-store" }] })),
    ];
  },
};
export default config;
