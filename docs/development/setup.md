# Development setup

## Install and build

Install Node.js 26 or later and the pnpm version in `package.json`.
From the repository root, run:

```sh
pnpm install --frozen-lockfile
pnpm build
node dist/cli.js --help
```

Use `node dist/cli.js` for checkout commands. Rebuild after source changes.
To install the checkout's `slskd` command globally, run:

```sh
pnpm add -g .
slskd --help
```

## Enable the commit hook

```sh
git config --local core.hooksPath .githooks
```

## Start slskd-server locally

Install Docker with Compose and make sure `openssl` is on your path.
Setup creates the container configuration. Startup writes `cli.toml` after the CLI connects to the port assigned by Docker.
To start with private Soulfind, run these commands from the repository root:

```sh
pnpm slskd-server private setup
pnpm slskd-server private up
# Shell overrides take precedence over cli.toml. Clear them to use this instance's profile.
unset SLSKD_CLI_API_URL SLSKD_CLI_API_KEY SLSKD_CLI_TIMEOUT_MS
export SLSKD_CLI_CONFIG="$PWD/.local/slskd-server/private/cli.toml"
node dist/cli.js check
```

For public Soulseek, run `pnpm slskd-server public setup`.
Edit the `soulseek` settings in `.local/slskd-server/public/slskd.yml`.
Set your username and password, then start the public instance:

```sh
pnpm slskd-server public up
# Shell overrides take precedence over cli.toml. Clear them to use this instance's profile.
unset SLSKD_CLI_API_URL SLSKD_CLI_API_KEY SLSKD_CLI_TIMEOUT_MS
export SLSKD_CLI_CONFIG="$PWD/.local/slskd-server/public/cli.toml"
node dist/cli.js check
```

An inherited API URL or key could point the CLI at another slskd instance or cause an authentication error.
If all three variables are already unset, you can skip that line.
See [CLI environment variables](../../README.md#cli-environment-variables) for details.

Run `pnpm slskd-server --help` to list commands.
See the [slskd-server guide](slskd-server.md) for configuration, network diagrams, and file sharing.
