---
id: TASK-4
title: Migrate Search watch and private message tests
status: Done
assignee:
  - "@codex"
created_date: "2026-12-14T18:07:28Z"
updated_date: "2026-12-14T18:20:32Z"
labels:
  - ready-for-agent
dependencies:
  - TASK-2
ordinal: 4000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->

## What to build

Convert the Search watch and private message suites to TypeScript and Vitest. Preserve coverage at the CLI subprocess boundary.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria

<!-- AC:BEGIN -->

- [x] #1 The Search watch and private message suites are .ts files and pass type-checking.
- [x] #2 Existing assertions for streaming, cancellation, timeouts, and subprocess cleanup still pass.
- [x] #3 The migrated suites run against both the built CLI and the packed installation.
- [x] #4 Fixture servers and CLI subprocesses are cleaned up after test failures.

<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->

1. Convert Search watch and private message fixtures and tests to TypeScript and Vitest.
2. Verify stream coverage, cleanup, and checkout and packed test runs.

<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->

Migrated 45 Search watch and private message tests to typed Vitest. Node 24 passed 104 checkout and 98 packed-install tests. Intentional failures also verified fixture socket and CLI subprocess cleanup.
<!-- SECTION:FINAL_SUMMARY:END -->
