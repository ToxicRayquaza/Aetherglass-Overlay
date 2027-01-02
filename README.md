# Aetherglass 1.7.2

A customizable Final Fantasy XIV combat meter for ACT. View damage, healing, alliance rankings and raid tools. [Try the demo](https://toxicrayquaza.github.io/Aetherglass-Overlay/Demo.html) or [read the release history](CHANGELOG.md).

## Install the meter

1. With ACT, FFXIV ACT Plugin and OverlayPlugin working, open **Plugins → OverlayPlugin → New → Custom → MiniParse**.
2. Name it Aetherglass, start at 480 × 670 and paste `https://toxicrayquaza.github.io/Aetherglass-Overlay/` as its URL. Position it, then lock it in ACT. The basic meter needs no helper.
3. For personal records, create another MiniParse overlay at 380 × 250 with `https://toxicrayquaza.github.io/Aetherglass-Overlay/Records.html`. Position and lock it. Use **Settings → Combat → Preview celebration** to test.
4. Already hosted? Outside combat select **Settings → Updates → Check now → Update now**, then reload Records. Keep the same URLs. Update the Windows helper and ACT companion separately.

## Customize the meter

Unlock the meter and disable click-through to resize it. OverlayPlugin supports the bottom-right corner by itself. Disable any older companion and load [AetherglassControls.cs from 1.7.2](https://github.com/ToxicRayquaza/Aetherglass-Overlay/releases/download/v1.7.2/AetherglassControls.cs) after OverlayPlugin and reload the meter for all four corners. Locking hides the grips. Choose Max height (56 px by default) or Fill window under Appearance with Fit all bars enabled. **Settings → Appearance** controls automatic bar fitting, local background images, header color and badges. Compare the sample bars as you edit. Save or switch looks in **Presets**. To display rankings, enable **Settings → Combat → Show FFLogs rank** after connecting the helper.

## Optional FFLogs desktop helper

The hosted meter works with the existing 1.7 helper. Use the companion linked above for four-corner resizing. The helper’s built-in localhost page remains at 1.7.

Download [Aetherglass 1.7 for Windows x64](https://github.com/ToxicRayquaza/Aetherglass-Overlay/releases/download/v1.7.0/Aetherglass-v1.7.0-Windows-x64.zip) and [SHA256SUMS.txt](https://github.com/ToxicRayquaza/Aetherglass-Overlay/releases/tag/v1.7.0). Compare the ZIP with `Get-FileHash .\Aetherglass-v1.7.0-Windows-x64.zip` in PowerShell before extracting. The EXE is unsigned. Keep Windows protection enabled.

Requires Windows 10/11 x64 with .NET Framework 4.8. Node.js 24.24.0 is included. No administrator access or separate Node installation is needed.

1. Close any earlier helper. Extract the ZIP into its own permanent, user-owned folder. Keep the old installation available. Run AetherglassHelper.exe. Closing the window minimizes it to the notification area. Right-click the tray icon and select Exit to quit.
2. A saved 1.5 sign-in under the same Windows account is reused. Otherwise create a private V2 client at https://www.fflogs.com/api/clients/ with Public Client unchecked. Enter http://localhost as the required redirect. Aetherglass uses client credentials for public data and does not use the redirect.
3. Paste the Client ID and Client secret **into the Windows app only**. For automatic login, check Save sign-in before choosing Connect. The helper saves both with current-user Windows DPAPI after FFLogs verifies them. Check for Running and Verified. With saving off, new credentials are for the current session only.
4. Load the hosted meter above. Allow local network access only for the trusted site if asked. Remembered pairing trusts scripts sharing the GitHub Pages origin. See [Security](SECURITY.md) and [Privacy](PRIVACY.md) before enabling it.
5. In the helper, click Copy pairing code. In the meter, open Settings → FFLogs, click Paste, check Remember this meter and click Pair and test. If clipboard access fails, use Ctrl+V. Confirm the request in Windows within 36 seconds. Only approve if you just asked to pair. Check the connection lights and Trusted status. Test connection makes a fresh FFLogs request.
6. Enable **Reconnect automatically** for future sessions. A single helper remembers one meter. Approving a replacement invalidates the previous key and sessions.
7. In ACT → Plugins → Plugin Listing, load the included AetherglassControls.cs after OverlayPlugin. Replace your older copy if already installed. Under AetherglassControls select Enable auto-launch, choose AetherglassHelper.exe and confirm the trusted path. This is optional. An older launcher selection cannot start the new EXE.
8. In the helper select the tray and exit-with-ACT options if desired. Exit the helper from the tray, then restart ACT. Give the meter a few seconds to reconnect. Only a helper launched by ACT follows its lifetime. An already running helper is left alone.

## Local alternative

With the helper open use `http://127.0.0.1:17362/Aetherglass.html` and `http://127.0.0.1:17362/Records.html` for direct local access without pairing. Wait for Offline copy ready before closing the helper. Each origin has separate settings. Transfer preferences through **Settings → Updates → Export settings / Import settings**. Re-select custom audio and relink encounters. Check exports for names before sharing them.

## Controls and recovery

- Reconnect automatically restores a remembered connection when the meter loads. To pause, uncheck it. Reconnect opens a fresh session on demand. Manual pairing works without device storage until the meter reloads or the helper restarts.
- Forget pairing deletes this browser's saved key. Revoke meter in Windows removes helper trust, expires active sessions and changes the pairing code. Use both to fully unpair. To disable launch, use Disable auto-launch in ACT.
- Forget sign-in removes the shared Windows credential file and restarts the worker without credentials. To retire the setup, also revoke the meter and disable auto-launch. Revoke the client on FFLogs if it was disclosed.
- Recent activity in the tray menu shows the last 25 local status messages in memory. If startup fails, check for another helper on port 17362. If verification fails, check credentials and connectivity. If device storage is blocked, leave Remember unchecked and pair manually.
- If automatic ranks or import are missing, check the encounter, difficulty, home world and current job. Adjusted DPS requires enriched data or a matching public upload after combat. The helper does not upload your logs.
- ACT and third-party tools carry account risk under Square Enix rules. This project is independent of Square Enix, ACT and FFLogs.

## Build from source

The source folder includes the meter, ACT companion, legacy local edition and test scripts. For development only, install Python 3 and Node.js 22+ on Windows x64 with .NET Framework 4.8. Run `node build.js` and `node pages.js` from the source folder. Download [the official Windows x64 Node.js archive](https://nodejs.org/dist/v24.24.0/node-v24.24.0-win-x64.zip) as `runtime/node.zip` and run `python windows/build.py`. The script checks the pinned SHA-256 before it builds `dist/windows/AetherglassHelper.exe` using the Windows compiler. Third-party runtime terms are in NODE-LICENSE.txt.

Run `node --test tests/*.test.js` in a shell with glob support. The browser suites use playwright-core, ws and CHROME_PATH pointing to Chromium. Run each tests/*browser.js in sequence with port 17362 free. The desktop suite intercepts the hosted URL locally and uses simulated FFLogs and ACT data.
