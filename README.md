# Aetherglass 1.5

A customizable FFXIV damage and healing meter for Advanced Combat Tracker on Windows. Square Enix prohibits third-party tools. In-game use carries account risk.

[Interactive demo](https://toxicrayquaza.github.io/Aetherglass-Overlay/Demo.html) · [Release history](CHANGELOG.md) · [Privacy](PRIVACY.md)

## Install the hosted meter

1. Verify [ACT](https://advancedcombattracker.com/download.php) records FFXIV combat with the [FFXIV plugin](https://github.com/ravahn/FFXIV_ACT_Plugin) and enable [OverlayPlugin](https://github.com/OverlayPlugin/OverlayPlugin/releases).
2. Under Plugins → OverlayPlugin.dll → New, select **Custom → MiniParse**. Name it Aetherglass and paste `https://toxicrayquaza.github.io/Aetherglass-Overlay/`. Start at 480 × 640. The basic meter works without Node.js or FFLogs.
3. Optionally create a second MiniParse overlay named Aetherglass Records at `https://toxicrayquaza.github.io/Aetherglass-Overlay/Records.html` (380 × 250). Position both windows, lock them in ACT and try Settings → Combat → Personal best → Preview celebration.

Choose a metric and click a player for details. Drag the bottom-right grip to resize or double-click to reset. Use Settings → Appearance for themes and Raid for progression tools.

## Upgrade to 1.5

- **Hosted** — Outside combat choose Settings → Updates → Check now → Update now, then reload Records. If ACT has a pinned version URL, use the two standard addresses above for future launches. Switching versions clears session history.
- **Local or FFLogs users** — Use the full [1.5 ZIP](https://github.com/ToxicRayquaza/Aetherglass-Overlay/releases/download/v1.5.0/Aetherglass-v1.5.0.zip) for this upgrade. The old installer cannot replace the launcher or remove V1. Close the helper and extract to a new private folder. Keep the previous folder as a backup. For file-only use, browse to Aetherglass.html and Records.html in the extracted folder.
- **Changing addresses** — Before switching, use Settings → Updates → Export settings. Import at the new address and reload. Keep exports private. Reselect custom audio and relink encounters. Staying on the same hosted or localhost origin preserves browser preferences.

## Optional FFLogs V2

1. Extract the 1.5 ZIP and install [Node.js 22+](https://nodejs.org/).
2. Create a [V2 client](https://www.fflogs.com/api/clients/) with **Public Client unchecked**. Enter `http://localhost` as the required redirect URL. The client credentials flow does not use the redirect.
3. Run **Start-FFLogs-V2.cmd**. Enter the client ID and secret only in the masked prompts. Leave the helper open.
4. **Hosted** — In Settings → FFLogs paste only the temporary pairing code from the helper and click **Pair and test**. Repeat after each reload. Allow local network access if prompted.
5. **Alternatively, for auto-launch** use `http://127.0.0.1:17362/Aetherglass.html` and `http://127.0.0.1:17362/Records.html`. Select **Test connection** and wait for **Offline copy ready** before closing the helper. Without cached startup, launch the helper before ACT.

Both lights should turn green. If the helper light is red, check the running helper and pairing. If only the API light is red, check your credentials and retry Test connection.

## Remember or forget credentials

- Answer **Y** to encrypt both fields on this PC with Windows DPAPI under your Windows account. Press Enter for session only. Saved data lives in `%LOCALAPPDATA%\Aetherglass\fflogs-v2.dpapi`, outside your installation. Only save on a trusted account. Programs running as you can decrypt it.
- Saving happens before verification. To correct a typo, rotate or remove credentials, close the helper, run **Forget-FFLogs-V2.cmd** and confirm with **Y**. Restart to enter replacements. This affects all copies using this Windows account. Revoke any exposed secret on FFLogs.
- If both FFLOGS_CLIENT_ID and FFLOGS_CLIENT_SECRET are already configured in the environment they are used when no file exists. Remove those separately to see the prompts.

## Start with ACT

1. Use the localhost addresses above and wait for Offline copy ready. Save credentials for unattended sign-in or expect prompts each time.
2. In ACT → Plugins → Plugin Listing disable the old AetherglassControls entry if present. Add or enable this folder’s **AetherglassControls.cs** once, after OverlayPlugin. Restart ACT if replacing a loaded companion.
3. In Plugins → AetherglassControls click **Enable auto-launch**, select **Start-FFLogs-V2.cmd** from this trusted folder and confirm. Approve it again even if you used an older launcher.
4. Close the manual helper and reload the cached localhost meter. The companion skips startup when port 17362 is occupied. Check both lights again. If the meter cannot load, start the helper manually and refresh the cache.
5. **Disable auto-launch** in the same tab stops future launches. Close a running helper separately. Disabling does not delete saved credentials.

For footer lock and click-through controls, load the same companion after OverlayPlugin. Hold Ctrl+Shift to interact during click-through.

## Ranks and adjusted damage

Enable the rank column under Combat and **Detect encounter for ranks** under FFLogs. The badge shows the public All Stars rank for the current job and boss. If detection is uncertain, link the correct boss and difficulty manually. Link the encounter for personal-best comparisons.

Enable rDPS, nDPS or aDPS in Combat and **Auto-load adjusted DPS** in FFLogs. Standard ACT needs a public clear in FFLogs character history. The helper checks for about three minutes after combat, matching character, world, job, encounter, difficulty, start time (within 15 seconds) and duration (within 10 seconds). Keep your clock synced. Missing values show N/A. For late or ambiguous results paste a public report URL with a numbered fight and click **Load fight metrics**.

Aetherglass sends identifiers to FFLogs for lookups even with names hidden. It does not upload combat logs.
