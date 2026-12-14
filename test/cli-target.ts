import { fileURLToPath } from "node:url";

export const cliCwd =
  process.env.SLSKD_TEST_PACKAGE_DIR ?? fileURLToPath(new URL("..", import.meta.url));
