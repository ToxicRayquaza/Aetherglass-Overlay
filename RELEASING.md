# Publishing releases

Use a trusted, clean clone of ToxicRayquaza/Aetherglass-Overlay. Keep the original license. Configure a GitHub no-reply commit address and check author metadata. Enable two-factor authentication, push protection, secret scanning and private vulnerability reporting where available. Restrict direct pushes and release tag changes in repository rules. Never give a workflow FFLogs credentials.

1. Update installedTag in src/updates.js, the README, gallery heading, test fixtures and changelog. Use tags like v1.4.0-beta or v1.4.0. Increment at least one number for the next beta. The same numeric stable version supersedes a beta.
2. In a clean checkout with Node.js 22+ and Python 3.10+, run `python3 package.py`. Review the build, file list and staged diff, including tests. The pattern checks are partial. Inspect examples, names, URLs and new assets by hand. No environment file, browser data, screenshot, developer log or credential belongs in Git. GitHub automatically offers full tagged source snapshots, so review every tracked file.
3. Run node pages.js and execute tests/browser.js and every tests/*-browser.js with Node, playwright-core and CHROME_PATH and smoke-test the extracted ZIP. Check ACT on Windows and FFLogs separately before claiming compatibility. On Windows use `Get-FileHash .\dist\Aetherglass-v1.4.0-beta.zip -Algorithm SHA256` to compare with SHA256SUMS.txt.
4. Push reviewed changes. From Releases choose Draft a new release. Create the exact installedTag against the reviewed commit. Copy only the public changelog, avoid generated contributor details and attach the matching ZIP, runtime JSON and SHA256SUMS.txt from dist. Mark beta tags as pre-releases. Confirm the tag, license, public contents and checksum before publishing.
5. Check the public release from the previous live overlay with Settings → Updates → Check now. Drafts and bare Git tags cannot trigger prompts. The first build with notifications is 1.4 Beta. Earlier users must upgrade manually. The checker reads the first 100 release entries and only accepts matching numeric tags and prerelease flags.

The installer reads only the fixed runtime list in installer.js. Require a manual ZIP upgrade if dependencies change outside that list (including native controls and launchers). Omit the JSON asset for incompatible upgrades. Check both asset hashes against GitHub API digests.

If a credential ever reaches GitHub, revoke it immediately even if the release is still a draft. Follow GitHub's sensitive-data removal guidance.

## Hosted releases

Configure GitHub Pages once for gh-pages, root. In a clean worktree of that branch keep the previously published versions. After packaging, run `node pages.js ../site` from main with that worktree as ../site. Review the generated diff and verify no previously released version changed. Commit the static files on gh-pages and push without forcing. GitHub automatically builds and deploys the branch. Check the public root, Records.html, version.json and the versioned meter before announcing availability. Use a new tag for every change to versioned pages because browsers cache those URLs.

## Desktop package

Follow README.md to build the Windows executable from the same commit. Run `python windows/package.py` from the repository root and add the resulting Windows ZIP digest to the external SHA256SUMS.txt. Verify the embedded resource hashes, Node license, archive paths and both ZIPs before publishing. The legacy runtime JSON cannot update the native executable or companion.
