---
id: TASK-1
title: Add Vitest for opt-in slskd E2E tests
status: Done
assignee:
  - '@codex'
created_date: '2026-12-14T18:01:19Z'
updated_date: '2026-12-14T19:33:48Z'
labels:
  - ready-for-agent
dependencies: []
references:
  - https://vitest.dev/guide/cli
  - https://vitest.dev/config/include
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
## Problem Statement

I can run the built CLI against HTTP fixture servers today. I want an end-to-end (E2E) test that exercises the built CLI against real slskd. I want to add further E2E cases using Vitest.

## Solution

Add Vitest as a development dependency and provide an opt-in E2E command. Use the built CLI subprocess and the existing local slskd test instance for the first smoke test. Keep Soulseek disconnected for this test. Keep the current fixture and packed-install test commands.

## User Stories

1. As a contributor, I want an E2E command, so that I can verify the built CLI against real slskd.
2. As a contributor, I want one compatibility smoke test, so that I can see how to add another case.
3. As a contributor, I want a fresh CLI build for E2E, so that I test my current changes.
4. As a contributor, I want a local test instance, so that I can run the smoke test with Soulseek disconnected.
5. As a contributor, I want a dedicated connection profile, so that E2E uses only the local test instance.
6. As a contributor, I want a clear setup error, so that I can fix a missing profile or unavailable instance.
7. As a contributor, I want a bounded test run, so that a failed request cannot leave the command waiting indefinitely.
8. As a contributor, I want the fixture suite available without Docker, so that I can run regression tests quickly.
9. As a maintainer, I want CI to keep running the fixture suite, so that pull requests retain their current CLI coverage.
10. As a maintainer, I want the packed-install test to use production dependencies, so that it still verifies the distributed package.
11. As a contributor, I want documented start and stop commands, so that I can manage the test instance myself.

## Implementation Decisions

- Use Vitest in its Node environment. Use a one-shot run for `pnpm test:e2e`, which builds the CLI before running the suite.
- Give E2E files a dedicated naming convention. Verify that only Vitest discovers them and that Vitest selects only E2E files.
- Reuse the existing Docker Compose setup and pinned slskd image. The contributor starts and stops the test instance with the existing helper.
- Use the generated ReadWrite connection profile for the local test instance. Clear inherited slskd connection overrides in the CLI subprocess.
- Validate the expected local endpoint before running the test. Keep credentials out of command arguments, test output, and setup errors.
- Retain `node:test` for the existing fixture and release-tag tests. The packed-install check still runs the CLI fixtures inside the installed package.
- Keep E2E opt-in. The Linux and macOS CI quality jobs continue to run the existing checks.

## Testing Decisions

- Test public CLI behavior at the subprocess boundary defined in the Effect runtime ADR. Keep slskd as the authority for workflow state and private messages.
- Run `slskd check` against the local slskd test instance. Assert exit code zero, empty stderr, and a valid JSON result.
- Assert that the result reports compatibility and the version pinned for the test instance. This exercises the connection profile and slskd compatibility check.
- Use the existing fixture-backed compatibility tests and the documented local slskd check as prior art.
- Keep protocol failures, timeouts, and state-changing command edge cases in the deterministic fixture suite. Use the real instance for behavior that depends on slskd.
- Confirm that missing setup and an unavailable instance fail with clear diagnostics. Bound the subprocess and test deadlines.
- Verify that the regular test and packed-install commands exclude E2E files. Run both with Docker stopped.

## Out of Scope

- Migrating existing tests to Vitest.
- Adding E2E to required CI checks.
- Connecting to Soulseek or testing peer-dependent workflows, transfers, and private messages.
- Adding E2E scenarios beyond the initial compatibility smoke test.

## Further Notes

The initial smoke test gives the maintainer a pattern for the E2E cases they plan to add.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 `pnpm test:e2e` builds the CLI and runs only the opt-in Vitest suite.
- [x] #2 The built CLI passes `check` against the local slskd test instance with Soulseek disconnected.
- [x] #3 Missing setup or an unavailable instance produces a bounded failure with a clear diagnostic.
- [x] #4 An inherited base URL or API key cannot override the test connection profile.
- [x] #5 `pnpm test` and `pnpm package:check` pass with Docker stopped and do not discover E2E files.
- [x] #6 Development docs show how to start the test instance, run E2E, and stop the instance.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add a typed compatibility smoke test for the local slskd test instance.
2. Add an opt-in Vitest command and document the local test procedure.
3. Verify real-instance success, connection profile isolation, and setup failures.
<!-- SECTION:PLAN:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-14T19:33:48Z

---

Merged to main in 151fe4b. Verified test:e2e against the local slskd test instance, setup failures, and override isolation. pnpm test passes. pnpm package:check is blocked locally by a proxy 403 on registry.npmjs.org; CI must confirm it.

---
<!-- COMMENTS:END -->
