# check

Check connectivity, authentication, and slskd compatibility. Report the slskd API and Soulseek endpoints.

```sh
slskd check
```

The command accepts the shared [connection options](../reference/configuration.md#overrides).
It requires slskd 0.26.1 or later and makes no state changes.

## Result

```json
{
  "ok": true,
  "result": {
    "compatible": true,
    "version": "0.26.2.0",
    "slskd": { "address": "127.0.0.1", "port": 5031 },
    "soulseek": { "address": "soulfind", "port": 2242 }
  }
}
```

| Field                               | Meaning                                                 |
| ----------------------------------- | ------------------------------------------------------- |
| `compatible`                        | The returned version passes the CLI compatibility check |
| `version`                           | The version reported by slskd                           |
| `slskd.address`, `slskd.port`       | Host and port the CLI uses to reach the slskd API       |
| `soulseek.address`, `soulseek.port` | Soulseek server address and port reported by slskd      |

The API port defaults to `80` for HTTP and `443` for HTTPS.
A Soulseek field is `null` when slskd has no value for it, such as when it has yet to connect.

A successful check does not prove ReadWrite permissions.
Verify the role in slskd configuration.

## Errors

Common errors include `MISSING_CONFIGURATION`, `AUTHENTICATION`, `INCOMPATIBLE`, `CONNECTION`, and `TIMEOUT`.
See [exit codes and recovery](../reference/errors.md).
