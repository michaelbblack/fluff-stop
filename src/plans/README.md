# Garden plans

Every spa garden has one plan of its own: a rule about what pays, so that the way to three or four stars is different in each. A plan lives in one folder here and is found by name:

| Garden | Plan | Folder | State |
|---|---|---|---|
| Willow Springs | `fullhouse` | `fullhouse/` | done, the worked example |
| Moonlight Lagoon | `trail` | `trail/` | done |
| Maple Hollow | `garland` | `garland/` | done |
| Tramline Square | `postcards` | `postcards/` | done |
| Sunset Rooftop | `sunlight` | `sunlight/` | done |
| Snowdrop Ridge | `rings` | `rings/` | done |
| Neon Lane | `glowbelt` | `glowbelt/` | done |
| Starfish Bay | `tide` | `tide/` | done |
| Hotel Waterlily | `steam` | `steam/` | done |

`planHere()` (`index.js`) is the plan of the garden everyone is standing in. It is always an object, empty on a day off.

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
| `after(S, gs, last)` | More for the picture as a whole: `{ key: points }`, kept in `photo.more`. `last`: taken by the closing bell. The key `friends` there belongs to the scarf trio. |
| `labels` | `{ key: 'Words on the results page' }`, one for every key above. `hearts`, `crown` and `group` have words already and can be renamed. A row with nothing in it stays away. |
| `results(S)` | Extra rows: `[['Full pictures', '3 of 4']]`. |
| `missed(S)` | What the day could still have paid: `[[points, 'words']]`. Used for "So would the points you missed." |
| `tips` | `{ photo: { usual, text, tip } }` over the steps in `review.js` (`wait`, `pool`, `wet`, `photo`). `null` when that wait is part of the plan. |
| `next(S, { gap, star, fmt })` | The first, bold line of advice, asked for when the dearest thing in `missed` is yours. Say what to do and what it would have added; "About 2 more guests ..." is what stands there otherwise. |
| `praise` | What to say when no step kept guests long: words, or `praise(S)`. `null` says nothing, for a day where the pace was not the point. |
| `hook` | One line for the garden card. |
| `words` | One line for the plan page, as one of you would say it to the other. |
| `rows(book)` | The guest list on the plan page drawn your own way, a timetable for example: `[['0:40', [guest, guest, ...]]]`, guests as they stand in `book`. About eight rows of seven fit. |
| `kinds` | `{ bunny: 'words', ... }`: what this garden wants you to know about each animal, on the plan page, instead of their usual quirk. |
| `drying` | `'sun'` or `'steam'`: the icon for drying where there are neither towels nor dryers. |
| `choice` | Something the pair decides on the plan page with left and right: `{ key, question: 'Who cooks today?', options: [[0, '{0} cooks, {1} carries'], [1, '{1} cooks, {0} carries']] }`. `{0}` and `{1}` become names. It is remembered for next time and stands in `S.choice` all day, for you, the helper and the hints. The first option holds in lessons, the demo and tests. |
| `visit` | How a visit goes on the plan page: `[[icon, 'words']]`, five at most. |
| `trick` | `{ icon, name, text }`. Joins `TRICKS` under the plan's name. Put that name first in the garden's `tricks` and in `fresh`. Each plan has an icon of its own name in `icons.js`. |
| `album(photo)` | The icon for the badge on a picture this garden is proud of, on the results page. |
| `dial(S)` | Times of day the plan is about: `[[from, to], ...]` as parts of the day, 0 to 1. They stand on the clock as thicker golden pieces. |
| `cheer(e, S)` | `[words, smaller words]` when a picture is taken. |

### A day

| | |
|---|---|
| `rules` | Times of your own over those in `sim/numbers.js`, in seconds: `{ cool: 60, weave: 6 }`. Also `press`, `brew`, `dryer`, `dampDry`, and `belt` (its speed). Always read them through `timeOf('cool')` from `sim/rules.js`. |
| `begin(S)` | A new day. Keep your state in `S.<plan name>`. |
| `tick(S)` | Sixty times a second, after everybody has moved. |
| `on(S, e)` | Every event, the moment it happens. See the list below. |
| `arrive(S)` | Brings guests yourself instead of the usual gate (`spawn` in `sim/guests.js`). Not asked while `S.arriveIn` is 1e9: that keeps the gate shut in lessons and behind the menus. |
| `guests(book)` | The guest list the way this garden wants it, for example without scents. Must give the same list when asked twice. Where a scarf trio comes, `friendly()` (`sim/friends.js`) goes over it afterwards: three different animals, one scent, one crown at most. |
| `pace` | `{ room, most }`: guests at the start and at most. 4 and 6 if you say nothing. |
| `stays(S, g)` | A ready guest who stays in the pool on a tap. A held press brings everybody. With a full parade behind them "Swap" is offered only when `early` asks something there, since a tap would do nothing. |
| `waits(S, p, i)` | The guests behind you wait at the edge of this pool on a tap, which then only brings out whoever is ready. A held press lets them in. If a tap would do nothing at all, `early` has to ask (`t.held` is set), or nothing is offered. |
| `fireflies: true` | Fireflies are drawn over the pool in `S.fly`, which you set yourself (-1: the tub). The trick `fireflies` is the old 30-second clock and would set it too, so take that name out of the garden's `tricks`. |

A guest with `g.aboard` can't be invited (the tram): no press, no hint, no helper, no order card and no rain check at closing. A plan that offers the press itself (`act: 'invite'` in `actions`, a job of its own in `jobs`) gets it in `act`, and hands them over with `follow`. Somebody who hops down from something starts with `state: 'out'` and `fy`, the height. It may be set in `on('invite')`: one press of Y asks everybody near, and each is looked at again.

### A press

| | |
|---|---|
| `early(S, p, t)` | `null`, or a short question. The press then takes one second of holding: the question stands over the button, a ring fills, letting go changes your mind. The same with "one press per job". Works for anything A or X does: look at `t.act` (`shutter`, `pool`, `invite`, `pour`, ...), `t.i`. |
| `offer(S, p, t)` | The last word on a target: give it back changed (a new `label`), or `null` to hide it. |
| `actions(S, p, c, near, button)` | Offer something new: `c(near(spot), { kind, i, x, z, act: 'hang', label: 'Hang it up' }, lean)`. The nearest wins; a negative lean wins ties. `hold: true` shows "Hold". `low: true` on a `pet` puts its ring in front of the feet instead of over the head, for guests right at the back. `words: true`: its words are always there, even with the button hints off, and on X they stand above a question of `early`. `quiet: true`: it works, but nothing is written beside the player. |
| `act(S, p, t)` | Do it. Give back true when it was yours. |
| `work(S, p, w)` | A job of your own that takes time: start it in `act` with `startWork(p, { kind: 'hang', ... })`, add to `p.workP` (0 to 1) here. Words in `busy: { hang: 'Hanging' }`, feel in `strokes: { hang: { gap, rumble, bits } }`. |
| `seated` | `true`: a helper may pour before anybody is in the bath, because something else hangs on the pour. |
| `dries(S, g)` | How fast a damp guest on a mat dries by themselves here, as a part of the usual sun: 0 is not at all. Without it only animals who dry themselves do. |
| `call(S, p)` | Y was pressed and it did not become a high paw. That happens with a partner near too: the first of two paws is a call. |
| `shut(S)` | True while the camera is covered: nobody can press it, and nothing offers it. Helpers' and other plans' wish to press it becomes a paw raised beside it (`j.btn === 'y'`, still `acts: ['shutter']`), so say in `paw` and `on` what that does. |
| `sorry(S, p)` | A few words where the button does nothing and there is a reason: "Weave it at a bench first". Asked only when nothing is offered, before the usual reasons. |
| `paw(S, p)` | A few words when a high paw means something of yours here (`'Open the fair'`), or `null`. It then works with an empty meter: the first paw stays up and waits, the words stand by the button, any helper comes to it, and it is enough for one of the two to stand in the right place. Catch it in `on`: `e.type === 'hipaw' && e.plan`. |
| `doubt(S, p)` | True when that high paw would come early and cannot be undone: a helper still comes to the raised paw, but only answers once it has been up for four seconds. Lower it in `tick` when `p` walks away. |

To reach for a guest in the middle of a pool from its edge, give `c` a shorter distance than the true one: how far the player is from the edge, not from the guest. Anything beyond `RULES.reach` is not offered.

`act` gets `t.forced` after a held question; `pool` passes it on, and `enter`, `out` and `shutter` carry it.

### The scarf trio

`friends: {}` in a level lets three guests in matching scarves come together there, with whatever differs from `SETTINGS` in `sim/friends.js`: `at` (their places on the guest list), `from`, `until`, `slack`, `skip`. Add `scarves` to its `tricks` as well: that explains them and offers the lesson. `early` of the plan is asked first, then the trio, so there are never two questions. A dry guest with no place under the arch can sit down again ("Rest here") in every garden, and nobody who rests on a dryer goes poof. After any change here run `node tools/plans.mjs <garden> 33`: the pay for a trio must not make a borrowed plan too good.

### The helper, the hints and the demo

They all use one list of jobs (`jobsOf` in `src/bot.js`), so one rule teaches all three.

| | |
|---|---|
| `job(S, p, i, v, j)` | The worth of a job, changed or not, or `null` to leave it for now. `j.acts[0]` is what it does, `j.fx, j.fz` where. |
| `jobs(S, p, i, add, J, at)` | Jobs of your own: `add(70, { ...at(spot), acts: ['hang'] })`. |
| `stroll(S, p, i)` | Where a helper with nothing to do wanders: a list of `{ x, z }`, or `null` to stay put. The pools, the camera and the first table if you say nothing. Give a helper who belongs in one half of the garden places in that half. |
| `credit` | `{ hang: 4 }`: events with a `p` that count as useful work for the helper that keeps in step, in seconds. An ordinary press counts 4, a crown 5, an invitation 1. |
| `until(S)` | The most seconds the camera should be held for the last of a scarf trio, when waiting costs something here (the Rooftop's light). `Infinity` or leaving it out: the usual. |
| `trio` | How many should pose before the usual rule wants the camera. 3 if you say nothing. |
| `why(S, p, j)` | The hint when the best job was left for now: "One place left. Who can be the fourth?" |
| `say(S, i, j)` | Words for a job, if the usual ones don't fit. Needed for your own `jobs`. |

`j.as` says whom the list is for: `'helper'`, `'hint'`, or `null` for the demo and the players in `tools/`. A job may use Y: `{ ...at(spot), btn: 'y', acts: ['paw'] }` raises a paw there and waits. Hints and other players do that; a helper only answers a paw, so every job with `btn: 'y'` is left out of its list.

`j.mine = true` in `job` says that nobody else would do this one. An easy-going helper leaves some jobs for people to notice first and takes its time over every press; with this set it does neither.

**Early presses.** The helper and the hints leave out every job where `early` would ask something at that moment, so a plan with a forgotten case in `job` is still safe. If such a press is right (a swap the plan wants), set `j.sure = true` in `job`. The guess is made from `t.act`, `t.kind`, `t.i`, `t.x` and `t.z`, so `early` should need nothing else. The players in `tools/` hold through any question: tell them otherwise in `job`.

The helper must never spoil the plan and never stand stuck: when you return `null`, something else must be left to do, and near closing everything must be let go. A helper sent nowhere for 8 seconds counts as stuck, so give it work or a `stroll`. `tools/helper.mjs <garden>` checks both, and that it never presses where the garden asks.

### On screen

| | |
|---|---|
| `bubble(S, g)` | What stands over a guest instead of the usual want: `{ icon, text, p, cls, color, x, y }`. `p` fills the ring. `cls: 'left'` points to the right, for a bubble that stands to the left of somebody. `null`: the usual one. `false`: nothing at all. |
| `wears(S, g)` | What a guest has on their head for free: `'wear:leaf'`, `'wear:cap'`, `'wear:stamp'`, `'wear:flower'` (a glowing lily), or `null`. It follows the head everywhere, in photos too. A woven crown goes in its place. More shapes go into `BUILD` in `props-items.js`. |
| `want(S, g)` | `[icon, 'words']` for a guest's card at the top (`['rings', '3 of 5 rings']`), or `null` for the usual want. The icon needs a colour in `TINT` (`ui.js`). |
| `stand(S, g, ch)` | How much higher or lower than the ground a guest sits, for places of your own (a hollow in the sand, a swim ring on the water). |
| `look(S, g)` | Where a guest looks: `{ x, y, z }` or `null`. |

The words beside a player go to the right, or to the left when the partner stands there. Set `p.side` to 1 (right) or -1 (left) in `tick` where one side must stay clear, 0 for the usual.

### Events for `on`

`arrive g`, `invite p g`, `enter p g i nth forced`, `splash g`, `ready g`, `out p g i forced`, `clear i` (the water ran clear), `pour i scent p item`, `crown p g flower item`, `belt p i`, `offBelt p by i` (`by`: who put or threw it), `settle`, `floof g`, `place p`, `shutter p forced`, `score g pts parts`, `photo n total full bonus more`, `hipaw p full gold plan`, `ask p act`, `towelDry`, `boilOver i`, `bell`. You can send your own with `ev(S, 'type', at, {...})` from `sim/events.js` and catch them in the stage.

## Places of your own, and ground that is not flat

A guest may sit somewhere that is neither a pool nor a mat: give them `state: 'toPlot'` with a goal, then `'plot'`, and let `tick` decide what happens there (`tide/plan.js`). `g.free` says that somebody may be led away again.

In `level.js`, `slope: { z0, k }` lets the ground fall towards the viewer and `floors` makes storeys and stairs. `floorAt(x, z)` is the height of the floor anywhere; the rules stay flat, so **only `walls` keep people from walking up over an edge**. `tools/plans/steam.mjs` walks every way up and looks for steps. `view: { back, z }` moves the game camera where the order cards would cover something.

`boards.js` draws many small signs (buds, drops) in one draw call: `createBoards(scene, paint, { room, order })`, then `add(...)` for each and `done()` every frame.

## stage.js

`update` gets `o.heights`, a map from guest id to how high the top of their head is, for signs of your own. `createStage` gives `{ update(dt, S, o), handle(e, S), picture(index, src), dispose() }`, all optional but `update` and `dispose`. `picture` brings the finished photo as an image address, some frames after the `photo` event with the same `index`; it can also come after closing. `handle` gets every event before the usual sound and sparkle; give back `true` to keep those away. `ctx` has `audio`, `fx`, `ui`, `hap(player, strong, weak, ms)`, `pan(x)`, `human(player)`. `ctx.ui.portraits` are the faces on the order cards, as image addresses by animal and coat (`'duck1'`), once they are painted. `ctx.ui.pin(id, x, y, z, html)` stands a small sign in the world for as long as you call it. `groundY(x, z)` is in `env.js`.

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

`photo: { ...arch(x, z), bare: true }` in the garden's block leaves flowers, bunting and paper lanterns off the arch, for a garden that dresses it itself.

`photo: { ...arch(x, z), close: true }` steps up to whoever is posing, for a garden where most pictures are of one guest.

`posts: [{ what, x, z, r }]` are things to look at with room of their own: nobody walks through them, and they have a shade on the ground. Draw them in your stage (`plans/rings/stage-friends.js`). A pool's fire stands at `hearth: { x, z }` if the pool has one.

`belts` alone puts belts in a garden, no trick needed; nothing can be put on in the last metre, where things come out.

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

## Snowdrop Ridge, start to finish

- **Rule:** a guest whose bath is done (`ready`) stays in and earns a ring of steam every 5 seconds, five at most: 10, 30, 60, 100, 150 points. A pool cools in 60 seconds; a cold one keeps the rings and brings no new ones, and one log warms it right up. Petting somebody in the water gives them the next ring at once, once per guest. Nobody loses a heart by waiting.
- **Presses:** a tap brings out only those with five rings (`stays`). If nobody has them, `early` asks: "Come out, 3 of 5 rings?" For a second after somebody has come out the pool only smiles at another press (`offer`, `act: 'linger'`), so that a double tap never costs a ring. X at a pool is always petting, also when there is no ring left to gain, so holding X once too often never becomes the question about coming out. In the last 22 seconds a tap brings out everybody.
- **Everybody who helps:** `job` leaves a pool alone unless a tap would do something there; `jobs` adds the petting. Logs come from the usual list. `say` and `why` have the words.
- **World:** five places in a bow round the head: a fluffy ring for each one that is up, the next one drawn as far as it has come, dots for the rest. With all five they turn into a snow crystal. You can count them by shape, and the card says "3 of 5 rings". Each ring hums a step higher. The fires shrink as the pools cool, crackle, and light the snow at dusk. They stand left of the back pools, because the words beside a player go to the right, and nobody can walk through them. Whoever is dry gets a knitted cap. Snow friends and snowball lanterns stand where the herbs and flowers would be.
- **Lesson:** Mochi has two rings and stays in. Pet for the third, let the others come, tap. Whoever brings Mochi out early gets another go.
- **Measured** (33 days each, two sets of guests): the plan at slow 2,800 to 2,810, normal 3,660 to 3,710, quick 4,100 to 4,110; the better ordinary habit 1,620 to 1,640, 2,010 to 2,030 and 2,230 to 2,240. The nearest borrowed plan is `trail`, 54 to 57%. One person with the helper 2,880 to 2,950.
- **All five are the right answer at every speed:** leaving after three rings gives a normal pair 2,700 to 2,850 and a quick one 3,100 to 3,200, after four 3,050 to 3,250 and 3,500. Never petting costs a tenth, never bringing a log everything.

## Tramline Square, start to finish

- **Rule:** a tram every 40 seconds by the clock, five passengers, three tickets (`S.tour`). Each photographed guest takes their animal's place on the first card that needs one; a card with three, four or five different animals pays 50, 150 or 1,000. Three cards are fifteen places and a day has eighteen tickets, so everything on the rack can be filled. The tram leaves a moment after the third ticket, or just before the next one is due.
- **Timetable** (`timetable.js`): the regulars have a fixed one. Drop-ins get theirs from the guest list, so the same seed gives the same day: one animal is everywhere, one common, three rare, and a day is only used if asking for whoever is missing fills all three cards.
- **Nobody is turned away:** passengers are out sightseeing. They ask for nothing, nibble pastries, read maps, look at you and wave. What they would like to bathe in shows only when you come over. A call beside the tram makes them wave and spends no ticket.
- **Presses:** a tap invites. Only the last ticket asks, and only if it is for an animal the card has while a missing one still sits there. `p.side` keeps the words off the faces.
- **Everybody who helps:** `inviting` in `plan.js` adds the passengers to the list of jobs for anyone at all, `job` puts whoever is missing first, slow ones before quick ones. The helper lets you choose first: it leaves the first ticket alone for 4 seconds, the second for 9 and the last for 14.
- **World:** the rack shows a grey shape for an empty place, a pencil sketch once somebody is invited, and their own face from the real photograph (or their portrait, if somebody stood in front of them). A frame stands round every place that is missing on the card in hand, and pulses while that animal is on the tram. The sign over the track shows the next tram and who is on it. The rack lies almost flat and nobody can walk right behind it, so it hides no ducks. Bubbles and the ring of the question stand on the far side of the tram (`BESIDE`), clear of the faces. `cards.js` paints, `shapes.js` has the shapes, `stage.js` moves them.
- **The track** runs along the left edge (`rails` in `level.js`) and nothing crosses the square. The old crossing tram (`tram` in `gadgets.js`, `stations.js`, `tricks.js` and `lessons.js`) is no longer used by any garden.
- **Page:** the timetable in `rows`, counted down like the clock in the corner. `missed` and `next` talk about the card that was nearly full.
- **Lesson:** a card with two places left, both animals on the tram. Whoever spends the tickets on others gets three more.
- **Measured** (33 days each, seeds 27100 and 58300): the plan at slow 3,210 to 3,330, normal 3,940 to 4,040, quick 4,070 to 4,220; the better ordinary habit 2,100 to 2,200, 2,680 to 2,720 and 2,920 to 2,990. The nearest borrowed plans are `sunlight` and `fullhouse` at quick speed, 71 to 73%. One person with the helper 3,530 to 3,640. Quick players gain little over normal ones: the tickets are what is scarce.
- **A full card is steep on purpose.** At 50, 250 and 900 over four cards a quick pair without the plan came level with a slow one who had it, and the fourth card could never be filled.

## Sunset Rooftop

- **Rule:** `LIGHT` says when the arch has the sun: 70 to 90, 140 to 160 and 215 to 240 seconds. A picture pressed or flashed in it scores `GOLD` (220) more for everybody in it: a happy guest is worth 300 instead of 80. The number of friends pays nothing. `early` asks before a press in the shade, except in the last eight seconds.
- **Everybody who helps:** `job` leaves the camera alone until the light, takes the picture then, and waits for one more friend only while there is time. The computer helper stops waiting at `HELD` (13) seconds left, because it also gives you a few seconds to press first. Dry guests stay on their dryers while the arch is full: they wait as long as you like.
- **World:** a strip of sun climbs over the edge by the sofa 20 seconds ahead and crosses the roof. `strip(S)` is both the rule and the picture, so what you see is what counts. The sun over the arch lights a ray at a time while it comes, opens its eyes when it is there, and loses a ray at a time until it goes. The rest of the roof gets a little darker meanwhile: that works at every picture setting, where more light only bleached the tiles. `dial` marks the three times on the clock.
- **Measured** (33 days each, three sets of guests, seeds 4000, 2222 and 77000): the plan at slow 3,870 to 3,910, normal 4,410 to 4,500, quick 4,610 to 4,760; the better ordinary habit 2,480 to 2,560, 2,530 to 2,810 and 2,900 to 3,070. The nearest borrowed plan is `garland`, 71 to 76%. A half-hearted try 75 to 84%. One person with the helper 4,020 to 4,140.
- **The gap between shade and light is wide on purpose.** With 100 in the shade (`base` 40, `GOLD` 200) the plan was 43 to 50% ahead on seed 2222; now it is 51 to 60%. Pictures of three in the long gaps, for the sake of an empty arch, still pay a little less than waiting.

## Maple Hollow, start to finish

- **Rule:** no pictures before the fair opens, no hanging after. Twelve garlands in four rows of three; full rows pay every guest 20, 80, 180 or 210 in total. `shut` covers the camera, `paw` and `on` make a high paw at the arch the opening, `tick` opens at 2:20 if nobody has. Loose flowers go up in petals at the opening, so nobody is left holding one; a finished garland in the paws of somebody at the arch is hung first, and the button already counts it (`wouldOpen`). The clock of the fair stands still in lessons and behind menus (`opensIn`).
- **Who weaves:** `choice`. The helper looks at what the other one is really doing and takes the other half (`weaver` in `plan.js`), and never raises the first paw. With fewer than three rows it waits four seconds before it answers one (`doubt`), and walking away from the arch lowers the paw. Beside somebody who does nothing at all it stops weaving after two rows or so and sees to the guests.
- **World:** the arch is the score. Four bands of flowers side by side round the rim, as the camera sees them, each in thirds; a garland unrolls from the leg it was hung on, in the flowers it was woven from. Every garland rings the row so far with one note more, every full row is a chord, drops its own paper lantern open, lights it and says what it pays. The leaves sit behind the flowers, so that the colours somebody picked can be seen from the sofa. A raised paw has a sign over it that says what opening now would pay, and what three rows would. A ribbon across the arch, a cloth over the camera and sheets on the stalls say "not yet" without a word. `shapes.js` has the shapes, `stage.js` places and moves them.
- **Places:** either leg takes a garland; the nearest hook of the row in hand is filled first. `tools/plans/garland.mjs` walks to both legs with three guests posing.
- **Page:** `results` says with how many rows you opened and when, `missed` and `next` talk about rows as long as there were fewer than three.
- **Lesson:** two garlands are up. Weave one, hang it, high paw, picture. Alone, the helper walks to the arch and puts a paw up.
- **Measured** (33 days each, seeds 4000 and 9100, and two more): the plan at slow 3,720 to 3,780, normal 4,770 to 4,960, quick 5,760 to 5,920; the better ordinary habit 2,020 to 2,090, 2,440 to 2,720 and 3,510 to 3,750. The nearest borrowed plan is `fullhouse`, 73 to 83%: it holds the camera back as well, and two of its players raise a paw there. One person with the helper 3,740 to 3,940.
- **Cheaper tricks** that were tried and don't pay: opening at once, after one row or after two (38 to 83% of the plan), both weaving first (92 to 98%), never opening (60 to 80%).
- **A shadow shader mid-day** came from hiding the last object that casts a shadow: keep one that stays all day at the end of the stage's group (`twigs` in `stage.js`).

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
