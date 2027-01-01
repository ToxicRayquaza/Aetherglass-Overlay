# Aetherglass

A customizable Final Fantasy XIV damage and healing meter for Advanced Combat Tracker (ACT) on Windows. Open `Demo.html` for a simulated fight without ACT. Square Enix prohibits third-party tools. In-game use carries account risk.

## Install

1. Set up ACT with the FFXIV parsing plugin and OverlayPlugin. Check that ACT records damage.
2. Download the **Aetherglass ZIP** from [Releases](https://github.com/ToxicRayquaza/Aetherglass-Overlay/releases) and extract it to a permanent folder.
3. In ACT → Plugins → OverlayPlugin.dll → New, choose **Custom → MiniParse**. Name it **Aetherglass**, select the extracted `Aetherglass.html` and start at 480 × 640 pixels.
4. Use borderless or windowed mode in FFXIV. Attack a training dummy to check the meter.

## Use

- Choose a metric to sort, click a player for details, or open the gear for settings.
- Unlock the overlay and drag the lower-right grip to resize within ACT. Double-click the grip to reset. Enlarge the ACT overlay itself if you need more space.
- For footer lock and click-through controls, load `AetherglassControls.cs` after OverlayPlugin in ACT's plugin list. Hold Ctrl+Shift to interact during click-through.
- For optional FFLogs data, install Node.js 22+, run `Start-FFLogs.cmd` and keep it open. Use `http://127.0.0.1:17362/Aetherglass.html` as the meter URL. Enter your key under **Settings → FFLogs** and test the connection. Standard ACT alone cannot calculate rDPS.
- For record notifications, add a second MiniParse overlay using `Records.html` from the same folder or helper. Position it and lock it.
- Check **Settings → Updates** for public releases. To upgrade, extract the new ZIP, restart any helper and reload both overlays.
