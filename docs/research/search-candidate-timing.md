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

On 2026-12-16, the built CLI at `fb298e3` reported slskd `0.26.2.0` and upstream `soulfind:2242`.
The private client and sharing peer both logged in. `pnpm slskd-server share` confirmed the index contains `slskd-server-sample.txt`.
Each run used the query `slskd server sample` and returned the indexed sample.

| Event, seconds from capture start               | [`private-1`](search-candidate-timing/private-1.ndjson) | [`private-2`](search-candidate-timing/private-2.ndjson) | [`private-3`](search-candidate-timing/private-3.ndjson) | [`private-4`](search-candidate-timing/private-4.ndjson) |
| ----------------------------------------------- | ------------------------------------------------------: | ------------------------------------------------------: | ------------------------------------------------------: | ------------------------------------------------------: |
| Create returned                                 |                                                   0.507 |                                                   0.351 |                                                   0.343 |                                                   0.371 |
| First REST `InProgress` state                   |                                                   0.571 |                                                   0.374 |                                                   0.366 |                                                   0.395 |
| First CLI `progress` with 1 / 1 / 0             |                                                   0.758 |                                                   0.596 |                                                   0.841 |                                                   1.146 |
| First REST state with 1 / 1 / 0                 |                                                   0.761 |                                                   0.606 |                                                   0.850 |                                                   1.132 |
| Last empty REST snapshot                        |                                                  60.695 |                                                  60.511 |                                                  60.548 |                                                  60.669 |
| First REST `Completed, TimedOut` state          |                                                  60.940 |                                                  60.758 |                                                  60.792 |                                                  60.917 |
| First nonempty REST snapshot                    |                                                  60.952 |                                                  60.761 |                                                  60.796 |                                                  60.920 |
| First CLI `Completed, TimedOut` state           |                                                  60.954 |                                                  60.769 |                                                  60.789 |                                                  60.947 |
| CLI emits candidate 1                           |                                                  60.958 |                                                  60.773 |                                                  60.800 |                                                  60.953 |
| CLI `ended` with one candidate                  |                                                  60.958 |                                                  60.774 |                                                  60.802 |                                                  60.954 |
| Final REST snapshot                             |                                                  65.958 |                                                  65.777 |                                                  65.813 |                                                  65.950 |
| Final REST request after first REST `Completed` |                                                   5.015 |                                                   5.016 |                                                   5.019 |                                                   5.028 |

All four runs began in `InProgress` with counts of 0 / 0 / 0.
The counts rose to 1 / 1 / 0 during collection while REST snapshots stayed empty.
In every run, both state reads around the first nonempty snapshot reported `Completed, TimedOut`.
Each run had 262 REST cycles. The median interval between cycle starts was 251 ms to the nearest millisecond.
The candidate first appeared at finalization in each trace. Multiple-candidate publication remains untested.

The watcher emitted the same candidate that appeared in the final REST snapshot in every run.
REST showed zero new candidates after `ended`. All four runs were usable and agreed on observed publication at finalization and candidate delivery.
The private `slskd-server` commands and live captures completed without errors.

In runs 1 and 2, REST first showed a candidate before CLI progress reported `Completed`.
In run 3, CLI progress reported `Completed` before REST first showed a candidate.
Run 4 repeated the same query and settings. REST showed a candidate before the CLI reported `Completed`, as in runs 1 and 2.
The two readers poll independently. Their order of observation can vary within the same finalization period.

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

These observations measure when each reader sees a result. They do not give the exact time slskd commits its state or responses.
The 250 ms polls can miss a short window between those writes. CLI line receipt also includes process and I/O delay.
Results apply to the tested version, connection profiles, queries, and observed response volumes.
