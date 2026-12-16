# Downloading files

Use this workflow to find files, select a candidate, and inspect its transfer.
First, configure your [connection profile](../reference/configuration.md) and run `slskd check`.

## Find and inspect candidates

```sh
slskd search create --query 'artist album'
slskd search '<searchId>' --watch
```

Use the returned search UUID in the second command.
Wait for `ended` with `reason: "completed"`. If the watch reaches its deadline, resume it. [Watching searches](watching-searches.md)
To reuse a retained search, obtain its identifier with `slskd search list`.

```sh
slskd search candidates '<searchId>'
```

Inspect the [candidate fields](../commands/search.md#candidate-fields) before choosing a file.
Compare filename, path, size, audio attributes, and peer availability against your needs.
Missing metadata does not establish quality or completeness.
If you need the whole release, inspect its [folder](release-folders.md) before enqueueing.

## Enqueue a selection

```sh
slskd transfer enqueue '<searchId>' '<candidateId>' --yes
```

Supply the selected candidate's identifiers exactly as returned.
Record the returned `transfer.id` and its `username`.
`existing:true` means the CLI found a matching transfer instead of creating another.

## Observe the transfer

```sh
slskd transfer show '<username>' '<transferId>'
```

Inspect raw `state`, normalized `status`, `terminal`, progress, and failure detail.
The [transfer reference](../commands/transfer.md#transfer-fields) explains the current compound-state limitation.
Repeat inspection as needed; the CLI has no transfer watch command.

slskd controls the final download location.
If `destination` is `null`, the CLI cannot establish the local path.
Transfer completion does not verify local file contents.

After an [uncertain mutation](../reference/errors.md#unknown-mutation-outcome), inspect slskd before repeating enqueue.
Use [transfer commands](../commands/transfer.md) when you intend to cancel or remove records.
