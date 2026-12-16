---
id: SLSKD-2
title: Make slskd-server configurable and share Soulfind across worktrees
status: Done
assignee: []
created_date: '2026-12-15T18:38:36Z'
updated_date: '2026-12-15T18:54:10Z'
labels:
  - ready-for-agent
dependencies:
  - SLSKD-1
type: enhancement
ordinal: 2000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
## Problem Statement

I want to use the same slskd setup for local CLI development and automated tests.
Today it always connects to Soulfind, and each checkout starts its own Soulfind server.
The setup uses multiple names, which makes its commands and configuration harder to find.
The slskd YAML files live inside Docker volumes. Finding a server action requires looking through several npm scripts.

## Solution

Use `slskd-server` as the setup name. Let each checkout connect slskd to shared Soulfind or public Soulseek.
Run one Soulfind service per local setup. Give each checkout its own slskd state and CLI connection profile.
Provide a host-accessible YAML file per slskd container and one npm entry point with a help menu.

## User Stories

1. As a developer, I want one setup name, so that I can find its commands and configuration.
2. As a developer, I want editable upstream settings, so that I can choose which Soulseek server slskd uses.
3. As a developer, I want to supply my own Soulseek credentials, so that I can develop against public Soulseek.
4. As a developer, I want private defaults, so that a fresh checkout uses Soulfind.
5. As a developer, I want startup to confirm the selected upstream, so that I can verify where slskd logged in.
6. As a developer, I want a connection profile for each checkout, so that the CLI reaches the intended slskd instance.
7. As a worktree user, I want to reuse Soulfind, so that starting another checkout leaves one local server running.
8. As a worktree user, I want distinct private accounts, so that simultaneous logins can coexist.
9. As a worktree user, I want separate slskd application data, so that each checkout keeps its own searches and transfers.
10. As a worktree user, I want checkout shutdown to preserve Soulfind, so that other checkouts stay connected.
11. As a developer, I want explicit Soulfind lifecycle commands, so that I can stop the shared service when needed.
12. As a developer, I want to share and unshare a sample explicitly, so that I control private workflow data.
13. As a developer, I want public mode to use my own configuration, so that sample sharing stays private.
14. As a test maintainer, I want CI to select Soulfind explicitly, so that automated checks use private accounts and data.
15. As a contributor, I want the guide to show configuration and data locations, so that I can find both.
16. As an existing user, I want instructions for retaining previous local data, so that the rename preserves access.

17. As a developer, I want an editable YAML file for each slskd container, so that I can configure slskd itself.
18. As a developer, I want one server command with built-in help, so that I can discover actions from my terminal.

## Implementation Decisions

- Use `slskd-server` for project-managed commands, directories, configuration references, and documentation. Keep upstream service names accurate.
- Give the CLI-facing slskd container and sharing peer separate host-accessible slskd YAML files. Each container reads its own file.
- Provision defaults once and preserve user edits on subsequent setup and startup. Document paths, precedence, and how edits take effect.
- Use one slskd-server npm script with subcommands for setup, lifecycle, diagnostics, and sharing. Update CI and examples to use it.
- Provide a help menu from the server script. List subcommands, arguments, and examples. Help works before setup and without Docker.
- Default to Soulfind. Require explicit public Soulseek selection and user-supplied credentials. Support configurable upstream address and port.
- Generate the CLI connection profile with the checkout’s loopback API address and ReadWrite API key.
- Verify the expected upstream and account login separately from the built CLI compatibility check.
- Treat one Docker context as one local setup. Give shared Soulfind a stable private endpoint and independent lifecycle.
- Make repeated and concurrent startup converge on one Soulfind service.
- Give each checkout distinct private accounts, application data, CLI profile, and loopback port.
- Provide the sharing peer and sample commands in private mode. Public mode works independently of Soulfind.
- Keep provisioning and share changes separate from container lifecycle. Document migration from the previous names while preserving local data.
- Give Linux CI a job-scoped Soulfind service and explicitly select private mode.

## Testing Decisions

- Exercise public behavior through the server commands and built CLI. Reuse the existing startup and compatibility checks as prior art.
- Start two checkouts together. Verify one Soulfind service, distinct logins, and working CLI profiles.
- Stop one checkout. Verify the other can still search for a file from its sharing peer.
- Exercise upstream selection in automation with a controlled endpoint. Verify a public login manually with a developer-supplied account.
- Verify private sharing with an explicit share, CLI discovery, a completed transfer, and unsharing.
- Edit a setting in each host YAML file and verify the intended container applies it. Verify repeated setup preserves both edits.
- Run the server help command in a clean checkout without Docker. Verify the documented subcommands appear.
- Keep the workflow, functional, and unit scaffolds. Require startup verification in Linux CI.

## Out of Scope

- Changes to public CLI command syntax, JSON output, and exit codes.
- Production deployment and automated use of public Soulseek credentials.
- Implementing the broader workflow, functional, and unit suites.

## Further Notes

SLSKD-1 records the original private environment and explicit sharing commands.
Update the setup guide and network diagram to show both upstream choices and shared Soulfind ownership.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The setup uses slskd-server and documents configuration, data locations, and migration.
- [x] #2 A checkout can select private Soulfind or public Soulseek and connect the CLI to its slskd instance.
- [x] #3 Two concurrent checkouts share one Soulfind service with distinct accounts, and stopping one leaves the other connected.
- [x] #4 Private mode supports explicit sharing. Public mode works independently of Soulfind.
- [x] #5 Linux CI requires private startup and CLI compatibility checks.
- [x] #6 Each slskd container reads its own host-accessible YAML file, and repeated setup preserves user edits.
- [x] #7 One slskd-server npm script exposes the server commands, and its help menu works before setup without Docker.
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented the server command, editable YAML, public mode, and shared private Soulfind. Verified local Docker workflows and quality checks. Live public Soulseek login requires developer credentials.
<!-- SECTION:FINAL_SUMMARY:END -->
