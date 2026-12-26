# Garden plans

Every spa garden has one plan of its own: a rule about what pays, so that the way to three or four stars is different in each. A plan lives in one folder here and is found by name:

| Garden | Plan | Folder | State |
|---|---|---|---|
| Willow Springs | `fullhouse` | `fullhouse/` | done, the worked example |
| Moonlight Lagoon | `trail` | `trail/` | old rules |
| Maple Hollow | `garland` | `garland/` | old rules |
| Tramline Square | `postcards` | `postcards/` | old rules |
| Sunset Rooftop | `sunlight` | `sunlight/` | old rules |
| Snowdrop Ridge | `rings` | `rings/` | old rules |
| Neon Lane | `glowbelt` | `glowbelt/` | old rules |

`planHere()` (`index.js`) is the plan of the garden everyone is standing in. It is always an object, empty on a day off. A garden whose `plan.js` still says `export { old as default } from '../old.js'` plays by the rules from before. When the last one is replaced, delete `old.js` and everything that asks for `.old` or `.glow`.

## The three files

- `plan.js`: the rules. Plain objects and numbers, no graphics, no clock, no `Math.random`: the same presses must always give the same day. Import from `../../level.js` and `../../sim/<part>.js`, **never** from `../../sim.js` (it would load in a circle; the linter says so).
- `stage.js`: what the plan puts in the world. `export function createStage(scene, { quality, ctx })`, or `null`.
- `lesson.js`: the hands-on lesson, by trick name. `{}` if there is none.

Everything is optional except `hook` and `pay`. Look at `fullhouse/` first: it is short.

## plan.js

### Pay and words

| | |
|---|---|
| `pay` | `{ base, heart, crown, group: [0, one, two, three, ...] }`. A guest is worth `base + hearts * heart + crown + group[guests in the picture]`. Results, tips and practice read it from here. |
| `bonus(S, g, n)` | More for one guest: `{ key: points }`. Goes into the guest's `parts` under that key. |
| `after(S, gs, last)` | More for the picture as a whole: `{ key: points }`, kept in `photo.more`. `last`: taken by the closing bell. |
| `labels` | `{ key: 'Words on the results page' }`, one for every key above. `hearts`, `crown` and `group` have words already and can be renamed. A row with nothing in it stays away. |
| `results(S)` | Extra rows: `[['Full pictures', '3 of 4']]`. |
| `missed(S)` | What the day could still have paid: `[[points, 'words']]`. Used for "So would the points you missed." |
| `tips` | `{ photo: { usual, text, tip } }` over the steps in `review.js` (`wait`, `pool`, `wet`, `photo`). `null` when that wait is part of the plan. |
| `praise` | What to say when no step kept guests long. |
| `hook` | One line for the garden card. |
| `words` | One line for the plan page, as one of you would say it to the other. |
| `visit` | How a visit goes on the plan page: `[[icon, 'words']]`, five at most. |
| `trick` | `{ icon, name, text }`. Joins `TRICKS` under the plan's name. Put that name first in the garden's `tricks` and in `fresh`. Each plan has an icon of its own name in `icons.js`. |
| `album(photo)` | The icon for the badge on a picture this garden is proud of, on the results page. |
| `cheer(e, S)` | `[words, smaller words]` when a picture is taken. |

### A day

| | |
|---|---|
| `begin(S)` | A new day. Keep your state in `S.<plan name>`. |
| `tick(S)` | Sixty times a second, after everybody has moved. |
| `on(S, e)` | Every event, the moment it happens. See the list below. |
| `arrive(S)` | Brings guests yourself instead of the usual gate (`spawn` in `sim/guests.js`). |
| `guests(book)` | The guest list the way this garden wants it, for example without scents. Must give the same list when asked twice. |
| `pace` | `{ room, most }`: guests at the start and at most. 4 and 6 if you say nothing. |
| `stays(S, g)` | A ready guest who stays in the pool on a tap. A held press brings everybody. |

A guest with `g.aboard` can't be invited yet (the tram).

### A press

| | |
|---|---|
| `early(S, p, t)` | `null`, or a short question. The press then takes one second of holding: the question stands over the button, a ring fills, letting go changes your mind. The same with "one press per job". Works for anything A or X does: look at `t.act` (`shutter`, `pool`, `invite`, `pour`, ...), `t.i`. |
| `offer(S, p, t)` | The last word on a target: give it back changed (a new `label`), or `null` to hide it. |
| `actions(S, p, c, near, button)` | Offer something new: `c(near(spot), { kind, i, x, z, act: 'hang', label: 'Hang it up' }, lean)`. The nearest wins; a negative lean wins ties. `hold: true` shows "Hold". |
| `act(S, p, t)` | Do it. Give back true when it was yours. |
| `work(S, p, w)` | A job of your own that takes time: start it in `act` with `startWork(p, { kind: 'hang', ... })`, add to `p.workP` (0 to 1) here. Words in `busy: { hang: 'Hanging' }`, feel in `strokes: { hang: { gap, rumble, bits } }`. |
| `call(S, p)` | Y was pressed with no partner near. |

`act` gets `t.forced` after a held question; `pool` passes it on, and `enter`, `out` and `shutter` carry it.

### The helper, the hints and the demo

They all use one list of jobs (`jobsOf` in `src/bot.js`), so one rule teaches all three.

| | |
|---|---|
| `job(S, p, i, v, j)` | The worth of a job, changed or not, or `null` to leave it for now. `j.acts[0]` is what it does, `j.fx, j.fz` where. |
| `jobs(S, p, i, add, J, at)` | Jobs of your own: `add(70, { ...at(spot), acts: ['hang'] })`. |
| `trio` | How many should pose before the usual rule wants the camera. 3 if you say nothing. |
| `why(S, p, j)` | The hint when the best job was left for now: "One place left. Who can be the fourth?" |
| `say(S, i, j)` | Words for a job, if the usual ones don't fit. Needed for your own `jobs`. |

The helper must never spoil the plan and never stand stuck: when you return `null`, something else must be left to do, and near closing everything must be let go. `tools/helper.mjs <garden>` checks it.

### On screen

| | |
|---|---|
| `bubble(S, g)` | What stands over a guest instead of the usual want: `{ icon, text, p, cls, color, y }`. `p` fills the ring. |
| `look(S, g)` | Where a guest looks: `{ x, y, z }` or `null`. |

### Events for `on`

`arrive g`, `invite p g`, `enter p g i nth forced`, `splash g`, `ready g`, `out p g i forced`, `clear i` (the water ran clear), `pour i scent p item`, `crown p g flower item`, `belt p i`, `offBelt p by i` (`by`: who put or threw it), `settle`, `floof g`, `place p`, `shutter p forced`, `score g pts parts`, `photo n total full bonus more`, `hipaw p full gold`, `ask p act`, `towelDry`, `boilOver i`, `bell`. You can send your own with `ev(S, 'type', at, {...})` from `sim/events.js` and catch them in the stage.

## stage.js

`createStage` gives `{ update(dt, S, o), handle(e, S), dispose() }`. `handle` gets every event before the usual sound and sparkle; give back `true` to keep those away. `ctx` has `audio`, `fx`, `ui`, `hap(player, strong, weak, ms)`, `pan(x)`, `human(player)`. `ctx.ui.pin(id, x, y, z, html)` stands a small sign in the world for as long as you call it. `groundY(x, z)` is in `env.js`.

The stage also stands there on the title, plan and results screens, during practice, lessons and the demo, so `S` may be any day at all. Make everything in `createStage` and only move or recolour it later: something new to draw in the middle of a day costs a hitch (`tools/late-shaders.mjs`). Clear up everything in `dispose`.

Sounds: `ctx.audio.play('star', { pitch, gain, pan })` with any name in `SFX` (`src/audio.js`). For a new sound add one line there.

## lesson.js

`export default { fullhouse(kit) { ... } }`. Called every tick; looks at what is there and gives the next step, or `null` once it is learnt. Never a script: people do things early, late and wrongly, and partners leave. The kit:

- `S`, `C`; `m` your own notes; `seen` counts events by type since the lesson began.
- `st(key, act, button, target, 'Press {a} ...')` a step with an arrow, `wait(key, text)` one without.
- `guest()` and `seat(list, i, patch)`: Mochi, put where you want. `lead(key, act, where, text)` brings Mochi there. `admit(S, who, patch)` anybody else; `pose(S, i, who)` from `sim.js` a finished guest under the arch.
- `holder(f)` who holds something, `hands(f)` the step for freeing a paw, `near(list)` the nearest to a person, `humans()`.

## Checklist for a garden

Your files, which nobody else touches:

1. `src/plans/<name>/plan.js`, `stage.js`, `lesson.js`.
2. `tools/players/<name>.mjs`: how somebody with your plan plays elsewhere (`plan`), a half-hearted try at home (`half`), `home` if the game's own `job` is not the best player here, and `ordinary` for what anybody at all would do with your new things in a spare moment.
3. `tools/plans/<name>.mjs`: your test. `tools/test.mjs` finds it by itself.

Shared files, one small change each, in your garden's own block:

4. `src/level.js`: the garden's places, `tricks`, `fresh`, `stars`, `lantern`. Nothing outside your garden's block.
5. The table at the top of this file and your row in the root `README.md`.

If you need a hook that is not here, add it where the others are called, give plans without it the old behaviour, and write it into this file. Small and general, so that merging stays easy. Do not test for a garden's name in `src/sim/`, `src/bot.js` or `src/ui.js`.

Then, in this order:

```
node tools/plans.mjs <garden> quick       normal speed, three days: seconds
node tools/plans.mjs <garden> 9 9100      nine days with other guests, all speeds: about 100 s
node tools/plans/<name>.mjs
node tools/tryouts.mjs <garden>           clumsy pupils in your lesson
node tools/helper.mjs <garden> 3          the helper never stands stuck
node tools/fuzz.mjs 5 0 <garden>
node tools/rules.mjs
node tools/test.mjs                       everything without a browser, about 3 minutes
npx prettier --write src tools && npx eslint src tools
npm run build
node tools/tryout-live.mjs <garden>       your lesson in the real game
node tools/game.mjs tools/late-shaders.mjs 'manual&quality=1&nodemo&all&garden=<garden>' 240x135
```

**The mark** (`tools/plans.mjs` says FAIL): at every speed your plan beats the better ordinary habit (a photo at once, or waiting for three) by 25%, and no other garden's plan reaches 85% of it. It then shows where the star goals sit: three stars near a slow pair with the plan and one person with the helper, and above a quick pair without it; four near a normal pair with the plan; the lantern above a quick pair's average. Ordinary play uses your garden's things too if you say how in `ordinary`; be fair to it, or the numbers mean nothing.

The demo day in `src/demo-day.json` is one day in Willow Springs under the shared rules. If you change something in `src/sim/` that Willow Springs can feel, `tools/demo-check.mjs` may fail: `node tools/demo-day.mjs 3 95 > src/demo-day.json` finds a new one.

### Pictures

`node tools/game.mjs <script.mjs> 'manual&quality=2&nodemo&all&garden=<garden>' 1280x720` runs `export default async (page, shot) => {}`; `shot('name')` writes `shots/name.png`. One browser at a time. Inside the page, `__game.setSlots(['k1', 'k2'])`, `__game.go('plan')`, `__game.adv(seconds)`, `__game.bots(true)` to let two bots play, `__game.S` for the day. `tools/plans/shots.js` does the usual round: the garden card, the plan page, play, a full day and the results.

Look at every picture yourself, at 1280x720: is the text as big as what was there before? Does anything lie over anything else? Can you tell the state without its colour?

## Willow Springs, start to finish

- **Rule:** `pay.group` climbs steeply to the fourth guest. `early` turns the camera into a question while a place is empty, except in the last eight seconds.
- **Everybody who helps:** `job` leaves the shutter while a place is empty and likes bringing people to the arch a little more. `why` says how many are missing.
- **World:** four paw-print stones. An empty one shines while friends are waiting, and they look at it (`look`): you see the gap by the bare paw print, the shine and the faces, not by a colour. A full picture gets a longer flash, petals from both sides and hearts.
- **Page:** `visit`, `words`, `tips.photo` (waiting for friends is part of the plan, so 40 seconds is usual), `missed`, `results`.
- **Lesson:** three friends pose, bring the fourth. Whoever takes the picture early gets another go.
- **Measured** (nine days each, two sets of guests, `tools/plans.mjs springs 9`): slow 2,410 to 2,460, normal 3,200 to 3,250, quick 3,490 to 3,550; the best ordinary habit 1,600 to 1,640, 2,080 to 2,200 and 2,220 to 2,250.
