---
id: SLSKD-2.1
title: Run the current setup through slskd-server
status: Done
assignee:
  - '@codex'
created_date: '2026-12-15T18:46:30Z'
updated_date: '2026-12-15T18:54:10Z'
labels:
  - ready-for-agent
dependencies: []
parent_task_id: SLSKD-2
type: enhancement
ordinal: 3000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
## Parent

Make slskd-server configurable and share Soulfind across worktrees (SLSKD-2)

## What to build

Use one npm entry point to operate the existing private Soulseek setup. Its help menu explains how to run each action.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 One slskd-server npm script exposes setup, lifecycle, compatibility checks, logs, and explicit share actions.
- [x] #2 Help lists commands, arguments, and examples before setup and without Docker.
- [x] #3 The renamed setup starts locally, reaches Soulfind, passes the built CLI check, and shares or unshares a file on demand.
- [x] #4 CI, Vitest, and docs use the renamed setup. The guide identifies the new locations and how to retain existing data.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Consolidate lifecycle and share commands, rename project paths, and verify help and private startup.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified built-in help, authenticated startup, explicit sharing, CI wiring, and migration guidance.
<!-- SECTION:FINAL_SUMMARY:END -->
