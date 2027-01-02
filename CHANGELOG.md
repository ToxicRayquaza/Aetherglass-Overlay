# Changelog

## 1.7.2 — Bar sizing and unlocked corners

- Under Settings → Appearance, enable Fit all bars to window. Choose Max height (56 px by default, adjustable from 24 to 160 px) or Fill window. Both modes shrink rows to fit larger groups.
- Locking the overlay hides the grips and disables resizing. Unlock it and turn off click-through to resize. Try Solo and 4 players in the demo.
- Hosted users can select Settings → Updates → Check now → Update now. For all four native corners, download AetherglassControls.cs from the 1.7.2 release, disable the previous copy in ACT, load the new file after OverlayPlugin and reload the meter. Keep only one copy enabled. Without it, use the bottom-right corner.
- The 1.7 Windows FFLogs helper remains compatible. Its embedded localhost meter stays at 1.7. This patch includes the hosted meter and the local HTML/command-line edition. Live ACT corner behavior still needs confirmation.

## 1.7.1 — Hosted meter hotfix

- Auto-fit distributes the available height evenly in older ACT browsers.
- Removed the width slider and 900 px cap. Lock the overlay position in ACT and disable click-through to resize from any corner. Double-click a corner to reset.
- The meter remembers its size and position across reloads. No helper upgrade is required.

## 1.7 (v1.7.0) — Customization and general bug fixes

### Customization additions

- Choose a local background image, adjust its strength and set the header text color in **Settings → Appearance → Window**. Images stay on the device and are excluded from settings exports.
- Preview four sample bars across every Settings tab. Style Studio controls now live in Appearance, with saved looks and starter themes in **Presets**.
- Choose the Snowflake badge, see the original Limit Break diamond in gold and a brighter metallic Sage icon.
- **Fit all bars to window** is on by default. Turn it off in Appearance to use the manual row limit. Each player's tombstone counts deaths for this pull and resets on the next.
- FFLogs ranks start hidden for new users. Enable **Settings → Combat → Show FFLogs rank** to display them. Existing saved choices are preserved.

### General bug fixes

- Resize from any corner. Fast drags keep the opposite corner anchored and recover from interrupted input.
- Improved readability in short windows and kept the settings tabs accessible at narrow widths.
- Sharpened Commendation lettering at different sizes and display scales while keeping its transparent background and animated count-up.

### Updating from 1.6

Outside combat, use **Settings → Updates → Check now → Update now** and reload the Records overlay. Keep your hosted URLs. The 1.6 helper still works with the hosted meter.

For localhost with the desktop helper, exit the helper, extract the Windows x64 ZIP, and launch the new AetherglassHelper.exe. Select the new executable in ACT if you moved it. The executable is unsigned. The smaller ZIP and runtime JSON support the command-line edition.

## 1.6 (v1.6.0) — Desktop helper

- Standalone x64 helper with embedded runtime, masked sign-in and optional encrypted reuse of 1.5 credentials.
- Tray controls, recent status history, optional ACT launch and shutdown.
- Hosted pairing with Windows approval, non-exportable browser keys, renewable sessions and revocation.
- Local preview of the pairing flow, manual fallback, guide and automated tests.
- Existing V2 job ranks, adjusted DPS imports, personal records and meter preferences retained.

Hosted users can update in Settings → Updates. For automation, exit the old helper, extract the Windows x64 ZIP to a fresh folder, replace the ACT companion and approve the new executable. Pair once on the hosted URL. The unsigned helper requires Windows 10/11 x64 and .NET Framework 4.8. [Setup and security guide](https://github.com/ToxicRayquaza/Aetherglass-Overlay/blob/v1.6.0/README.md).

## 1.5 (v1.5.0)

### Changes since 1.46.3

- Show each player's public All Stars place for the detected boss, difficulty and current job. Use Best % for the color. Cache each job separately and show N/A when a placement is missing.
- Automatically load rDPS, nDPS and aDPS from a uniquely matched public clear. Retry delayed uploads for about three minutes and keep results on the original pull. Manual report imports remain available.
- Control automatic imports independently of rank badges and personal-best alerts in Settings → FFLogs. Standard ACT requires a public upload for these metrics.
- Switch to FFLogs V2 exclusively. Remove the V1 key field, launcher and helper code. Add setup instructions to Settings → FFLogs.
- Optionally encrypt the client ID and secret for the current Windows account with DPAPI. Run Forget-FFLogs-V2.cmd to remove them after closing the helper.
- Update ACT auto-launch for the V2 launcher and check the standard Windows Node.js installation folder before PATH.

### Upgrade

- **Hosted meter** — Outside combat, choose Settings → Updates → Check now → Update now and reload Records. New users can paste https://toxicrayquaza.github.io/Aetherglass-Overlay/ into a Custom MiniParse overlay.
- **FFLogs or local installation** — Close the old helper and extract Aetherglass-v1.5.0.zip into a fresh folder. Older local updaters cannot install this change. Use Node.js 22+ and Start-FFLogs-V2.cmd. Hosted users must pair again after reloading. Keep the same overlay origin to retain preferences.
- **Auto-launch** — Replace AetherglassControls.cs and approve the new V2 launcher in ACT. This requires the cached localhost meter.

[Setup and migration guide](https://github.com/ToxicRayquaza/Aetherglass-Overlay/blob/v1.5.0/README.md) · [All releases and changes](https://github.com/ToxicRayquaza/Aetherglass-Overlay/blob/v1.5.0/CHANGELOG.md)

## 1.46.3 Beta (v1.4.9-beta)

- Detect matching encounters for FFLogs rank lookups on pull, including The Voidcast Dais (Extreme).
- View the detected fight or disable detection in Settings → FFLogs. Manual links take priority.
- Check ACT for your home world when missing from the party roster.

## 1.46.2 Beta (v1.4.8-beta)

- Paste a helper pairing code in Settings → FFLogs, then select Pair and test.
- If clipboard access is blocked, the field receives focus for keyboard entry.

## 1.46.1 Beta (v1.4.7-beta)

- Let ACT handle dragging for both overlays to avoid the Chromium drag-region callback implicated in lock crashes on OverlayPlugin 0.19.114.
- Restart ACT after updating both windows. Position them unlocked, then lock them before using sliders or the meter resize handle.
- Tested with simulated lock events in Chromium. The lock fix was subsequently confirmed in ACT on Windows.

## 1.46 Beta (v1.4.6-beta)

- Drag sliders without moving the meter or track. Values update as you drag and layout changes apply on release.
- Close dropdowns when scrolling Settings. Reset and full-height imports clear stale window heights.
- Recover from stalled hosted checks, slow down failed automatic retries and clear automatic switching when checks are disabled.
- Keep online navigation working if the offline cache cannot be read.

Use Settings → Updates → Check now outside combat and reload Records after switching. Existing overlay URLs stay the same.

## 1.45 Beta (v1.4.5-beta)

- Load the meter directly in ACT from GitHub Pages. Hosted versions support manual, prompted and automatic switching outside combat, version history and offline caching in compatible browsers.
- Move settings and three appearance slots between installations in Settings → Updates. Reselect custom audio and relink encounters.
- Pair the hosted meter with the optional local FFLogs helper using a session code. API credentials stay local. Update the optional C# companion from the ZIP for hosted footer controls.
- Local file and localhost installations retain their previous update paths.

## 1.44 Beta (v1.4.4-beta)

- Settings → FFLogs shows separate lights for the local helper and the last FFLogs API test. Test connection verifies the active V2 session without replacing credentials.
- After one successful localhost load, supported browsers can open the meter and record window from an offline copy. Keep the helper running until Offline copy ready appears.
- Optional auto-launch requires the new AetherglassControls.cs from the ZIP. Load it after OverlayPlugin. In ACT's AetherglassControls tab, enable auto-launch and select the matching launcher. Reload the localhost meter.
- Runtime updates from 1.42 or later include the lights, tests and offline support. Restart the helper and reload both overlays. Keep URLs unchanged. The native companion is installed separately.

## 1.43 Beta (v1.4.3-beta)

- Open Settings → FFLogs for V2 setup, credential handling and encounter linking.
- Pick colors inside the overlay with swatches, RGB sliders or hex codes. Apply saves the change and Cancel keeps your previous color.
- From 1.42, install outside combat using the local helper or Update.cmd. Restart the helper and reload your overlays without changing URLs.

## 1.42 Beta (v1.4.2-beta)

- Approve future updates under Settings → Updates with the local helper, or run Update.cmd for file overlays. Requires Node.js 22+.
- Verify the GitHub asset digest, back up runtime files and roll back failed replacements. Keep the same folder and overlay URLs for saved preferences and custom sounds.
- Install this first upgrade via ZIP. Restart any helper and reload both overlays. Native controls and launcher changes still require the ZIP.

## 1.41 Beta (v1.4.1-beta)

- Drag the bottom-right grip to resize the meter and scale its contents. Double-click to reset.
- Settings scrolls within the same frame as combat and idle views.
- Dropdowns open inside the meter and footer controls show short hints.
- Shortened installation and usage instructions.

## 1.4.0-beta

- Optional GitHub release prompts with stable and beta channels, snooze and per-version dismissal. Downloads and installation remain manual.
- Public distribution documentation, privacy guidance and helper response headers.
- Independent gunblade artwork for the public build.

## Development milestones

- 1.3 Beta added visibility controls, rank movement, hit and death indicators, number precision, performance mode and notification timing.
- 1.2 Beta added Style Studio, profiles and color options.
- 1.1 Beta added ten raid tools.
- 1.0 Beta established the meter, alliance mode, FFLogs integration, themes, borders and celebration sounds.
