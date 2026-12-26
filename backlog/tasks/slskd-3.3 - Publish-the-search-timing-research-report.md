---
id: SLSKD-3.3
title: Publish the search timing research report
status: Done
assignee:
  - '@codex'
created_date: '2026-12-16T14:27:50Z'
updated_date: '2026-12-16T16:34:08Z'
labels:
  - ready-for-agent
dependencies:
  - SLSKD-3.1
  - SLSKD-3.2
documentation:
  - docs/research/search-candidate-timing.md
parent_task_id: SLSKD-3
type: spike
ordinal: 10000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
## Parent

SLSKD-3 — Verify when search candidates appear in private and public modes

## What to build

Use the private Soulfind and public Soulseek evidence to publish one standalone Markdown research report for later assessment. Compare when counts rise, when the state includes Completed, and when REST and the CLI watcher expose candidates.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The report is saved with the repository research docs and linked from this ticket.
- [x] #2 The report includes the method, timelines for both modes, findings, and limits of the evidence.
- [x] #3 The report assesses whether each mode exposes candidates during collection or at finalization. It records whether the watcher missed any candidates.
- [x] #4 The report identifies inconclusive runs and preserves conflicting timelines with the results of repeat runs.
- [x] #5 The report records each slskd-server or tooling issue, any workaround, and its effect on the evidence. It states if none occurred.
- [x] #6 The private section reports the observed fileCount increases and candidate publication times from the qualifying multi-candidate runs.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Validate the traces from both modes, compare the four REST routes with the watcher, and publish the report with linked evidence.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
The linked document holds the measurement method. Publication awaits fresh private multi-candidate timelines and the public timelines.

Include the manual public web UI observation: melchior showed totals of 215 files plus 27 locked from 35 users while running. The individual file list appeared in the completed view. Label this as a web UI observation and use independent REST and CLI timelines for candidate publication timing.

Report two answers per mode. First, state whether the counts rose during collection. Second, state whether any individual candidates were available in REST or emitted by the CLI before Completed. Report the two interfaces separately if their observations differ.

Document which REST routes return state and counts, which include candidates, and any differences in when they become available.

Verified all ten report links and reconstructed exported candidate sets against the original capture data.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Published docs/research/search-candidate-timing.md with the private and public timelines, the REST route comparison, tooling notes, and the limits of observer timing.
<!-- SECTION:FINAL_SUMMARY:END -->
