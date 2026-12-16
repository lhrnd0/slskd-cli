# Watching searches

Search creation and search observation are separate commands.
Create once, then reuse the returned search UUID when observing.

```sh
slskd search create --query 'artist album' --lifetime-seconds 60
slskd search '<searchId>' --watch
```

The default observation budget is 300 seconds, allowing time beyond the default search lifetime.
The [search reference](../commands/search.md#watch-options) lists duration and polling options.

## Read the stream

The stream emits `started`, `progress`, and `ended`. Each event includes the search summary.
Counts can rise while slskd collects responses. Wait for `ended` to learn why the watcher stopped.

| Outcome                           | Next step                                               |
| --------------------------------- | ------------------------------------------------------- |
| `ended` with `reason:"completed"` | Run `slskd search candidates '<searchId>'`              |
| `ended` with `reason:"deadline"`  | Watch the same search again                             |
| `ok:false`                        | Inspect the typed error before deciding how to proceed  |
| Signal termination or closed pipe | Observation stopped; do not assume the search completed |

Use `reason: "completed"` to identify a finalized search. [Watch events](../commands/search.md#watch-events)

## Resume observation

```sh
slskd search '<searchId>' --watch --watch-timeout-seconds 300
```

A new watch reads the current search summary. Use `slskd search '<searchId>'` to read one summary.
After the watch reports completion, retrieve candidates with `slskd search candidates '<searchId>'`.

After inspection, continue with [Downloading files](downloading.md) or [Release folders](release-folders.md).
