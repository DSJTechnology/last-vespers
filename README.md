# Last Vespers

**Chapter XI · The Names Under Brass** &nbsp; · &nbsp; Single-player fantasy RPG &nbsp; · &nbsp; Windows x64

[Download for Windows](https://github.com/DSJTechnology/last-vespers/releases/latest/download/Last-Vespers-Windows-x64.zip) &nbsp; · &nbsp; [Release notes](https://github.com/DSJTechnology/last-vespers/releases/latest) &nbsp; · &nbsp; [Player guide](Guide.md) &nbsp; · &nbsp; [Credits](Credits.md)

Eleven months ago, Lio held the line so five of you could escape the flood at Wick. Now the great bell is calling people into the river with the voices of their dead.

You play Mara, the party’s priest. Your four companions can win the fight if you keep them alive. When the bell starts to fall and your ranger calls for help, do you break your cast to lift his curse or risk one more second to heal everyone? Back at the guild hall, you’ll hear what your friends thought of your choices.

![Mara casting Choir as the Bell Knight brings a bell down on the party](docs/the-first-bell.jpg)

## Play

Extract the entire ZIP and open **Last Vespers.exe** inside the **Last Vespers** folder. The game runs offline and needs a WebGL 2 capable graphics driver. The Windows build is unsigned.

Use **WASD** to move and hold the **right mouse button** to look around. Find Nessa in red and press **E** to talk before heading for the brass doors. Press **H** for controls.

## Run the editable project

Use 64-bit Windows with a WebGL 2 driver and Node.js with npm. Production used Node 24.14.0. From this folder in PowerShell, run

```powershell
npm ci
npm start
```

The initial install downloads the pinned toolchain and Electron runtime. The game runs locally. For a portable Windows folder, use a new build name

```powershell
node studio/build.cjs --pack MyBuild
& ".\release\MyBuild\Last Vespers.exe"
```

The build packs the entire game next to its runtime, embeds the brass crest and version resource, and includes the font and engine notices. Ship the complete output directory. Use a fresh name for a clean build. Release builds omit development source maps. The executable has no publisher signature. Save data is separate, under the user’s application data folder. Launching the editable game normally shares that folder. For a disposable profile, add the argument `--user-data-dir=C:\Temp\VespersPlaytest` when starting the executable.

## Authoring map

| File or directory | What to change |
| --- | --- |
| `src/game.js`, `src/view.js` | Input routing, camera, fixed 60 Hz clock, renderer, actor cues, area transitions |
| `src/combat.js`, `src/combat/` | Priest rules and costs, action timing, splash and travel checks, autonomous decisions, orders, tells and encounters |
| `src/chapter.js`, `src/story.js` | Proximity, chapter events, the promise at the Ropewalk, dinner and farewells |
| `src/watch.js`, `src/ferry.js`, `src/commons.js` | Quiet conversations, keepsakes, ambient work and visits |
| `src/scenes.js`, `src/cast.js`, `src/cast/` | Shot choices, eyes, bodies, cloth, gear, joint motion, reach and performance |
| `src/world.js`, `src/world/`, `src/layout.js` | Authored geometry, water, time of day, fire, collisions, line of sight and light |
| `src/estate.js`, `src/menus.js` | Shared equipment, talents, supplies, trust, levels, stock, history and save schema |
| `src/hud.js`, `src/style.css`, `src/orders.js`, `src/needle.js`, `src/map.js` | Frames, tooltips, scale, radial menu, route finding and maps |
| `src/prayers.js`, `src/sound.js` | Effects, original recording offsets, voice routing and dynamic mix |
| `main.cjs`, `preload.cjs`, `index.html` | Windows host, atomic save pages with backups, renderer document |
| `assets/`, `studio/` | In-game masters, image briefs, audio cue descriptions, transcripts, rig and geometry checks, build tools |

The editable 3D models are procedural geometry and skeletal hierarchies. Their source is in the cast and world modules. A few intermediate GLB exports in the review are pose studies. They are not dependencies. Window sizes, collision radii and positions use metres with Y up. The outward path heads toward negative Z. The gameplay view uses a 53° vertical field of view. Layout uses a 1440 × 810 design grid.

The illustrated atlases are PNGs with 16 equal cells each. Edit the source PNG in place to replace a painting. Original SVG decorations and the crest can be edited as vectors. In-game audio includes the Ogg masters required for playback. Replace or edit a cue at its existing name and recheck timing in `src/sound.js`. Spoken lines are indexed from zero within each role in `studio/lines.json`. The matching file is `assets/voice/ROLEINDEX.ogg`. Some text refers to that array directly. Other dialogue matches the written line exactly. Session tokens, audition downloads, source states and local save profiles are excluded.

## Test routes

Launch only one window at once. The input harness uses Playwright to control the local Electron application. Give every trial a new tag. Test profiles live in `qa/profiles`. Screens, logs and recordings go to `review/TAG`. The executable and editable game contain no test console or gameplay overrides.

```powershell
node studio/build.cjs --pack Test
node qa/menu.cjs firstShop Test
node qa/comfort.cjs firstControls Test
node qa/recover.cjs firstBackup Test
$env:CENTER='1'
$env:PERF='1'
node qa/expedition.cjs firstWalk Test support
Remove-Item Env:PERF
$env:QUIET='1'
$env:REUNION='1'
$env:FILM='1'
node qa/expedition.cjs secondWalk Test orders-ferry
```

A chapter run with `$env:BELLCOPY='1'` also preserves a separate copy of an ordinary save next to the small bell. To replay the scene with a shield for the dialogue test, run with `$env:ALTAR='1'`, `$env:WARD='1'`, a new tag and the tested profile as the last argument. For example, after a successful firstWalk with BELLCOPY enabled, use `node qa/expedition.cjs atBell Test support chapel-firstWalk`. Unset the extra flags for a full game.

For an interactive decision run, set `$env:DECIDE='1'` before the expedition. At a response prompt the terminal prints the numbered options and a file path. In a second terminal write your number to that file, for example `Set-Content -LiteralPath review/firstWalk/response-4.txt -Encoding ascii -NoNewline -Value 1`. The response file changes on each question. Use a fresh tag each run. The automated movement, healing and dodging rely on the rendered interface. Screen recordings capture only the game window and the game’s mix.

The two expedition modes choose different promises, route decisions and endings from visible replies. Pressing keys or switching windows during playback affects the result. `qa/open.cjs` directs each test to its own profile. The separate `qa/preview.cjs` art harness loads an isolated scene in headless Chrome from a memory fixture. It is useful to adjust a camera cut or check a pose. It does not test chapter progression.

For deterministic rules checks, run the following from the project root

```powershell
New-Item -ItemType Directory -Force review/refit/tactics
node studio/continuity.cjs
node studio/tactics/check.mjs
node studio/tactics/refit.mjs
node studio/tactics/ledger.mjs
node studio/tactics/ledger.mjs --tide
node studio/tactics/ledger.mjs --gauntlet
node studio/tactics/swap.mjs swap
```

The repository also contains authoring checks for the cast and locations. Some optional proof tools need local Chrome, FFmpeg, Python or Blender. The optional cast audit also looks for the Game Studio asset validator at `%USERPROFILE%/.codex/skills/game-studio/scripts/validate_asset.py`. None are needed to play the distributed game.

## 1.1 authoring notes

The direct order buttons, enemy and friendly plates, trust notices and meter are in `src/field.js`. Companion actions are in `src/combat/signatures.js`. See `src/house.js` for substitutions, `src/finds.js` for chest ownership, `src/satchel.js` for the grid and drop gestures and `src/sketch.js` for the optional minimap. Item art indices 0 through 15 are the standard four-column atlas. The eight more specialized illustrations start at 16 on a separate three-column sheet.

To repeat the user-facing tests after building MyBuild, choose new profile labels for each run. These run on an ordinary interactive Windows desktop using the installed Node dependencies. Keep the game in focus while they run.

```powershell
node qa/refit.cjs grid MyBuild drag
node qa/refit.cjs party MyBuild rooms
$env:CENTER='1'
$env:LOOT='1'
$env:REUNION='1'
$env:SHOP='1'
$env:SAVECHECK='1'
node qa/expedition.cjs morning MyBuild support-rush-ferry
$env:NEGLECT='1'
node qa/expedition.cjs evening MyBuild orders-ferry
```

NEGLECT withholds help for the first two encounters to test loss and recovery. Remove that variable for a normal playthrough. The chapter runner reads visible labels and uses timed input. Pacing, hardware and wording changes can affect navigation. The older static scripts for pre-1.1 menus and conversation timings are retained for reference. The saves, logs and recordings created in development are excluded from the source archive.
