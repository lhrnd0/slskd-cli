---
id: TASK-3
title: Migrate command and release-tag tests
status: Done
assignee:
  - "@codex"
created_date: "2026-12-14T18:07:24Z"
updated_date: "2026-12-14T18:17:20Z"
labels:
  - ready-for-agent
dependencies:
  - TASK-2
ordinal: 3000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->

## What to build

Convert the CLI command, folder, folder enqueue, and release-tag tests to TypeScript and Vitest. Preserve the existing command and release behavior assertions.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria

<!-- AC:BEGIN -->

- [x] #1 The CLI command, folder, folder enqueue, and release-tag suites are .ts files and pass type-checking.
- [x] #2 Vitest preserves the existing CLI command and release-tag assertions.
- [x] #3 The migrated CLI suites run against both the built CLI and the packed installation.
- [x] #4 The release-tag suite runs in the checkout test command with isolated Git repositories.

<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->

1. Convert the CLI, folder, folder enqueue, and release-tag suites to TypeScript and Vitest.
2. Verify checkout and packed CLI coverage, plus the release-tag suite.

<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->

Migrated command and release-tag suites to typed Vitest. Node 24 passed 104 checkout tests and 98 packed CLI tests. Type-checking, lint, and formatting passed.
<!-- SECTION:FINAL_SUMMARY:END -->
