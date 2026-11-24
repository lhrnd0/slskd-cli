---
name: beads
description: Use beads_rust to find ready work, manage project issues and dependencies, or recover work context in slskd-cli.
---

# Beads

Use `br` for the shared issue tracker. Read [tracker guidance](../../../CONTRIBUTING.md#issue-tracker) for project conventions.

- Start with `br ready`, then inspect the issue with `br show <id>`.
- Create an issue with `br create <title>`. Apply the project's triage label when applicable.
- Claim work with `br update <id> --claim`.
- Add blockers with `br dep add <issue> <blocker>`.
- Add a closing comment with `br comments add <id> <text>`, then run `br close <id>`.
- Use `--json` for automation. Use `br robot-docs guide` for CLI examples.

Run `br sync --flush-only` before reviewing issue changes for Git. Follow the [setup guide](../../../docs/development/setup.md#beads-setup) when opening a fresh checkout or importing updates.
