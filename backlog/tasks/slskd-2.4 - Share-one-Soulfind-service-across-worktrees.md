---
id: SLSKD-2.4
title: Share one Soulfind service across worktrees
status: Done
assignee:
  - '@codex'
created_date: '2026-12-15T18:46:36Z'
updated_date: '2026-12-15T18:54:10Z'
labels:
  - ready-for-agent
dependencies:
  - SLSKD-2.2
parent_task_id: SLSKD-2
type: enhancement
ordinal: 6000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
## Parent

Make slskd-server configurable and share Soulfind across worktrees (SLSKD-2)

## What to build

Let multiple checkouts use one local Soulfind service while keeping each checkout’s slskd data and lifecycle independent.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Repeated or concurrent startup in one Docker context converges on one shared Soulfind service.
- [x] #2 Two checkouts connect with distinct private accounts, separate slskd data, and working checkout-specific CLI profiles.
- [x] #3 Stopping or removing one checkout leaves the other connected and able to find a file from its sharing peer.
- [x] #4 Explicit commands control the shared Soulfind service. Linux CI uses a job-scoped Soulfind service and checks startup and CLI compatibility.
- [x] #5 The environment guide and diagram explain shared Soulfind ownership and checkout-specific state.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Verify concurrent worktree startup, independent checkout shutdown, and isolated Linux CI setup.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified simultaneous startup, distinct accounts, independent shutdown, and byte-for-byte transfer. Linux CI has explicit private scope and cleanup.
<!-- SECTION:FINAL_SUMMARY:END -->
