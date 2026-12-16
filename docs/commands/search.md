# search

Create searches, watch progress, inspect candidates, and discover peer folders.
All search commands accept shared [connection options](../reference/configuration.md#overrides).

| Command                                               | Purpose                                            |
| ----------------------------------------------------- | -------------------------------------------------- |
| [list](#list)                                         | List searches stored in slskd                      |
| [create](#create)                                     | Start a literal search query                       |
| [Search summary and watch](#search-summary-and-watch) | Read or watch one search by identifier             |
| [candidates](#candidates)                             | Retrieve candidates in one response                |
| [folder](#folder)                                     | Discover or refresh a candidate's immediate folder |
| [delete](#delete)                                     | Delete a search and its responses                  |

## list

```sh
slskd search list
```

Returns active and completed searches, including older searches still retained by slskd.
It does not fetch candidates.

```json
{
  "ok": true,
  "result": {
    "searches": [
      {
        "searchId": "<searchId>",
        "query": "artist album",
        "state": "Completed, TimedOut",
        "startedAt": "2026-11-01T12:00:00Z",
        "endedAt": "2026-11-01T12:01:00Z",
        "responseCount": 12,
        "fileCount": 48,
        "lockedFileCount": 3
      }
    ]
  }
}
```

Each summary contains a `searchId`, `query`, raw `state`, timestamps, and response, file, and locked-file counts.
Unavailable metadata is `null`; an empty instance returns `searches: []`.
Use the listed UUID directly with `candidates`, `folder`, `delete`, or candidate enqueue.

## create

```sh
slskd search create --query 'artist album' --lifetime-seconds 60
```

| Option                         | Meaning                                 | Default |
| ------------------------------ | --------------------------------------- | ------- |
| `--query <text>`               | Required, nonblank literal search query | —       |
| `--lifetime-seconds <seconds>` | Integer from `5` to `300`               | `60`    |

The CLI passes the query without rewriting it or inferring filters.
This command does not require `--yes`.

```json
{ "ok": true, "result": { "searchId": "<searchId>", "lifetimeSeconds": 60 } }
```

`searchId` is slskd's UUID, shared across all search commands.
Previous signed CLI search references are unsupported; use `list` to obtain the UUID.
The lifetime controls collection, not how long completed candidates remain available.
slskd owns retention; the CLI imposes no separate age limit.

For slskd 0.26.1, the CLI converts seconds to milliseconds for the upstream timeout field.
That version interprets the field in milliseconds despite describing it as seconds.

## Search summary and watch

```sh
slskd search '<searchId>'
slskd search '<searchId>' --watch --poll-interval-ms 1000 --watch-timeout-seconds 300
```

The one-shot form returns one search summary with the same fields as an entry in `search list`.
Use `--watch` to stream search summaries as slskd reports progress.
Both forms read search details without fetching candidates.

### Watch options

| Option                              | Meaning                                                                       | Default |
| ----------------------------------- | ----------------------------------------------------------------------------- | ------- |
| `--watch`                           | Stream one search as newline-delimited JSON                                   | Off     |
| `--poll-interval-ms <ms>`           | Integer from `100` to `60000`                                                 | `1000`  |
| `--watch-timeout-seconds <seconds>` | Integer from `1` to `3600`. Bounds observation after the compatibility check. | `300`   |

The polling and watch timeout options require `--watch`.
The shared `--timeout-ms` still bounds each HTTP request separately.

### Watch events

Every event appears under `result` in the shared [output envelope](../reference/output.md#watch-streams).
All events contain `searchId`, `query`, `state`, `startedAt`, `endedAt`, `responseCount`, `fileCount`, and `lockedFileCount`.
Unavailable values are `null`.

| Event      | Meaning                                                              |
| ---------- | -------------------------------------------------------------------- |
| `started`  | The first valid search summary arrived.                              |
| `progress` | A search summary arrived, even if its counts stayed the same.        |
| `ended`    | The watcher finished with `reason` set to `completed` or `deadline`. |

```json
{"ok":true,"result":{"event":"started","searchId":"<searchId>","query":"artist album","state":"InProgress","startedAt":"2026-11-01T12:00:00Z","endedAt":null,"responseCount":0,"fileCount":0,"lockedFileCount":0}}
{"ok":true,"result":{"event":"progress","searchId":"<searchId>","query":"artist album","state":"InProgress","startedAt":"2026-11-01T12:00:00Z","endedAt":null,"responseCount":0,"fileCount":0,"lockedFileCount":0}}
{"ok":true,"result":{"event":"progress","searchId":"<searchId>","query":"artist album","state":"InProgress","startedAt":"2026-11-01T12:00:00Z","endedAt":null,"responseCount":12,"fileCount":48,"lockedFileCount":3}}
{"ok":true,"result":{"event":"progress","searchId":"<searchId>","query":"artist album","state":"Completed, TimedOut","startedAt":"2026-11-01T12:00:00Z","endedAt":"2026-11-01T12:01:00Z","responseCount":12,"fileCount":48,"lockedFileCount":3}}
{"ok":true,"result":{"event":"ended","reason":"completed","searchId":"<searchId>","query":"artist album","state":"Completed, TimedOut","startedAt":"2026-11-01T12:00:00Z","endedAt":"2026-11-01T12:01:00Z","responseCount":12,"fileCount":48,"lockedFileCount":3}}
```

The watcher emits `progress` for the initial summary and the last poll.
slskd can report `Completed` before it saves the final responses. It saves `endedAt` with those responses.
The watcher reports `reason: "completed"` when the state includes `Completed` and `endedAt` has a value.
`Completed` can accompany `TimedOut`, `Cancelled`, `Errored`, or a collection limit.
[Candidate timing research](../research/search-candidate-timing.md#evidence-and-limits)

The deadline ends observation. Its event contains the last summary, or the search identifier with `null` values if no read succeeded.
Read [Watching searches](../guides/watching-searches.md) for resuming observation and retrieving candidates.
See [watch stream termination](../reference/output.md#watch-streams) for errors, signals, and closed pipes.

## candidates

```sh
slskd search candidates '<searchId>'
```

Returns the current `{searchId,candidates:[...]}` snapshot in one response.
To retrieve the finalized candidates, run this command after `ended` with `reason: "completed"`.
The CLI does not rank or select candidates.

```json
{
  "ok": true,
  "result": {
    "searchId": "<searchId>",
    "candidates": [
      {
        "candidateId": "<candidateId>",
        "searchId": "<searchId>",
        "username": "peer",
        "path": "Artist/Album/01 - Track.flac",
        "filename": "01 - Track.flac",
        "extension": ".flac",
        "size": 12345678,
        "queueLength": 0,
        "hasFreeUploadSlot": true,
        "uploadSpeed": 1200000,
        "bitRate": 900,
        "length": 240,
        "sampleRate": 44100,
        "bitDepth": 16,
        "isVariableBitRate": false,
        "isLocked": false
      }
    ]
  }
}
```

### Candidate fields

| Fields                                            | Meaning                                            |
| ------------------------------------------------- | -------------------------------------------------- |
| `candidateId`, `searchId`                         | Opaque candidate identifier and its search UUID    |
| `username`, `path`, `filename`                    | Source peer, remote path, and basename             |
| `extension`, `size`                               | Reported extension and byte size                   |
| `queueLength`, `hasFreeUploadSlot`, `uploadSpeed` | Reported peer availability and upload speed        |
| `bitRate`, `length`, `sampleRate`, `bitDepth`     | Available parsed audio attributes                  |
| `isVariableBitRate`, `isLocked`                   | Reported variable-bitrate and locked-file metadata |

Unavailable metadata is `null`.
Extensions reflect upstream metadata and can be empty.
Candidate identifiers belong to their search; pass both identifiers when enqueueing.

## folder

```sh
slskd search folder '<searchId>' '<candidateId>' --yes
slskd search folder '<folderRef>' --yes
```

Discovery requests the candidate's immediate directory from its peer.
Refresh uses a returned `folderRef` without requiring the original search.
Both forms require `--yes` and use the configured request timeout.
Neither form starts transfers.

The result contains `folderRef`, `username`, `directory`, and `files`.

```json
{
  "ok": true,
  "result": {
    "folderRef": "<folderRef>",
    "username": "peer",
    "directory": "Artist/Album",
    "files": [
      {
        "fileId": "<fileId>",
        "path": "Artist/Album\\01 - Track.flac",
        "filename": "01 - Track.flac",
        "size": 12345678,
        "extension": ".flac",
        "bitRate": 900,
        "length": 240,
        "sampleRate": 44100,
        "bitDepth": 16,
        "isVariableBitRate": false,
        "isLocked": false,
        "eligible": true,
        "ineligibleReason": null
      }
    ]
  }
}
```

Each file includes an opaque `fileId`, remote path, basename, byte size, extension, and available audio attributes.
`eligible` indicates whether the file can be selected for enqueue.
`ineligibleReason` explains invalid filenames, nested paths, invalid sizes, or reported locks; otherwise it is `null`.
Other unavailable metadata is `null`.
Identifiers change when their identifying remote path or size changes.
See [Release folders](../guides/release-folders.md) before choosing files.

## delete

```sh
slskd search delete '<searchId>' --yes
```

Deletes the search and its stored responses.
Returns `{searchId,deleted:true}` under `result`.
After an uncertain deletion, inspect `search list` before deciding whether to retry.

## Errors and upstream evidence

Relevant errors include `INVALID_INPUT`, `MISSING_SEARCH`, `EXPIRED_SEARCH`, `MISSING_CANDIDATE`, and `UNAVAILABLE_FOLDER`.
Missing directories and incomplete responses are errors, rather than successful empty folders.
Expired or missing searches are errors, rather than normal watch completion.
See [shared errors](../reference/errors.md) for connection failures and uncertain mutations.

Compatible-version upstream sources:
[Search service](https://github.com/slskd/slskd/blob/0.26.1/src/slskd/Search/SearchService.cs),
[Search model](https://github.com/slskd/slskd/blob/0.26.1/src/slskd/Search/Types/Search.cs),
[Search controller](https://github.com/slskd/slskd/blob/0.26.1/src/slskd/Search/API/Controllers/SearchesController.cs),
[Search states](https://github.com/jpdillingham/Soulseek.NET/blob/10.0.2/src/SearchStates.cs),
and [peer-directory controller](https://github.com/slskd/slskd/blob/0.26.1/src/slskd/Users/API/Controllers/UsersController.cs).
