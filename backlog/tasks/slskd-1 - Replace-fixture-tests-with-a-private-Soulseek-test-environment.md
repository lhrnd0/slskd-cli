---
id: SLSKD-1
title: Replace fixture tests with a private Soulseek test environment
status: Done
assignee:
  - '@codex'
created_date: '2026-12-15T17:50:17Z'
updated_date: '2026-12-15T18:12:29Z'
labels: []
dependencies: []
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The offline slskd instance cannot exercise discovery and transfers between Soulseek accounts.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Both slskd accounts log in to Soulfind and the built CLI passes its compatibility check.
- [x] #2 The workflow, functional, and unit suites contain only named TODO cases.
- [x] #3 Local setup is documented and Linux CI requires successful startup.
- [x] #4 The container script only starts or stops services. Separate commands control shared files.
- [x] #5 The setup guide contains setup instructions and links to a separate illustrated environment guide.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Run two slskd accounts on a private Soulfind network. Verify startup through authenticated login state and the built CLI. Replace the current tests with three Vitest projects and require startup in Linux CI.

Separate provisioning and peer actions from container lifecycle. Verify an empty share, explicit sharing, unsharing, and restart.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The private environment runs Soulfind and two slskd accounts. The development setup links to the environment guide and network diagram. Separate setup, lifecycle, and peer commands control provisioning, login, sharing, and rescans. Verified fresh startup with zero shares, CLI discovery after sharing, removal from the index, and an empty index after restart. The three scaffold suites, formatting, lint, typechecking, and package verification passed locally.
<!-- SECTION:FINAL_SUMMARY:END -->
