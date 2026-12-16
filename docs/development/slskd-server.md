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
Startup checks the upstream address, port, and account in the YAML. It then verifies the CLI connection.
Public mode starts one slskd container. The sharing peer and sample share commands belong to private mode.

## Configuration and data

| Checkout path                           | Contents                                           |
| --------------------------------------- | -------------------------------------------------- |
| `.local/slskd-server/private/slskd.yml` | YAML for the private CLI-facing slskd instance     |
| `.local/slskd-server/private/peer.yml`  | YAML for the sharing peer                          |
| `.local/slskd-server/public/slskd.yml`  | YAML for the public CLI-facing slskd instance      |
| `.local/slskd-server/<mode>/slskd.env`  | Container credentials and API address on the host  |
| `.local/slskd-server/<mode>/cli.toml`   | Connection profile for the published API           |
| `.local/slskd-server/private/shares/`   | Directory mounted at `/shares` in the sharing peer |

Setup creates the YAML and `slskd.env` files when they are missing. Repeated setup preserves edits.
The `up` and `check` commands write `cli.toml` after the built CLI connects to the running container.
Each container loads its own YAML file. The setup supplies the API key and HTTP settings through Docker Compose.
In private mode, Compose also fixes the Soulseek address and port to `soulfind:2242`.
After editing YAML, run `down` and then `up` for that mode to reload the file.
When Docker chooses the port, a restart can change it. Startup refreshes the corresponding CLI connection profile.

Git ignores the local directory. Docker keeps each slskd instance's application data in its own named volume at `/app`.
In Docker Desktop, use **Volumes** to locate the checkout's client or peer volume.
The client volume holds its database, logs, incomplete files, and downloads.
Private and public mode each have their own client volume.

### API address and port on the host

Both the CLI-facing slskd instance and the sharing peer listen on port `5030` inside their own containers.
They can use the same port because each container has its own network address.
Docker publishes only the CLI-facing API on the host. The peer's API stays inside Docker.

By default, Docker publishes the CLI-facing API on `127.0.0.1` and chooses a free host port.
To select the address and port, edit or add these settings in `.local/slskd-server/<mode>/slskd.env`:

```dotenv
SLSKD_SERVER_BIND_ADDRESS=127.0.0.1
SLSKD_SERVER_HOST_PORT=5031
```

Use `0` to let Docker choose the host port. If two checkouts run together, give them different fixed ports or use `0`.
Run `pnpm slskd-server <mode> up` to apply the settings and refresh `cli.toml`.
Run `pnpm slskd-server <mode> check` to see both endpoints. The `slskd` fields describe the API on the host.
The `soulseek` fields describe the upstream server reported by slskd.
For upstream configuration, see [Public Soulseek](#public-soulseek).

### Server environment variables

| Variable                                   | Where it is set                | Purpose                                                                               |
| ------------------------------------------ | ------------------------------ | ------------------------------------------------------------------------------------- |
| `SLSKD_API_KEY`                            | `slskd.env`                    | Configures the key accepted by slskd. The value starts with `role=ReadWrite;`.        |
| `SLSKD_PASSWORD`                           | `slskd.env`                    | Sets the slskd web login password.                                                    |
| `SLSKD_CONFIG`                             | Docker Compose                 | Points slskd to the mounted YAML.                                                     |
| `SLSKD_HTTP_PORT`                          | Docker Compose                 | Sets the HTTP port inside the slskd container.                                        |
| `SLSKD_SERVER_BIND_ADDRESS`                | `slskd.env`                    | Selects the host IP address Docker publishes the API on.                              |
| `SLSKD_SERVER_HOST_PORT`                   | `slskd.env`                    | Selects the published host port. Use `0` for automatic assignment.                    |
| `SLSKD_NO_HTTPS`, `SLSKD_NO_VERSION_CHECK` | Docker Compose                 | Disable HTTPS and startup version checks in this setup.                               |
| `SLSKD_SLSK_ADDRESS`, `SLSKD_SLSK_PORT`    | Private mode in Docker Compose | Point both slskd containers to Soulfind. Public mode reads the upstream from YAML.    |
| `SLSKD_SERVER_SCOPE`                       | Shell running `slskd-server`   | Selects a separate Soulfind service and network. CI sets a unique value for each run. |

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

## Share a file and find it

Start private mode and select its connection profile before running these commands:

```sh
pnpm slskd-server share
pnpm slskd-server shares
node dist/cli.js search create --query 'slskd server sample'
node dist/cli.js search '<searchId>' --watch
```

The share command creates `slskd-server-sample.txt` and waits for the sharing peer to index it.
Replace `<searchId>` with the identifier from the create command.
When the watcher reports `reason: "completed"`, run `node dist/cli.js search candidates '<searchId>'`.
Use the [download workflow](../guides/downloading.md) to enqueue a candidate.

Run `pnpm slskd-server unshare` to remove the sample from the peer's index.
Earlier search results and completed downloads remain in slskd.

See [Testing](testing.md) for test suites, local checks, and CI.
