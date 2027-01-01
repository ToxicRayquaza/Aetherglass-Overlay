# Aetherglass · 1.46.3 Beta

A customizable FFXIV damage and healing meter for Advanced Combat Tracker on Windows. [Try a simulated fight](https://toxicrayquaza.github.io/Aetherglass-Overlay/Demo.html) or [preview job borders](https://toxicrayquaza.github.io/Aetherglass-Overlay/Borders.html). Square Enix prohibits third-party tools. In-game use carries account risk.

## Install with one URL

1. Confirm ACT records combat with the FFXIV plugin. Install OverlayPlugin and use windowed or borderless FFXIV.
2. In **ACT → Plugins → OverlayPlugin.dll → New** choose **Custom → MiniParse**. Name it **Aetherglass**, start at 480 × 640 and paste this URL.

   `https://toxicrayquaza.github.io/Aetherglass-Overlay/`

3. Reload and attack a training dummy. OverlayPlugin supplies combat data directly. No Node.js, local server or WebSocket setting is required for the base meter.
4. Optional — add a second MiniParse window at 380 × 250 for personal records. Position it and lock it.

   `https://toxicrayquaza.github.io/Aetherglass-Overlay/Records.html`

If Pages is unavailable or blocked, extract the [release ZIP](https://github.com/ToxicRayquaza/Aetherglass-Overlay/releases) and select Aetherglass.html and Records.html in ACT instead.

## Use and update

- Choose a metric, click a player for details or use the gear to customize the meter. Drag the bottom-right corner to resize. Double-click it to reset.
- **Settings → Updates** checks hosted versions every six hours by default. Use **Details → Update now** outside combat, enable automatic switching or turn checks off and use **Check now**. Browse hosted versions to switch back when earlier versions exist. Reload Records afterward. Switching clears session history. Check for **Offline copy ready** before relying on cached startup.
- **Moving from local to hosted** — update your local copy to 1.45 or newer first. Keep the old URL while you use **Settings → Updates → Export settings**. Paste into the same tab at the hosted URL, import and reload. Keep this text private. Reselect custom audio and relink encounters. Keep the original installation as a backup.
- **Local updates** — with the helper use **Details → Install**. File users can run Update.cmd with Node.js 22+. Restart the helper and reload both overlays. For native controls install AetherglassControls.cs from the ZIP after OverlayPlugin. Hold Ctrl+Shift to interact during click-through.

## Optional FFLogs

Extract the ZIP and install Node.js 22+. Standard ACT alone cannot calculate FFLogs-adjusted damage.

- **V2** — run Start-FFLogs-V2.cmd and enter your public-data client credentials there.
- **V1** — run Start-FFLogs.cmd. In a regular browser open `http://127.0.0.1:17362/Aetherglass.html` and save your key in **Settings → FFLogs**.
- **Hosted meter** — enter only the helper window’s temporary pairing code in **Settings → FFLogs → Pair and test**. Allow local network access if prompted. Check both lights and start a pull. With **Show FFLogs rank** and **Detect encounter for ranks** enabled, the meter looks up public rDPS places for identified players on matching encounters. Check **Settings → FFLogs** for the detected fight. Link it manually for uncertain matches, personal bests or imports. Pair again after a reload.
- **Local alternative** — if ACT blocks pairing, use the localhost URL above directly in ACT and change Records to the same host. For optional V1 startup enable auto-launch in the companion tab and choose Start-FFLogs.cmd. Auto-launch is restricted to localhost.
