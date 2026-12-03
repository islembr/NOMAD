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
            { type: "header", key: "user-agent", value: "[cC][uU][rR][lL]/.*" },
          ],
          destination: origin + "/api/terminal",
        },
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
          { key: "Vary", value: "User-Agent" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
    ];
  },
};
export default config;
