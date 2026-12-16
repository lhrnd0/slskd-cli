import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";

const cli = fileURLToPath(new URL("../../dist/cli.js", import.meta.url));
const missingProfile = fileURLToPath(new URL("./missing-profile.toml", import.meta.url));
const searchId = "f8dd4bb3-d4e3-4160-8311-1d3018b74160";

function runOffline(...args: string[]) {
  return spawnSync(process.execPath, [cli, ...args], {
    encoding: "utf8",
    timeout: 5_000,
    env: { ...process.env, SLSKD_CLI_CONFIG: missingProfile },
  });
}

test("search help shows watch on the search identifier form", () => {
  const help = runOffline("search");
  expect(help.status).toBe(0);
  expect(help.stdout).toContain("search <searchId> [--watch]");
  expect(help.stdout).not.toContain("searchId...");
  expect(help.stdout).toContain("--watch-timeout-seconds");
  expect(help.stdout).toContain("--poll-interval-ms");
  const candidatesHelp = runOffline("search", "candidates", "--help");
  expect(candidatesHelp.status).toBe(0);
  expect(candidatesHelp.stdout).not.toMatch(/--watch|--poll-interval-ms/);
});

test.each([["--watch"], ["--poll-interval-ms", "250"], ["--watch-timeout-seconds", "5"]])(
  "candidate retrieval rejects watch option %s",
  (...args) => {
    const result = runOffline("search", "candidates", searchId, ...args);
    expect(result.status).toBe(2);
    expect(JSON.parse(result.stdout)).toMatchObject({
      ok: false,
      error: { code: "INVALID_INPUT" },
    });
  },
);

test("search timing options require the watch flag", () => {
  const result = runOffline("search", searchId, "--watch-timeout-seconds", "5");
  expect(result.status).toBe(2);
  expect(JSON.parse(result.stdout)).toMatchObject({ ok: false, error: { code: "INVALID_INPUT" } });
});

test("an invalid search identifier fails before reading the connection profile", () => {
  const result = runOffline("search", "typo");
  expect(result.status).toBe(2);
  expect(JSON.parse(result.stdout)).toMatchObject({ ok: false, error: { code: "INVALID_INPUT" } });
});
