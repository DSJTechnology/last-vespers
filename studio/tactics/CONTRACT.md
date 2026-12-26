# Last Vespers combat interface

The rules module exports `createCombat` and `SPELLS` from `src/combat.js`. Distances use metres. Timers use seconds. IDs are strings. The caller controls rendering, input, inventory transactions, dialogue and durable saves.

## Creating a company

Pass an object with any of these options to `createCombat`. It returns the company `c`.

| Option | Meaning |
| --- | --- |
| `packs` | Array of eight dungeon centres in [x, z] order |
| `world` | Movement uses `constrain`, `walkable`, `steer` and `clear`. Spells use the torso ray from `sight` when present |
| `hall` | The hall runs player magic. Host code owns companion activities there |
| `x`, `z` | Initial priest position |
| `cleared` | Completed pack indices |
| `stats` | Additive bonuses by role. Health, mana and regeneration use flat values. Power and armour use percentages |
| `trust`, `items`, `flags` | Objects retained by reference. Use the same objects as the game state |
| `reserve` | Replaced role ID or null. Perrin keeps that role’s ID, equipment and skills. His actor has `reserve === 'trainee'` and `name === 'Perrin'` |
| `emit` | Synchronous event callback. Defer any world rebuild until the callback returns |

Party order is priest, tank, duelist, ranger, mage. `c.p` aliases `c.party[0]`. Use `c.get(id)` for any actor. `c.enemies` includes dead actors in spawned packs. IDs look like `e4_0`. `c.nearest()` prefers active enemies, marks and breakable casts. `c.enemyTarget(id)` prioritizes the current windup over the ordinary attack target.

Update priest x, z, yaw and moving before `c.tick(dt)`. Forward at yaw zero is +Z. Mark the priest moving while airborne. Skip ticks when paused. The simulation advances in 1/60 s steps and limits a single update to half a second.

Use `c.form()` once after relocation. Companions remember recent travel, stop independently and choose nearby posts. `c.approach(id, goal)` takes a point or null for dialogue staging. `c.equip(stats)` replaces all stat bonuses and preserves health and mana fractions. `c.snap()` produces a safe out-of-combat save. Restore with `c.restore(snap)` after creating a company using the same host inventory, trust, cleared rooms, flags, gear and roster. Supply the host’s position separately.

## Encounters

`c.active`, `c.pack`, `c.time`, `c.elapsed`, `c.cleared`, `c.wiped` and `c.hazards` describe the encounter. The cleared set contains pack indices. Each hazard has x, z, r, left, total, source, name, key and damage. Unblocked foes within 10 m can engage. Add 1 to `c.blocked` before approaching the patrol, then remove it once the disagreement concludes. Use `c.pull(pack)` for a directed pull.

Flags include flower, side, king, wait, rush, backed, pledge and control. King tide increases enemy health by 8% and damage by 21%. The side objective removes one shade from phase two. `c.retry()` resets the current pack, positions and resources after a wipe. Inventory, earlier victories and trust persist. `c.retreat()` resets a live encounter without awarding a victory.

A party actor exposes `hp`, `mana`, `maxHp`, `maxMana`, `shield`, `buffs`, `incoming`, `target`, `order`, `speed`, `moving` and `dead`. Hit and block store reaction time remaining. An action holds key, name, target, t, duration, windup, progress, hit and interruptible. The normalized progress reaches 0.65 at contact. Ranged attacks launch a projectile then and damage the recipient on arrival.

Presentation fields include `inspect` (watch, patrol, crouch, read), `dashing` and `dashProgress`, `rest` (drink or bread) and `restProgress`, and the priest’s optional `wandPhase`. A travel dash finishes before the attack windup begins. Ordinary attacks include chop, slash, shot, frost, strike, crush, curse, cleave, pulse, toll, shatter and control.

## Orders and counters

`c.order(key, who, enemyId, point)` takes mark, focus, interrupt, move, hold or regroup. Address one role or all. Point is a world-space object with x and z. Mark does not pull. Focus can open a fight. The wheel’s interrupt attempts an immediate break or lesser control. A move has a five-second hold after arrival. Regroup pauses near the priest before combat resumes. Explicit hold lasts twelve seconds. Companions can step clear of danger while holding.

`c.special(id, enemyId)` requests a signature. Use `c.command(id)` for key, name, desc, cd, left, armed, upgraded, target, doing, damage and threshold. At 70 trust, shortened cooldowns and higher direct damage apply. A first successful request for a role on a descent grants one trust. Charge, lunge and peel can start fights at a clear target within 24 m.

| Role | Signature | Key | Base and improved cooldown in seconds | Behaviour |
| --- | --- | --- | --- | --- |
| Tank | Breakwater | charge | 24 / 18 | Charge, brace and draw ordinary attacks for six seconds |
| Duelist | Red Thread | lunge | 18 / 15 | Close the gap and deliver a strong strike |
| Ranger | Draw Fire | peel | 22 / 17 | Redirect ordinary attacks for six seconds and shoot |
| Mage | Still Tongue | counter | 22 / 16 | Watch a specific enemy or omit its ID for any enemy. Interrupt the next breakable cast. Press again to cancel. Arming alone starts no encounter |

`c.wand(id)` toggles an idle wand attack in an active encounter. Passing null stops it. `c.wandTarget` stores the enemy ID or null. Healing, movement, active recovery, bound enemies, range and blocked sight take priority. `c.battle[id]` resets on each pull. `c.totals[id]` accumulates across that company’s attempts. Both track damage, kills, healing, overheal, absorbed and taken.

## Healing and supplies

`SPELLS` contains quick, slow, hot, ward, choir, cleanse, bless, bolt, bell, rez, chains and flower in icon order. Each row has key, name, desc, cost, cast, range, cd, target and icon. Evergreen requires the flower flag. Recall is available outside combat. The default bar uses the first eight.

Resolve a mouseover or selected actor once at keydown. `c.use(key, id)` validates the request and locks the recipient. Party spells resolve the group at completion. `c.cast` has key, name, target, t, total and left. `c.gcd` and `c.cd[key]` hold remaining recovery. `c.cancel()` stops a committed cast or queued input. Movement interrupts a cast before spending mana.

`c.preview(key, id)` returns raw direct healing, hp after capping at current deficits, shield, total including future ticks at current deficits, overheal, perTick, ticks, duration, delay, range and targets. Per-target values include id, hp, shield, total and overheal. During casting, use the locked ID in `c.cast.target`. The preview shares resolution math with release. Incoming damage and future range changes can still alter the outcome.

Potion and tonic share a 60-second cooldown. They restore 145 mana or 60 health. Drink restores full mana after an eight-second rest. Bread restores 45 health to each living member after three seconds. Both rests require safety. The company sits together. Interrupted rests preserve the item, as does natural recovery that makes it unnecessary before release.

## Event stream

Each event has a type. Source and target refer to actor IDs. Emitted order statuses are accepted, hesitated, refused and done. Trust deltas are already applied.

- Feedback includes error, bark, order and trust.
- Encounter events include pull, phase, fall, victory, wipe, retreat and retry. Victory and wipe include the list of fallen roles.
- Presentation events include dash, windup, release, cancel, hazard, damage, heal, buff, revive and consume. Damage reports amount, absorbed and blocked. Heal reports amount and overheal.
