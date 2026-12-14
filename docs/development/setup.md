# Development setup

Use Node.js 24 or later and the pnpm version declared in `package.json`.
If Node.js includes Corepack but pnpm is unavailable, run `corepack enable` once.

## Build and run

From the repository root:

```sh
pnpm install --frozen-lockfile
pnpm build
node dist/cli.js --help
```

Use `node dist/cli.js` in place of `slskd` in the documentation examples.
Node needs the complete `dist/cli.js` path; `dist` is a directory.
Rebuild after source changes.

To register the checkout's command globally:

```sh
pnpm add -g .
slskd --help
```

With pnpm 12, use `pnpm add -g .`; `pnpm link --global` is no longer supported.
See [connection profile](../reference/configuration.md) before running operational commands.

## Local slskd test instance

On first startup, `pnpm slskd:container up` creates `.local/slskd-instance/` and writes `slskd.yml` and `cli.toml` there.
It generates a shared ReadWrite API key, a web password, and a Soulseek username and password.
Git ignores these files. Subsequent starts reuse the local configuration.
Soulseek stays disconnected by default.
The web UI and API listen on `127.0.0.1:5030`.

With Docker running and `openssl` available, run these commands from the repository root:

```sh
pnpm slskd:container up
pnpm test:e2e
pnpm slskd:container stop
```

`pnpm test:e2e` builds the CLI and runs `slskd check` against the local test instance.
It uses this checkout's generated connection profile. Keep `flags.no_connect` set to `true` for this test.

Each checkout stores its own database, logs, and downloads in `.local/slskd-instance/app/`.
Stop the instance in one checkout before starting it in another. Both use port `5030`.

For live tests, set `flags.no_connect` to `false` in `.local/slskd-instance/slskd.yml`.
Run `pnpm slskd:container stop` and then `pnpm slskd:container up` to apply the changes.

## Checks

```sh
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
pnpm package:check
```

`pnpm test` builds the CLI and runs the CLI fixture and release-tag suites in Vitest.
`pnpm typecheck` checks the CLI, Vitest configuration, and TypeScript test files.
`pnpm test:e2e` runs the separate suite that needs a local slskd test instance.
CI checks Linux and macOS with Node.js 24.
Windows remains unverified.

| Command              | Purpose                                                                       |
| -------------------- | ----------------------------------------------------------------------------- |
| `pnpm format`        | Apply oxfmt formatting                                                        |
| `pnpm lint:fix`      | Apply safe oxlint fixes                                                       |
| `pnpm package:check` | Verify a packed installation without source files or development dependencies |

The package check uses a temporary global prefix, production dependencies, and disabled installation scripts.
It checks package contents, offline help, and fixture-backed `check`.
Vitest runs from the checkout and starts CLI subprocesses from the installed package.
The package check runs the CLI fixture suite. `pnpm test` also runs the release-tag suite.
It uses the public npm registry and removes temporary files afterward.
See [Releasing](releasing.md) for artifact retention and publication requirements.

## Documentation checks

For each documented command, run `node dist/cli.js <command> --help`.
Compare syntax, arguments, options, defaults, and limits.
Check JSON fields and behavior against implementation and existing tests.
Check local links and section links, then run `pnpm format:check`.
Use fixture tests for mutations; documentation review does not require live state changes.

## Git hook setup

Enable commit message validation after installing project dependencies:

```sh
git config --local core.hooksPath .githooks
```
