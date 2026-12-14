# slskd-cli

A command-line client for one trusted [slskd](https://github.com/slskd/slskd) instance.
The `slskd-cli` package provides the `slskd` command.

> [!NOTE]
> `slskd-cli` is an independent client with no affiliation with the slskd project.

The CLI is **agent-first**: commands run without prompts and return JSON with stable exit codes.
People can use the same commands directly or compose them in scripts.
Search for files, inspect candidates, manage transfers, and exchange private messages.
slskd owns search, transfer, and message state.

## Requirements

- Node.js **24 or later**.
- slskd **0.26.1 or later**, with a **ReadWrite API key**.
- Linux or macOS; CI checks both with Node.js 24. Windows remains unverified.

## slskd server

This CLI connects to a separate [slskd server](https://github.com/slskd/slskd).
First, install, configure, and run slskd using that project's setup instructions.
Then set the server's base URL and ReadWrite API key in the CLI's [connection profile](#configuration).
Installing `slskd-cli` does not install or configure the server.

## Installation

**The npm package is not published yet.**

For now, use the [source setup](docs/development/setup.md).

After publication, install the preview:

```sh
npm install --global slskd-cli@next --registry=https://registry.npmjs.org/
slskd --help
```

## Configuration

Create `~/.config/slskd-cli/config.toml`:

```toml
[connection]
baseUrl = "http://127.0.0.1:5030"
apiKey = "your-readwrite-api-key"
timeoutMs = 30000
```

When `XDG_CONFIG_HOME` is set, create `slskd-cli/config.toml` inside that directory instead.
Keep the file readable only by your account.
On Unix-like systems, use `chmod 600` with the profile's actual path.

```sh
slskd check
```

See [connection profile](docs/reference/configuration.md) for environment variables, flags, and timeout settings.

## Getting started

Create a search, then observe its candidates:

```sh
slskd search create --query 'artist album'
slskd search candidates '<searchId>' --watch
```

Use the returned `searchId` in the second command.
Wait for `ended` with `reason: "completed"`, then inspect the candidates and choose one.
If observation ends with `reason: "deadline"`, watch the same search again.

```sh
slskd transfer enqueue '<searchId>' '<candidateId>' --yes
slskd transfer show '<username>' '<transferId>'
```

Use the chosen candidate's identifier and username, and the returned transfer's `id`.
The CLI never ranks or selects candidates for you.
slskd controls download locations; the CLI never moves or deletes downloaded files.
See [Downloading files](docs/guides/downloading.md) for selection, progress, and uncertain outcomes.

## Documentation

Start with the [documentation index](docs/README.md).
Repository agent guidance lives in [docs/agents/](docs/agents/).

| Find                                 | Read                                                                                                                                           |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Command syntax, options, and results | [check](docs/commands/check.md), [search](docs/commands/search.md), [transfer](docs/commands/transfer.md), [message](docs/commands/message.md) |
| Complete tasks                       | [Workflow guides](docs/README.md#guides)                                                                                                       |
| JSON output and exit codes           | [Output](docs/reference/output.md), [errors](docs/reference/errors.md)                                                                         |
| Build and contribute                 | [Contributing](CONTRIBUTING.md)                                                                                                                |

Offline help works at every command level:

```sh
slskd --help
slskd search --help
slskd transfer enqueue --help
slskd help message watch
```

## License

[MIT](LICENSE).
