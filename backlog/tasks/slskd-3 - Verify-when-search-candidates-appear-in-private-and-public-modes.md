---
id: SLSKD-3
title: Verify when search candidates appear in private and public modes
status: Done
assignee:
  - '@codex'
created_date: '2026-12-16T14:19:15Z'
updated_date: '2026-12-16T16:34:08Z'
labels:
  - ready-for-agent
dependencies: []
references:
  - >-
    https://github.com/slskd/slskd/blob/0.26.2/src/slskd/Search/SearchService.cs#L248-L327
documentation:
  - docs/research/search-filtering.md
  - docs/development/slskd-server.md
  - docs/commands/search.md
  - docs/research/search-candidate-timing.md
type: spike
ordinal: 7000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
## Problem Statement

I expect candidates to appear while a search runs. The CLI watcher may only show progress counts until slskd publishes candidates. I need live evidence for both private Soulfind and public Soulseek before relying on either behavior.

## Solution

Observe each live search through the built CLI watcher and the slskd REST API. Compare when counts rise, when the state includes Completed, and when candidates first appear. Write a standalone Markdown research report under `docs/research/` and link it from this task. Include the method, timelines for both modes, findings, and limits. Include enough evidence for a later reviewer to assess the findings. Document any issues encountered with `slskd-server` or other tooling. For each issue, record the symptom, any workaround, and its effect on the runs or evidence. If no issues occur, record that in the report.

## User Stories

1. As a CLI user, I want to observe a fresh search, so that I can see when candidates first appear.
2. As a CLI user, I want timestamps for search states, so that I can tell when collection ends.
3. As a CLI user, I want progress counts, so that I can see when slskd reports peer responses.
4. As a CLI user, I want timestamped REST response snapshots, so that I can tell when slskd exposes candidates.
5. As a CLI user, I want timestamped candidate events, so that I can see when the watcher emits each candidate.
6. As a CLI user, I want to compare candidate events with REST snapshots, so that I can identify a batch.
7. As a CLI user, I want REST polls after Completed, so that I can see whether candidates appear during finalization.
8. As a CLI user, I want to compare the watch output with the final REST snapshot, so that I can detect missed candidates.
9. As a maintainer, I want three usable private Soulfind runs, so that I can observe progress as several matching files arrive.
10. As a maintainer, I want three usable public Soulseek runs, so that I can check timing on the configured public network.
11. As a maintainer, I want the same slskd version and search lifetime in both modes, so that I can compare event order.
12. As a maintainer, I want separate evidence for each mode, so that I can see any differences.
13. As a maintainer, I want inconclusive runs identified, so that I can judge the strength of the result.
14. As a maintainer, I want conflicting timelines preserved, so that I can review what differed.
15. As a reviewer, I want a standalone research report, so that I can assess the evidence later.

## Implementation Decisions

- Use slskd 0.26.2 in both modes. Confirm each instance connects to its intended upstream before starting the runs.
- Use the selected mode's connection profile. Clear inherited connection overrides that could point the CLI to another instance.
- Give each fresh search a 60-second search lifetime. Attach the watcher as soon as search creation returns the search identifier.
- Poll REST every 250 ms. Read search state before and after each response snapshot to identify polls that cross completion.
- Record elapsed timestamps, the raw state, responseCount, fileCount, lockedFileCount, and when each REST candidate first appears.
- Record the CLI progress, candidate, and ended events with elapsed timestamps.
- Continue REST polling for five seconds after the first state that includes Completed. Compare candidate identities in watch output and the final REST snapshot.
- On private Soulfind, index distinct matching files across at least two sharing peers. Stagger their responses so the file count can rise in separate observations.
- Use a query that reliably returns multiple candidates on public Soulseek.
- Compare the order of events across modes. The search query, candidate volume, and peer response times may differ.

## Testing Decisions

- Observe external behavior at two existing boundaries. Use the built CLI for watch events and slskd REST for state and response snapshots.
- Use a real slskd instance in each mode. Follow the project's private Soulfind workflow with the multi-file setup.
- Require three usable runs per mode. Treat zero-match runs and runs without an observed in-progress state as inconclusive.
- A private run needs at least two distinct candidates in the final REST snapshot. It also needs at least two observed `fileCount` increases during `InProgress`.
- Treat private runs that fall short as inconclusive. Record candidate publication timing even when all candidates appear at finalization.
- If a nonempty REST snapshot falls between two state reads without Completed, the run shows candidates before completion.
- If new candidates appear in multiple pre-completion REST snapshots, the run shows incremental publication. One snapshot can produce several CLI candidate events.
- If counts rise during collection and candidates appear together at finalization, the run supports publication in a final batch.
- If the watcher ends before REST exposes candidates, record the difference and which candidates the watcher missed.
- If runs differ, keep both timelines and repeat the case that differed.

## Out of Scope

Changes to the CLI watcher, slskd, search filtering, and transfer behavior. Public Soulseek remains an explicit local development check.

## Further Notes

slskd owns search state and retention. The 60-second search lifetime controls collection. The watcher has a separate timeout.

The slskd 0.26.2 source shows separate writes for search state and the final responses. Live measurements will show which order the CLI and REST observers can see.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Three usable search timelines exist for private Soulfind and three for public Soulseek using slskd 0.26.2 and a 60-second search lifetime.
- [x] #2 Each timeline includes timestamped search states and counts, REST candidate availability through five seconds after Completed, and CLI watch events.
- [x] #3 The report states when candidates first appeared in each mode and whether REST showed additional candidates after the watcher ended.
- [x] #4 The report identifies inconclusive runs and retains conflicting timelines while repeating the cases that differ.
- [x] #5 A standalone Markdown research report under docs/research/ is linked from this task and records the method, per-mode timelines, findings, and limits for later assessment.
- [x] #6 The report records any slskd-server or tooling issues, including the symptom, any workaround, and the effect on runs or evidence.
- [x] #7 Each usable private run shows at least two observed fileCount increases during InProgress and at least two distinct candidates in the final REST snapshot.
- [x] #8 For each usable run, distinguish rising counts during collection from candidate availability. Record whether REST exposes any candidate and whether the CLI emits any candidate before Completed.
- [x] #9 Identify the REST routes that expose search state and counts. Compare the same search across the list, detail, detail with includeResponses=true, and responses routes during collection and at finalization.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Verify the connection profiles and upstream connections. Index matching files across at least two private sharing peers.
2. Capture three usable timelines per mode. Stagger private peer responses and verify separate fileCount increases during InProgress.
3. Reconcile candidate identities and publish the timelines, findings, and limits.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
The private evidence was cleared because the setup used one matching file. Fresh multi-candidate timelines are pending.

A manual public Soulseek search for `melchior` showed 215 files plus 27 locked from 35 users while the web UI still showed the search running. The completed view showed individual files. This records visible progress before the web UI lists candidates. Timestamped REST and CLI captures still need to establish when slskd exposes candidates through those interfaces.

Four private and six public runs qualified. All used slskd 0.26.2 and requested a 60-second lifetime. Private response separation, public response limits, and observer timing variation are documented in the report.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Counts rose during collection in both modes. Both REST routes that expose candidates and the CLI watcher first observed them at finalization. The watcher matched every final REST candidate set. See docs/research/search-candidate-timing.md and its ten traces. Lint, formatting, typechecking, and the Vitest suite passed.
<!-- SECTION:FINAL_SUMMARY:END -->
