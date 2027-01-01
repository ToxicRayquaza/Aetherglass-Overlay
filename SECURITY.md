# Security policy

Only the latest published beta or stable release is maintained. Use the official repository and inspect updates before running them. Never grant the helper administrator privileges. The optional C# companion executes inside ACT with ACT's permissions. Review its source first.

## Reporting

Use [private vulnerability reporting](https://github.com/ToxicRayquaza/Aetherglass-Overlay/security/advisories/new) if enabled. If unavailable, request a private contact channel from the maintainer without publishing details. Never put credentials, real logs, sensitive reproduction steps or private player information in a public issue. Supply the version and a minimal synthetic example privately. No response deadline is guaranteed.

## Operating safely

- Keep ACT, OverlayPlugin, Chromium and Node.js on supported versions. Bind WebSocket services to loopback only. Do not port-forward the helper or proxy it to the internet.
- Use only trusted local overlay files. The helper verifies Host, Origin and JSON requests and binds to IPv4 loopback. These checks are not authentication against local programs. Stop the helper when finished.
- Never embed API keys, tokens or passwords in code, URLs shared with others or GitHub Actions. If exposed, revoke and rotate immediately, then remove any exposed copies and check provider activity. Deleting a commit alone cannot invalidate a key.
- Verify release checksums. A checksum hosted beside a ZIP detects corruption but cannot protect against a compromised publisher. Keep a backup before upgrades.
