# The Fluff Stop: Willow Springs

A two-player co-op game (local, two Xbox controllers, runs offline in Chrome as one HTML file, three.js).
A cat and a dog run an open-air hot-spring spa for other animals, on a mountain terrace above a sea of clouds.
One day = one 4-minute level: soft morning -> bright noon -> golden hour -> dusk, when the lanterns are lit. The sun IS the timer.

## Audience and tone (hard rules)
- It has to be *visually arresting*. This is the top criterion. It must look like a finished,
  art-directed indie game, not a three.js demo. Think: a hand-made storybook diorama; plush toy animals; Captain Toad / Tunic / Ghibli bathhouse warmth.
- NOTHING that could be read as animal cruelty, even as a joke. Nobody carries, throws, grabs, chases, pushes, restrains or upsets an animal.
  Animals are *guests*: invited, walk by themselves, hop in by themselves, always content or delighted. No distress faces, no fear, no anger.
  Idle guests look sleepy/patient, not sad.
- Low stress: no fail states, no alarms, no red flashing.

## Loop
Guests arrive at the left gate and sit on cushions. Player invites them (they follow in a little parade) -> hot-spring pool with the scent they want
(herb sprig -> mortar -> "bath fizz" ball -> drop into pool, water changes colour) -> soak -> sunny mat, player dries them with a warm towel (they go FLOOF)
-> some want a flower crown (flower -> weaving bench -> crown) -> photo spot, group picture, they stroll home happy.
Damp towels go back on the clothesline to dry in the sun. ITEMS (never animals) can be tossed between players.

## The scarf trio
Three friends in matching scarves want one picture; then the best of them counts twice. One rule for every garden that has them, seen on the guests themselves (the scarf, never its color, is the sign). Parting them costs nothing but the extra, and nobody is sad.
None in Willow Springs: the first garden teaches one thing, and that is already "wait until all four are there". None in Tramline Square: trams, tickets and postcards are enough to think about, and a trio would need a rule of its own there.

## Palette
Warm cedar wood #b9764a / #8a5232, cream stone #efe2c8, moss #7fae5a / #a9cf6b, teal spring water #4fc9c4 -> #1f8f9c, blossom pink #ffb7cf,
coral #ff7a6b, lantern glow #ffbe5c, sky peach #ffd9b8 / aqua #a9e3e6, dusk indigo #3b3a78 / rose #e58aa0. Shadows are tinted (blue-violet), never grey/black.
Scents, flowers and aprons: see src/level.js (each has colour AND distinct shape).

## Conventions
three r-latest ES modules, `import * as THREE from 'three'`. Units metres, ground y=0, +z toward camera, characters face +Z at rotation 0. All assets
are procedural (no downloads, no external images); canvas textures are fine. Final game is one offline HTML file.
Colour pipeline: src/render.js (HDR + bloom threshold ~.92 + tilt-shift + Neutral tonemap). Emissive > 1 blooms.
Performance budget for the whole frame: ~250 draw calls, ~1.5M triangles, integrated-GPU laptop at 60fps. Merge and instance aggressively. No per-frame allocations.
Gameplay camera: `placeGameCamera` in render.js (looking down ~48 degrees from +z). Everything must read from there AND hold up in close-ups on the title screen/photos.
Preview: write tools/preview-<name>.js using tools/preview-rig.js, run `node tools/shot.mjs tools/preview-x.js shots/x.png [--w --h --q]`, then Read the PNG.
Iterate on what you SEE. Software GL: slow but accurate.

## Files
src/level.js layout+colours | src/render.js renderer | src/sim/ pure game logic, no three | src/chars.js characters | src/env.js world+day cycle
src/props.js stations, items | src/fx.js particles | src/audio.js | src/ui.js HUD/menus | src/app/ the running game

## Sim state (what env/props/fx/ui read each frame)
S = { time, t01 (0..1 day progress),
 players:[{x,z,y,heading,speed,item:null|Item,work:null|kind, ...}],
 guests:[{id,species,variant,name,x,z,y,heading,speed,state,wet,fluff,crown:null|flower,...}],
 pools:[{scent:null|'lavender'|'mint'|'yuzu', mix:0..1 (colour strength, eases in/out), seats:[guestId|null,..]}],
 mortars:[{item:null|scent, p:0..1, done:bool}],   // herb sprig in, press, becomes a fizz ball
 benches:[{item:null|flower, p:0..1, done:bool}],  // flower in, weave, becomes a crown
 pegs:[{state:'dry'|'damp'|'empty', p:0..1}],      // clothesline towels; p = drying progress when damp
 mats:[guestId|null], tables:[Item|null],
 photo:{spots:[guestId|null x3], t:null|seconds left on self-timer},
 tosses:[{id,item,x,y,z,spin}] }
Item = {kind:'herb'|'fizz'|'flower'|'crown'|'towel', type: scent | flower | 'dry'|'damp'}

## Module contracts
### chars.js
 export async function initChars({quality})               // bake shared geometry once (<= ~2.5 s total on a laptop)
 export function createGuest(species, variant=0)          // species: 'bunny'|'duck'|'sheep'|'capybara'|'panda' (panda = red panda); variant 0..2 = coat colours
 export function createStaff(kind, coat, apronColor)      // kind 'cat'|'dog', coat 0..3; upright on two legs, wearing a little apron
 returns { group, height, head:Object3D (crown attach, on top of head), hands:Object3D (carried item, staff only), update(dt, st), setApron?(color), dispose() }
 st = { speed, pose, wet:0..1, fluff:0..1, happy:0..1, t (seconds, for desync), look:null|{x,y,z world}, workPhase }
 guest poses: 'stand' (walk when speed>0) 'sit' 'soak' (submerged to chest, blissful closed eyes) 'doze' 'towel' (eyes closed, leaning in, enjoying) 'pose' (photo, big smile) 'wave' 'pet'
 staff poses: 'stand' 'carry' 'work' (paws moving at a station) 'towel' 'pet' 'cheer' 'wave' 'dash'
 The caller sets group.position / group.rotation.y / hop y.
### env.js
 export function createEnv(scene, {quality, renderer}) -> { update(dt, S, camera), setTime(t01), sun, dispose }
 terrain, cliffs, clouds, sky, trees, grass, paths, pools' rock rims + ALL water (pools with scent colour/foam, stream, waterfall), bridges, fences, gate, photo arch,
 lanterns, background, and ALL lighting + fog through the day. Must respect level.js positions exactly; keep walkable area clear and readable.
### props.js
 export function createProps(scene, {quality}) -> { update(dt, S), setHighlight(playerIndex, target|null), dispose }   target = {kind, i} e.g. {kind:'mortar', i:0}
 export function createItem(item) -> Object3D  (origin at its base centre, ~0.45 m big, readable from the gameplay camera)
 kinds: cushion, herb, mortar, flower, bench, table, peg, mat, camera(photo tripod). (pool rims/water/arch are env's)
### fx.js
 export function createFx(scene, {quality}) -> { burst(kind, x, y, z, opts), update(dt, S, t01) }
 kinds: splash, bubbles, sparkle, hearts, floof (puff of fluff + stars), petals, fizz (coloured by opts.color), dash (dust), flash, notes, confetti
 ambient from S: steam + iridescent soap bubbles on pools, drifting petals, fireflies at dusk (t01 > .8), drips under damp towels
### audio.js  (WebAudio only, fully synthesized, no samples)
 export function createAudio() -> { resume(), setMusic(on), setSfx(on), setScene('title'|'play'|'results'), setTime(t01), setIntensity(0..1), play(name, {pan:-1..1, gain, pitch}), loop(name, on, {pan}) , duck(on) }
 names: invite, call_cat, call_dog, hipaw, pickup, place, toss, catch, press_done, weave_done, splash, fizz, ready, shake, floof, crown, pet, heart, shutter, countdown, score, star,
        arrive, leave, dash, hop, ui_move, ui_ok, ui_back, sunset, best, ribbit; per-guest voices: voice_bunny, voice_duck, voice_sheep, voice_capybara, voice_panda
 loops: press, weave, towel, water, birds, crickets
