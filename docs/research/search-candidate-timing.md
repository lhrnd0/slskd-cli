# When search candidates appear in slskd 0.26.2

SLSKD-3 compares live search progress, REST candidate availability, and CLI watch events on private Soulfind and public Soulseek.

## Method

- Build the CLI and run `check` with the selected connection profile. Clear `SLSKD_CLI_API_URL`, `SLSKD_CLI_API_KEY`, and `SLSKD_CLI_TIMEOUT_MS`.
- Start each fresh search with `search create --query '<query>' --lifetime-seconds 60`. When creation returns the search identifier, start the watcher immediately.
  Run `search candidates <searchId> --watch --poll-interval-ms 250 --watch-timeout-seconds 90`.
- In parallel, poll the same slskd instance. In each cycle, get `/api/v0/searches/<searchId>` for the state.
  Get `/api/v0/searches/<searchId>/responses`, then get state again. Target 250 ms between cycle starts.
  Start the final response request at least five seconds after the first observed `Completed` state.
- Use one monotonic clock per run. Set zero just before starting the create command. Timestamp REST request starts, complete REST body receipt, and CLI line receipt. The CLI includes startup time before its first watch event.
- Compare REST and watch candidates by peer username, remote path, and byte size. Include both `files` and `lockedFiles`. Publish only per-run ordinal numbers for candidate identities.

A nonempty REST snapshot shows publication during collection when both surrounding state reads lack `Completed`.
Several such snapshots with new candidates show incremental publication.
A snapshot bracketed by an in-progress state and `Completed` leaves the order uncertain.
A run is inconclusive if it has no candidates or never shows an in-progress state.
Repeat a case if its event order or delivery outcome differs from other runs in the same mode.

## Private Soulfind

Fresh measurements are pending. Use at least two sharing peers with distinct indexed files that match the same query.
Stagger the peer responses so REST can observe separate increases in `fileCount` during `InProgress`.

Each usable private run must show at least two such increases and end with at least two distinct REST candidates.
Record runs that fall short as inconclusive and repeat until there are three usable runs.
Record when each candidate appears, including if all candidates appear together at finalization.

## Public Soulseek

No public search started. This checkout had no public slskd configuration or connection profile.
`pnpm slskd-server public setup` generated the local YAML template. Its Soulseek username and password still need values.
The template names `vps.slsknet.org:2271`. Its upstream connection and running version remain unverified.
There are zero public timelines. The public case and the comparison across modes remain open.

## Evidence format

Each trace is newline-delimited JSON. For each `poll`, `before` and `after` preserve the raw state and three counts.
The `responses` record contains the response and distinct candidate totals. Its `firstIds` field lists candidate ordinals new to REST in that poll.
Each `watch` record contains the event, elapsed time, and its counts or candidate ordinal where applicable.
The `summary` lists the final REST candidate set and the differences from the watch set.
It also lists ordinals that first appeared in REST after `ended`.
Trace timestamps are in milliseconds. Report tables use seconds. Count triplets are `responseCount / fileCount / lockedFileCount`.

## Source context and limits

slskd updates search counts during collection and saves the final response list in a separate write.
The search state can include `Completed` before the response list is available.
The watcher reads one response snapshot after it sees `Completed`. It then emits `ended`. [slskd 0.26.2 search service](https://github.com/slskd/slskd/blob/0.26.2/src/slskd/Search/SearchService.cs#L272-L361), [CLI watch command](../commands/search.md#watch-events).

The measurements will record when each reader sees a result. The exact commit time remains outside the measurements.
The 250 ms polls can miss a short window between those writes. CLI line receipt also includes process and I/O delay.
Results apply to the tested version, connection profiles, queries, and observed response volumes.
