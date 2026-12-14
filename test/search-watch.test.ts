import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer, type ServerResponse } from "node:http";
import { test, type TestContext } from "vitest";
import { cliCwd } from "./cli-target.js";

const SEARCH_ID = "11111111-1111-4111-8111-111111111111";
const CANDIDATE_ONE = {
  username: "alice",
  hasFreeUploadSlot: true,
  queueLength: 2,
  files: [{ filename: "Albums\\artist\\first.flac", size: 1234, extension: "flac" }],
};
const CANDIDATE_TWO = {
  username: "bob",
  hasFreeUploadSlot: false,
  queueLength: 4,
  files: [{ filename: "Albums\\artist\\second.flac", size: 5678, extension: "flac" }],
};

type SearchRecord = {
  ok: boolean;
  result?: {
    event?: string;
    searchId: string;
    candidate?: { username: string; candidateId: string };
    candidates?: unknown[];
  };
  searchId?: string;
  error?: { code: string };
};

type SearchRequest = {
  method: string | undefined;
  path: string;
  res: ServerResponse;
  matched?: boolean;
};

type SearchSnapshot =
  | (typeof CANDIDATE_ONE)[]
  | { httpStatus?: number; body?: unknown; streamBody?: false }
  | {
      streamBody: true;
      bodyGate: ReturnType<typeof deferred<void>>;
      bodyStarted: ReturnType<typeof deferred<void>>;
    };

type ResponseGate = ReturnType<typeof deferred<SearchSnapshot>>;

type SearchFixtureOptions = {
  auth?: string;
  version?: string;
  searchState?: string;
  searchHttpStatus?: number;
  autoResponses?: SearchSnapshot[];
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}

function streamingCli(t: TestContext, args: string[], env: NodeJS.ProcessEnv = {}) {
  const child = spawn(process.execPath, ["dist/cli.js", ...args], {
    cwd: cliCwd,
    env: {
      ...process.env,
      SLSKD_CLI_CONFIG: "/nonexistent/slskd-cli-watch-test.toml",
      SLSKD_BASE_URL: "",
      SLSKD_API_KEY: "",
      ...env,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const records: SearchRecord[] = [];
  const recordsSeen: SearchRecord[] = [];
  const waiters: ReturnType<typeof deferred<SearchRecord>>[] = [];
  const closed = deferred<{
    code: number | null;
    signal: NodeJS.Signals | null;
    stderr: string;
    remaining: string;
  }>();
  let buffer = "";
  let stderr = "";
  let stdoutClosed = false;

  const dispatch = () => {
    while (waiters.length > 0 && records.length > 0) {
      waiters.shift()?.resolve(records.shift()!);
    }
  };
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk) => {
    buffer += chunk;
    while (true) {
      const newline = buffer.indexOf("\n");
      if (newline < 0) break;
      const line = buffer.slice(0, newline);
      buffer = buffer.slice(newline + 1);
      if (line.length > 0) {
        const record = JSON.parse(line) as SearchRecord;
        records.push(record);
        recordsSeen.push(record);
      }
    }
    dispatch();
  });
  child.stdout.on("close", () => {
    stdoutClosed = true;
  });
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk) => {
    stderr += chunk;
  });
  child.on("close", (code, signal) => {
    closed.resolve({ code, signal, stderr, remaining: buffer });
    for (const waiter of waiters.splice(0))
      waiter.reject(
        new Error(
          `CLI exited before another NDJSON record (code ${code}, signal ${signal}): ${stderr}`,
        ),
      );
  });
  child.on("error", (error) => {
    closed.reject(error);
    for (const waiter of waiters.splice(0)) waiter.reject(error);
  });

  t.onTestFinished(async () => {
    if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
    await closed.promise;
  });

  return {
    child,
    get alive() {
      return child.exitCode === null && child.signalCode === null;
    },
    get stdoutClosed() {
      return stdoutClosed;
    },
    recordsSeen,
    // Lifecycle tests consume non-progress records; progress tests opt into the full stream.
    async nextRecord(includeProgress = false): Promise<SearchRecord> {
      const record = await this.nextRawRecord();
      if (!includeProgress && record.result?.event === "progress") return this.nextRecord();
      return record;
    },
    nextRawRecord(): Promise<SearchRecord> {
      const record = records.shift();
      if (record) return Promise.resolve(record);
      if (!this.alive) return Promise.reject(new Error("CLI exited before another NDJSON record"));
      const waiter = deferred<SearchRecord>();
      waiters.push(waiter);
      return waiter.promise;
    },
    closed: closed.promise,
    closeStdout() {
      child.stdout.destroy();
    },
  };
}

async function watchFixture(t: TestContext, options: SearchFixtureOptions = {}) {
  const requests: SearchRequest[] = [];
  const requestWaiters: {
    matches: (request: SearchRequest) => boolean;
    resolve: (request: SearchRequest) => void;
  }[] = [];
  const heldResponses: ResponseGate[] = [];
  const responseWaiters: ReturnType<typeof deferred<ResponseGate>>[] = [];
  const allResponseGates = new Set<ResponseGate>();
  const bodyGates: ReturnType<typeof deferred<void>>[] = [];
  let searchState = options.searchState ?? "InProgress";
  let automaticSnapshot = 0;
  let searchProgress: { responseCount?: number; fileCount?: number; lockedFileCount?: number } = {};
  const server = createServer(async (req, res) => {
    for await (const _chunk of req) {
      // Consume the request body so the connection is ready for its response.
    }
    const url = new URL(req.url ?? "/", "http://localhost");
    const request = { method: req.method, path: url.pathname, res };
    requests.push(request);
    for (let index = 0; index < requestWaiters.length; index += 1) {
      const waiter = requestWaiters[index];
      if (waiter?.matches(request)) {
        requestWaiters.splice(index, 1);
        waiter.resolve(request);
        break;
      }
    }

    const send = (status: number, value: unknown) => {
      if (res.destroyed) return;
      res.writeHead(status, { "content-type": "application/json" });
      res.end(value === undefined ? "" : JSON.stringify(value));
    };
    if (options.auth && req.headers["x-api-key"] !== options.auth) return send(401, {});
    if (url.pathname === "/api/v0/application/version")
      return send(200, options.version ?? "0.26.1");
    if (url.pathname === `/api/v0/searches/${SEARCH_ID}` && req.method === "GET") {
      if (options.searchHttpStatus) return send(options.searchHttpStatus, {});
      return send(200, { id: SEARCH_ID, state: searchState, ...searchProgress });
    }
    if (url.pathname === `/api/v0/searches/${SEARCH_ID}/responses` && req.method === "GET") {
      if (options.autoResponses) {
        const snapshots = options.autoResponses;
        const snapshot = snapshots[Math.min(automaticSnapshot, snapshots.length - 1)];
        automaticSnapshot += 1;
        return send(200, snapshot);
      }
      const gate = deferred<SearchSnapshot>();
      allResponseGates.add(gate);
      const waiter = responseWaiters.shift();
      if (waiter) waiter.resolve(gate);
      else heldResponses.push(gate);
      const snapshot = await gate.promise;
      allResponseGates.delete(gate);
      if (Array.isArray(snapshot)) return send(200, snapshot);
      if (snapshot.streamBody) {
        res.writeHead(200, { "content-type": "application/json" });
        const partialWritten = deferred<void>();
        res.write("[", () => partialWritten.resolve());
        await partialWritten.promise;
        snapshot.bodyStarted.resolve();
        await snapshot.bodyGate.promise;
        return res.end("]");
      }
      if (snapshot.httpStatus) return send(snapshot.httpStatus, snapshot.body ?? {});
      return send(200, snapshot);
    }
    return send(404, {});
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));

  t.onTestFinished(async () => {
    for (const gate of allResponseGates) gate.resolve([]);
    for (const gate of bodyGates) gate.resolve();
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  });
  const address = server.address();
  assert.ok(address && typeof address === "object");

  return {
    url: `http://127.0.0.1:${address.port}`,
    waitForRequest(method: string, path: string) {
      const existing = requests.find(
        (item) => item.method === method && item.path === path && !item.matched,
      );
      if (existing) {
        existing.matched = true;
        return Promise.resolve(existing);
      }
      const barrier = deferred<SearchRequest>();
      const waiter = {
        matches: (item: SearchRequest) => item.method === method && item.path === path,
        resolve(item: SearchRequest) {
          item.matched = true;
          barrier.resolve(item);
        },
      };
      requestWaiters.push(waiter);
      return barrier.promise;
    },
    waitForResponseRequest() {
      const next = heldResponses.shift();
      if (next) return Promise.resolve(next);
      const barrier = deferred<ResponseGate>();
      responseWaiters.push(barrier);
      return barrier.promise;
    },
    release(gate: ResponseGate, snapshot: SearchSnapshot) {
      gate.resolve(snapshot);
    },
    streamReply() {
      const bodyGate = deferred<void>();
      const bodyStarted = deferred<void>();
      bodyGates.push(bodyGate);
      return { streamBody: true as const, bodyGate, bodyStarted };
    },
    get requests() {
      return requests;
    },
    setSearchProgress(progress: typeof searchProgress) {
      searchProgress = progress;
    },
    setSearchState(state: string) {
      searchState = state;
    },
  };
}

test(
  "watch keeps an initially empty active Search observable through streamed Candidates and completion",
  { timeout: 20_000 },
  async (t) => {
    const host = await watchFixture(t);
    const child = streamingCli(
      t,
      [
        "search",
        "candidates",
        SEARCH_ID,
        "--watch",
        "--poll-interval-ms",
        "100",
        "--watch-timeout-seconds",
        "60",
      ],
      { SLSKD_BASE_URL: host.url, SLSKD_API_KEY: "secret" },
    );

    const started = await child.nextRecord();
    assert.deepEqual(started, {
      ok: true,
      result: { event: "started", searchId: SEARCH_ID },
    });

    const emptyPoll = await host.waitForResponseRequest();
    host.release(emptyPoll, []);
    const firstCandidatePoll = await host.waitForResponseRequest();
    host.release(firstCandidatePoll, [CANDIDATE_ONE]);
    const firstCandidate = await child.nextRecord();
    assert.equal(firstCandidate.ok, true);
    assert.equal(firstCandidate.result?.event, "candidate");
    assert.equal(firstCandidate.result?.searchId, SEARCH_ID);
    assert.equal(firstCandidate.result?.candidate?.username, "alice");
    assert.equal(child.alive, true, "the first Candidate must arrive while the watcher is alive");

    const secondCandidatePoll = await host.waitForResponseRequest();
    host.release(secondCandidatePoll, [CANDIDATE_ONE, CANDIDATE_TWO, CANDIDATE_TWO]);
    const secondCandidate = await child.nextRecord();
    assert.equal(secondCandidate.result?.event, "candidate");
    assert.equal(secondCandidate.result?.candidate?.username, "bob");
    assert.equal(child.alive, true, "the second Candidate must arrive before completion");

    const completionPoll = await host.waitForResponseRequest();
    host.setSearchState("Completed");
    host.release(completionPoll, [CANDIDATE_ONE, CANDIDATE_TWO]);
    const finalDrain = await host.waitForResponseRequest();
    host.release(finalDrain, [CANDIDATE_ONE, CANDIDATE_TWO]);

    const ended = await child.nextRecord();
    assert.deepEqual(ended, {
      ok: true,
      result: { event: "ended", searchId: SEARCH_ID, reason: "completed", candidateCount: 2 },
    });
    const exit = await child.closed;
    assert.equal(exit.code, 0);
    assert.deepEqual(
      [firstCandidate.result?.candidate?.username, secondCandidate.result?.candidate?.username],
      ["alice", "bob"],
    );
    assert.ok(
      host.requests.every(({ path }) =>
        [
          "/api/v0/application/version",
          `/api/v0/searches/${SEARCH_ID}`,
          `/api/v0/searches/${SEARCH_ID}/responses`,
        ].includes(path),
      ),
      "watch requests stay scoped to the supplied Search",
    );
  },
);

test(
  "watch replays and deduplicates normalized Candidates with the same identifiers as one-shot inspection",
  { timeout: 20_000 },
  async (t) => {
    const oneShotHost = await watchFixture(t, { autoResponses: [[CANDIDATE_ONE]] });
    const oneShot = streamingCli(t, ["search", "candidates", SEARCH_ID], {
      SLSKD_BASE_URL: oneShotHost.url,
      SLSKD_API_KEY: "secret",
    });
    const inspected = await oneShot.nextRecord();
    assert.equal(inspected.ok, true);
    const oneShotCandidates = inspected.result?.candidates;
    assert.ok(Array.isArray(oneShotCandidates), "one-shot candidates output remains an array");
    const [oneShotCandidate] = oneShotCandidates;
    assert.equal((await oneShot.closed).code, 0);

    const host = await watchFixture(t);
    const child = streamingCli(
      t,
      [
        "search",
        "candidates",
        SEARCH_ID,
        "--watch",
        "--poll-interval-ms",
        "100",
        "--watch-timeout-seconds",
        "60",
      ],
      { SLSKD_BASE_URL: host.url, SLSKD_API_KEY: "secret" },
    );

    const started = await child.nextRecord();
    assert.deepEqual(started.result, { event: "started", searchId: SEARCH_ID });
    const initialSnapshot = await host.waitForResponseRequest();
    host.release(initialSnapshot, [CANDIDATE_ONE]);
    const firstCandidateEvent = await child.nextRecord();
    const watchedCandidate = firstCandidateEvent.result?.candidate;
    assert.ok(watchedCandidate);
    assert.deepEqual(watchedCandidate, oneShotCandidate);

    const repeatedSnapshot = await host.waitForResponseRequest();
    host.release(repeatedSnapshot, [CANDIDATE_ONE, CANDIDATE_TWO, CANDIDATE_TWO]);
    const secondCandidateEvent = await child.nextRecord();
    const secondCandidate = secondCandidateEvent.result?.candidate;
    assert.ok(secondCandidate);
    assert.equal(secondCandidateEvent.result?.event, "candidate");
    assert.equal(secondCandidate.username, "bob");

    const reorderedSnapshot = await host.waitForResponseRequest();
    host.setSearchState("Completed");
    host.release(reorderedSnapshot, [CANDIDATE_TWO, CANDIDATE_ONE]);
    const finalSnapshot = await host.waitForResponseRequest();
    host.release(finalSnapshot, [CANDIDATE_TWO, CANDIDATE_ONE]);

    const ended = await child.nextRecord();
    assert.deepEqual(ended.result, {
      event: "ended",
      searchId: SEARCH_ID,
      reason: "completed",
      candidateCount: 2,
    });
    assert.notEqual(watchedCandidate.candidateId, secondCandidate.candidateId);
    const exit = await child.closed;
    assert.equal(exit.code, 0);
  },
);

test(
  "watch attached to a retained completed Search drains its Candidates before ending",
  { timeout: 20_000 },
  async (t) => {
    const host = await watchFixture(t, {
      searchState: "Completed",
      autoResponses: [[CANDIDATE_ONE]],
    });
    const child = streamingCli(t, ["search", "candidates", SEARCH_ID, "--watch"], {
      SLSKD_BASE_URL: host.url,
      SLSKD_API_KEY: "secret",
    });

    assert.deepEqual((await child.nextRecord()).result, { event: "started", searchId: SEARCH_ID });
    const candidate = await child.nextRecord();
    assert.equal(candidate.result?.event, "candidate");
    assert.equal(candidate.result?.candidate?.username, "alice");
    assert.deepEqual((await child.nextRecord()).result, {
      event: "ended",
      searchId: SEARCH_ID,
      reason: "completed",
      candidateCount: 1,
    });
    assert.equal((await child.closed).code, 0);
  },
);

test(
  "watch attached to an empty completed Search reports completion with zero Candidates",
  { timeout: 20_000 },
  async (t) => {
    const host = await watchFixture(t, { searchState: "Completed", autoResponses: [[]] });
    const child = streamingCli(t, ["search", "candidates", SEARCH_ID, "--watch"], {
      SLSKD_BASE_URL: host.url,
      SLSKD_API_KEY: "secret",
    });

    assert.deepEqual((await child.nextRecord()).result, { event: "started", searchId: SEARCH_ID });
    assert.deepEqual((await child.nextRecord()).result, {
      event: "ended",
      searchId: SEARCH_ID,
      reason: "completed",
      candidateCount: 0,
    });
    assert.equal((await child.closed).code, 0);
  },
);

test(
  "watch deadline ends successfully while idle between polls",
  { timeout: 20_000 },
  async (t) => {
    const host = await watchFixture(t, { autoResponses: [[]] });
    const child = streamingCli(
      t,
      [
        "search",
        "candidates",
        SEARCH_ID,
        "--watch",
        "--poll-interval-ms",
        "60000",
        "--watch-timeout-seconds",
        "1",
      ],
      { SLSKD_BASE_URL: host.url, SLSKD_API_KEY: "secret" },
    );

    assert.deepEqual((await child.nextRecord()).result, { event: "started", searchId: SEARCH_ID });
    assert.deepEqual((await child.nextRecord()).result, {
      event: "ended",
      searchId: SEARCH_ID,
      reason: "deadline",
      candidateCount: 0,
    });
    assert.equal((await child.closed).code, 0);
  },
);

test(
  "watch deadline ends successfully while an upstream response is still pending",
  { timeout: 20_000 },
  async (t) => {
    const host = await watchFixture(t);
    const child = streamingCli(
      t,
      ["search", "candidates", SEARCH_ID, "--watch", "--watch-timeout-seconds", "1"],
      { SLSKD_BASE_URL: host.url, SLSKD_API_KEY: "secret" },
    );

    assert.deepEqual((await child.nextRecord()).result, { event: "started", searchId: SEARCH_ID });
    await host.waitForResponseRequest();
    assert.deepEqual((await child.nextRecord()).result, {
      event: "ended",
      searchId: SEARCH_ID,
      reason: "deadline",
      candidateCount: 0,
    });
    assert.equal((await child.closed).code, 0);
  },
);

test(
  "watch deadline ends successfully while the response body is still being read",
  { timeout: 20_000 },
  async (t) => {
    const host = await watchFixture(t);
    const child = streamingCli(
      t,
      ["search", "candidates", SEARCH_ID, "--watch", "--watch-timeout-seconds", "1"],
      { SLSKD_BASE_URL: host.url, SLSKD_API_KEY: "secret" },
    );

    assert.deepEqual((await child.nextRecord()).result, { event: "started", searchId: SEARCH_ID });
    const response = await host.waitForResponseRequest();
    const streamed = host.streamReply();
    host.release(response, streamed);
    await streamed.bodyStarted.promise;
    assert.deepEqual((await child.nextRecord()).result, {
      event: "ended",
      searchId: SEARCH_ID,
      reason: "deadline",
      candidateCount: 0,
    });
    assert.equal((await child.closed).code, 0);
  },
);

test("an independent request timeout remains a typed failure", { timeout: 20_000 }, async (t) => {
  const host = await watchFixture(t);
  const child = streamingCli(
    t,
    [
      "--timeout-ms",
      "500",
      "search",
      "candidates",
      SEARCH_ID,
      "--watch",
      "--watch-timeout-seconds",
      "10",
    ],
    { SLSKD_BASE_URL: host.url, SLSKD_API_KEY: "secret" },
  );

  assert.deepEqual((await child.nextRecord()).result, { event: "started", searchId: SEARCH_ID });
  await host.waitForResponseRequest();
  assert.deepEqual(await child.nextRecord(), {
    ok: false,
    searchId: SEARCH_ID,
    error: { code: "TIMEOUT", message: "Request timed out after 500 ms." },
  });
  assert.equal((await child.closed).code, 8);
});

test(
  "SIGTERM during a response body read stops without a terminal event or mutation",
  { timeout: 20_000 },
  async (t) => {
    const host = await watchFixture(t);
    const child = streamingCli(t, ["search", "candidates", SEARCH_ID, "--watch"], {
      SLSKD_BASE_URL: host.url,
      SLSKD_API_KEY: "secret",
    });

    assert.deepEqual((await child.nextRecord()).result, { event: "started", searchId: SEARCH_ID });
    const response = await host.waitForResponseRequest();
    const streamed = host.streamReply();
    host.release(response, streamed);
    await streamed.bodyStarted.promise;
    child.child.kill("SIGTERM");
    assert.deepEqual(await child.closed.then(({ code, signal }) => ({ code, signal })), {
      code: 143,
      signal: null,
    });
    assert.deepEqual(
      child.recordsSeen
        .map((record) => record.result?.event)
        .filter((event) => event !== "progress"),
      ["started"],
    );
    assert.ok(host.requests.every((request) => request.method === "GET"));
  },
);

test(
  "SIGINT during an in-flight response stops without a terminal event",
  { timeout: 20_000 },
  async (t) => {
    const host = await watchFixture(t);
    const child = streamingCli(t, ["search", "candidates", SEARCH_ID, "--watch"], {
      SLSKD_BASE_URL: host.url,
      SLSKD_API_KEY: "secret",
    });

    assert.deepEqual((await child.nextRecord()).result, { event: "started", searchId: SEARCH_ID });
    await host.waitForResponseRequest();
    child.child.kill("SIGINT");
    assert.deepEqual(await child.closed.then(({ code, signal }) => ({ code, signal })), {
      code: 130,
      signal: null,
    });
    assert.deepEqual(
      child.recordsSeen
        .map((record) => record.result?.event)
        .filter((event) => event !== "progress")
        .filter(Boolean),
      ["started"],
    );
  },
);

test(
  "a missing Search on the final response request is a typed error after attachment",
  { timeout: 20_000 },
  async (t) => {
    const host = await watchFixture(t, { searchState: "Completed" });
    const child = streamingCli(t, ["search", "candidates", SEARCH_ID, "--watch"], {
      SLSKD_BASE_URL: host.url,
      SLSKD_API_KEY: "secret",
    });

    assert.deepEqual((await child.nextRecord()).result, { event: "started", searchId: SEARCH_ID });
    const finalResponses = await host.waitForResponseRequest();
    host.release(finalResponses, { httpStatus: 404 });
    assert.deepEqual(await child.nextRecord(), {
      ok: false,
      searchId: SEARCH_ID,
      error: { code: "MISSING_SEARCH", message: "No Search exists for the supplied searchId." },
    });
    assert.equal((await child.closed).code, 7);
  },
);

test(
  "watch reports missing and Expired Searches with the validated Search identifier",
  { timeout: 20_000 },
  async (t) => {
    const cases = [
      {
        name: "missing at attachment",
        options: { searchHttpStatus: 404 },
        code: "MISSING_SEARCH",
        message: "No Search exists for the supplied searchId.",
      },
      {
        name: "Expired at attachment",
        options: { searchState: "Expired" },
        code: "EXPIRED_SEARCH",
        message: "The Search has expired; create a fresh Search.",
      },
    ];
    for (const scenario of cases) {
      const host = await watchFixture(t, scenario.options);
      const child = streamingCli(t, ["search", "candidates", SEARCH_ID, "--watch"], {
        SLSKD_BASE_URL: host.url,
        SLSKD_API_KEY: "secret",
      });

      assert.deepEqual(
        await child.nextRecord(),
        {
          ok: false,
          searchId: SEARCH_ID,
          error: { code: scenario.code, message: scenario.message },
        },
        scenario.name,
      );
      assert.equal((await child.closed).code, 7, scenario.name);
    }
  },
);

test(
  "an Expired Search during observation is reported after prior records",
  { timeout: 20_000 },
  async (t) => {
    const host = await watchFixture(t);
    const child = streamingCli(
      t,
      ["search", "candidates", SEARCH_ID, "--watch", "--poll-interval-ms", "100"],
      { SLSKD_BASE_URL: host.url, SLSKD_API_KEY: "secret" },
    );

    assert.deepEqual((await child.nextRecord()).result, { event: "started", searchId: SEARCH_ID });
    const response = await host.waitForResponseRequest();
    host.release(response, []);
    host.setSearchState("Expired");
    assert.deepEqual(await child.nextRecord(), {
      ok: false,
      searchId: SEARCH_ID,
      error: { code: "EXPIRED_SEARCH", message: "The Search has expired; create a fresh Search." },
    });
    assert.deepEqual(
      child.recordsSeen
        .map((record) => record.result?.event)
        .filter((event) => event !== "progress")
        .filter(Boolean),
      ["started"],
    );
    assert.equal((await child.closed).code, 7);
  },
);

test("a malformed response list produces a typed watch error", { timeout: 20_000 }, async (t) => {
  const host = await watchFixture(t);
  const child = streamingCli(t, ["search", "candidates", SEARCH_ID, "--watch"], {
    SLSKD_BASE_URL: host.url,
    SLSKD_API_KEY: "secret",
  });

  assert.deepEqual((await child.nextRecord()).result, { event: "started", searchId: SEARCH_ID });
  const response = await host.waitForResponseRequest();
  host.release(response, {});
  assert.deepEqual(await child.nextRecord(), {
    ok: false,
    searchId: SEARCH_ID,
    error: { code: "REMOTE", message: "slskd returned an invalid Search response list." },
  });
  assert.equal((await child.closed).code, 7);
});

test(
  "a remote failure after a Candidate preserves prior output and emits no ended event",
  { timeout: 20_000 },
  async (t) => {
    const host = await watchFixture(t);
    const child = streamingCli(t, ["search", "candidates", SEARCH_ID, "--watch"], {
      SLSKD_BASE_URL: host.url,
      SLSKD_API_KEY: "secret",
    });

    assert.deepEqual((await child.nextRecord()).result, { event: "started", searchId: SEARCH_ID });
    const firstPoll = await host.waitForResponseRequest();
    host.release(firstPoll, [CANDIDATE_ONE]);
    const candidate = await child.nextRecord();
    assert.equal(candidate.result?.event, "candidate");
    assert.equal(candidate.result?.candidate?.username, "alice");

    const failedPoll = await host.waitForResponseRequest();
    host.release(failedPoll, { httpStatus: 500 });
    assert.deepEqual(await child.nextRecord(), {
      ok: false,
      searchId: SEARCH_ID,
      error: { code: "REMOTE", message: "slskd returned HTTP 500." },
    });
    assert.deepEqual(
      child.recordsSeen
        .map((record) => record.result?.event)
        .filter((event) => event !== "progress")
        .filter(Boolean),
      ["started", "candidate"],
    );
    assert.equal((await child.closed).code, 7);
  },
);

test(
  "authentication and compatibility failures retain typed envelopes",
  { timeout: 20_000 },
  async (t) => {
    for (const scenario of [
      { options: { auth: "not-secret" }, code: "AUTHENTICATION", exitCode: 4 },
      { options: { version: "0.1.0" }, code: "INCOMPATIBLE", exitCode: 5 },
    ]) {
      const host = await watchFixture(t, scenario.options);
      const child = streamingCli(t, ["search", "candidates", SEARCH_ID, "--watch"], {
        SLSKD_BASE_URL: host.url,
        SLSKD_API_KEY: "secret",
      });

      const failure = await child.nextRecord();
      assert.equal(failure.ok, false);
      assert.equal(failure.searchId, SEARCH_ID);
      assert.equal(failure.error?.code, scenario.code);
      assert.equal((await child.closed).code, scenario.exitCode);
    }
  },
);

test(
  "invalid watch options and illegal flag combinations fail clearly",
  { timeout: 20_000 },
  async (t) => {
    const host = await watchFixture(t);
    const invalidNumber = streamingCli(
      t,
      ["search", "candidates", SEARCH_ID, "--watch", "--poll-interval-ms", "99"],
      { SLSKD_BASE_URL: host.url, SLSKD_API_KEY: "secret" },
    );
    const noWatch = streamingCli(t, [
      "search",
      "candidates",
      SEARCH_ID,
      "--poll-interval-ms",
      "100",
    ]);
    const unrelatedWatch = streamingCli(t, ["search", "list", "--watch"]);

    assert.deepEqual(await invalidNumber.nextRecord(), {
      ok: false,
      error: {
        code: "INVALID_INPUT",
        message: "pollIntervalMs must be an integer from 100 to 60000.",
      },
    });
    assert.deepEqual(await noWatch.nextRecord(), {
      ok: false,
      error: { code: "INVALID_INPUT", message: "Watch options require search candidates --watch." },
    });
    assert.deepEqual(await unrelatedWatch.nextRecord(), {
      ok: false,
      error: { code: "INVALID_INPUT", message: "Watch options require search candidates --watch." },
    });
    assert.deepEqual(
      [
        (await invalidNumber.closed).code,
        (await noWatch.closed).code,
        (await unrelatedWatch.closed).code,
      ],
      [2, 2, 2],
    );
  },
);

test(
  "a closed stdout consumer stops observation without an unhandled pipe error or mutation",
  { timeout: 20_000 },
  async (t) => {
    const host = await watchFixture(t);
    const child = streamingCli(t, ["search", "candidates", SEARCH_ID, "--watch"], {
      SLSKD_BASE_URL: host.url,
      SLSKD_API_KEY: "secret",
    });

    assert.deepEqual((await child.nextRecord()).result, { event: "started", searchId: SEARCH_ID });
    const pendingResponse = await host.waitForResponseRequest();
    child.closeStdout();
    host.release(pendingResponse, [CANDIDATE_ONE]);
    assert.equal((await child.closed).code, 0);
    assert.deepEqual(
      child.recordsSeen
        .map((record) => record.result?.event)
        .filter((event) => event !== "progress"),
      ["started"],
    );
    assert.ok(host.requests.every((request) => request.method === "GET"));
  },
);

test(
  "watch finishes a blocked progress write before requesting Search responses",
  { timeout: 20_000 },
  async (t) => {
    const host = await watchFixture(t, { searchState: `InProgress${" ".repeat(1_000_000)}` });
    const child = streamingCli(t, ["search", "candidates", SEARCH_ID, "--watch"], {
      SLSKD_BASE_URL: host.url,
      SLSKD_API_KEY: "secret",
    });
    child.child.stdout.pause();

    await host.waitForRequest("GET", `/api/v0/searches/${SEARCH_ID}`);
    await new Promise((resolve) => setTimeout(resolve, 300));
    assert.equal(
      host.requests.filter(({ path }) => path.endsWith("/responses")).length,
      0,
      "progress output must finish before fetching Candidates",
    );
    child.closeStdout();
    const exit = await child.closed;
    assert.equal(exit.code, 0, exit.stderr);
    assert.equal(exit.stderr, "");
    assert.ok(host.requests.every(({ method }) => method === "GET"));
  },
);

test(
  "watch reports live counts and idle heartbeats before buffered final Candidates",
  { timeout: 20_000 },
  async (t) => {
    const host = await watchFixture(t);
    host.setSearchProgress({ responseCount: 0, fileCount: 0, lockedFileCount: 0 });
    const child = streamingCli(
      t,
      ["search", "candidates", SEARCH_ID, "--watch", "--poll-interval-ms", "100"],
      { SLSKD_BASE_URL: host.url, SLSKD_API_KEY: "secret" },
    );

    assert.equal((await child.nextRecord(true)).result?.event, "started");
    const progress = (
      state: string,
      responseCount: number,
      fileCount: number,
      lockedFileCount: number,
    ) => ({
      ok: true,
      result: {
        event: "progress",
        searchId: SEARCH_ID,
        state,
        responseCount,
        fileCount,
        lockedFileCount,
      },
    });
    assert.deepEqual(await child.nextRecord(true), progress("InProgress", 0, 0, 0));
    const initial = await host.waitForResponseRequest();
    host.setSearchProgress({ responseCount: 2, fileCount: 10, lockedFileCount: 3 });
    host.release(initial, []);
    assert.deepEqual(await child.nextRecord(true), progress("InProgress", 2, 10, 3));
    const updated = await host.waitForResponseRequest();
    host.release(updated, []);
    assert.deepEqual(await child.nextRecord(true), progress("InProgress", 2, 10, 3));
    assert.equal(child.alive, true, "unchanged counts must not end observation");
    assert.equal(
      child.recordsSeen.some((r) => r.result?.event === "candidate"),
      false,
    );

    const idle = await host.waitForResponseRequest();
    host.setSearchState("Completed, TimedOut");
    host.release(idle, []);
    assert.deepEqual(await child.nextRecord(true), progress("Completed, TimedOut", 2, 10, 3));
    const final = await host.waitForResponseRequest();
    host.release(final, [CANDIDATE_ONE]);
    assert.equal((await child.nextRecord(true)).result?.event, "candidate");
    assert.deepEqual((await child.nextRecord(true)).result, {
      event: "ended",
      searchId: SEARCH_ID,
      reason: "completed",
      candidateCount: 1,
    });
    assert.equal((await child.closed).code, 0);
  },
);

test("watch reports unavailable counts as null", { timeout: 20_000 }, async (t) => {
  const host = await watchFixture(t, { searchState: "Completed", autoResponses: [[]] });
  const child = streamingCli(t, ["search", "candidates", SEARCH_ID, "--watch"], {
    SLSKD_BASE_URL: host.url,
    SLSKD_API_KEY: "secret",
  });
  assert.equal((await child.nextRecord(true)).result?.event, "started");
  assert.deepEqual((await child.nextRecord(true)).result, {
    event: "progress",
    searchId: SEARCH_ID,
    state: "Completed",
    responseCount: null,
    fileCount: null,
    lockedFileCount: null,
  });
  assert.equal((await child.nextRecord(true)).result?.event, "ended");
  assert.equal((await child.closed).code, 0);
});
