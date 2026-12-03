import type { Config } from "tailwindcss";
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: { extend: { colors: { graphite: "#191b19", desert: "#ff8954" } } },
} satisfies Config;
