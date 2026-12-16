import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { expect, test } from "vitest";

const cli = fileURLToPath(new URL("../../dist/cli.js", import.meta.url));
const execute = promisify(execFile);

async function runCli(...args: string[]): Promise<string> {
  const { stdout } = await execute(process.execPath, [cli, ...args], {
    encoding: "utf8",
    timeout: 20_000,
  });
  return stdout.trim();
}

const liveTest = test.skipIf(process.env.SLSKD_CLI_TEST_LIVE !== "1");

liveTest("reads one search summary by its search identifier", async () => {
  const query = "slskd cli summary test";
  const { searchId } = JSON.parse(await runCli("search", "create", "--query", query)).result;

  try {
    const summary = JSON.parse(await runCli("search", searchId));
    expect(summary).toEqual({
      ok: true,
      result: {
        searchId,
        query,
        state: expect.any(String),
        startedAt: expect.any(String),
        endedAt: null,
        responseCount: expect.any(Number),
        fileCount: expect.any(Number),
        lockedFileCount: expect.any(Number),
      },
    });
  } finally {
    await runCli("search", "delete", searchId, "--yes");
  }

  await expect(runCli("search", searchId)).rejects.toMatchObject({
    code: 7,
    stdout: expect.stringContaining('"code":"MISSING_SEARCH"'),
  });
});

liveTest(
  "watches a search through finalization before retrieving its candidates",
  async () => {
    await execute("pnpm", ["slskd-server", "share"], { timeout: 15_000 });
    const query = "slskd server sample";
    const { searchId } = JSON.parse(
      await runCli("search", "create", "--query", query, "--lifetime-seconds", "5"),
    ).result;

    try {
      const summary = JSON.parse(await runCli("search", searchId));
      expect(summary).toMatchObject({
        ok: true,
        result: { searchId, query, state: expect.any(String), startedAt: expect.any(String) },
      });
      const stdout = await runCli("search", searchId, "--watch", "--poll-interval-ms", "250");
      const events = stdout.split("\n").map((line) => JSON.parse(line).result);
      const fields = {
        searchId,
        query,
        state: expect.any(String),
        startedAt: summary.result.startedAt,
        responseCount: expect.any(Number),
        fileCount: expect.any(Number),
        lockedFileCount: expect.any(Number),
      };
      expect(events[0]).toStrictEqual({ event: "started", ...fields, endedAt: events[0].endedAt });
      expect(events[1]).toEqual({ ...events[0], event: "progress" });
      for (const progress of events.slice(1, -1)) {
        expect(progress).toStrictEqual({ event: "progress", ...fields, endedAt: progress.endedAt });
      }
      const finalSummary = events.at(-2);
      expect(finalSummary.endedAt).toEqual(expect.any(String));
      expect(finalSummary.state).toContain("Completed");
      expect(events.at(-1)).toEqual({ ...finalSummary, event: "ended", reason: "completed" });

      const candidates = JSON.parse(await runCli("search", "candidates", searchId));
      expect(candidates).toEqual({
        ok: true,
        result: {
          searchId,
          candidates: expect.arrayContaining([
            expect.objectContaining({
              searchId,
              filename: "slskd-server-sample.txt",
              candidateId: expect.stringMatching(/^cand_/),
            }),
          ]),
        },
      });

      const finalizedWatch = (await runCli("search", searchId, "--watch"))
        .split("\n")
        .map((line) => JSON.parse(line).result);
      expect(finalizedWatch).toEqual([
        { ...finalSummary, event: "started" },
        finalSummary,
        { ...finalSummary, event: "ended", reason: "completed" },
      ]);
    } finally {
      await runCli("search", "delete", searchId, "--yes");
    }
  },
  30_000,
);

liveTest(
  "reports the latest progress when the watch deadline expires",
  async () => {
    const query = "slskd cli watch deadline test";
    const { searchId } = JSON.parse(await runCli("search", "create", "--query", query)).result;

    try {
      const stdout = await runCli("search", searchId, "--watch", "--watch-timeout-seconds", "2");
      const events = stdout.split("\n").map((line) => JSON.parse(line).result);
      const progress = events.at(-2);
      expect(progress).toMatchObject({ event: "progress", searchId, query, state: "InProgress" });
      expect(events.at(-1)).toEqual({ ...progress, event: "ended", reason: "deadline" });
      const status = JSON.parse(await runCli("search", searchId)).result;
      expect(status.state).toBe("InProgress");
    } finally {
      await runCli("search", "delete", searchId, "--yes");
    }
  },
  15_000,
);
