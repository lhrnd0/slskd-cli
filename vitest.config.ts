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
          SLSKD_CLI_API_URL: "",
          SLSKD_CLI_API_KEY: "",
          SLSKD_CLI_TIMEOUT_MS: "",
        },
      },
    })),
  },
});
