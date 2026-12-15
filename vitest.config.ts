import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const testProfile = fileURLToPath(
  new URL("./.local/slskd-server/private/cli.toml", import.meta.url),
);

export default defineConfig({
  test: {
    projects: ["workflow", "functional", "unit"].map((name) => ({
      test: {
        name,
        include: [`test/${name}/**/*.test.ts`],
        env: {
          SLSKD_CLI_CONFIG: testProfile,
          SLSKD_BASE_URL: "",
          SLSKD_API_KEY: "",
          SLSKD_TIMEOUT_MS: "",
        },
      },
    })),
  },
});
