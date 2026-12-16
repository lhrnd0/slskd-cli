# slskd-server for development and tests

Use slskd-server to run the built CLI against a local slskd instance.
Follow the [development setup](setup.md#start-slskd-server-locally) to choose an upstream and connect the CLI.

## Private Soulfind

Private mode is the default. Each checkout has its own CLI-facing slskd instance and sharing peer.
Docker runs one shared Soulfind service per Docker context. Both slskd instances log in with generated accounts.

```mermaid
flowchart LR
    cliA["Built CLI · checkout A"] -->|"Loopback HTTP"| clientA
    cliB["Built CLI · checkout B"] -->|"Loopback HTTP"| clientB
    subgraph private["Shared private Docker network"]
        subgraph a["Checkout A"]
            clientA["slskd"]
            peerA["Sharing peer"]
            peerA -->|"Search results and file bytes"| clientA
        end
        subgraph b["Checkout B"]
            clientB["slskd"]
            peerB["Sharing peer"]
        end
        shared["Soulfind · 2242"]
        clientA -->|"Login and search"| shared
        clientB -->|"Login and search"| shared
        shared <-->|"Login and search requests"| peerA
        shared <-->|"Login and search requests"| peerB
    end
```

Peers on this private network can see searches from other checkouts.
Use a distinct filename when two checkouts need to identify different shared files.
Stopping or removing one checkout keeps the shared service running.
Soulfind keeps its account database in memory until the container stops.

## Public Soulseek

```mermaid
flowchart LR
    cli["Built CLI"] -->|"Loopback HTTP"| client["slskd · public mode"]
    config["Host slskd.yml"] --> client
    client -->|"Login and search"| upstream["Configured Soulseek server"]
```

Public mode uses the address, port, username, and password in its `slskd.yml`.
The initial config uses `vps.slsknet.org:2271`. To use another server, edit its address and port.
Startup requires a complete Soulseek configuration. It checks the configured upstream login and the CLI connection.
Public mode starts one slskd container. The sharing peer and sample share commands belong to private mode.

## Configuration and data

| Checkout path                           | Contents                                           |
| --------------------------------------- | -------------------------------------------------- |
| `.local/slskd-server/private/slskd.yml` | YAML for the private CLI-facing slskd instance     |
| `.local/slskd-server/private/peer.yml`  | YAML for the sharing peer                          |
| `.local/slskd-server/public/slskd.yml`  | YAML for the public CLI-facing slskd instance      |
| `.local/slskd-server/<mode>/slskd.env`  | Generated web password and ReadWrite API key       |
| `.local/slskd-server/<mode>/cli.toml`   | Connection profile for the mode's loopback API     |
| `.local/slskd-server/private/shares/`   | Directory mounted at `/shares` in the sharing peer |

Setup writes defaults when a file is missing and preserves edits on repeated runs.
Each container loads its own YAML file. The setup supplies the API key and HTTP settings through Docker Compose.
In private mode, Compose also fixes the Soulseek address and port to `soulfind:2242`.
After editing YAML, run `down` and then `up` for that mode to reload the file.
A restart can change the loopback port. Startup refreshes the corresponding CLI connection profile.

Git ignores the local directory. Docker keeps each slskd instance's application data in its own named volume at `/app`.
In Docker Desktop, use **Volumes** to locate the checkout's client or peer volume.
The client volume holds its database, logs, incomplete files, and downloads.
Private and public mode each have their own client volume.

### Data from the former setup

The old `slskd-instance` setup kept configuration in `.local/slskd-instance/` and application data in `.local/slskd-instance/app/`.
If you set `SLSKD_INSTANCE_CONFIG_DIR`, look there for the old YAML and CLI profile.
The later private setup kept shares in `.local/soulseek-test/shares/` and application data in Docker volumes named `slskd-cli-soulseek-*`.

Run setup for the new mode. Copy the settings you need into its YAML and select its new CLI connection profile.
Copy any files you want to share into the new private share directory.
To recover an old download, copy it from the old application directory or export it from the old client volume.
Use Docker Desktop’s **Containers** tab to stop your previous `slskd-cli-test-*` or `slskd-cli-soulseek-*` Compose project.

## Commands

| Command                           | Effect                                                                                |
| --------------------------------- | ------------------------------------------------------------------------------------- |
| `pnpm slskd-server --help`        | List commands and usage without Docker.                                               |
| `pnpm slskd-server private setup` | Create the local YAML, credentials, and share directory.                              |
| `pnpm slskd-server private up`    | Start or reuse Soulfind, start both slskd containers, and verify CLI access.          |
| `pnpm slskd-server private check` | Build the CLI and refresh its connection profile.                                     |
| `pnpm slskd-server private logs`  | Show checkout container logs.                                                         |
| `pnpm slskd-server private stop`  | Stop this checkout's slskd containers.                                                |
| `pnpm slskd-server private down`  | Remove this checkout's containers and retain its volumes.                             |
| `pnpm slskd-server soulfind logs` | Show logs for the shared Soulfind service.                                            |
| `pnpm slskd-server soulfind stop` | Stop the shared Soulfind service.                                                     |
| `pnpm slskd-server soulfind down` | Remove the shared service and its network after bringing down the attached checkouts. |

Use `public` in place of `private` to manage the public instance.
Run `unset SLSKD_CLI_CONFIG` to return to the default CLI profile.

## Share a file and find it

Start private mode and select its connection profile before running these commands:

```sh
pnpm slskd-server share
pnpm slskd-server shares
node dist/cli.js search create --query 'slskd server sample'
node dist/cli.js search candidates '<searchId>' --watch
```

The share command creates `slskd-server-sample.txt` and waits for the sharing peer to index it.
Replace `<searchId>` with the identifier from the create command.
Use the [download workflow](../guides/downloading.md) to enqueue a candidate.

Run `pnpm slskd-server unshare` to remove the sample from the peer's index.
Earlier search results and completed downloads remain in slskd.

## Test suites and CI

| Suite      | Command                | Scope                                                                    |
| ---------- | ---------------------- | ------------------------------------------------------------------------ |
| Workflow   | `pnpm test:workflow`   | Drive the built CLI from search through transfer completion.             |
| Functional | `pnpm test:functional` | Exercise one command or behavior through the built CLI.                  |
| Unit       | `pnpm test:unit`       | Call a critical function directly, such as search identifier validation. |

`pnpm test` discovers all three suites. Each contains one named Vitest TODO. The functional suite also checks server help. All three suites run without Docker.
Vitest selects this checkout's private connection profile and clears inherited connection overrides.
`pnpm test:e2e` runs the workflow suite.

Linux CI explicitly selects private mode and starts Soulfind in a scope for that run.
The job removes its containers and network at the end.
A failed Soulfind login or CLI compatibility check fails the job.
Scenarios that need a shared file can request one explicitly.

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
