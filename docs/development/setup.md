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

## Checks

```sh
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
pnpm package:check
```

`pnpm test` builds the CLI and runs the existing tests against fixture servers.
CI checks Linux and macOS with Node.js 24.
Windows remains unverified.

| Command              | Purpose                                                                       |
| -------------------- | ----------------------------------------------------------------------------- |
| `pnpm format`        | Apply oxfmt formatting                                                        |
| `pnpm lint:fix`      | Apply safe oxlint fixes                                                       |
| `pnpm package:check` | Verify a packed installation without source files or development dependencies |

The package check uses a temporary global prefix, production dependencies, and disabled installation scripts.
It checks package contents, offline help, fixture-backed `check`, and all CLI tests against the installed package.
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
