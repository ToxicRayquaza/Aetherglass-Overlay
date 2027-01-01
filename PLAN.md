# Aetherglass implementation plan

## Goal and scope

Build a readable FFXIV encounter meter that follows the [Abyss Logs DPS Meter](https://github.com/karim-mo/aion2-abysslogs-dps-meter) interaction model. The [reference overlay](https://github.com/karim-mo/aion2-abysslogs-dps-meter/blob/main/assets/meter-overlay.png) informed the compact dark panel, diamond dividers, rose target bar, paired numeric lines and highlighted local player. The artwork here uses original SVG symbols. ACT supplies the data.

| Abyss feature | FFXIV implementation | Status |
| --- | --- | --- |
| Class bars and combat power | Job-colored rankings, job codes and critical-hit rates | Prototype |
| Fight rank | Optional FFLogs rDPS place for the job, boss and difficulty. N/A without a match | 0.5, live verification pending |
| Boss card and berserk | Selected enemy HP, estimated time to kill and configurable enrage timer | Prototype |
| Damage, heals, incoming damage | DPS, HPS and Taken views, shares, totals, deaths | Prototype |
| Click a combatant | Running DPS history, hit rates, biggest hit, healing and incoming damage | Prototype |
| Previous fights and sharing | Twenty local session snapshots and manual summary copy | Prototype |
| Compact and click-through modes | Folded strip and density controls. ACT handles position, lock and click-through | Prototype |
| Skill and death analysis | Requires attributable event data beyond aggregate CombatData | Planned |
| Log uploads | Outside the scope of this local overlay | Excluded |

## 1. Integration and display · implemented

Use a local HTML MiniParse overlay. The [OverlayPlugin API](https://overlayplugin.github.io/OverlayPlugin/devs/) supports local files and an embedded browser. The overlay needs no independent parser or network capture.

- **src/live.js** registers a native callback when OverlayPluginApi is ready and sends a subscribe request following the [official bridge](https://github.com/OverlayPlugin/OverlayPlugin/blob/main/docs/assets/shared/common.js). A loopback WebSocket transport handles external browser use and reconnects. Events enter one receiver in src/view.js.
- **src/model.js** converts numeric strings and durations, selects encounter rates, derives missing rates from totals, sorts each ACT metric and snapshots pulls. An inactive frame or a decrease in active duration ends the preceding pull. When ACT sends no boundary and duration never decreases, two encounters can merge.
- **src/view.js**, **src/meter.html**, **src/meter.css** and **src/art.js** implement the display. Keyed rows keep focus and animate changes. ACT-provided strings enter the DOM as text. Identity comes from ChangePrimaryPlayer or YOU. EnmityTargetData supplies the selected monster, independent of ACT totals.
- **src/demo.js** generates repeatable synthetic events through the same receiver. **build.js** emits separate HTML files so a failed live connection cannot start simulated data.
- **src/board.js** binds ACT titles and zones to selected FFLogs encounters. It uses PartyChanged, world fields and the primary player identity to match characters. A replay keeps its roster. Each job, world, player, encounter and difficulty has a distinct cache entry.
- **fflogs.js** serves the meter on loopback and optionally uses the V2 [public API](https://www.fflogs.com/v2-api-docs/ff/) with client credentials. The [character query](https://www.fflogs.com/v2-api-docs/ff/character.doc.html) requests rDPS for the job and encounter. If the best matching kill has no numeric place, its [report](https://www.fflogs.com/v2-api-docs/ff/report.doc.html) is checked for an individual rank matching the same character ID and job. Percentiles and all-star points never substitute for places.
- **v1.js** uses the [V1 REST API](https://www.fflogs.com/v1/docs) with the [rDPS metric](https://forums.combatlogforums.com/t/api-docs-update/8289). Test Connection validates a new catalog before switching keys. Ranking requests specify zone, encounter and current timeframe. Match character, world, job and difficulty and use only a positive, unambiguous numeric rank. An older saved link without a zone requires exactly one matching zone. The helper never returns the key. Closing the helper clears it.
- Preferences, window positions, the selected audio file and non-generic fight links persist locally. Private credentials stay in the helper. Job icon motifs reference the FFXIV job symbols. World IDs follow the [World sheet](https://github.com/xivapi/ffxiv-datamining/blob/master/csv/en/World.csv).

## 0.11 animated job frames

- Preserve the ten saved border IDs, add Snowfall, and preview Off at the same scale as the decorated icons. Share the SVG artwork between Settings, meter rows and Borders.html.
- Use CSS animations with staggered timing for particles. Keep the job emblem stationary, and keep the still artwork visible with reduced motion or animations disabled.
- Test all eleven motion patterns, Snowfall in compact rows and mixed alliances, and the gallery at meter size. Check animation cost with all 24 frames enabled in Windows ACT before production use.

## 0.10 job icon borders and record styles

- Render frames inside the existing job SVG. Reuse the element until the job or border changes. Keep effects independent of bar width, player highlighting and FFLogs colors.
- Reuse the displayed encounter's player classification for All players and its unique local identity for My character. Keep live defaults unchanged.
- Pass style and frame options with each record event so a receiver needs no settings storage or FFLogs credentials. Keep one sound source and one count-up renderer. Build the standalone gallery from the same source.
- Test appearance persistence, both motion settings, mixed alliance rosters, Classic frame combinations and Commendation on the second receiver. Check text against daylight and dusk. Verify real OverlayPlugin compositing, placement, click-through and 24-player frame rate on Windows before production use.

## 0.9 personal bar themes

- Draw the five effects in **src/themes.js** with Canvas 2D. Reuse one animated layer between the local bar, alliance tile and settings preview. Clip the artwork to the measured fill. Keep all other rows on the existing color scheme.
- Use the displayed pull's YOU marker or a unique character match. Avoid guessing when two players have the same name. Keep the selection separate from the highlight outline and global color settings.
- Use still thumbnails in the picker. Limit motion to 24 frames per second, suspend updates offscreen and honor the animation and reduced-motion settings.
- **tests/themes-browser.js** checks animation, static artwork, sorting, settings, compact and alliance views, simulated ACT identification and replay. Check frame pacing, clipping and readability with real ACT at multiple Windows scaling factors.

## 0.8 alliance grid

- Count player rows from each CombatData snapshot. Resolve actor identity with flags, IDs, the [OverlayPlugin PartyChanged roster](https://overlayplugin.github.io/OverlayPlugin/devs/event_types), job and world evidence. Count across the whole encounter, including players from the other two parties. Never use roster length alone.
- At 11 or more detected players, reuse the sorted buttons in a grid sized to the available content area. Keep the bar limit for smaller groups. Preserve the source snapshot when filtering NPCs or inspecting history.
- Validate with 10 and 11 players plus NPCs, and 24 players plus two other entities. Check the toggle, totals, replay and different window sizes. On Windows, compare actual actor classification in a duty with NPCs, a chocobo encounter and a full alliance, especially with localized exports or pet merging.

## 0.7 window controls, rank colors and custom audio

- **AetherglassControls.cs** receives four fixed commands through [OverlayApi](https://github.com/OverlayPlugin/OverlayPlugin/blob/main/OverlayPlugin.Core/JSApi/OverlayApi.cs). Verify the sender and local URL before writing either IsLocked or IsClickThru on the sender’s configuration. Mirror the host state into the footer. Ctrl+Shift temporarily restores interaction while the adapter is active. The companion relies on the current OverlayPlugin implementation, including a deprecated messaging event and its receiver field. Recheck this dependency after OverlayPlugin updates.
- **src/windows.js** provides the shared count-up renderer. **Records.html** receives display data over a same-origin BroadcastChannel. The meter owns audio and confetti. One meter and one receiver per browser profile are intended. A browser can instead open an independent window through a user gesture. Keep an in-page card for blocked or unavailable windows.
- **src/audio.js** decodes files before replacing a working clip, stores local audio in IndexedDB and reuses the volume and cancellation logic. **src/percentile.js** validates percentile fields separately from leaderboard places. The helper returns the matched value and the browser applies the tier color.
- Windows acceptance checks include native lock, click-through and recovery after restart, navigating ACT while holding Ctrl+Shift, a separate locked and transparent record overlay on another monitor, the sound picker with a valid WAV and invalid file, persisted audio after reload and comparison to a known public FFLogs parse. Check 100% and 150% scaling and mixed monitor sizes.

## 0.6 personal bests

- **personal.js** compares timestamped public parses from V1 or encounter rankings from V2. **fflogs.js** serves the comparison over the same local, origin-checked helper. A short cache allows for delayed uploads. Check the current pull separately from all earlier eligible results, including when it is already the top parse.
- **src/records.js** watches active-to-inactive transitions, tracks one latest pull, and cancels outdated results when a new pull, import, link or connection supersedes them. It checks only the primary player and accepts either an identified FFLogs result or the final enriched rDPS. Settings, history navigation and render ticks never create a fight.
- Test the count-up, gain, dismissal, generated Web Audio buffer and gain, reduced motion, delayed publication, cancellation, replays and saved controls in Chromium. On Windows verify the ACT clock against a known kill, the FFLogs timestamps and partition, an improved and a lower score, and whether click-through allows audio after a settings preview.

## 0.5 display and attribution

- The Combat tab independently enables raw encounter DPS and the [FFLogs damage metrics](https://www.archon.gg/ffxiv/articles/help/a-guide-to-r-dps-n-dps-a-dps-and-c-dps). Optional live fields carry pre-allocated rates or contributions. No estimate uses job averages, leaderboard positions or ACT active DPS. Raw DPS alone drives the trend and kill estimate.
- The FFLogs tab imports results for one user-selected completed fight. V1 reads character parses. V2 reads encounter rankings filtered to the report and fight. Both request rdps, ndps and [dps for adjusted DPS](https://forums.combatlogforums.com/t/api-docs-update/8289). Missing public data is expected. The helper applies the existing origin checks, bounded queue and cache. Imports live in memory by pull and never overwrite the original ACT snapshots.
- Appearance controls configure scale, width limit, typography, row dimensions, palette, transparency, bar colors and motion. Only declared display preferences persist. Preview images use simulated combat and connection data.

## 2. Validation · automated checks passed, Windows check pending

Model tests cover formatting, missing fields, measured zeros, independent ACT ordering, HP, encounter transitions and memory bounds. Chromium tests exercise the demo, rank visibility across reloads, missing ranks in live and replay views, row details, settings, private summary formatting, replay, narrow layouts, a simulated native bridge and a local WebSocket reconnect. Helper tests use simulated V1 REST, OAuth and GraphQL responses. Browser checks include testing before a pull, masking, reload, replacement, failures, cache invalidation and key removal. The Windows launcher, real ACT host and credentialed FFLogs responses remain unverified.

Before calling the overlay ready for regular use, validate against a known ACT encounter on Windows.

1. Record ACT, OverlayPlugin, parser and language versions. Verify that the live page shows no simulated values and transitions to an active encounter on a CombatData frame.
2. Compare a solo and an eight-player encounter with ACT at the same timestamp. Confirm order, rounded DPS, healing, incoming damage, primary player and pet handling. Investigate differences in underlying totals before changing visual rounding.
3. Switch targets and clear the target. Only target-specific health and estimates should change. Check for an absent EnmityTargetData source and a localized numeric export.
4. End a pull, start a second one and open the first. Verify that the previous snapshot stays fixed, the new pull keeps updating and the history has one entry per completed pull. Compare the rank for a known public character with the corresponding FFLogs rDPS job leaderboard on both pulls. Verify the region, difficulty and latest partition. Test hidden profiles, missing worlds, a job change and a service outage. Verify restart, click-through and 100% / 150% Windows display scaling.
5. Test a personal V1 key through Settings with no active fight. Compare ranks for a known public character on both Standard and Savage filters where applicable. Verify a reload, a failed replacement and Forget key, then restart with the V2 launcher and check the same character.
6. Compare each adjusted rate with the same numbered fight on FFLogs for both API versions. Include a Dancer, a dance partner and a job with no party buffs. Check missing parses and switch between replays. Test scale, color inputs and opacity in the ACT browser on Windows.
7. Save anonymized event fixtures for any discrepancy and add a regression test before changing the adapter.

## 3. Deeper analysis · next iteration

- Use opt-in OverlayPlugin LogLine events and the [FFXIV log guide](https://github.com/OverlayPlugin/cactbot/blob/main/docs/LogGuide.md) to study actions, periodic damage, multi-target hits and deaths against repeatable recorded encounters. Keep a bounded per-actor event buffer. Show unsupported attributions as unknown. Do not infer a skill distribution from maxhit or aggregate damage.
- Validate skill totals and death ordering against ACT before enabling those panels. Document known gaps for DoTs, shields, pet ownership and overkill.
- Add optional party filtering using PartyChanged and actor identity mapping. Test solo, full party, alliance and duplicate names. Keep group denominators consistent with filtering.
- If persistent history becomes useful, add opt-in, local-only snapshots with retention controls, a clear-history action and redacted export. Keep manual sharing as the default.
