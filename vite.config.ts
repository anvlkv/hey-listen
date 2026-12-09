import { defineConfig } from "vite";
import solid from "vite-plugin-solid";
import process from "node:process";
const host = process.env.TAURI_DEV_HOST;

/**
 * `npm run lighthouse` builds the preview shell instead of the app: same plugins and
 * chunking, but `preview.html` is the input and the output lands outside `dist/`
 * (which stays the shipped app). See `scripts/lighthouse/run.ts`.
 */
const LIGHTHOUSE = process.env.HEYLISTEN_LIGHTHOUSE === "1";

/**
 * The **E2E** build (`npm run build:e2e` sets `HEYLISTEN_E2E=1`): includes the WebDriver
 * frontend plugin. False everywhere else, so the `@wdio/tauri-plugin` import in
 * `src/index.tsx` is dead code and never reaches the shipped `dist/`.
 */
const E2E = process.env.HEYLISTEN_E2E === "1";

/** Vendor chunk split shared by both builds. */
const rolldown = {
  // Silence the informational plugin-timing diagnostic ("[PLUGIN_TIMINGS]");
  // it is noise in the Tauri build log. Set `bundlerTimings: true` to restore it.
  checks: { bundlerTimings: false },
  output: {
    codeSplitting: {
      groups: [
        { name: "dockview", test: /node_modules[\\/]dockview/ },
        { name: "kobalte", test: /node_modules[\\/]@kobalte/ },
        { name: "uplot", test: /node_modules[\\/](@dschz[\\/]solid-uplot|uplot)/ },
        // The graph editors load on demand (`ToolContent`'s lazy tabs), so solid-flow
        // and its `@xyflow/system` core form their own chunk fetched with them.
        {
          name: "solid-flow",
          test: /node_modules[\\/](@dschz[\\/]solid-flow|@xyflow[\\/]system)/,
        },
      ],
    },
  },
};

// Hey Listen is a desktop app: every chunk is read from the local bundle (no
// network, no CDN), so the 500 kB web-app heuristic is not a meaningful budget —
// startup cost is parse time on disk-backed assets. The large vendor libraries are
// already split below; what remains is the app's own code plus Solid, which grows
// with the analyzer catalog and its help copy. Raised so the informational warning
// does not fire on that, while still catching a runaway single chunk.
const CHUNK_WARNING_LIMIT = 800;

// https://vite.dev/config/
export default defineConfig(() => ({
  plugins: [solid()],

  // The compile-time E2E flag consumed by `src/index.tsx`: with `false`, the
  // `@wdio/tauri-plugin` import is tree-shaken out of the bundle entirely.
  define: { __HEYLISTEN_E2E__: JSON.stringify(E2E) },

  // Vite options tailored for Tauri development and only applied in `tauri dev` or `tauri build`
  //
  // 1. prevent Vite from obscuring rust errors
  clearScreen: false,
  // 2. tauri expects a fixed port, fail if that port is not available
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      // 3. tell Vite to ignore watching `src-tauri`
      ignored: ["**/src-tauri/**"],
    },
  },

  build: LIGHTHOUSE
    ? {
        outDir: ".lighthouse/site",
        emptyOutDir: true,
        chunkSizeWarningLimit: CHUNK_WARNING_LIMIT,
        rolldownOptions: { ...rolldown, input: { preview: "preview.html" } },
      }
    : {
        chunkSizeWarningLimit: CHUNK_WARNING_LIMIT,

        // Split the large vendor libraries into their own chunks instead of one
        // >500 kB bundle (Rolldown's manual chunking).
        rolldownOptions: rolldown,
      },
}));
