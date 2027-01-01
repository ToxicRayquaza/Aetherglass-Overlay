# Security policy

Only the latest published beta or stable release is maintained. Use the official repository and inspect updates before running them. Never grant the helper administrator privileges. The optional C# companion executes inside ACT with ACT's permissions. Review its source first.

## Reporting

Use [private vulnerability reporting](https://github.com/ToxicRayquaza/Aetherglass-Overlay/security/advisories/new) if enabled. If unavailable, request a private contact channel from the maintainer without publishing details. Never put credentials, real logs, sensitive reproduction steps or private player information in a public issue. Supply the version and a minimal synthetic example privately. No response deadline is guaranteed.

## Operating safely

- Keep ACT, OverlayPlugin, Chromium and Node.js on supported versions. Bind WebSocket services to loopback only. Do not port-forward the helper or proxy it to the internet.
- Use only trusted local overlay files. The helper verifies Host, Origin and JSON requests and binds to IPv4 loopback. These checks are not authentication against local programs. Stop the helper when finished.
- Never embed API keys, tokens or passwords in code, URLs shared with others or GitHub Actions. If exposed, revoke and rotate immediately, then remove any exposed copies and check provider activity. Deleting a commit alone cannot invalidate a key.
- Verify release checksums. A checksum hosted beside a ZIP detects corruption but cannot protect against a compromised publisher. Keep a backup before upgrades.

## Approved updates

The standalone helper has no installation endpoint available to any overlay. Exit and replace the executable yourself from a trusted source. Its embedded runtime unpacks into the Windows user profile and each bundled file is checked on startup. Keep this folder private.

In the legacy local edition, the helper and Update.cmd trust GitHub and the official repository's publishers. They verify the release asset SHA-256 digest from GitHub's API. This is not an independent publisher signature. The updater replaces only fixed overlay and Node runtime files, including its own code. Use a private writable folder and review the release before approval.

If replacement fails, the updater attempts to restore changed files. After interruption or an incomplete rollback, stop the helper and restore the newest complete .aetherglass-backup- folder over the installation or reinstall the official ZIP. Remove a leftover .aetherglass-update.lock only after confirming no updater is running. Keep your existing ACT URLs and site data. Delete old backups locally once satisfied.

## Helper auto-launch

Only enable auto-launch from the ACT companion for a private, trusted local installation. The launcher runs with ACT's permissions. Avoid running ACT elevated. Keep the installation directory and Node.js search path protected from changes by others. A page cannot choose the executable or folder. Disable auto-launch before moving or sharing the installation. A helper started by ACT can optionally follow ACT on exit. The companion checks the configured overlay URL, approved folder and filename. Keep the folder protected because replacing the executable there changes what ACT starts.

## Hosted edition

Only enable remembered pairing if you trust the publisher and every project on the same GitHub Pages origin. Browser storage and script privileges are shared by origin. A non-exportable key can still be used by scripts there. The helper permits hosted data lookups only after manual pairing or a fresh session challenge. The short-lived session does not permit software installation or changing Windows preferences. Do not approve an unsolicited pairing prompt. Keep the manual code private and clear your clipboard history. Revoke meter ends all sessions, removes trust and generates a new code.

Windows DPAPI protects saved data at rest under the current account. Software running under that account can still use or decrypt it. Do not save credentials on a shared account. Use only the Windows app to manage them. No web page receives the FFLogs client secret. Local programs can use the localhost API and consume your quota. Stop the helper when no longer needed.
