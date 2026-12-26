# Search progress over SignalR in slskd 0.26.2

The slskd web UI receives search state and counts over SignalR. It fetches candidates over REST after collection ends.
This note records the upstream behavior and its implications for a future CLI watcher.

## Connection and authentication

The slskd instance hosts its SignalR search hub at `/hub/search`. This route uses the same configured URL base as REST.
Connect with a SignalR client and register event handlers before starting the connection.
[Hub route](https://github.com/slskd/slskd/blob/0.26.2/src/slskd/Program.cs#L1144-L1152), [Web UI connection](https://github.com/slskd/slskd/blob/0.26.2/src/web/src/lib/hubFactory.js#L9-L29)

A Node client can supply the connection profile’s API key in the `X-API-Key` header.
The web UI authenticates with a JWT through `accessTokenFactory`.
Browser WebSocket connections cannot send a custom `X-API-Key` header through the SignalR JavaScript client.
[Hub authorization](https://github.com/slskd/slskd/blob/0.26.2/src/slskd/Search/API/Hubs/SearchHub.cs#L109-L126), [Authentication schemes](https://github.com/slskd/slskd/blob/0.26.2/src/slskd/Program.cs#L878-L883), [API key handler](https://github.com/slskd/slskd/blob/0.26.2/src/slskd/Common/Authentication/ApiKeyAuthentication.cs#L85-L107), [SignalR connection options](https://learn.microsoft.com/en-us/javascript/api/@microsoft/signalr/ihttpconnectionoptions?view=signalr-js-latest)

## Search events

| Event    | Payload and timing                                                                                                             |
| -------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `LIST`   | The current stored searches, sent to the caller when it connects. The web UI replaces its local search list.                   |
| `UPDATE` | The current state and counts for one search, broadcast to all connected clients. The web UI replaces the entry with that `id`. |
| `CREATE` | The new search, broadcast when slskd creates its record.                                                                       |
| `DELETE` | The deleted search, broadcast when slskd removes its record.                                                                   |

Search snapshots carry `id`, `state`, `isComplete`, `responseCount`, `fileCount`, and `lockedFileCount`.
`LIST` and `UPDATE` omit candidate response records. A client watching one search filters updates by `id`.
After reconnecting, the UI uses a fresh `LIST` to restore its view. The hub sends the current snapshot on connection.
[Search hub](https://github.com/slskd/slskd/blob/0.26.2/src/slskd/Search/API/Hubs/SearchHub.cs#L40-L126), [Search list query](https://github.com/slskd/slskd/blob/e472ecd706050332c8615dc3b908c92afaed592c/src/slskd/Search/SearchService.cs#L200-L215), [Web UI handlers](https://github.com/slskd/slskd/blob/0.26.2/src/web/src/components/Search/Searches.jsx#L49-L102)

slskd sends `UPDATE` on state changes. Its count updates use a 250 ms rate limiter while peers respond.
The tag defines a `RESPONSE` event helper. The search service accumulates peer responses and never calls that helper during collection.
[Search state and count updates](https://github.com/slskd/slskd/blob/e472ecd706050332c8615dc3b908c92afaed592c/src/slskd/Search/SearchService.cs#L272-L315), [Response event helper](https://github.com/slskd/slskd/blob/0.26.2/src/slskd/Search/API/Hubs/SearchHub.cs#L68-L78)

## Completion and candidates

1. A state change can send `UPDATE` with `isComplete: true` before slskd saves the response records.
2. During finalization, slskd sets `endedAt`, saves the accumulated response records, and sends another `UPDATE`.
3. When the UI sees `isComplete: true` for the selected search, it waits 500 ms and fetches `/api/v0/searches/{id}/responses` once.

The delay gives slskd time to finish the write. The two writes can still occur at different times.
A watcher can observe this interval through REST or SignalR.
[Search finalization](https://github.com/slskd/slskd/blob/e472ecd706050332c8615dc3b908c92afaed592c/src/slskd/Search/SearchService.cs#L278-L287), [Final response write](https://github.com/slskd/slskd/blob/e472ecd706050332c8615dc3b908c92afaed592c/src/slskd/Search/SearchService.cs#L348-L365), [Web UI result loading](https://github.com/slskd/slskd/blob/0.26.2/src/web/src/components/Search/Detail/SearchDetail.jsx#L55-L78), [Web UI REST call](https://github.com/slskd/slskd/blob/0.26.2/src/web/src/lib/searches.js#L27-L30)

## Implications for the CLI watcher

| Approach     | Trade-off                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| REST polling | Each request reads the current state of one search. The connection profile already supports REST. Polls continue when counts stay the same.   |
| SignalR      | One connection receives updates for every search. A client watching one search filters the events and refreshes its state after a disconnect. |

The CLI watcher polls search detail without fetching candidates.
It reports `reason: "completed"` when the state includes `Completed` and `endedAt` has a value.
After that event, run `slskd search candidates <searchId>` to fetch the candidates over REST.

A SignalR watcher could use `LIST` and `UPDATE` to report progress and apply the same completion check.
[CLI watcher](../../src/search.ts#L325-L370), [Watcher output](../commands/search.md#watch-events)

## Evidence scope

The hub behavior and authentication details come from source inspection of the slskd `0.26.2` tag.
The live SLSKD-3 captures measured REST and the CLI watcher. They did not measure SignalR delivery, reconnect timing, or authentication.
[Candidate timing research](search-candidate-timing.md)
