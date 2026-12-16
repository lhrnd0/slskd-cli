# Testing

See the [slskd-server guide](slskd-server.md) for the private Soulseek environment.

## Test suites and CI

| Suite      | Command                | Scope                                                                    |
| ---------- | ---------------------- | ------------------------------------------------------------------------ |
| Workflow   | `pnpm test:workflow`   | Drive the built CLI from search through transfer completion.             |
| Functional | `pnpm test:functional` | Exercise one command or behavior through the built CLI.                  |
| Unit       | `pnpm test:unit`       | Call a critical function directly, such as search identifier validation. |

`pnpm test` discovers all three suites. It skips tests that require a live server by default.
Vitest selects this checkout's private connection profile and clears inherited connection overrides.
`pnpm test:e2e` runs the workflow suite.

Linux CI runs the live tests in private mode and starts Soulfind in a scope for that run.
The job removes its containers and network at the end.
A failed Soulfind login or CLI compatibility check fails the job.
Scenarios that need a shared file can request one explicitly.

To run the live tests locally, start private mode and enable the live tests.

```sh
pnpm slskd-server private setup
pnpm slskd-server private up
SLSKD_CLI_TEST_LIVE=1 pnpm test
```

To run the repository checks locally:

```sh
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
pnpm package:check
```

The package check installs the tarball with production dependencies and runs the installed CLI's offline help.
See the [release procedure](releasing.md) for publication requirements.
