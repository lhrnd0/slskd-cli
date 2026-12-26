# Documentation

Use these pages to configure the CLI, learn commands, and complete tasks.
For installation and getting started, start with the [README](../README.md).

## Commands

Each page contains its subcommands, options, result fields, examples, and relevant errors.

| Command                          | Purpose                                                               |
| -------------------------------- | --------------------------------------------------------------------- |
| [check](commands/check.md)       | Check connectivity and slskd compatibility                            |
| [search](commands/search.md)     | Create and inspect searches, observe candidates, and discover folders |
| [transfer](commands/transfer.md) | Enqueue, inspect, cancel, and remove download records                 |
| [message](commands/message.md)   | Inspect, send, acknowledge, and watch private messages                |

## Guides

| Task                                          | Guide                                            |
| --------------------------------------------- | ------------------------------------------------ |
| Select a candidate and observe its transfer   | [Downloading files](guides/downloading.md)       |
| Inspect and enqueue a complete folder         | [Release folders](guides/release-folders.md)     |
| Follow search progress and resume observation | [Watching searches](guides/watching-searches.md) |
| Read, send, and acknowledge messages          | [Private messages](guides/private-messages.md)   |

## Reference

- [Connection profile](reference/configuration.md): credentials, precedence, and request timeouts.
- [Output](reference/output.md): JSON envelopes, watch streams, and offline help.
- [Errors](reference/errors.md): exit codes, partial results, and uncertain mutations.
- [Glossary](../GLOSSARY.md): project terms.

## Development

Start with [Contributing](../CONTRIBUTING.md) for contribution rules.

- [Setup](development/setup.md) covers installing and starting a checkout.
- [slskd-server](development/slskd-server.md) covers server configuration, networking, and peer commands.
- [Testing](development/testing.md) covers test suites, local checks, and CI.
- [Architecture](development/architecture.md): module responsibilities and state ownership.
- [Releasing](development/releasing.md): verification, source tags, publication, and recovery.

### Decisions and research

- [slskd owns workflow state](adr/0001-slskd-owns-workflow-state.md).
- [Node.js, TypeScript, and npm distribution](adr/0002-node-typescript-npm-distribution.md).
- [slskd owns private message state](adr/0003-slskd-owns-private-message-state.md).
- [Private Soulseek test environment](adr/0005-test-against-a-private-soulseek-server.md).
- [Search filtering research](research/search-filtering.md): upstream evidence and proposed behavior; proposals are not implemented command reference.
- [Search SignalR research](research/search-signalr.md) covers web UI progress, `LIST` and `UPDATE`, and the final REST fetch.

## Upstream slskd

See the [slskd project](https://github.com/slskd/slskd) for server configuration and its HTTP API.
These pages describe the CLI's public commands and JSON output.
