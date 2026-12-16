---
id: SLSKD-2.2
title: Edit each slskd container’s YAML from the host
status: Done
assignee:
  - '@codex'
created_date: '2026-12-15T18:46:32Z'
updated_date: '2026-12-15T18:54:10Z'
labels:
  - ready-for-agent
dependencies:
  - SLSKD-2.1
parent_task_id: SLSKD-2
type: enhancement
ordinal: 4000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
## Parent

Make slskd-server configurable and share Soulfind across worktrees (SLSKD-2)

## What to build

Give the CLI-facing slskd instance and the sharing peer their own editable YAML files on the host.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Each container reads its own host-accessible slskd YAML file.
- [x] #2 Repeated setup and startup preserve user edits. The guide explains configuration precedence and how edits take effect.
- [x] #3 A setting change in either file takes effect in the intended container. The existing private login and CLI check still pass.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Mount separate host YAML files and verify each container applies edits after restart.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified that both containers loaded separate edits and that repeated setup preserved the YAML files.
<!-- SECTION:FINAL_SUMMARY:END -->
