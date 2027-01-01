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
- For optional FFLogs data, install Node.js 22+, run `Start-FFLogs.cmd` and leave it open for the first load. Use `http://127.0.0.1:17362/Aetherglass.html` as the meter URL. Enter your key under **Settings → FFLogs** and test the connection. Standard ACT alone cannot calculate rDPS.
- **Settings → FFLogs → Test connection** checks the helper and verifies the active V1 key or V2 client. Green helper alone means the local service is reachable. Both green means the last API test passed. Wait for **Offline copy ready** before closing the helper.
- **Optional auto-launch** requires the 1.44 ZIP's `AetherglassControls.cs`. Load it after OverlayPlugin. In ACT → Plugins → AetherglassControls, click **Enable auto-launch**, choose the trusted `Start-FFLogs.cmd` and confirm. Reload the localhost meter. The helper starts once per load if needed. Disable it in the same ACT tab. Re-enter V1 keys after a restart. For V2, leave auto-launch off and run the V2 launcher manually.
- For record notifications, add a second MiniParse overlay using `Records.html` from the same folder or helper. Position it and lock it.

## Update

- **1.41 or earlier** — Close the helper, extract the latest ZIP over the files in the same folder, restart any helper and reload both overlays. Keep your ACT URLs unchanged to retain preferences, profiles and custom audio.
- **1.42 onward** — Under **Settings → Updates**, check manually or enable six-hour checks. With the local helper, choose **Details → Install** outside combat. No FFLogs key is needed. With a file overlay, run **Update.cmd** from the installation folder (Node.js 22+) and confirm the version.
- Restart any helper and reload both overlays when ready. Session history resets and temporary API keys need re-entry after a helper restart. Updates cover the overlay pages and helper runtime. Use the ZIP for changes to ACT's optional C# plugin, launchers or developer files.
