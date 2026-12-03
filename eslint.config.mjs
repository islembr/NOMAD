import { fileURLToPath } from "node:url";
import tseslint from "typescript-eslint";
import nextVitals from "eslint-config-next/core-web-vitals";

export default [
  { ignores: ["**/.next/**", "**/dist/**", "**/next-env.d.ts"] },
  ...tseslint.configs.recommended,
  ...nextVitals.map(config => ({ ...config, files: ["apps/web/**/*.{ts,tsx,js,mjs}"] })),
  { settings: { next: { rootDir: fileURLToPath(new URL("./apps/web/", import.meta.url)) } } },
];
