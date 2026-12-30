import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

/** @type {import('eslint').Linter.Config[]} */
const config = [
  {
    ignores: [
      ".next/**",
      ".open-next/**",
      "node_modules/**",
      "next-env.d.ts",
      "cloudflare-env.d.ts",
    ],
  },
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    rules: {
      // New in eslint-config-next 16 / React 19. The localStorage "load on mount"
      // patterns here are intentional; keep as advisory rather than build-breaking.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
];

export default config;
