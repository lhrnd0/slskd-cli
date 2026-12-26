---
id: SLSKD-4
title: Split search watching from candidate retrieval
status: Done
assignee:
  - '@codex'
created_date: '2026-12-16T18:11:10Z'
updated_date: '2026-12-16T19:00:39Z'
labels:
  - ready-for-agent
dependencies: []
references:
  - >-
    https://github.com/slskd/slskd/blob/0.26.1/src/slskd/Search/SearchService.cs#L316-L327
  - >-
    https://github.com/slskd/slskd/blob/e472ecd706050332c8615dc3b908c92afaed592c/src/slskd/Search/SearchService.cs#L348-L361
documentation:
  - docs/research/search-candidate-timing.md
  - docs/commands/search.md
type: enhancement
ordinal: 11000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
## Problem Statement

I want to watch a search without receiving one event for every candidate.
The current watcher mixes search progress with candidate retrieval. Its events expose different parts of the search summary.
In a public Soulseek run, slskd reported `Completed` before it saved the responses.
The watcher ended with zero candidates. A later retrieval for the same search returned 469.
A caller needs a reliable signal for when to retrieve candidates in a separate command.

## Solution

Use `search <searchId>` to read one search summary. Add `--watch` to stream progress for the same search.
Give `started`, `progress`, and `ended` the same search summary fields.
Let the watcher end after slskd finalizes the search, or when the watch deadline expires.
Use `search candidates <searchId>` to retrieve candidates in one operation after finalization.

## User Stories

1. As a CLI user, I want a `--watch` flag, so that I can follow a search by identifier.
2. As a CLI user, I want a one-shot search summary, so that I can check progress between watch invocations.
3. As a calling agent, I want NDJSON watch events, so that I can process each update as it arrives.
4. As a CLI user, I want an initial summary, so that I can show the current state immediately.
5. As a CLI user, I want the search query on each update, so that I can identify the search.
6. As a CLI user, I want state and counts in progress events, so that I can show collection.
7. As a CLI user, I want timestamps on each event, so that I can show when the search ran.
8. As a calling agent, I want shared summary fields on all events, so that I can reuse one parser.
9. As a calling agent, I want stable summary fields, so that I can handle missing metadata.
10. As a CLI user, I want the raw slskd state, so that I can distinguish completion reasons.
11. As a CLI user, I want progress without candidate events, so that large results do not fill the watch stream.
12. As a CLI user, I want a configurable poll interval, so that I can control update frequency.
13. As a CLI user, I want a watch deadline, so that I can bound how long I wait.
14. As a calling agent, I want the latest summary on deadline, so that I can resume observation.
15. As a calling agent, I want the watcher to await finalization, so that I can retrieve candidates immediately.
16. As a calling agent, I want one result from candidate retrieval, so that I can inspect the available candidates together.
17. As a calling agent, I want stable candidate identifiers and metadata, so that I can still enqueue candidates.
18. As a CLI user, I want to watch finalized searches, so that I can confirm completion and retrieve candidates.
19. As a CLI user, I want an error for the old watch command, so that I can migrate scripts.
20. As a calling agent, I want typed search failures, so that I can distinguish missing and expired searches.
21. As a CLI user, I want examples for both commands, so that I know which command to run first.

## Implementation Decisions

- Use `search <searchId>` for a one-shot search summary. Return the eight summary fields in the standard JSON success envelope.
- Use `search <searchId> --watch` for NDJSON progress. Attach `--poll-interval-ms` and `--watch-timeout-seconds` to this form. Require `--watch` when either timing option is present. Preserve their defaults and accepted ranges.
- Keep bare `search` as the help entry point and preserve the existing search subcommands.
- Emit exactly three kinds of successful watch events. Use `started`, `progress`, and `ended`. Each event uses the existing NDJSON success envelope.
- Put the same flat search summary on every event. Include `searchId`, `query`, `state`, `startedAt`, `endedAt`, `responseCount`, `fileCount`, and `lockedFileCount`. Use the field names and value meanings from `search list`.
- Preserve raw slskd state. Use `null` for unavailable summary values. Keep the search identifier on every event.
- Emit `started` after the first successful, valid search read. Emit `progress` for each successful snapshot, including the initial snapshot and the final snapshot.
- Include `reason` on `ended`. Use `completed` when slskd reports finalization and `deadline` when the watch budget expires. Omit candidate data and `candidateCount` from the watch stream.
- Poll the search detail without responses. Treat a snapshot as finalized when its state includes the `Completed` flag and slskd supplies `endedAt`. Keep polling within the watch deadline if `Completed` arrives first.
- Use the latest successful snapshot for a deadline event. If no read succeeded, use the search identifier and `null` for the other summary values. The deadline stops observation and leaves the search running if collection continues.
- Preserve the existing watch conventions for typed errors, output backpressure, signals, and closed pipes. A failed read emits the typed error without a successful `ended` event.
- Keep `search candidates <searchId>` as a one-shot read with the existing candidate result envelope and candidate identifiers. Document its use after a completed watch. Preserve its current snapshot behavior if a caller uses it earlier.
- Remove `--watch` and the watch timing options from `search candidates`. Reject the old watch invocation as invalid input. Advertise both search summary forms in offline help and update current usage examples.

## Testing Decisions

- Use the built CLI as the test boundary. Exercise one-shot status, watch mode, and candidate retrieval through their public arguments, output, and exit codes. Use the existing private Soulfind setup for searches that need a live slskd instance.
- Use the existing functional CLI help and workflow test patterns. Check that offline help shows both search summary forms. Verify that the old watch invocation fails.
- Start a search that matches a file from the sharing peer. Check the one-shot summary and watch the same identifier through finalization. Check all event names and shared fields. Immediately retrieve candidates with the same search identifier and confirm the known file appears.
- Exercise a watch deadline and a watch attached to an already finalized search. Verify the terminal reason and the last known search summary in each case.
- Check that a missing search returns the existing typed error. Keep assertions at the CLI boundary and avoid relying on the exact timing of peer responses.
- Check the finalization rule using the finalized snapshot in the completed event. Tests do not have to reproduce the short publication gap on a particular run.

## Out of Scope

SignalR adoption, search filtering, candidate selection, transfer changes, changes to slskd, and public Soulseek in automated tests.

## Further Notes

SLSKD-3 recorded rising counts during collection and candidate publication at finalization.
The later public run showed a watcher ending between the two completion updates.
In slskd 0.26.1 and 0.26.2, slskd writes `endedAt` with the stored response records during finalization.
The CLI observes slskd state in each invocation and does not store its own search state.
Research reports describe the commands used for their captures. Keep those historical commands intact.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 `search <searchId> --watch` streams progress and accepts both watch timing options. The timing options require `--watch`.
- [x] #2 Every successful watch line emits `started`, `progress`, or `ended` with the same eight summary fields. No line emits a `candidate` event.
- [x] #3 The watcher reads search detail without fetching responses. It reports `reason: completed` only when state includes `Completed` and `endedAt` has a value.
- [x] #4 On deadline, `ended` reports `reason: deadline` with the latest summary. If no snapshot succeeded, only `searchId` has a value within the summary.
- [x] #5 After a completed private Soulfind watch, `search candidates <searchId>` returns the sharing peer’s known match in one JSON result.
- [x] #6 The one-shot candidate result preserves its existing fields and candidate identifiers.
- [x] #7 Offline help, command documentation, and workflow examples show both search summary forms and one-shot candidate retrieval.
- [x] #8 `search <searchId>` returns one JSON result with the eight search summary fields. It fetches search detail without responses.
- [x] #9 `search candidates <searchId>` rejects `--watch` and both watch timing options.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add one-shot search summaries with a built CLI test.
2. Add the progress-only watch flag and verify finalization and deadline behavior.
3. Remove the candidate watch flags, update current examples, and verify the complete workflow.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
The built CLI passed the private Soulfind workflow, including candidate retrieval after a finalized watch. A focused regression verifies that an early Completed snapshot with no endedAt produces progress before the final snapshot ends the watch.

Review verified the shared summary, deadline behavior under backpressure, and one-shot summary plus candidate retrieval on the same search. The watch deadline still starts after the compatibility check.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Search by identifier returns one summary. The watch flag streams started, progress, and ended, and waits for finalized search details before reporting completion. Candidate retrieval remains one-shot. The full suite passed with private Soulfind enabled, along with lint, formatting, typechecking, and package installation.
<!-- SECTION:FINAL_SUMMARY:END -->
