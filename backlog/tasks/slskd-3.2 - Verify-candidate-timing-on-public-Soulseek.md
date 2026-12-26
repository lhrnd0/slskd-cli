---
id: SLSKD-3.2
title: Verify candidate timing on public Soulseek
status: Done
assignee:
  - '@codex'
created_date: '2026-12-16T14:27:47Z'
updated_date: '2026-12-16T16:33:14Z'
labels:
  - ready-for-agent
dependencies: []
parent_task_id: SLSKD-3
type: spike
ordinal: 9000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
## Parent

SLSKD-3 — Verify when search candidates appear in private and public modes

## What to build

Confirm the public slskd instance connects to its configured Soulseek upstream. Use a query that returns multiple candidates to capture live evidence for the research report.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The public connection profile points to the verified Soulseek instance and the query returns multiple candidates.
- [x] #2 Three usable timelines use slskd 0.26.2 and a 60-second search lifetime. Record zero-match runs and runs with no observed in-progress state as inconclusive.
- [x] #3 Each timeline records elapsed times, search states and counts, REST candidate availability, and CLI progress, candidate, and ended events.
- [x] #4 REST polling targets 250 ms. Read state before and after each response fetch, and observe through five seconds after Completed.
- [x] #5 Record conflicting timelines and repeat the cases that differ. Note any slskd-server or tooling issue, workaround, and effect on the evidence.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Verify account configuration, public upstream login, and slskd 0.26.2.
2. Capture three usable runs using a focused multi-candidate query.
3. Reconcile REST and watcher evidence and repeat conflicting outcomes.

Use melchior as the first public query. Compare the running search counts and first REST candidate snapshot with the first CLI candidate event.

At each change in counts during InProgress, record whether REST returns candidate identities. Record the first CLI progress event with increased counts and the first CLI candidate event separately. Use the state reads around the REST snapshot to mark any uncertain order at completion.

Compare GET /api/v0/searches, GET /api/v0/searches/{id}, GET /api/v0/searches/{id}?includeResponses=true, and GET /api/v0/searches/{id}/responses for the same search. Timestamp each read and check if one route exposes progress or candidates earlier.

Repeat the focused query after the broad query hits the response limit. Compare both completion reasons and retain any change in observer order.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
The public connection profile passed `check` against slskd `0.26.2.0`, with upstream `vps.slsknet.org:2271`.

In the supplied screenshots, the running `melchior` search shows “Found 215 files (plus 27 locked) from 35 users” and a spinner. The completed view shows individual file rows. The screenshots establish the web UI sequence. They contain no timestamped REST snapshots or CLI watch events.

For a new public Soulseek test account, you can generate a random, unused username and a random password. Set them under soulseek in .local/slskd-server/public/slskd.yml and verify login before the runs.

The public instance logged in to vps.slsknet.org:2271. Three melchior searches hit the response limit. Three focused searches timed out after the last response.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Six usable public Soulseek traces show candidate publication at finalization. Each watcher matched the final REST candidate set. The focused repeats preserved the change in reader observation order. See docs/research/search-candidate-timing.md.
<!-- SECTION:FINAL_SUMMARY:END -->
