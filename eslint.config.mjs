import { defineConfig } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";
export default defineConfig([
  ...nextVitals,
  ...nextTypeScript,
  // Preserve the approved original image tags and dimensions exactly.
  { files: ["src/app/page.tsx", "src/app/layout.tsx"], rules: { "@next/next/no-img-element": "off" } },
]);
