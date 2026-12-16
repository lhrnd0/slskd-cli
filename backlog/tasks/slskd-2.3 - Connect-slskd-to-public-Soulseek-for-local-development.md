---
id: SLSKD-2.3
title: Connect slskd to public Soulseek for local development
status: Done
assignee:
  - '@codex'
created_date: '2026-12-15T18:46:34Z'
updated_date: '2026-12-15T18:54:10Z'
labels:
  - ready-for-agent
dependencies:
  - SLSKD-2.2
parent_task_id: SLSKD-2
type: enhancement
ordinal: 5000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
## Parent

Make slskd-server configurable and share Soulfind across worktrees (SLSKD-2)

## What to build

Let a checkout explicitly choose public Soulseek and use a developer-supplied account for local CLI development.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A checkout can configure its public upstream address, port, and credentials. A fresh setup defaults to Soulfind.
- [x] #2 Public mode starts the CLI-facing slskd instance independently of Soulfind and the sharing peer.
- [x] #3 Startup checks the selected upstream and account login, then verifies the CLI connection through the generated checkout profile.
- [x] #4 Automated verification uses a controlled endpoint. The guide explains how to verify public login with a developer-supplied account.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Use an explicit public mode and verify slskd login against a controlled endpoint.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified public mode and CLI access against a controlled endpoint. The guide covers manual verification with a public Soulseek account.
<!-- SECTION:FINAL_SUMMARY:END -->
