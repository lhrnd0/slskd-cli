# When search candidates appear in slskd 0.26.2

SLSKD-3 measured when live search counts and individual candidates appear on private Soulfind and public Soulseek.

## Findings

- **Private Soulfind.** All three runs and one repeat showed two `fileCount` increases during `InProgress`. Both candidates appeared together at finalization.
- **Public Soulseek.** Counts rose during collection. REST and the watcher first exposed candidates at finalization, both at the response limit and after a timeout.
- **Watcher coverage.** The watcher emitted every candidate in the final REST snapshot in each run. Some independent REST requests first observed the same batch after the watcher ended.

## Method

Both slskd instances reported version `0.26.2.0` on December 16, 2026. The `slskd-server` startup checks confirmed login to `soulfind:2242` and `vps.slsknet.org:2271`.
Each CLI invocation used the selected connection profile. The capture cleared `SLSKD_CLI_API_URL`, `SLSKD_CLI_API_KEY`, and `SLSKD_CLI_TIMEOUT_MS`.

1. Start a fresh search with `search create --query '<query>' --lifetime-seconds 60`.
2. When creation returns its search identifier, start `search candidates <searchId> --watch --poll-interval-ms 250 --watch-timeout-seconds 90`.
3. In parallel, poll REST every 250 ms. Read detail, then `/responses`, then detail again. Poll list and detail with `includeResponses=true` after the second detail read.
4. Use the earliest `Completed` receipt time from the two detail reads that bracket each `/responses` request.
   Start the final `/responses` request at least five seconds after that time. The tables show this interval for every run.
5. Compare each watcher candidate against the final REST snapshot by peer username, remote path, and byte size. Include unlocked and locked files.

Each run uses one monotonic clock. Time zero is just before the create command starts.
The traces timestamp both REST request start and body receipt. They timestamp receipt of each watcher line.
The tables show receipt times in seconds. Count triplets show `responseCount / fileCount / lockedFileCount`.
Across runs, the median interval between REST poll starts ranged from 250.5 to 250.8 ms. The longest interval was 284.8 ms.

Treat a run with zero final candidates or no observed `InProgress` state as inconclusive.
A private run also needs two observed `fileCount` increases during `InProgress` and two distinct final candidates.
A nonempty `/responses` snapshot bracketed by two non-completed states would show availability before `Completed`.
If the bracket crosses completion, the order is uncertain. For the CLI, use its own `progress` and `candidate` event order.

## Private Soulfind

Two sharing peers joined the same private Soulfind service. The first shared `slskdtimingqfax-alpha.txt`. The second shared `slskdtimingqfax-beta.txt`.
Each peer’s share index showed its file. All four runs searched for `slskdtimingqfax`.
The second peer ran in a separate Docker Compose project on the same private network.
Each run paused that peer before creation and resumed it two seconds after starting the watcher process.
The first peer remained available throughout each run.

| Event or count                                | [`private-1`](search-candidate-timing/private-1.ndjson) | [`private-2`](search-candidate-timing/private-2.ndjson) | [`private-3`](search-candidate-timing/private-3.ndjson) | [`private-4`](search-candidate-timing/private-4.ndjson) |
| --------------------------------------------- | ------------------------------------------------------: | ------------------------------------------------------: | ------------------------------------------------------: | ------------------------------------------------------: |
| Create returned                               |                                                   0.486 |                                                   0.341 |                                                   0.333 |                                                   0.288 |
| CLI `started`                                 |                                                   0.814 |                                                   0.628 |                                                   0.603 |                                                   0.546 |
| First REST `InProgress`                       |                                                   0.529 |                                                   0.364 |                                                   0.356 |                                                   0.314 |
| First REST `1 / 1 / 0`                        |                                                   1.242 |                                                   0.846 |                                                   0.841 |                                                   0.798 |
| First REST `2 / 2 / 0`                        |                                                   2.747 |                                                   2.606 |                                                   2.598 |                                                   2.551 |
| First positive CLI progress                   |                                       1.330 (1 / 1 / 0) |                                       0.907 (1 / 1 / 0) |                                       0.866 (1 / 1 / 0) |                                       0.804 (1 / 1 / 0) |
| Last empty `/responses`                       |                                                  62.474 |                                                  62.328 |                                                  62.405 |                                                  62.319 |
| First REST `Completed`                        |                                                  62.721 |                                                  62.574 |                                                  62.659 |                                                  62.555 |
| First nonempty `/responses`                   |                                                  62.729 |                                                  62.580 |                                                  62.665 |                                                  62.559 |
| First nonempty expanded detail                |                                                  62.739 |                                                  62.595 |                                                  62.688 |                                                  62.570 |
| First CLI `Completed`                         |                                                  62.768 |                                                  62.775 |                                                  62.641 |                                                  62.733 |
| First CLI candidate                           |                                                  62.773 |                                                  62.785 |                                                  62.661 |                                                  62.741 |
| CLI `ended`                                   |                                                  62.773 |                                                  62.785 |                                                  62.662 |                                                  62.741 |
| Final REST snapshot                           |                                                  67.736 |                                                  67.589 |                                                  67.680 |                                                  67.582 |
| Final REST request after first `Completed`    |                                                   5.013 |                                                   5.013 |                                                   5.017 |                                                   5.024 |
| Final state counts                            |                                               2 / 2 / 0 |                                               2 / 2 / 0 |                                               2 / 2 / 0 |                                               2 / 2 / 0 |
| CLI candidates / final REST candidates        |                                                   2 / 2 |                                                   2 / 2 |                                                   2 / 2 |                                                   2 / 2 |
| First seen through `/responses` after `ended` |                                                       0 |                                                       0 |                                                       2 |                                                       0 |

Each run began at `0 / 0 / 0`. Both response-bearing routes stayed empty during `InProgress`, including after the second count increase.
Both detail reads around each first nonempty `/responses` snapshot reported `Completed, TimedOut`.
The watcher emitted its two candidates after its own completed progress event. Each REST route first observed both candidates together.
In run 3, both response-bearing REST routes first observed the same two candidates after the watcher ended.
In the repeat, run 4, both routes observed both candidates before the watcher ended. The final sets matched in both runs.

## Public Soulseek

The first three runs used `melchior`. They reached the response limit early even though each start requested a 60-second search lifetime.
The next three runs used `melchior productions no disco future`. These three runs form the public timeout comparison.
The response-limit runs provide a second comparison under the same configured lifetime.

### Response limit

| Event or count                                | [`public-1`](search-candidate-timing/public-1.ndjson) | [`public-2`](search-candidate-timing/public-2.ndjson) | [`public-3`](search-candidate-timing/public-3.ndjson) |
| --------------------------------------------- | ----------------------------------------------------: | ----------------------------------------------------: | ----------------------------------------------------: |
| Create returned                               |                                                 0.448 |                                                 0.396 |                                                 0.289 |
| CLI `started`                                 |                                                 0.737 |                                                 0.774 |                                                 0.722 |
| First REST `InProgress`                       |                                                 0.490 |                                                 0.425 |                                                 0.316 |
| First positive REST counts                    |                                     2.220 (1 / 1 / 0) |                                     1.164 (1 / 1 / 0) |                                     0.793 (1 / 1 / 0) |
| First positive CLI progress                   |                                     2.340 (1 / 1 / 0) |                                     1.311 (1 / 1 / 0) |                               0.993 (114 / 856 / 219) |
| Last empty `/responses`                       |                                                 4.239 |                                                 1.417 |                                                 1.047 |
| First REST `Completed`                        |                                                 4.480 |                                                 1.673 |                                                 1.295 |
| First nonempty `/responses`                   |                                                 4.579 |                                                 1.722 |                                                 1.318 |
| First nonempty expanded detail                |                                                 4.647 |                                                 1.801 |                                                 1.344 |
| First CLI `Completed`                         |                                                 4.450 |                                                 1.655 |                                                 1.253 |
| First CLI candidate                           |                                                 4.547 |                                                 1.709 |                                                 1.296 |
| CLI `ended`                                   |                                                 4.618 |                                                 1.773 |                                                 1.372 |
| Final REST snapshot                           |                                                 9.524 |                                                 6.701 |                                                 6.321 |
| Final REST request after first `Completed`    |                                                 5.021 |                                                 5.015 |                                                 5.014 |
| Final state counts                            |                                      252 / 2996 / 654 |                                      250 / 2325 / 402 |                                      250 / 2113 / 703 |
| CLI candidates / final REST candidates        |                                           3614 / 3614 |                                           2727 / 2727 |                                           2816 / 2816 |
| First seen through `/responses` after `ended` |                                                     0 |                                                     0 |                                                     0 |

All three first nonempty `/responses` snapshots had `Completed, ResponseLimitReached` on both sides of the bracket.
The watcher emitted candidates after its completed progress event in each run.
Public run 1 had 252 in the final `responseCount` and 249 response records on both response-bearing routes.
All 3,614 candidates from those records matched the watcher’s candidates.
Runs 2 and 3 had 250 in both the count and the number of response records.
In runs 1 and 2, expanded detail first observed the same batch after the watcher ended. The `/responses` snapshots already held those candidates.

### Timeout

| Event or count                                | [`public-focused`](search-candidate-timing/public-focused.ndjson) | [`public-focused-2`](search-candidate-timing/public-focused-2.ndjson) | [`public-focused-3`](search-candidate-timing/public-focused-3.ndjson) |
| --------------------------------------------- | ----------------------------------------------------------------: | --------------------------------------------------------------------: | --------------------------------------------------------------------: |
| Create returned                               |                                                             0.460 |                                                                 0.382 |                                                                 0.366 |
| CLI `started`                                 |                                                             0.773 |                                                                 0.626 |                                                                 0.655 |
| First REST `InProgress`                       |                                                             0.496 |                                                                 0.408 |                                                                 0.399 |
| First positive REST counts                    |                                                2.221 (1 / 10 / 0) |                                                    1.396 (1 / 16 / 0) |                                                    1.638 (1 / 12 / 0) |
| First positive CLI progress                   |                                                2.314 (1 / 10 / 0) |                                                    1.409 (1 / 16 / 0) |                                                    1.746 (1 / 12 / 0) |
| Last empty `/responses`                       |                                                            65.434 |                                                                82.675 |                                                                83.236 |
| First REST `Completed`                        |                                                            65.688 |                                                                82.918 |                                                                83.491 |
| First nonempty `/responses`                   |                                                            65.701 |                                                                82.924 |                                                                83.503 |
| First nonempty expanded detail                |                                                            65.709 |                                                                82.935 |                                                                83.539 |
| First CLI `Completed`                         |                                                            65.652 |                                                                83.004 |                                                                83.498 |
| First CLI candidate                           |                                                            65.681 |                                                                83.010 |                                                                83.521 |
| CLI `ended`                                   |                                                            65.700 |                                                                83.017 |                                                                83.549 |
| Final REST snapshot                           |                                                            70.947 |                                                                87.950 |                                                                88.506 |
| Final REST request after first `Completed`    |                                                             5.248 |                                                                 5.026 |                                                                 5.009 |
| Final state counts                            |                                                     37 / 452 / 62 |                                                         38 / 477 / 62 |                                                         38 / 471 / 62 |
| CLI candidates / final REST candidates        |                                                         514 / 514 |                                                             539 / 539 |                                                             533 / 533 |
| First seen through `/responses` after `ended` |                                                               514 |                                                                     0 |                                                                     0 |

All three first nonempty `/responses` snapshots had `Completed, TimedOut` on both sides of the bracket.
The watcher emitted candidates after its completed progress event in each run.
In the first focused run, both REST routes first observed all 514 candidates after the watcher ended.
The watcher reported `Completed` at 65.652 seconds and emitted its first candidate at 65.681 seconds.
The independent REST reader first received `Completed` at 65.688 seconds.
In the next two runs, both routes observed the candidates before the watcher ended. All three final sets matched the watcher.

### Earlier web UI observation

A manual `melchior` search showed 215 files plus 27 locked from 35 users while it was running.
The completed view showed individual file rows. This records the order in the web UI.
A separate completed REST check found `38 / 254 / 27` in the list and both detail views.
Both response-bearing routes returned 38 response records in that check.

## REST route comparison

| GET route                                     | During collection                                       | At finalization                                                                                   |
| --------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `/api/v0/searches`                            | Each search lists its state and counts.                 | Shows the completed state and counts. Its responses array stays empty.                            |
| `/api/v0/searches/{id}`                       | Reports the same search state and counts.               | Shows the completed state and counts. Its responses array stays empty.                            |
| `/api/v0/searches/{id}?includeResponses=true` | Reports state and counts with an empty responses array. | Adds response records and their candidates.                                                       |
| `/api/v0/searches/{id}/responses`             | Returns an empty array.                                 | Returns response records and their candidates. The array has no search state or aggregate counts. |

The three state routes agreed on the final state and counts of each search.
During collection, their reads could fall on opposite sides of a count update.
The plain detail route recorded the first positive counts in all ten runs. The capture requests that route first in each poll.
The list and expanded detail reads ran in parallel. Their receipt order varied.
The two response-bearing routes agreed on the final candidate sets.
Their first-observed timestamps reflect request order, response time, and the polling interval.

[slskd 0.26.2 search routes](https://github.com/slskd/slskd/blob/0.26.2/src/slskd/Search/API/Controllers/SearchesController.cs#L124-L187)

## Inconclusive runs and tooling

- Earlier private trials used a single matching file. The two-candidate comparison uses the new runs with two indexed sharing peers.
- All ten new captures qualified. The private and public sections keep the cases where the readers observed the batch in different orders.
- The original capture helper lacked the list and expanded detail reads. The helper added both before the new runs. It records both reads in each trace.
- The earliest new traces omit the default detail response array shape. Later runs recorded that field and observed an empty array throughout.
- `slskd-server` starts one sharing peer per checkout. A separate Compose peer provided the second indexed match. Pausing that peer separated the count increases.
- The public template needs a Soulseek username and password in `.local/slskd-server/public/slskd.yml`.
  A new test account can use an unused username and a generated password. This capture used the configured account after confirming login.
- Both instances passed startup and version checks. No `slskd-server` failure interrupted a capture.

## Evidence and limits

Each linked trace is newline-delimited JSON. It contains every captured REST poll and CLI watch event.
`before` and `after` contain raw state and counts. `responses` contains the response and distinct candidate totals.
`list` and `detailWithResponses` contain the extra route reads.
`ids` lists the candidate ordinals when a route’s set changes. If a snapshot omits `ids`, its set is unchanged.
`firstIds` lists ordinals first observed through `/responses` in that poll.
The summary lists the final REST candidates, differences from the watcher, and `/responses` ordinals first observed after `ended`.

slskd updates counts during collection and writes the final responses separately from the completed state.
The watcher issues one final response request after its own completed progress event.
The ordering of those operations leaves a window where the watcher can miss candidates.

[slskd 0.26.2 search service](https://github.com/slskd/slskd/blob/0.26.2/src/slskd/Search/SearchService.cs#L248-L332), [CLI watch events](../commands/search.md#watch-events)

A 60-second search lifetime sets an inactivity timeout from the last peer response. The response limit can end collection sooner.

[slskd dependency version](https://github.com/slskd/slskd/blob/0.26.2/src/slskd/slskd.csproj#L68), [Soulseek.NET search options](https://github.com/jpdillingham/Soulseek.NET/blob/10.0.2/src/Options/SearchOptions.cs#L113-L126)

The polls can miss a short gap between slskd’s writes. Watcher line receipt also includes process and I/O delay.
The observations cover this slskd version, these queries, and these response volumes.
The private pause controls the test peer’s timing. It gives no evidence about typical peer response delays.
The web UI receives progress from SignalR. [Search SignalR research](search-signalr.md)
