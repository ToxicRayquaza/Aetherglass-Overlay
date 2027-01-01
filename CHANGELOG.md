# Changelog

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
- Tested with simulated lock events in Chromium. Native Windows confirmation is pending.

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

- Settings → FFLogs shows separate lights for the local helper and the last FFLogs API test. Test connection verifies the active V1 or V2 session without replacing credentials.
- After one successful localhost load, supported browsers can open the meter and record window from an offline copy. Keep the helper running until Offline copy ready appears.
- Optional auto-launch requires the new AetherglassControls.cs from the ZIP. Load it after OverlayPlugin. In ACT's AetherglassControls tab, enable auto-launch and select Start-FFLogs.cmd. Reload the localhost meter. No credentials are saved.
- Runtime updates from 1.42 or later include the lights, tests and offline support. Restart the helper and reload both overlays. Keep URLs unchanged. The native companion is installed separately.

## 1.43 Beta (v1.4.3-beta)

- Open Settings → FFLogs for V1 and V2 setup, credential handling and encounter linking.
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
