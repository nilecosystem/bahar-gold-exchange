// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { loadEnv } from "vite";
import { fileURLToPath } from "node:url";

export default defineConfig({
  vite: ({ mode }) => {
    // Keep private environment values server-only; the shared config still
    // injects only VITE_ values into the browser.
    Object.assign(process.env, loadEnv(mode, process.cwd(), ""));
    const entities = fileURLToPath(new URL("./node_modules/entities", import.meta.url));
    return {
      resolve: {
        alias: {
          "entities/lib/decode.js": `${entities}/lib/decode.js`,
          "entities/lib/encode.js": `${entities}/lib/encode.js`,
          entities,
        },
      },
    };
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
