# The Fifth Table

The editable models and poses live in `src/cast.js` and `src/cast/`. The game builds native Three.js meshes on demand. One world unit is a metre. Local up is +Y and forward is −Z. The game controls the actor root. A role shares geometry and materials with copies of itself, each with its own armature, motion state, contact shadow and equipment pins.

## Where to edit

| File | Contents |
| --- | --- |
| cast.js | Sizing, pigments, geometry caching, attachment sockets, alternate seated mesh and disposal |
| atelier.js | Indexed surfaces, elliptical sweeps, herringbone weave, material families and skin weights |
| costume.js | Priest staff and draught bottle, pauldrons, hands and grips, shared tailoring and two separate skirt drapes |
| face.js | Facial profiles, hand-shaped sockets, jaw, mouth corners, eyebrows, freckles, crown and braid |
| company.js | Companion hair, beards, shoulder wraps, armor, weapons, bowstring, arrow and pewter cup |
| guild.js | Residents, aprons, headwear, shop and workshop tools |
| foundry.js | Enemies, split hammer, rotating gear, Sovereign's pipe crown and orbiting bells |
| charms.js | Seal, torch, voice and sun fastenings, front and back |
| motion.js | Skeleton, locomotion, landing, attacks, casting, gestures, blinks, hits, collapse and phase changes |
| reach.js | Arm inverse kinematics, work cycles and supper |

`createActor(role)` returns `root`, `hand`, `tip`, `update(dt, state)` and `dispose()`. Delta time is in seconds. The hand and tip nodes are world attachment points once the hierarchy is updated. Use `getWorldPosition` for effects. Attack progress is normalized from 0 to 1, crossing .65 at release. A priest channels with `cast` from 0 to 1, then resets progress to 0 and plays `heal`. The speed input uses actual displacement. Set `air` to vertical velocity while airborne and null on the ground. The step callback runs on entry to each planted half stride. Call dispose when removing the actor permanently.

## Combat and impact

Set `state.combat` when engaged. Once the actor stops, the feet stay on the ground as the hips and chest lunge. The stance table near the start of `motion.js` controls foot spacing and the direction of the lead foot for each role. Use `state.reach` for the distance to a target in metres. `state.intoShield` on an attacker selects the placed swing against Bram. 

On Bram, set `state.brace` for the last .42 seconds of an incoming swing. Send `state.impact` for one update when a blow lands. The impact drives the shield and shoulder back, bends both knees and lifts the cape. A rising `hit` impulse serves as a fallback for unsignaled damage.

## Work and seating

Distances below refer to the fixture center in front of the worker. Work cycles use the game clock. The smith and trainee markers correspond to the downward blow. Cook, tender and reader markers indicate a sampled stir, poke and page movement.

| Role | Distance | Period | Marker |
| --- | ---: | ---: | ---: |
| Smith | .78 m | 1.62 s | .78 s |
| Cook | .78 m | 3.28 s | 1.12 s |
| Reader | .78 m | 6.40 s | 3.65 s |
| Tender | 1.03 m | 3.86 s | 1.45 s |
| Trainee | .875 m | 2.18 s | 1.05 s |

Keep a seated actor facing the table with `state.seated` true through dialogue. The rig assumes a .447 m bench and the table edge .333 m forward. To follow a speaker, pass `state.lookAt` as local yaw in radians. Positive yaw turns toward local −X. Use null to resume free movement. Listeners turn within 1.56 radians of forward. Head and torso move independently. Bram holds the cup in his place setting, lifts it between conversations and sets it down when speaking or following a speaker. Do not add another cup there.

## Repeating the review

Run the following at the project root with the project's Node dependencies, local Chrome and FFmpeg. The GLB verification also uses a local Blender 4.5 binary, configurable with `BLENDER_BIN`, and the Game Studio `validate_asset.py` under the local skills directory. Pick a fresh folder name for recordings and audits. These utilities are optional for playing or building the game.

```powershell
$roles = 'priest,tank,duelist,ranger,mage,smith,cook,merchant,reader,tender,trainee,knight,brute,cantor,shade,warden,sovereign'
node studio/cast/check.mjs $roles front,three,side,back,checker
& ./studio/cast/grid.ps1 'priest,tank,duelist,ranger,mage' 'front,three,side,back,checker' 240 NewCompany
node studio/cast/record.mjs defense,brace,stance,flurry,bow,prayer,stride,conversation,look,toast,breaker,crown NewMotion
node studio/cast/reach.mjs
node studio/cast/contact.mjs
node studio/cast/plant.mjs
node studio/cast/sweep.mjs
node studio/cast/stride.mjs
node studio/cast/stress.mjs
node studio/cast/audit.mjs $roles NewAudit
```

Outputs go to `review/cast/`. The GLBs are editable snapshots with examples baked near 30 Hz for inspection in other tools. Live motion uses the JavaScript director and the full game state. Runtime details such as seated wardrobe changes and input-driven interruptions remain in the project sources.

## Refit motion and alternate cast

Pass `'trainee'` as the second argument of `createActor(role, reserve)` for Perrin. His four appearances retain the assigned weapon and motion set. Use `createActor('hawker')` for the indigo-clad trader.

Set the actor root position and facing before each update. The sole solver in `gait.js` holds the heel or toe in world coordinates while weight is on that foot. A jump takes its leading leg from the current step. The recovery starts when `air` returns to null.

The combat controller passes `dashing` and `dashProgress` during travel, followed by an attack. In `techniques.js`, the spell keys charge, lunge, peel, counter, shatter and crush select special attacks with contact at progress 0.65. The mage glides when moving in combat. An optional `wandPhase` gives Mara a short staff flick. The companions respond to `inspect` while watching, patrolling, crouching and studying their focus.

For a field pause, pass `rest` as drink or bread and `restProgress` from 0 to 1. Keep `seated` for benches at supper. The ground pass in `ground.js` positions the food, bottle, hands and loose weapons. Keep a fallen actor visible for about 1.4 seconds for the full fall and settling motion.

The following isolated checks use a new folder inside `review/refit/cast`. Choose a fresh name on each pass.

```powershell
$batch = 'NewPass'
node studio/cast/refit.mjs $batch run,rear,jump,leap,charge,lunge,shatter,crush,shot,peel,drift,counter,wand,rest,drink,knight,mortal,defeat
node studio/cast/refit-check.mjs $batch
node studio/cast/footprints.mjs $batch
node studio/cast/impacts.mjs $batch
$roles = 'priest,tank,duelist,ranger,mage,smith,cook,merchant,reader,tender,trainee,hawker,knight,brute,cantor,shade,warden,sovereign,sub_tank,sub_duelist,sub_ranger,sub_mage'
$destination = Join-Path (Get-Location) "review/refit/cast/$batch/rigs"
node studio/cast/audit.mjs $roles $destination
```

