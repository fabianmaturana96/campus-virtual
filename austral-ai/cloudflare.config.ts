
import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "austral-ai",
    compatibilityDate: "2026-12-17",
    entrypoint,
    observability: {
      enabled: true,
      logs: { enabled: true },
      traces: { enabled: true, headSamplingRate: 0.05 },
      issues: { enabled: true },
    },
    env: {
      WORLD: bindings.text("World"),
      AI: bindings.ai({ dev: { remote: true } }),

      SUPABASE_URL: bindings.secret(),
      SUPABASE_SERVICE_ROLE_KEY: bindings.secret(),
      ADMIN_INGEST_TOKEN: bindings.secret(),
    },
  },
});
