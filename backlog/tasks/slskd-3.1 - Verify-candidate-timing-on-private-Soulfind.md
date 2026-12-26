---
id: SLSKD-3.1
title: Verify candidate timing on private Soulfind
status: Done
assignee:
  - '@codex'
created_date: '2026-12-16T14:27:45Z'
updated_date: '2026-12-16T16:33:14Z'
labels:
  - ready-for-agent
dependencies: []
documentation:
  - docs/research/search-candidate-timing.md
parent_task_id: SLSKD-3
type: spike
ordinal: 8000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
## Parent

SLSKD-3 — Verify when search candidates appear in private and public modes

## What to build

Confirm the private slskd instance connects to Soulfind. Index distinct files across at least two sharing peers. Use one query that matches those files. Stagger the peer responses so counts can increase across several observations during collection.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The private connection profile points to the verified Soulfind instance. At least two sharing peers index distinct files that match the same query.
- [x] #2 Three usable timelines use slskd 0.26.2 and a 60-second search lifetime. Each shows at least two observed fileCount increases during InProgress and at least two distinct candidates in the final REST snapshot. Record runs that fall short as inconclusive.
- [x] #3 Each timeline records elapsed times, search states and counts, REST candidate availability, and CLI progress, candidate, and ended events.
- [x] #4 REST polling targets 250 ms. Read state before and after each response fetch, and observe through five seconds after Completed.
- [x] #5 Record conflicting timelines and repeat the cases that differ. Note any slskd-server or tooling issue, workaround, and effect on the evidence.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Verify the private connection profile and set up at least two sharing peers with distinct indexed matches.
2. Stagger peer responses so at least two fileCount increases can be observed during InProgress.
3. Capture three usable 60-second runs and compare candidate timing and final membership across the two readers.

Compare GET /api/v0/searches, GET /api/v0/searches/{id}, GET /api/v0/searches/{id}?includeResponses=true, and GET /api/v0/searches/{id}/responses for the same search. Timestamp each read and check if one route exposes progress or candidates earlier.

Add a second test sharing peer on the same private Soulfind network and delay its traffic to separate the response counts.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Previous single-file results were cleared. Capture fresh runs with multiple distinct candidates and observable progress during collection.

Two indexed sharing peers joined soulfind:2242. A two-second pause on the second peer separated the two InProgress count increases. Four usable traces show two final candidates each.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Four private Soulfind traces show candidates first appearing together at finalization. The watcher emitted both candidates in every run. The repeat preserved the variation in REST and watcher observation order. See docs/research/search-candidate-timing.md.
<!-- SECTION:FINAL_SUMMARY:END -->
