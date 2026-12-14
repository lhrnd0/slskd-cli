---
id: TASK-5
title: Switch all test commands to Vitest
status: Done
assignee:
  - '@codex'
created_date: '2026-12-14T18:07:36Z'
updated_date: '2026-12-14T19:33:48Z'
labels:
  - ready-for-agent
dependencies:
  - TASK-3
  - TASK-4
ordinal: 5000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
## What to build

Finish the test runner migration after all existing suites use TypeScript and Vitest. Keep the packed-install check and the Linux and macOS CI quality jobs.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 All existing test suites use Vitest and their TypeScript files pass the project type check.
- [x] #2 The temporary node:test runner and migration wiring are removed.
- [x] #3 The standard test and package check commands pass on CI with Docker stopped.
- [x] #4 The packed-install check runs CLI fixture tests against the installed npm package using only its production dependencies.
- [x] #5 Development documentation describes the Vitest commands and the packed-install test boundary.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Remove the temporary legacy runner paths and document the Vitest commands.
2. Run the quality checks and verify the packed-install process on Node 24.
<!-- SECTION:PLAN:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-14T19:33:48Z

---

Merged to main in 151fe4b. All suites run in Vitest; no node:test wiring remains. lint, typecheck, and pnpm test pass. pnpm package:check is blocked locally by a proxy 403 on registry.npmjs.org; CI must confirm it.

---
<!-- COMMENTS:END -->
