# Issue tracker

Issues, specs, plans, tasks, and follow-up work live in Backlog.md under `backlog/`.
Share the backlog through normal Git commits and pushes.
Use `pnpx --yes backlog.md@1.57.4` in place of `backlog` if the CLI is unavailable.

Run `backlog instructions overview` before working with tasks.
At session start or after compaction, use `backlog task list --plain`.
If a task is active, read it with `backlog task view <id> --plain`.
Include the title when referring to a task by ID.

- Create a task with `backlog task create "<title>" --desc "<body>"`.
- Add `--parent <id>` for a child task.
- Use `--draft` for discovered work. Start its description with `Discovered from: <id>`.
- List drafts with `backlog draft list`.
- Set blockers with `backlog task edit <id> --dep <ids>`. Include existing blockers that still apply.
- Claim a task with `backlog task edit <id> --status "In Progress" --assignee <name>`.
- Add a label with `backlog task edit <id> --add-label <label>`. Use the [canonical triage labels](triage-labels.md).
- Add a closing comment with `backlog task edit <id> --comment "<reason>"`.
- Mark completed work with `backlog task edit <id> --status Done`.

If the user requests named planning Markdown files, leave those files untracked.
Commit or push tracker changes only with explicit authorization.
