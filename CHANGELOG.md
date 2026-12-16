# Changelog

## Unreleased

### Changed

- Include the slskd API and Soulseek server addresses and ports in `slskd check`.

- Use `--api-url` and `apiUrl` for the slskd API address. Older TOML profiles that use `baseUrl` still load.
- Use `SLSKD_CLI_API_URL`, `SLSKD_CLI_API_KEY`, and `SLSKD_CLI_TIMEOUT_MS` for CLI overrides.
  Update scripts that set the previous unprefixed overrides.

### Development

- Create missing annotated version tags after successful `main` CI; preserve existing tags and reject conflicts.
- Document release PR approval, automatic tagging, and the separate future npm publication step.

## 0.1.0-beta.1 — Not published to npm

First public preview of the agent-first `slskd` command, packaged as `slskd-cli`.
The source tag exists. Registry publication remains pending.

### Added

- Search creation, listing, deletion, candidate inspection, and bounded progress watching.
- Folder discovery and explicit selected-file or all-files enqueue.
- Transfer inspection, idempotent enqueue, cancellation, record deletion, and completed-download clearing.
- Private message inspection, sending, acknowledgement, and bounded watching.
- JSON results, typed exit codes, connection profiles, request timeouts, and offline command help.
- MIT license, clean package installation checks, and Linux/macOS CI configuration.

### Fixed

- Reject a mismatched transfer username before inspection, cancellation, or deletion.
- Report `existing:true` when concurrent enqueue finds a transfer after a batch conflict.

### Preview limits

- Requires Node.js 24 or later and a configured slskd ReadWrite API key.
- Live compatibility check currently passes against slskd `0.26.1.0`; complete live workflow validation remains pending.
- slskd owns workflow state and transfer destinations. The CLI does not verify downloaded files.
- Watch commands cannot promise lossless capture across interruptions or slskd history limits.
- Interrupted mutations can have uncertain outcomes. The CLI does not automatically retry them.
- Windows support remains unverified.
