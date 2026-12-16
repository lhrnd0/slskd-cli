import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import { expect, test } from "vitest";
import { SlskdRequest } from "../../src/core.js";
import { searchWatchStream } from "../../src/search.js";

test.todo("canonicalSearchId rejects an invalid search identifier");

test("a completed search keeps reporting progress until slskd records its end time", async () => {
  const searchId = "f8dd4bb3-d4e3-4160-8311-1d3018b74160";
  const startedAt = "2026-12-16T17:53:18.457Z";
  const endedAt = "2026-12-16T17:53:26.988Z";
  const states = [null, endedAt];
  const events = await Effect.runPromise(
    Stream.runCollect(searchWatchStream(searchId, { pollIntervalMs: 100 })).pipe(
      Effect.provideService(SlskdRequest, {
        requestWithStatus: (method, path) =>
          Effect.sync(() => {
            expect(method).toBe("GET");
            expect(path).toBe(`searches/${searchId}`);
            expect(states.length).toBeGreaterThan(0);
            return {
              status: 200,
              body: {
                id: searchId,
                searchText: "sample query",
                state: "Completed, TimedOut",
                startedAt,
                endedAt: states.shift(),
                responseCount: 37,
                fileCount: 411,
                lockedFileCount: 74,
              },
            };
          }),
      }),
    ),
  );

  const summary = {
    searchId,
    query: "sample query",
    state: "Completed, TimedOut",
    startedAt,
    responseCount: 37,
    fileCount: 411,
    lockedFileCount: 74,
  };
  expect(events).toEqual([
    { event: "started", ...summary, endedAt: null },
    { event: "progress", ...summary, endedAt: null },
    { event: "progress", ...summary, endedAt },
    { event: "ended", reason: "completed", ...summary, endedAt },
  ]);
});

test("a deadline before the first search read emits an empty summary", async () => {
  const searchId = "f8dd4bb3-d4e3-4160-8311-1d3018b74160";
  const events = await Effect.runPromise(
    Stream.runCollect(searchWatchStream(searchId, { watchTimeoutSeconds: 1 })).pipe(
      Effect.provideService(SlskdRequest, { requestWithStatus: () => Effect.never }),
    ),
  );

  expect(events).toEqual([
    {
      event: "ended",
      reason: "deadline",
      searchId,
      query: null,
      state: null,
      startedAt: null,
      endedAt: null,
      responseCount: null,
      fileCount: null,
      lockedFileCount: null,
    },
  ]);
});

test("a slow reader gets the watch deadline instead of a late completion", async () => {
  const searchId = "f8dd4bb3-d4e3-4160-8311-1d3018b74160";
  const endedAt = "2026-12-16T17:53:26.988Z";
  const events = await Effect.runPromise(
    searchWatchStream(searchId, { watchTimeoutSeconds: 1 }).pipe(
      Stream.tap((event) => (event.event === "started" ? Effect.sleep(1_100) : Effect.void)),
      Stream.runCollect,
      Effect.provideService(SlskdRequest, {
        requestWithStatus: () =>
          Effect.succeed({
            status: 200,
            body: { id: searchId, state: "Completed, TimedOut", endedAt },
          }),
      }),
    ),
  );

  expect(events.map((event) => event.event)).toEqual(["started", "progress", "ended"]);
  expect(events[1]).toEqual({ ...events[0], event: "progress" });
  expect(events[2]).toEqual({ ...events[0], event: "ended", reason: "deadline" });
});
