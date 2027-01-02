# The Fluff Stop

A two-player co-op hot-spring spa. Twelve levels, one HTML file, no internet needed.

## Play
Open `dist/fluff-stop.html` in Chrome or Edge. Pair or plug in both controllers, then press A on each.

| | Xbox | Keyboard left | Keyboard right |
|---|---|---|---|
| Move | Left stick or d-pad | WASD | Arrows |
| Invite, pick up, put down, work | A | F | J |
| Towel dry, toss an item | X | G | K |
| Dash, hop the stream | B | H | L |
| Call or release guests, high paw | Y | R | I |
| What next? (hint) | LB | T | O |
| Pause | Menu | Esc | Enter |

In menus, arrows move, Enter or Space selects, Esc goes back, and the mouse works. Press X on the title screen to watch "How to play" (90 seconds).

## The title screen plays by itself
Nobody touches anything for 35 seconds (90 if somebody has already joined), and the title screen shows a day in one of the nine gardens, like an old arcade machine. It comes in three scenes, about 80 seconds in all, with the real rules and the real score. Any button, key, click or tap goes back to the title, and that press does nothing else. Left alone, the next garden follows about 28 seconds after the last one ended, and all nine come round before any comes again. Nothing about it is saved.

`src/app/attract.js` runs it. `src/attract-days.js` holds three days per garden that are known to end with three or four stars, their scenes and their captions. A change to the rules, the bots or the gardens can spoil them: `tools/test.mjs` then fails, and `tools/attract-days.mjs` shows what each day does now. `?attract=5` makes it start after five seconds, `?attract=0` switches it off, and pages with `?manual` have to ask for it.

## The gardens
Stars open gardens. Your best day in each garden counts, with the regulars or with drop-ins. "Open all gardens" on the garden screen (X) opens them early.

| Garden | Opens at | The plan that pays | What else is different | Hints |
|---|---|---|---|---|
| Willow Springs | start | four friends under the arch: a full picture pays far more | | offered after 5 seconds without progress, and on the button |
| Moonlight Lagoon | 2 stars | bathe where the fireflies are: right pool, tub, left pool, a lantern more each time. Every bath pays 20 for each lantern that glows, and six at a time float off on the water | two streams; everybody gets a water lily, so no crowns | on the button |
| Starfish Bay | 4 stars | the tide does the washing, five times a day: dig a hollow on the right row and seat a guest before the wave. Toes, tummy or chin deep, whichever they like best, pays 150 more | a starfish shows how far the next wave comes, a small pale one the wave after; no herbs, no towels, the sun dries; one warm pool as a second way | on the button |
| Tramline Square | 6 stars | three tickets for every tram: ask whoever is still missing, because a postcard with all five animals pays 1,000 | a tram with five sightseers every 40 seconds, by a timetable you can read; everybody gets a postage stamp, so no crowns | on the button |
| Sunset Rooftop | 8 stars | golden light: three times a day the low sun crosses the roof to the arch, and everybody in a picture taken then is worth 300 instead of 80 | warm-air dryers instead of towels | on the button |
| Snowdrop Ridge | 10 stars | steam rings: who stays in after the bath earns up to five, and the fifth is the best | frozen river; pools cool down and need logs; no herbs or flowers | on the button |
| Neon Lane | 12 stars | one cooks, one looks after the guests: a bath or crown glows if your partner sent it over by belt, and pays 120 more | the kitchen on one side of the canal, the baths on the other; two belts between them; warm-air dryers; petting somebody makes their bath or drying shorter | on the button |
| Maple Hollow | 14 stars | dress the arch, then open the fair with a high paw: every full row of garlands pays for every guest, and there are no pictures before | leaf piles give zoomies; a golden butterfly | on the button |
| Hotel Waterlily | 17 stars | steam from a bath dries whoever is on the sofa right above it. Every bud of steam on a damp coat pays 25, and using all of them 90 more | two floors and a roof garden; a longer bath gives more buds, a thicker coat needs more; the steam starts when you pour; two armchairs by the fire dry anybody, for no extra | on the button |

The plan page before a day says what pays, when to press the camera (`when` in the plan: this is where the gardens differ most) and what the two of you, gifts and aprons, come to in this garden (`src/sim/staff.js`, checked by `tools/staff.mjs`).

Three stars is 60 to 80% of what an ordinary pair of simulated players makes with the garden's plan, four stars is about all of it, and the golden lantern is beyond a quick pair's average.

Each garden gets one plan of its own for three and four stars. A plan is a folder in `src/plans/`; `src/plans/README.md` says how one is made. `node tools/plans.mjs <garden>` plays the garden with its plan, with ordinary habits and with every other garden's plan, and says whether the plan is worth having.

Waiting is calm everywhere: nobody loses a heart on a cushion, in the right bath, on a dryer or under the arch, however long it takes. Only somebody who is left standing about, sits dripping on a mat while nobody dries them, or sits in a bath that is cold or not theirs loses one, every 42 seconds (`heartEvery`). Nobody dozes off. Some presses are early rather than wrong (a picture with a place still empty): those ask first, and take a second of holding.

Every rule lives in `src/tricks.js` (name, icon, how it works, how to put it right) and is listed per garden in `src/level.js`. The first time a garden has a rule nobody has tried, the game offers a short hands-on lesson (`src/lessons.js`) in that garden. It is always under "How to play" too. The first two days something goes wrong in, a note says how to fix it.

"What next? hints" in the pause menu overrides the hint column. Walk straight into a stream and you fall in: two seconds out, and any towel you hold gets damp.

Nobody walks through anybody (`src/sim/bumps.js`): a walk is a soft nudge, a dash is a boing that knocks the other player back. Nobody drops anything. Guests hop aside.

The last minute (`lastMinute` in `src/app/loop.js`): a chime, a bigger red clock, a glowing edge, and music a step higher and quicker. The last ten seconds count down.

Layouts and star targets are in `src/level.js`, seasons in `src/theme.js`, city scenery in `src/city-*.js`, the machines in `src/gadgets.js`. Add `?all` to the address to open every garden.

## The scarf trio
Three friends in matching scarves want to be in one picture, and when all three are, the best of them counts twice. Every other rule of a visit stays: any pool, either player, any order. They are three different animals, so the slow one should start first.

- **Where:** Lagoon, Maple, Rooftop, Snow and Neon, twice a day at most, never two trios at once. Not in Willow Springs, which already teaches waiting for four, and not in the Square, which has its trams.
- **When:** guests 5 to 7 and 10 to 12 on the list (one later on the Rooftop), between 0:45 and 2:30 into the day (2:50 in Maple and on the Rooftop). After that the same guests come one by one.
- **Under the arch:** once one of them poses, places are kept for the others, and only for 45 seconds. The camera asks "Gus is nearly here. Take it now?" when the missing one can be there within 15 seconds; before that it says nothing.
- **Parted:** full ordinary pay, no heart lost, nobody sad. They keep their scarf, so the second trio of the day wears another pattern: dots instead of stripes, also across the places kept for them (`patternOf` in `src/scarf.js`).

The rules are in `src/sim/friends.js`, a level switches them on with `friends` (`src/level.js`), and the lesson is `src/plans/scarves-lesson.js`. It is offered once, in the first of the five gardens somebody opens. With bots, keeping the trio in mind is worth 5 to 19% over ignoring it, about 9.5% on average, and least to quick pairs. `node tools/friends.mjs <garden>` measures that, `node tools/plans.mjs <garden>` whether the garden's own plan still wins (it does, 44% or more ahead of ordinary play; closest is the Rooftop, where dressing the arch first reaches 83% of it against a mark of 85%, so measure that garden with 33 days and more than one seed), and `tools/plans/friends.mjs` tests the rules.

## Days off
Three levels are not spa days at all. They sit among the gardens, marked "Day off", and each is its own small game.

| Level | Opens at | The idea | What there is to get good at |
|---|---|---|---|
| Snow Day | 3 stars | Roll snowballs from the snow you walk on and stack them into snow friends | The lawn is the resource: which strip to clear, when to press on to a bigger ball, keeping the roads green |
| The Great Nap Pile | 6 stars | Tuck sleepy guests in on one giant quilt. No gap beside a guest, and it pays | Who goes beside whom (more hearts pay more), and which gap to close with whom |
| Ribbon Night | 9 stars | Each hold an end of a ribbon, wrap it round posts and tie it | A plan for the whole sky: a star opens where two colors cross |

A day off is a level with `game` set in `src/level.js`. Its rules are in `src/games/<name>/rules.js` (no browser needed) and its look in `src/games/<name>/stage.js`; `src/games/common.js` holds what they share. Points are scaled (`UNIT` in each game) so that three stars is about 3,000 everywhere, as in the gardens. The clock, score, stars, hints, helper, try-out lesson and results page are the same as everywhere else. `tools/games/<name>.mjs` tests each one.

## Smoothness
Pause menu, "Smoothness report": every pause longer than a tenth of a second, with how much of it was the game's own code and what had just happened. `src/smooth.js` keeps it, and counts the frames that missed their turn, four seconds at a time. A steady trickle makes it give something up: within the day for a bad case, at the next menu for a mild one. After five smooth minutes it gives a step back, in a menu. It also leaves out a few pictures at the start to learn how often the screen asks for one, so a screen or browser that only gives 30 a second is not mistaken for a slow machine. What it settled on is remembered for three days, for each screen size. `warm()` in `src/main.js` draws one of everything before play; `tools/late-shaders.mjs` checks that nothing is left to prepare mid-day.

## Picture quality
Four settings: Light, Medium, Full and Showpiece (`quality` 0 to 3 in the code, `?quality=3` to force one). On Auto, a computer with a graphics chip of its own starts on Showpiece, and `trial()` in `src/smooth.js` times real frames before the gate opens to choose how sharp the picture can be. If the machine can't manage it, the game drops the extras at once and loads Full next time.

Showpiece draws through `src/render-rich.js`: contact shadows, light beams, dappled light, reflections of the garden in water, ice and wet streets, and a soft background on the choosing screen. It also has longer strand-lit fur, richer eyes, denser grass and more pixels (up to 4K). When a day runs slow it gives up the beams first, then sharpness, then reflections and contact shadows; `tools/shed.mjs` checks that order.

Hats and headwear are in `src/flair.js` and show at every setting; Bee, PJ and Kiko go without. `node tools/shot.mjs tools/cast.js out.png --q='q=3&who=bee,cat:0,dog:1'` takes portraits; `turn=0,90,180`, `pose=work`, `speed=4` and `view=game` show them from other sides, at work, walking and from the height of the game camera.

## The staff
Everyone is good at something and not so good at something else, on top of whichever apron they wear. The numbers are `TRAITS` and `GIFT` in `src/sim/rules.js`; `src/sim/gifts.js` turns them into speeds. `node tools/cats.mjs` measures what each gift is worth.

| | Gift | Soft spot |
|---|---|---|
| **Bee** | hands-on jobs 60% faster, kettles and dryers 50% | walks slower |
| **PJ** | pets and wakes twice as fast, a pet cheers everyone nearby, 15 extra per guest he pets | hands-on jobs take longer |
| **Kiko** | a hip bump (either of you dashes into the other) gives both 7 seconds of zoomies, then his hips rest for 14; leaping the middle gives him his own; the first bunny, duck or red panda he leads rides on his back, and a spare towel fits there | slow paws at hands-on jobs without zoomies |
| **Marmalade** (orange tabby) | guests they seat dry by themselves, hung towels dry three times as fast; without towels their guests dry 60% faster | dashes half as often |
| **Patches** (calico) | weaves 70% faster, crowns win back a heart and score 20; dries 40% faster where nobody wants a crown | slower fizz |
| **Juniper** (Siamese) | guests nearby soak and dry a quarter faster and stay calm | slower drying |
| **Sunny** (golden pup) | long tosses, and a catch gives both players zoomies | hands-on jobs take longer |
| **Crumpet** (corgi) | leads one more guest, and they trot 50% faster | walks slower |
| **Ranger** (German shepherd) | photos score 10 extra per guest | petting and waking take twice as long |
| **Koda** (husky) | dashes come back twice as fast | slower crowns |
| **Cocoa** (chocolate lab) | swims across streams, and guests led to a pool hop in quickly and soak 15% faster | slower drying |

## Working
### Reasons to toss, dash, pet and high paw

- **High paw:** every guest photographed fills a third of the paw beside the score. When it is full, Y raises a paw for 8 seconds and the partner meets it: ten seconds of faster work and feet for both, sleepers wake and every guest wins a heart. An early one is only for fun. If every guest who filled the paw left with all three hearts it is **golden** and lasts 15 seconds (`RULES.golden`); a heart petted back before the photo counts. An ordinary paw is never remarked on, and star goals do not depend on it. Gardens only, not days off.
- **Toss:** X aims at where the item belongs (line, stove, pool, mortar, workbench) or at the partner, and the prompt names it.
- **Dash:** golden butterflies (Maple Hollow) can only be caught at a dash, and fill a third of the paw. B also gets you into a group photo in time.
- **Hip bump:** with Kiko a dash into each other knocks nobody back. When his hips are ready they sparkle, and he wiggles if you stand close.
- **Kiko's back:** a small guest hops up, moves at his pace, crosses the stream with him and hops straight into the pool from there. They get down again if he falls in. At the towel line he takes two dry towels if there are two: after the first guest the dry one comes to his paws and the damp one goes on his back. In lessons he takes one, like everybody.
- **Both of you in one picture:** 50 extra, the first time each day.

### One message per place

The cards at the top carry the words; over the mats there are only pictures. Guests near somebody at work fade, a new want waits for the "Done!" to pass, and a player gets one prompt plus at most one more. `ui.float` ranks its words: in one spot the more important one wins and the rest are dropped.

Under the arch people come before items, so guests can be handed over with full paws, and a crown they want goes on in the same press. Where a guest cannot be handed over, `whyNot` in `src/sim/actions.js` says what is missing, and A does not drop the item unless pressed again. `whoEnters` picks who gets into a pool when the guests behind you want different baths.

Kettles are carried: lift, pour, and bring the empty kettle back to a stove, or nothing brews there. When jobs are left too long (`neglect` in `src/sim/tick.js`) the music begins to wobble and limp, and recovers when the garden does. Guests still in the garden at closing get a rain check on the results screen.

Grinding, weaving, drying, brushing, mopping, waking and petting are held, not tapped: the button is down while you work, your feet stay put, and letting go leaves the job where it was. `src/app/feel.js` gives each stroke a sound (rising as the job fills up), a bounce of the ring, sparks and a pulse of rumble. "Working" in the pause menu switches to one press per job, and "Rumble" turns the shaking off. Job lengths are in `RULES`. A plain job is about as long as the time a guest, kettle or dryer can be left alone, so stopping halfway is often right.

## Practice
`src/practice.js` is a coach, not a script. Each tick it reads the garden and works out the next useful step, so mistakes, early steps, a partner leaving or a helper standing in cannot break it. Seven parts: walk, one full visit, stream hop, toss, high paw (two players only), petting, two guests at once. No clock, nothing is scored or saved.
Tests: `tools/practice.mjs [n] [seed]` (rules only, hundreds of lessons with random presses and partners leaving), `tools/lesson.mjs duo|solo|edge [shots]` (the built game on emulated pads).

## Pace
Guests arrive as fast as you can look after them: four at first and six at most, with room for more as guests go home happy. The numbers are `PACE` in `src/sim/rules.js`; `tools/pace.mjs` shows how crowded a day feels for new, improving and good players.

Everybody on the staff has a body, face and markings of their own: Bee, PJ and Kiko in `src/cat-sculpt.js`, the other cats in `src/cat-friends.js`, the dogs in `src/dog-sculpt.js`, and the list of them all in `src/staff-looks.js`. Fur is in `src/cat-fur.js`, eyes, noses and whiskers in `src/cat-face.js`. The guests are in `src/chars-species.js`.

## Change it
`npm install`, then `npm run build` writes the whole game to `dist/fluff-stop.html`. `npm test` runs every test that needs no browser, and GitHub runs it on each push. Rules and scoring are in `src/sim/`, the layout is in `src/level.js`.

## Where things are
- `src/sim.js` and `src/sim/`: the rules. Plain objects and numbers, no graphics, and the same presses always give the same day. `rules.js` has every number worth tuning.
- `src/app/`: the running game. `context.js` holds everything shared, including `game`, the one object for state that changes. `loop.js` is one frame, `flow.js` moves between screens, `menus.js` handles input outside play, `attract.js` plays by itself while nobody is there, `effects.js` turns events into sound and sparkle.
- `src/level.js` has the gardens, `src/tricks.js` their special rules, `src/bot.js` the helper, `src/ui.js` and `src/ui.css` the words and menus on screen.
- `chars*` and `cat-*` are the characters, `env*` and `city-*` the scenery, `props*` and `gadgets.js` the things you use, `audio.js` all music and sound.
- `tools/`: tests and previews.

`npm run lint` checks the code and its formatting, and `npm run format` fixes the formatting.

## Web version
The build also writes `dist/site`, the same game as an installable web app that works offline. GitHub publishes it from `main` once the tests pass. An update downloads in the background and is used the next time the game opens. `tools/web.mjs` tests this in a browser, and `tools/icons.mjs` redraws the icons.

Best scores live in the browser. **Move scores** on the title screen (`src/saves.js`) saves them to a file or text and merges them elsewhere, always keeping the better score. When a garden's pay changes so much that old scores cannot be reached or compared any more, scores start again but the stars already earned stay (`fluff.kept`), and so does every open garden. The Great Nap Pile got new pay later than the others, so its old stars and its old lantern (8,800) are carried over at every start, from the old scores. The scarf trio only adds a little on top, so best scores and stars stayed as they were. When the goals of all gardens were evened out, stars, lanterns and open gardens already earned stayed, and best scores on days off were converted to the new points (`evenOut`). The Rooftop's golden lantern moved from 5,000 to 5,500; whoever had reached an old lantern keeps it (`fluff.lamps`).

## Check it
`tools/rules.mjs`, `tools/fuzz.mjs <seed> 0 <garden>`, `tools/gardens.mjs` and `tools/playtest.mjs` test the rules. `tools/demo-check.mjs` plays the how-to-play demo, `tools/keys.mjs` tests every menu by keyboard and mouse. `tools/wake.mjs` tests controller trouble on tablets (lost focus, dropped pads, slow frames, touch). `tools/pads.mjs` plays the built game with two emulated controllers (needs Playwright). `tools/attract.mjs [flow|edges|trace|live|late|loops]` checks the title screen that plays by itself: every way to end it, that it leaves no trace, and that it can run for hours. `tools/travel.mjs unlock|lessons|hints` covers opening gardens, moving between them and hints. `tools/stutter.mjs` looks for freezes.

`tools/hooks.mjs` tries every place where a garden plan can join in, `tools/saves.mjs` moves stars about in a browser that won't write. `tools/bumps.mjs [garden]` tests collisions, `tools/tryouts.mjs [garden]` plays the garden lessons with clumsy pupils, `tools/tryout-live.mjs <garden>` does it in the real game, `tools/game.mjs tools/late-shaders.mjs 'manual&quality=1&nodemo&all&garden=neon' 240x135` looks for mid-day shader work.

`tools/helper.mjs [garden|all] [days] [verbose]` plays the computer helper beside people who idle, hesitate, wander, hoard or mash buttons. It must never stand about for 8 seconds.

## Buttons
A does every job: pick up, put down, grind, dry, wake, brush, mop, invite. X is only petting and tossing, and if X is pressed where only a job makes sense, it does the job (`ASIDE` and `missed` in `src/sim/actions.js`).

## Helper
`HELPER` in `src/bot.js`: easy (default), instep, steady, keen. `think` is hesitation after each action, `grace` how long mishaps and finished jobs are left for the player, `walk` the walking speed. Set in the pause menu. `LEVEL=keen node tools/helper.mjs` tests one.

**In step** starts as easy-going and picks up its pace with the person, up to `KEEPUP.think[1]` and `KEEPUP.walk[1]`. `src/keepup.js` credits useful things that person finishes, never the score, and leaves the pace in `S.pace` (0 to 1). It is never slower than easy-going, `grace` never shrinks, and on a day off it plays exactly as easy-going. `tools/keepup.mjs` tests it.

## Gifts
Strengths are in `GIFT` (`src/sim/rules.js`). `gave()` announces and counts each use; `showGift` and `auras` in `src/app/effects.js` draw it.
