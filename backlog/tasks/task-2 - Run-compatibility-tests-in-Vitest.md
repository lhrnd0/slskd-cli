---
id: TASK-2
title: Run compatibility tests in Vitest
status: Done
assignee:
  - "@codex"
created_date: "2026-12-14T18:07:17Z"
updated_date: "2026-12-14T18:13:18Z"
labels:
  - ready-for-agent
dependencies: []
ordinal: 2000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->

## What to build

Convert the CLI compatibility tests to TypeScript and run them in Vitest. Prove the same tests can exercise the built CLI and the installed npm package. Keep the remaining tests running during the migration.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria

<!-- AC:BEGIN -->

- [x] #1 The existing compatibility tests are .ts files and pass type-checking.
- [x] #2 Vitest runs the same compatibility assertions against the built CLI and the packed installation.
- [x] #3 The packed installation contains only production dependencies. Vitest runs from the checkout.
- [x] #4 The existing test and package check commands still exercise every applicable suite.

<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->

1. Migrate the compatibility tests to TypeScript and Vitest.
2. Run the tests against checkout and packed installations.
3. Verify the mixed test commands and strict test type checking.

<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->

Migrated 11 compatibility tests to typed Vitest. Node 24 passed 104 checkout tests and 98 packed-install tests. Type-checking, lint, and formatting passed.
<!-- SECTION:FINAL_SUMMARY:END -->
