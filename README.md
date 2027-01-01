# Aetherglass for FFXIV · 1.4 Beta

An independent, open-source ACT MiniParse overlay with an offline demo, job-themed bars, alliance rankings, optional FFLogs statistics and raid tools.

**Account risk.** Square Enix prohibits third-party tools in FFXIV. Use may result in account penalties. This project is unofficial and unaffiliated with Square Enix, ACT, OverlayPlugin and FFLogs. The standalone demo works without the game.

[Download releases](https://github.com/ToxicRayquaza/Aetherglass-Overlay/releases) · [Offline demo instructions](#try-it-offline) · [Windows setup](#connect-to-act-on-windows) · [Security](SECURITY.md) · [Privacy](PRIVACY.md) · [License](LICENSE) · [Notices](NOTICE.md)

## Updates

Install 1.4 Beta manually to receive future prompts. Under Settings → Updates, use Check now or enable six-hour checks. Automatic checks are off by default and wait until combat ends. The live overlay looks at the first 100 public GitHub releases. Beta includes stable releases. Stable ignores prereleases. Later snoozes for 24 hours. Skip applies only to the offered version. A collapsed meter, replay, panel or celebration delays the prompt. The offline demo does not check for updates.

Use the release link or copy it into a browser. Verify the ZIP against its published SHA-256 checksum. Close the helper and ACT, keep a backup, extract into a clean directory, then restart with the new files. Update the companion path if needed. Reload both overlays. Keeping the same origin generally preserves local settings. Do not copy credentials into the installation folder.

The source tree includes built HTML. No npm install is required to try the demo. See [release instructions](RELEASING.md) and [changes](CHANGELOG.md).

## Quality of life

Reload Aetherglass.html and Records.html together. In Settings → Combat, the existing defaults are preserved.

- Quality of life lets you set a display-only title, show movement in the selected metric, mark downed players, flash your new highest hit and enable performance mode. The latter freezes bar and icon artwork, suppresses hit flashes and cuts confetti from 148 pieces to 36.
- Arrows compare successive displayed live standings. Ties share a place. FFLogs badges remain independent. A skull requires isDead or zero CurrentHP with positive MaxHP in the combatant data. Cumulative deaths alone never imply the player is still down. Hit flashes use a numeric amount at the end of maxhit, regardless of whether it was a critical hit.
- Visibility includes out-of-combat fade (1–120 seconds), opacity on hover, and separate header, clock, metric and footer controls. Hover to reveal the footer or wake a faded meter. Fade is visual only. For native click-through hold Ctrl+Shift with the companion to interact again. The header is the drag handle, so restore it before moving the meter.
- Combat display adds precise and rounded abbreviations to Number format. Personal best offers independent popup, count-up and confetti timers in milliseconds. A short celebration may cut off longer sounds.
- Try the demo with Mark downed players enabled during the opening ten seconds. Run tests/quality-browser.js with the same browser setup as the other browser checks.

## Style studio

Go to Settings → Appearance → Style studio. Moonlit, Regalia and Hanami are starting points. They change your current styling immediately. Save your current look first if you want to return to it. Use one of three named slots and press Save. Overwrite and Delete require a second click. Loading a slot restores layout, colors, visual effects, personal badge, display alias and record styling. Slots stay local to this browser origin and mode (demo or live). Resetting current settings leaves the saved slots intact. Combat controls, motion preference, privacy, connections and sound are independent.

Your optional display alias appears in the rankings and details. Copied summaries, ACT and FFLogs still use the original identity. Other-player abbreviations are cosmetic. Use the Combat privacy setting for sharing. Job colors apply to labels and icons, and to standard bars in By job mode. Picking a color enables the custom palette. Select a job to preview its color. Restore job clears that override. Turn off custom colors to bypass the entire palette.

Bar textures apply to standard fills. Animated personal art retains its own surface. Direction changes where each bar starts without changing its value. Alliance tiles retain their grid design. Background patterns follow panel opacity. Preview the selected confetti colors via Combat → Preview celebration with motion enabled.

## 1.1 Beta features

The archived 1.0 Beta is the unchanged 0.11.16 build. This update keeps the same settings keys. Reload the meter after upgrading.

## Raid tools

Open Settings → Raid. All ten tools start off. Pin your score, graph your last 90 raw DPS samples, set a raw DPS target, compare against your previous completed pull, or monitor the gap to the leader. Score and gap use the selected metric, including Taken where a higher value means more damage received. Spotlight dims other roles without removing anyone.

The burst clock follows the ACT pull timer in two-minute cycles. It cannot detect cooldowns or downtime. Enrage pace needs Combat → Enrage after and an enemy target. It divides remaining HP by remaining seconds. Green means group DPS meets the estimate. Adds, healing, target switches and invulnerability can skew it.

Open Recent pulls for a session summary and a snapshot of the displayed pull’s death timeline. Reopen to refresh. Death counts are timestamped when first observed, including late or batched reports. Only rows still present in the displayed pull are listed. Privacy and NPC filtering apply.

Comparisons use the last 20 completed pulls in memory, matching ACT title, zone, player identity, row key, reported world and job. Similar ACT titles can conflate difficulties. The summary includes all matches including wipes, and the live delta compares current average DPS with the previous final average. N/A indicates an unavailable comparison. FFLogs records remain separate.

A local MiniParse overlay for Advanced Combat Tracker (ACT). The four HTML files are ready to run. No build, server, external fonts, or additional DLL is required for the demo.

## Job icon borders and record styles in 0.11.7

**Updating from an earlier version** — Extract the complete folder. If you use the helper, restart it from the new folder and reload both overlays. For direct files, point the two MiniParse windows at the new Aetherglass.html and Records.html. The record window needs the new renderer to display the selected style. Preferences carry over when the browser storage and origin stay the same.

Open **Borders.html** offline to see all eleven animations on any combat job. Select **Meter size** to compare them at 34 pixels. Try Daylight or Replay to check the notification in a different scene. These preview controls leave your meter preferences unchanged.

- **Settings → Appearance → Job icon border** offers Snowfall, Rime, Sunburst, Ivy, Orbit, Tide, Phoenix, Clockwork, Rose, Circuit and Soulfire. Pick **Off** for the bare job symbol. Each theme adds its own effects directly around the symbol. Choose **My character** or **All players**. NPCs and separate pets are excluded from All players.
- **Snowfall** surrounds the job symbol with a softly glowing white circle, falling flakes and windblown powder. **Rime** has angular blue crystals and sharp glints. The other nine designs have their own shapes and particle effects, including bubbles, pollen, sparks and drifting petals. Each player has a separate particle timing offset.
- The frame moves independently of the damage fill. Choose **Standard** under My bar theme for a plain bar with an animated icon. **Animate changes** and system reduced motion control both types of artwork. **Combat → Show job icons** hides the icons and their frames together.
- **Settings → Combat → Personal best → Record style** offers **Classic** with independent **Show record border** and **Transparent background** switches. **Commendation** always uses a transparent, borderless design. Both show the rDPS count-up, previous best and gain. Hover to reveal the close button on a transparent card, or press Escape while focused.
- Use **Preview celebration** to check the result. For a floating notification over the game, use the second ACT overlay described below and lock it after placing it. A regular browser pop-up can show the browser's own canvas and window decorations behind transparent content.
- Live ACT defaults to Off and Classic. New demo profiles start with Snowfall and Commendation. Click **Finish pull** in Demo.html for a simulated record.

## Personal bar themes in 0.9

Go to **Settings → Appearance → My bar theme**. Select any thumbnail to preview it on the sample row. The choice saves automatically in this browser. **Standard** restores the configured job, role or single color. Live ACT starts on Standard and the offline demo starts on Diamond Frost.

| Theme | Effect |
| --- | --- |
| Diamond Frost | Icicles, a frosted diamond lattice, drifting snowflakes and a moving glint |
| Thunderstorm | Branching violet lightning with blue sparks |
| Brimstone | Layers of fire, glowing rock and rising embers |
| Starfall | A gold crescent, constellations and shooting stars |
| Sakura | Cherry blossoms swaying on a branch with falling petals |

The artwork follows your character when rows reorder, including in history. Only your own alliance tile gets the effect. The measured bar length stays the same, so a zero or unavailable value has no visible fill in bar mode. If ACT provides neither a YOU marker nor a unique character match, the meter leaves the ordinary colors in place.

Use **Animate changes** to switch between moving and still artwork. System reduced motion also keeps the artwork still. The **Bars** opacity slider affects themes. **Combat → Highlight my row** controls the outline separately.

## Alliance raids in 0.8

The meter uses bars for up to 10 detected players. At **11 players**, it switches automatically to a grid. Read from left to right, starting at the top. DPS is selected by default. You can switch to any other enabled metric. Click a tile to see the full name, stats and FFLogs details. Each replay uses its own combatants.

- **Try it offline** in Demo.html. In the footer, switch between **10 + NPCs** and **11 + NPCs**. Both include a duty NPC and a chocobo. Select **24 players** for a full alliance or **24 + NPCs** for all 26 entries.
- **Settings → Combat → Alliance raids → Hide NPCs and chocobos** starts off. Turning it on also hides separate pets and unidentified rows. The visible rows determine the filtered totals, shares, deaths and copied summary. Limit Break is retained separately and never counts as a player. Damage already merged into a player's stats by ACT cannot be separated.
- **Window size** — Start at 460 × 560 pixels or larger. The grid fits every reported entry and ignores the bar row limit. Long names shorten visually. Very small tiles omit the FFLogs badge and ME label. At heights of 380 pixels or less the grid hides the health and summary strips. Use a taller window if text becomes hard to read.
- **Detection** — Only combatants in the displayed fight count. The meter uses ACT player and NPC flags, actor IDs, companion markers, character and party data, home worlds and recognized FFXIV jobs or classes. Unidentified rows never trigger the switch. If ACT omits identifying fields or assigns an NPC a player job without any NPC markers, detection can be inaccurate. Check ACT's own combatant list if someone is missing.

**Updating from 0.8 or earlier** — Extract the entire ZIP to a fresh folder, stop the old helper, then run the new **Start-FFLogs.cmd**. Keep your existing meter URL. Settings stored under the same browser profile and helper origin carry over. Enter your V1 key again after restarting. See **Connect to ACT on Windows** below for a first install.

### Footer controls in ACT

1. In ACT’s Plugins tab, use **Browse** to select **AetherglassControls.cs** in the extracted folder, then **Add/Enable Plugin**. ACT compiles this source plug-in. Load it after OverlayPlugin. Its tab should say the controls are ready. You can use the rest of the meter without this plug-in.
2. Drag the heading to place the meter. The footer’s **padlock** toggles OverlayPlugin’s position and size lock. The **pointer** toggles click-through for the entire native meter window.
3. To switch click-through off again, hold **Ctrl+Shift** for a moment and click the pointer button. You can also use **Restore meter clicks** on the companion’s ACT tab. If ACT restarted with click-through already enabled or the controls stop responding, uncheck **Click-through** on the meter’s OverlayPlugin tab. That host control and OverlayPlugin hotkeys remain available independently.
4. The adapter handles the local Aetherglass.html file and the supplied loopback URL only. It uses OverlayPlugin’s legacy sendMessage event, which can produce a deprecation message in ACT. An incompatible host may require using OverlayPlugin’s own checkboxes. In the demo and browser WebSocket view, drag the title to move the panel. The pointer simulates click-through within the page and stays clickable. A browser cannot send desktop clicks to FFXIV.

### Move the record window

- **ACT** — In OverlayPlugin create a second **Custom → MiniParse** overlay called **Aetherglass Records**. Use **http://127.0.0.1:17362/Records.html** with the same running helper as the meter. Start at **380 × 250** pixels. Drag the placement card to the desired screen position, then lock **this second overlay** in ACT. The guide disappears when locked. Enable its own click-through in ACT if you want the area to pass clicks to the game while idle. Unlock and disable click-through to move it again.
- Check **Meter settings → Combat → Personal best** for “Records overlay connected”. Select **Preview celebration**. The number and gain should appear in the new window while the main meter plays the sound and sprays confetti. Both pages must share a browser storage context. If local files are isolated or the guide stays disconnected, use the two HTTP URLs above in the same OverlayPlugin instance.
- **Browser or demo** — Click **Open record window** in the same settings section. Allow the pop-up, move it by its title bar and leave it open. Then use **Preview celebration** or **Finish pull**. Without a connected window, the meter uses a draggable card beside or below the panel and remembers where you put it. A small viewport may temporarily show fewer rows. Drag the card to move it again.

### Pick a celebration sound

In **Combat → Personal best → Celebration sound**, choose Party popper (the original confetti sound), Victory brass, Crystal bells, Level up, Supernova, Yule fanfare (an original celesta flourish with warm horns and soft sleigh bells), Sleigh Parade (brass and handbells), Midnight Noel (tower bells and organ), Snow Globe (Fast, Medium or Slow) or Summit Victory (a high-fantasy horn call with quiet trumpet replies, strings and deep drums). Use **Preview celebration** to try your choice. The meter remembers it on this device. Switching to a preset keeps your saved audio available under **Custom file**.

To add your own sound, click **Choose file…**, select a local audio file and use **Preview celebration** to hear it at the selected volume. Use a format supported by the embedded browser. WAV is a good first choice. MP3, Ogg and other formats depend on codec support. Playback ends when the celebration closes, after about six seconds. An unreadable file leaves the previous selection intact. **Reset** removes the saved file and restores the built-in popper. Zero volume mutes all sounds.

The overlay stores a copy of a valid selection in local IndexedDB, separately for demo and live use. It never sends the audio to FFLogs. If storage is unavailable the selection lasts for the session. File picker, playback and storage support can vary by ACT browser version.

## Celebrate a personal best

Open **Demo.html** and choose **Finish pull**. The demo pauses with a simulated improvement from 29,600 to 31,484 rDPS (+6.36%). Use **Settings → Combat → Personal best → Preview celebration** to try it again. Preview uses fictional numbers without changing your best.

- **Celebrate new rDPS records** starts enabled. Turning it off stops record checks, the popup, confetti and sound. Re-enabling applies to future finishes. **Sound volume** starts at 35%. Zero mutes only the sound. These preferences save separately for demo and live use.
- If the browser blocks sound, click inside the overlay or try the preview with ACT click-through disabled. Both built-in sounds and custom files use Web Audio. **Appearance → Animate changes** and the system reduced-motion preference can suppress motion while keeping the result visible. Dismiss with × or Esc, or wait about six seconds.
- For live checks, use the updated helper, connect V1 or V2 and link the correct encounter with a specific difficulty. The overlay needs your ACT identity and home world. The rank column and rDPS display can both be hidden. See **Combat → Personal best** for the last check’s status.
- After ACT reports the end of an observed pull, the helper checks the public FFLogs history for your character, home world, job, encounter and difficulty in the API’s current partition. It uses the highest earlier rDPS. The current fight must strictly beat that value. Ties and first results stay quiet. The percentage is the increase in rDPS divided by the previous best. A zero baseline shows the absolute increase instead.
- Standard MiniParse needs a separate public FFLogs upload. The meter checks for a result about 1, 10, 30, 60, 120 and 180 seconds after combat, stopping when resolved or the next pull starts. For a later upload, use **Load fight metrics** on the latest finished pull. Reopening history alone cannot fire the effect. The automatic check only reads your score. Use the importer for the entire party.
- Automatic matching requires a unique public fight starting within 15 seconds of ACT’s inferred start and a duration within 10 seconds. Keep the PC clock synchronized. An import also checks the report code and fight number. Missing timestamps, unavailable history and ambiguous matches can prevent a comparison. The API may omit older, private or unranked records.
- An enriched feed with a final rDPS can trigger a **Live feed** comparison before the upload appears. This compares the supplied score with FFLogs history and may differ from a later official parse. Explicit wipes are skipped. ACT does not always distinguish a clear from a wipe, so use a feed that finalizes rDPS on clears for this path. Raw DPS never substitutes for rDPS.

## Choose what to display

Open the sliders icon. **Combat**, **Appearance** and **FFLogs** open separate panels. Use the arrow keys to switch tabs when a tab has focus. Esc returns to the rankings. Settings save automatically for this browser and overlay address. Restore defaults resets display preferences and leaves your helper credentials and fight links alone.

### Combat

Enable any combination of damage metrics. Each enabled metric has a button below the list. Select one to sort the players, scale their bars, and change the primary score, group summary, and copied result. **Compare on each row** shows the other enabled damage metrics under each player while a damage view is selected. HPS and Taken stay available. If you hide the selected metric, the first enabled metric takes its place.

| Metric | Meaning |
| --- | --- |
| DPS | Raw damage per encounter second from ACT |
| rDPS | Raw DPS minus damage gained from other players’ buffs, plus damage contributed through buffs given to others |
| nDPS | Raw DPS minus damage gained from other players’ buffs |
| aDPS | Raw DPS minus gains from specific single-target buffs. Party-wide buff gains remain |

See the [FFLogs metric guide](https://www.archon.gg/ffxiv/articles/help/a-guide-to-r-dps-n-dps-a-dps-and-c-dps) for the definitions. The **#** column still reports the character’s public rDPS leaderboard position. The trend graph, history list and kill estimate use raw DPS. Missing rates show **N/A**. Incomplete adjusted metrics omit individual shares and show N/A for the group to avoid reporting a partial sum.

The demo starts with all four damage views. The live meter starts with raw DPS, HPS and Taken. Standard MiniParse lacks the per-player buff attribution needed for the three adjusted rates. ACT’s active-time DPS is a different measurement. Aetherglass accepts an enriched live feed or imports public results after the fight.

### Load a completed pull from FFLogs

1. Start the helper and configure V1 or V2 below. Enable the desired metrics on **Combat**. You can import with the leaderboard column hidden.
2. Finish a pull or select a completed encounter from history. In **FFLogs**, link the correct boss and difficulty. Use the exact fight on FFLogs and copy its public URL with a numbered fight, for example `https://www.fflogs.com/reports/AbCdEf1234567890?fight=3`. Hash links with `#fight=3` also work. Choose a specific fight if the link says `last`.
3. Paste the URL in **Completed pull** and select **Load fight metrics**. The helper requests three metrics per identifiable player from the public character API. It checks report code, fight ID, boss, job and selected difficulty. If duration is available, a difference greater than 10 seconds is rejected. Confirm the selected report belongs to the ACT pull, since similar kills can have nearly identical durations.
4. Check the count and return to the meter. Only the matched rates override live data. Details label imported rates. The results stay with this pull for the current overlay session. Clear removes the import. Changing the link, retesting credentials or reloading the overlay also clears imported values.

A successful connection only proves API access. Private, missing, ambiguous or unranked fights, wipes, anonymous names, a missing world, an unsupported metric, or a fight outside the API partition can return N/A. Uploads are separate from the overlay. Aetherglass never sends a combat log to FFLogs. Importing sends lookups for identified characters even with display names hidden. The helper queries FFLogs using the code and fight number extracted from the link. It never opens an arbitrary pasted address.

### Appearance

Use the sample row to preview changes. Scale adjusts the interface. Text size and typeface adjust the player rows. The width slider limits the panel within the ACT window. Resize the host window in ACT if you want more space. Padding, spacing, compact mode and the visible row limit control density. Set **Visible bar rows** to All to remove the limit. Scroll to see players below the cutoff.

Choose Glacier, Rose or Amber, or set individual accent, background, text and bar colors. Changing the bar swatch selects single-color mode. Job and role coloring remain available. Background opacity and bar opacity are independent, with 0% fully transparent. Settings retains a readable backdrop. Also available are rounded corners, a panel outline, animated bars, and Combat options for job icons, personal highlighting, summary visibility, privacy and number formatting.

### FFLogs

Use your personal **V1 · REST API** key directly in Meter settings. **Test Connection** verifies it against FFLogs and activates it for this helper session. The existing V2 client option remains available.

## Reading FFLogs places

**Settings → Combat → Show FFLogs rank** toggles the left column. A number such as **#146** is the public FFLogs rDPS place for that character’s current job on the linked boss and difficulty. The lookup uses today’s rankings for the API’s default partition, based on their best matching public result. Switching DPS, HPS or Taken only changes the ACT values and row order. Leaderboard results may predate this pull. The meter never derives a place from a percentile or from ACT row order.

The compact number is colored by the percentile reported for that same rDPS record. Each threshold starts a new band. Hover over a rank or open the player details to see the percentile.

| Percentile starts at | Color |
| --- | --- |
| 0 | Gray |
| 25 | Green |
| 50 | Blue |
| 75 | Purple |
| 90 | Bright purple |
| 95 | Orange |
| 99 | Pink |
| 100 | Gold |

A known place without a valid percentile stays neutral. A percentile alone cannot supply the place.

**N/A** means the meter has no verified placement. Hover over the left column for context. A new, unlogged pull can still show a previous public best. No combatant row appears for players omitted entirely by ACT.

Open Borders.html to preview the 22 job symbols.

## Try it offline

1. Extract the ZIP to a folder you intend to keep.
2. Open **Demo.html** in a desktop browser. The simulated eight-player encounter loops and includes a previous pull.
3. Click **HPS**, select the top healer, then press **Esc**. Switch to **Taken** or **DPS** to reorder the rows. Watch how the same FFLogs numbers follow the players. Use the pause button to freeze the simulation.
4. Click the clock with the backward arrow to inspect a previous pull. **Return to current pull** restores the current view. The demo only uses fictional data.

## Connect to ACT on Windows

Square Enix [prohibits third-party tools](https://na.finalfantasyxiv.com/lodestone/topics/detail/36c4d699763603fadd2e61482b0c5d56cb2e4547). Use of such tools with FFXIV can result in account penalties. The offline demo works independently of the game.

1. Verify that ACT has the FFXIV parsing plugin and OverlayPlugin enabled. Confirm that ACT's own encounter table receives data. The [OverlayPlugin setup guide](https://overlayplugin.github.io/docs/setup/) covers prerequisites.
2. In ACT go to **Plugins → OverlayPlugin.dll → New**. Enter **Aetherglass**, select the **Custom** preset and **MiniParse** type, then create the overlay.
3. For FFLogs, follow the helper instructions below and enter **http://127.0.0.1:17362/Aetherglass.html** in the overlay URL field. For ACT alone, select **Aetherglass.html** from disk and turn off Show FFLogs rank if desired. Leave click-through off during setup.
4. Start around **460 × 560** pixels. Move and resize with ACT's overlay controls. Adjust settings using the sliders icon. Lock the position once placed. Enable click-through in ACT if desired, and turn it off again to use the buttons.
5. **READY** means the subscription was requested and the meter is waiting for a snapshot. **LIVE** means an active encounter arrived. **ENDED** retains the last pull. The live file never inserts synthetic combatants.

### Enable public FFLogs places on Windows

1. Extract the full archive. Install [Node.js](https://nodejs.org/) 22 or newer. No npm install is needed to run the helper.
2. Sign in to [FFLogs](https://www.fflogs.com/). In your personal account, generate or copy your **V1 · REST API** key. Keep it private.
3. Close any older Aetherglass helper. Double-click **Start-FFLogs.cmd** in this folder and leave the window open. Set the ACT MiniParse URL to **http://127.0.0.1:17362/Aetherglass.html**. The offline demo and the HTML file opened directly from disk do not accept credentials. File-based preferences are separate.
4. Open **Meter settings → FFLogs** with the sliders icon. Paste your key into **FFLogs API key** and select **Test Connection**. You can do this before combat. A successful test fetches a fresh encounter catalog. The key becomes active immediately and the box shows a fixed row of dots. You can also enter the key in a browser at the same local URL, then reopen Settings in ACT to refresh its status.
5. Start a pull or open a replay. Open **Combat**, enable **Show FFLogs rank**, switch to **FFLogs**, filter the encounter list by duty, boss or difficulty and select the correct entry. Click **Link encounter** and return to the meter. Verify the difficulty. Where V1 omits difficulty names, the picker offers **Standard · 100** and **Savage · 101** as filters. Use 100 for most single-difficulty encounters including Ultimates. Some bosses only have one valid difficulty. A mismatched selection yields N/A.
6. The meter remembers the selection by ACT title and zone. Generic titles such as “Encounter” or the zone name itself are linked for that pull only. Check the selection if two fights share an ACT title. **Unlink** removes the selection. Disabling the column stops automatic rank lookups. To stop automatic personal best lookups too, turn off celebrations under Combat. Manual imports still work.

### Retest, replace or remove a V1 key

- Click **Test Connection** with the dotted field untouched to check the active key again. This verifies API access even without a character or an active pull. A successful test does not guarantee a public ranking for a particular player.
- Paste a different key and test it to replace the current key. A failed replacement leaves the old key in place. For access errors, check the key in your account. For rate limits or service errors, wait and retry.
- **Forget key** removes the session key from the helper and clears cached ranks. This affects all overlays using the same helper. It does not revoke the key at FFLogs. Reopen Settings in other windows to refresh them. Turning off the rank column stops automatic leaderboard lookups and leaves the key configured.
- Overlay reloads keep the connection while the helper is running. **Closing the helper clears the key.** Enter it again after restarting the helper.

### Optional V2 setup

FFLogs [marks V1 as deprecated](https://www.fflogs.com/v1/docs). For the previous V2 flow, create a confidential [FFLogs API client](https://www.fflogs.com/api/clients/) and run **Start-FFLogs-V2.cmd** instead. Enter the client ID and secret in the terminal. The V2 launcher masks the secret. If a redirect address is required at registration, use `http://127.0.0.1:17362/`. You can also set FFLOGS_CLIENT_ID and FFLOGS_CLIENT_SECRET in the process environment and run `node fflogs.js`. A successfully tested V1 key takes priority until removed. Forgetting it restores configured V2 credentials. The Settings test is for V1 only.

### Privacy and availability

The password field masks input from the first character. Testing sends it by a local same-origin POST to the Node helper and empties the field. The helper holds the key in memory and never returns the key to the overlay. Aetherglass does not save the key to browser storage or files. As required by V1, the helper includes it in the HTTPS query to FFLogs. Avoid sharing network traces, debug output or clipboard contents. Only use this on a trusted machine. Local processes and browser developer tools may have access to requests.

Linking enables lookups by name, home world, region and encounter, even with names hidden. Existing saved links resume when credentials are activated. V1 filters the returned records by job and difficulty locally. V2 can also request public report rankings for the relevant kill. Neither path uploads ACT combat logs. The helper listens on IPv4 loopback only and caches rank and import results in memory for 15 minutes. Personal best history uses a separate three-second cache.

**N/A troubleshooting.** Confirm the helper is running, the URL is correct, the job and encounter match, and the player has public results in that partition. The meter needs the real character name and a known home world from ACT’s combatant fields, a name suffix such as `Name Surname@Odin`, or a unique PartyChanged entry. Solo players, pets, duplicate names, missing worlds, unsupported regions, hidden profiles, API errors and percentile-only records can yield N/A. No world is guessed. The built-in table covers NA, EU, JP and OC worlds. The public API returns some ranking data as unversioned JSON. Verify with a known public character after an API change.

### Optional browser connection

Enable the OverlayPlugin WebSocket server in ACT. Open the helper URL or Aetherglass.html in a browser and append `?OVERLAY_WS=ws://127.0.0.1:10501/ws` to its address, substituting your configured port. Only local endpoints are accepted. The normal in-ACT setup needs no WebSocket server.

## Reading the meter

- **Header** shows the targeted enemy and its HP when OverlayPlugin supplies them. Without a valid target the encounter title appears. Switching targets changes the HP bar. Rankings still cover the entire encounter.
- **Kill in ~** divides remaining target HP by encounter DPS. Adds, untargetable phases, healing and damage buffs can skew it. Set an optional enrage duration in seconds from pull start in settings. The countdown replaces the death counter and applies to every fight until set back to 0.
- **Rows** show a job symbol, player, job code, and a secondary stat. The large number shows encounter DPS, encounter HPS, or total damage taken. The line beneath shows share and total. Width is relative to the leader. Share is calculated against all displayed combatants. By default all allies reported by ACT are included, which may include pets or Limit Break. Group totals prefer ACT's encounter fields unless rows have been filtered out.
- **Player details** show up to 90 samples of running encounter DPS, the largest hit and other ACT exports. The curve shows cumulative DPS at each update. It is not a per-second damage graph. Missing optional percentages may show a dash and absent counters default to zero.
- **History** keeps up to 20 finished pulls in memory. A replay stays selected as new data arrives. Copy the current or selected summary from the history panel. If clipboard access is unavailable, use Ctrl+C on the selected text. Nothing is sent to chat.
- **Settings** control text size, row density, target HP, opacity, countdown, and hiding other players' names. Hiding names leaves your own name visible and is applied to the copied rankings. Settings use local browser storage when available. The demo and ACT have separate preferences.
- **Chevron** folds the meter into a strip with the timer, personal value and group value. **Esc** expands it, backs out of a panel or returns from a replay.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| WAITING | A regular browser has no native ACT bridge. Use the demo, select the live file inside ACT, or configure the optional local server. |
| READY with no rows | Verify ACT's own encounter table, the FFXIV parser and MiniParse overlay type. Reload the overlay after updating plugins. |
| STALE or OFFLINE | STALE means an active snapshot has not updated for over 6.5 seconds. OFFLINE indicates a connection issue. The last rows remain visible. The socket retries every 3 seconds. |
| Missing target HP or ME | Target an enemy and verify EnmityTargetData. ME needs ACT's YOU label or an exact primary-player name match. |
| Buttons do nothing | Disable ACT click-through and confirm the overlay is visible and interactive. |
| Rows clipped | Scroll the rankings, resize the ACT window, or use compact rows and smaller text. |

## For developers

Read **PLAN.md** for architecture, scope and release checks. Rebuild all four HTML files from the project root with `node build.js` on Node 18+. Run `node --test tests/*.test.js` for dependency-free tests. For the optional browser suite install `playwright-core` and `ws` in your development environment, set `CHROME_PATH` to a Chromium executable, and run `node tests/borders-browser.js`, `node tests/themes-browser.js`, `node tests/alliance-browser.js`, `node tests/browser.js`, `node tests/records-browser.js` and `node tests/windows-browser.js`, `node tests/raid-browser.js`, `node tests/studio-browser.js`, `node tests/quality-browser.js` and `node tests/updates-browser.js`. The suite uses a local ephemeral WebSocket port. No live game is needed.

For the companion simulation, compile only the test harness and the companion together with `mcs -out:OverlayPlugin.Core.exe AetherglassControls.cs tests/ControlsHarness.cs` in a scratch directory and run it with Mono. This isolated test uses fake ACT and form objects. Never copy the test executable into ACT. Windows ACT and authenticated FFLogs still require live validation.

### Enriched MiniParse feed

Optional per-combatant fields `rDPS`, `nDPS`, `aDPS` (also lower or upper case) are encounter rates. Alternatively, supply a `buffDPS` object with `received`, `given` and `singleTarget` as non-negative DPS contributions over the same encounter duration. Direct rates take priority. Only supply these values when your upstream parser has already allocated buff effects, including overlapping and critical-hit buffs. The overlay does not reconstruct those events from aggregate damage.

For example, with `encdps: 1000` and `buffDPS: {received:120, given:200, singleTarget:35}`, the meter shows 1,080 rDPS, 880 nDPS and 965 aDPS. Missing inputs stay unknown. Supply explicit zeroes for measured zero contributions.
