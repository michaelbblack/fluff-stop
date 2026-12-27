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
| Neon Lane | `glowbelt` | `glowbelt/` | done |

`planHere()` (`index.js`) is the plan of the garden everyone is standing in. It is always an object, empty on a day off. A garden whose `plan.js` still says `export { old as default } from '../old.js'` plays by the rules from before. When the last one is replaced, delete `old.js` and everything that asks for `.old` or `.glow`.

## The three files

- `plan.js`: the rules. Plain objects and numbers, no graphics, no clock, no `Math.random`: the same presses must always give the same day. Import from `../../level.js` and `../../sim/<part>.js`, **never** from `../../sim.js` (it would load in a circle; the linter says so). Even then, use what you import from `sim/` only **inside functions**: while the files are still loading most of it isn't there yet, and `const KINDS = Object.keys(SPECIES)` at the top of a plan stops the whole game. `SPECIES`, `RULES` and `DT` are the exception if you take them from `../../sim/numbers.js`, which imports nothing. `level.js` is fine at the top too. `tools/hooks.mjs` loads every file first once.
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
| `next(S, { gap, star, fmt })` | The first, bold line of advice, asked for when the dearest thing in `missed` is yours. Say what to do and what it would have added; "About 2 more guests ..." is what stands there otherwise. |
| `praise` | What to say when no step kept guests long: words, or `praise(S)`. `null` says nothing, for a day where the pace was not the point. |
| `hook` | One line for the garden card. |
| `words` | One line for the plan page, as one of you would say it to the other. |
| `rows(book)` | The guest list on the plan page drawn your own way, a timetable for example: `[['0:40', [guest, guest, ...]]]`, guests as they stand in `book`. About eight rows of seven fit. |
| `choice` | Something the pair decides on the plan page with left and right: `{ key, question: 'Who cooks today?', options: [[0, '{0} cooks, {1} carries'], [1, '{1} cooks, {0} carries']] }`. `{0}` and `{1}` become names. It is remembered for next time and stands in `S.choice` all day, for you, the helper and the hints. The first option holds in lessons, the demo and tests. |
| `visit` | How a visit goes on the plan page: `[[icon, 'words']]`, five at most. |
| `trick` | `{ icon, name, text }`. Joins `TRICKS` under the plan's name. Put that name first in the garden's `tricks` and in `fresh`. Each plan has an icon of its own name in `icons.js`. |
| `album(photo)` | The icon for the badge on a picture this garden is proud of, on the results page. |
| `cheer(e, S)` | `[words, smaller words]` when a picture is taken. |

### A day

| | |
|---|---|
| `rules` | Times of your own over those in `sim/numbers.js`, in seconds: `{ cool: 60, weave: 6 }`. Also `press`, `brew`, `dryer`, `dampDry`, and `belt` (its speed). Always read them through `timeOf('cool')` from `sim/rules.js`. |
| `begin(S)` | A new day. Keep your state in `S.<plan name>`. |
| `tick(S)` | Sixty times a second, after everybody has moved. |
| `on(S, e)` | Every event, the moment it happens. See the list below. |
| `arrive(S)` | Brings guests yourself instead of the usual gate (`spawn` in `sim/guests.js`). Not asked while `S.arriveIn` is 1e9: that keeps the gate shut in lessons and behind the menus. |
| `guests(book)` | The guest list the way this garden wants it, for example without scents. Must give the same list when asked twice. |
| `pace` | `{ room, most }`: guests at the start and at most. 4 and 6 if you say nothing. |
| `stays(S, g)` | A ready guest who stays in the pool on a tap. A held press brings everybody. With a full parade behind them "Swap" is offered only when `early` asks something there, since a tap would do nothing. |
| `fireflies: true` | Fireflies are drawn over the pool in `S.fly`, which you set yourself (-1: the tub). The trick `fireflies` is the old 30-second clock and would set it too, so take that name out of the garden's `tricks`. |

A guest with `g.aboard` can't be invited (the tram): no press, no hint, no helper, no order card and no rain check at closing. It may be set in `on('invite')`: one press of Y asks everybody near, and each is looked at again.

### A press

| | |
|---|---|
| `early(S, p, t)` | `null`, or a short question. The press then takes one second of holding: the question stands over the button, a ring fills, letting go changes your mind. The same with "one press per job". Works for anything A or X does: look at `t.act` (`shutter`, `pool`, `invite`, `pour`, ...), `t.i`. |
| `offer(S, p, t)` | The last word on a target: give it back changed (a new `label`), or `null` to hide it. |
| `actions(S, p, c, near, button)` | Offer something new: `c(near(spot), { kind, i, x, z, act: 'hang', label: 'Hang it up' }, lean)`. The nearest wins; a negative lean wins ties. `hold: true` shows "Hold". |
| `act(S, p, t)` | Do it. Give back true when it was yours. |
| `work(S, p, w)` | A job of your own that takes time: start it in `act` with `startWork(p, { kind: 'hang', ... })`, add to `p.workP` (0 to 1) here. Words in `busy: { hang: 'Hanging' }`, feel in `strokes: { hang: { gap, rumble, bits } }`. |
| `call(S, p)` | Y was pressed and it did not become a high paw. That happens with a partner near too: the first of two paws is a call. |
| `paw(S, p)` | A few words when a high paw means something of yours here (`'Open the fair'`), or `null`. It then works with an empty meter: the first paw stays up and waits, the words stand by the button, any helper comes to it, and it is enough for one of the two to stand in the right place. Catch it in `on`: `e.type === 'hipaw' && e.plan`. |

To reach for a guest in the middle of a pool from its edge, give `c` a shorter distance than the true one: how far the player is from the edge, not from the guest. Anything beyond `RULES.reach` is not offered.

`act` gets `t.forced` after a held question; `pool` passes it on, and `enter`, `out` and `shutter` carry it.

### The helper, the hints and the demo

They all use one list of jobs (`jobsOf` in `src/bot.js`), so one rule teaches all three.

| | |
|---|---|
| `job(S, p, i, v, j)` | The worth of a job, changed or not, or `null` to leave it for now. `j.acts[0]` is what it does, `j.fx, j.fz` where. |
| `jobs(S, p, i, add, J, at)` | Jobs of your own: `add(70, { ...at(spot), acts: ['hang'] })`. |
| `stroll(S, p, i)` | Where a helper with nothing to do wanders: a list of `{ x, z }`, or `null` to stay put. The pools, the camera and the first table if you say nothing. Give a helper who belongs in one half of the garden places in that half. |
| `credit` | `{ hang: 4 }`: events with a `p` that count as useful work for the helper that keeps in step, in seconds. An ordinary press counts 4, a crown 5, an invitation 1. |
| `trio` | How many should pose before the usual rule wants the camera. 3 if you say nothing. |
| `why(S, p, j)` | The hint when the best job was left for now: "One place left. Who can be the fourth?" |
| `say(S, i, j)` | Words for a job, if the usual ones don't fit. Needed for your own `jobs`. |

`j.as` says whom the list is for: `'helper'`, `'hint'`, or `null` for the demo and the players in `tools/`. A job may use Y: `{ ...at(spot), btn: 'y', acts: ['paw'] }` raises a paw there and waits. Hints and other players do that; a helper only answers a paw.

`j.mine = true` in `job` says that nobody else would do this one. An easy-going helper leaves some jobs for people to notice first and takes its time over every press; with this set it does neither.

**Early presses.** The helper and the hints leave out every job where `early` would ask something at that moment, so a plan with a forgotten case in `job` is still safe. If such a press is right (a swap the plan wants), set `j.sure = true` in `job`. The guess is made from `t.act`, `t.kind`, `t.i`, `t.x` and `t.z`, so `early` should need nothing else. The players in `tools/` hold through any question: tell them otherwise in `job`.

The helper must never spoil the plan and never stand stuck: when you return `null`, something else must be left to do, and near closing everything must be let go. A helper sent nowhere for 8 seconds counts as stuck, so give it work or a `stroll`. `tools/helper.mjs <garden>` checks both, and that it never presses where the garden asks.

### On screen

| | |
|---|---|
| `bubble(S, g)` | What stands over a guest instead of the usual want: `{ icon, text, p, cls, color, y }`. `p` fills the ring. `null`: the usual one. `false`: nothing at all. |
| `wears(S, g)` | What a guest has on their head for free: `'wear:leaf'`, `'wear:cap'`, `'wear:stamp'`, `'wear:flower'` (a glowing lily), or `null`. It follows the head everywhere, in photos too. A woven crown goes in its place. More shapes go into `BUILD` in `props-items.js`. |
| `look(S, g)` | Where a guest looks: `{ x, y, z }` or `null`. |

### Events for `on`

`arrive g`, `invite p g`, `enter p g i nth forced`, `splash g`, `ready g`, `out p g i forced`, `clear i` (the water ran clear), `pour i scent p item`, `crown p g flower item`, `belt p i`, `offBelt p by i` (`by`: who put or threw it), `settle`, `floof g`, `place p`, `shutter p forced`, `score g pts parts`, `photo n total full bonus more`, `hipaw p full gold plan`, `ask p act`, `towelDry`, `boilOver i`, `bell`. You can send your own with `ev(S, 'type', at, {...})` from `sim/events.js` and catch them in the stage.

## stage.js

`update` gets `o.heights`, a map from guest id to how high the top of their head is. `ctx.ui.portraits` has the painted faces as image addresses, by species and variant (`sheep0`), empty until the game has painted them. `createStage` gives `{ update(dt, S, o), handle(e, S), picture(index, src), dispose() }`, all optional but `update` and `dispose`. `picture` brings the finished photo as an image address, some frames after the `photo` event with the same `index`; it can also come after closing. `handle` gets every event before the usual sound and sparkle; give back `true` to keep those away. `ctx` has `audio`, `fx`, `ui`, `hap(player, strong, weak, ms)`, `pan(x)`, `human(player)`. `ctx.ui.pin(id, x, y, z, html)` stands a small sign in the world for as long as you call it. `groundY(x, z)` is in `env.js`.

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

`posts: [{ x, z, r }]` are things to look at with room of their own: nobody walks through them, and they have a shade on the ground. Draw them in your stage. `belts` alone puts belts in a garden, no trick needed; nothing can be put on in the last metre, where things come out.

`photo: { ...arch(x, z), bare: true }` in the garden's block leaves the flowers off the arch, for a garden that dresses it itself.

If you need a hook that is not here, add it where the others are called, give plans without it the old behaviour, and write it into this file. Small and general, so that merging stays easy. Do not test for a garden's name in `src/sim/`, `src/bot.js` or `src/ui.js`.

Then, in this order:

```
node tools/plans.mjs <garden> quick       normal speed, three days: seconds
node tools/plans.mjs <garden> 33 9100     the real check, all speeds: about 6 minutes, so run it in the background
node tools/plans/<name>.mjs
node tools/tryouts.mjs <garden>           clumsy pupils in your lesson
node tools/helper.mjs <garden> 3          the helper never stands stuck and never presses too early
node tools/hooks.mjs                      every hook here, on a garden made only for tests
node tools/fuzz.mjs 5 0 <garden>
node tools/rules.mjs
node tools/test.mjs                       everything without a browser, about 3 minutes
npx prettier --write src tools && npx eslint src tools
npm run build
node tools/tryout-live.mjs <garden>       your lesson in the real game
node tools/game.mjs tools/late-shaders.mjs 'manual&quality=1&nodemo&all&garden=<garden>' 240x135
```

**The mark** (`tools/plans.mjs` says FAIL): at every speed your plan beats the better ordinary habit (a photo at once, or waiting for three) by 25%, and no other garden's plan reaches 85% of it. Judge it over 33 days (three with the regulars, thirty with drop-ins) and two seeds: nine days can pass or fail by luck. It then shows where the star goals sit: three stars near a slow pair with the plan and one person with the helper, and above a quick pair without it; four near a normal pair with the plan; the lantern above a quick pair's average. Ordinary play uses your garden's things too if you say how in `ordinary`; be fair to it, or the numbers mean nothing.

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
- **Measured** (33 days each, two sets of guests, `tools/plans.mjs springs 33`): the plan at slow 2,890 to 2,940, normal 3,780 to 3,890, quick 4,230 to 4,260; the better ordinary habit 1,650 to 1,670, 2,130 to 2,240 and 2,480 to 2,530. The nearest borrowed plan is `sunlight` at quick speed, 80 to 82%: it holds the camera back as well. One person with the helper 3,180 to 3,210.
- **Pay for a full picture is steep on purpose** (10, 30, 200). At 50 for three and 150 for four, a quick pair got three stars without the plan and `sunlight` came to 86%.

## Neon Lane, start to finish

- **Rule:** what one of you puts or throws on a belt glows once the other one picks it up (`lit` on the item). A glowing fizz lights the pool until its water runs clear, and pays 120 for everybody whose bath ends in it; a glowing crown pays 120. Your own things never glow for you. A guest is worth 100 and a crown 20, every second guest wants one, and nobody loses a heart by waiting. Nothing asks and nothing is forbidden: whoever carries things over by hand gets the plain pay.
- **Two sides:** herbs, bowls, flowers and benches left of the canal, everything for the guests right of it, both belts from left to right. `choice` asks who cooks; everybody begins on their own side.
- **Everybody who helps:** `job` keeps a helper on its side, with three exceptions: a raised paw; somebody who has not touched anything for 25 seconds (then it sees to both sides until they are back); and somebody who has been busy on the helper's side for 12 seconds in a row or nearly (`moved` in `tick`). Then the two have changed sides, signs say so, and the helper keeps to the other one from there on. A quick trip over the bridge changes nothing. Without that last one a person who cooked although the helper was down as the cook ended the day on 600 or so, now on about 3,000. Hints and other players swap with a partner who has left their side for two seconds: that side first, whatever there is to do on this one. That is what makes a forgetful partner harmless. `j.mine` keeps an easy-going helper from waiting for a person who is on the other bank. `untangle` is for what the usual list leaves lying and what would hold up a day with two sides: belts full of things nobody asked for, herbs that ended up at the baths, three baths poured for nobody.
- **While you wait:** X on anybody in the bath or on a dryer is a cuddle, and each takes four seconds off (`work`). The cook meets everybody too: guests walk in through the kitchen, stop for a hello and skip the rest of the way.
- **World:** `orders` in `plan.js` works out from the day alone who still waits for what and where it is by now; `slips.js` turns that into papers with faces, which hang on the box with the right herb, go along with whatever is made for them and end at the guest. Two faces mean one fizz is enough for both. `lights.js` draws one kind of light for everything that glows, a ring with rays, so it can be told by its shape. A neon teapot steams while something is being made, the toes of a neon paw run while something waits at the end of a belt, either sign blinks half dark while nobody is on its side, and paw prints in the paving light up ahead of whoever comes in.
- **Lesson:** Mochi sits in clear water and wants yuzu. Two people make it, send it and pick it up; somebody alone gets it sent by the helper.
- **Measured** (33 days each, seeds 9100, 27183 and 61000): the plan at slow 2,900 to 3,030, normal 4,170 to 4,200, quick 5,120 to 5,190; the better ordinary habit, which uses the belts when they are handy, 1,850 to 1,890, 2,380 to 2,470 and 2,760 to 2,860. The nearest borrowed plans are `trail`, `sunlight` and `fullhouse`, 50 to 63%. One person with the helper 4,180 to 4,210 while the helper cooks, about 3,900 while it has the guests.
- **One of two forgets:** 2,900 when the cook wanders about and 3,400 when the other one does, against 2,430 for two without a plan (12 days, `tools/plans/glowbelt.mjs`). It only falls below that when the other one sees the empty kitchen and still will not go over: 1,890.
- **Room to walk:** with the first cushion half a metre nearer to the ends of the belts people got wedged there, and the plan scored 7% less.
