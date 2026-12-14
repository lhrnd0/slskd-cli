import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual, promisify } from "node:util";
import { parse } from "smol-toml";
import { expect, test } from "vitest";

const exec = promisify(execFile);
const repo = new URL("../", import.meta.url);
const profile = fileURLToPath(new URL(".local/slskd-instance/cli.toml", repo));
const startInstance = "Run scripts/slskd-instance/container.sh up from this checkout.";

test("check reports a compatible local slskd test instance", { timeout: 10_000 }, async () => {
  let baseUrl: unknown;
  try {
    const { connection } = parse(await readFile(profile, "utf8"));
    if (connection && typeof connection === "object" && "baseUrl" in connection) {
      baseUrl = connection.baseUrl;
    }
  } catch {
    throw new Error(`Could not read the local slskd test connection profile. ${startInstance}`);
  }
  const endpoint = typeof baseUrl === "string" ? URL.parse(baseUrl) : null;
  if (!endpoint?.port || endpoint.href !== `http://127.0.0.1:${endpoint.port}/`) {
    throw new Error("The slskd E2E connection profile must use HTTP on 127.0.0.1 with a port.");
  }

  const env: NodeJS.ProcessEnv = { ...process.env, SLSKD_CLI_CONFIG: profile };
  delete env.SLSKD_BASE_URL;
  delete env.SLSKD_API_KEY;
  delete env.SLSKD_TIMEOUT_MS;
  const { stdout, stderr } = await exec(
    process.execPath,
    ["dist/cli.js", "check", "--timeout-ms", "5000"],
    {
      cwd: repo,
      env,
      timeout: 7500,
      killSignal: "SIGKILL",
    },
  ).catch(() => {
    throw new Error(`Could not check the local slskd test instance. ${startInstance}`);
  });

  expect(stderr.length, "check wrote to stderr").toBe(0);
  let response: unknown;
  try {
    response = JSON.parse(stdout);
  } catch {
    throw new Error("check did not return valid JSON.");
  }
  const expected = {
    ok: true,
    result: { compatible: true, version: "0.26.2.0", apiKeyRole: "unverified" },
  };
  expect(
    isDeepStrictEqual(response, expected),
    "check did not report compatible slskd 0.26.2.0",
  ).toBe(true);
});
