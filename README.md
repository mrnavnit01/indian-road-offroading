# Indian Road Off-Roading · Purvanchal Open World Fleet Edition

Optimized in place for the Intel Core i5-8365U, Intel UHD integrated GPU, 8 GB RAM (7.8 GB usable) and NVMe SSD. The target is stable 30–60 FPS at a 1280×720 render budget, not a measured or guaranteed FPS. Close memory-heavy apps and keep laptop ventilation clear. New profiles start Road Life OFF. Existing saves keep their Road Life setting. Turn it OFF in Settings for maximum FPS. City alert is OFF by default. Prior saves keep money, upgrades, paint and missions; earlier graphics preferences migrate to the laptop preset.

| Preset | Max base render buffer | Sun shadow | Dynamic multiplier |
| --- | --- | --- | --- |
| Laptop Smooth (default, Intel UHD) | 921,600 pixels, DPR ≤1.0 | 1024² | 0.75–1.00 |
| Balanced | 2,304,000 pixels, DPR ≤1.25 | 2048² | fixed |
| High | 4,147,200 pixels, DPR ≤1.5 | 2048² | fixed |
| Ultra Realistic (discrete GPU recommended) | 8,294,400 pixels, DPR ≤2.0 | 4096² | fixed |

Dynamic resolution scales the preset's capped render buffer, not the CSS HUD. At 1280×720 the default can gradually reduce its rendering resolution to 960×540 if below 30 FPS. On a larger display, the baseline DPR may already be below 1. Full-screen blur, SSR and SSAO are not used. Lower presets reduce particles, distant props, birds, local lights and shadows. Rampur’s 1600 × 1600 m world and the other four 1408 × 1408 m worlds uses a shared 1 m terrain lattice and 64 m chunks, with progressively finer terrain toward the vehicle, fog and distance culling. The playable boundary is inset slightly from the edge.

## New in Fleet Edition
- F2 map selector: Purvanchal City & Bypass (default), original Rampur Ghat, Himalayan Snow & Cliff Pass, Rajasthan Thar Desert, Monsoon Coastal Highway. The map choice is stored per tab. Switching deliberately performs a full world disposal/reload to prevent old GPU resources stacking up; current route/job, vehicle location and room reset, while saved wallet and upgrades persist.
- F3 fleet: 36 vehicles, grouped by class with specifications. The detailed first four are constructed for the original garage thumbnails; other vehicles instantiate on demand. New: crossover, hatchback, sedan, taxi, auto-rickshaw, motorcycle, delivery tempo, highway truck, bus and PCR van.
- City grid with intersections, sidewalks, zebra lines, two-phase signals, pooled low-cost traffic and pedestrian proxies, Taxi pickup/drop-off fare, optional collision/car-take alert, occupied slow/stopped traffic vehicle entry. Enable Road Life in Settings. The player must be on foot near a slow/stopped traffic vehicle.
- New directional impact tracking, zone-local shader denting, cracking glass overlay, limited detaching bumper/mirror proxies, pooled debris, lamp failures, steering alignment loss and reinforced bumper upgrade. N in service bay or F3 repair restores parts.
- Six cameras, right-click drag to orbit, temporary rear view (hold Alt or Backspace), nearby obstacle pull-in. Bus doors T, police siren I. Optional short audio clips and animated player GLB.
- Original Rampur missions, cargo trailer, JCB and winch preserved. Other maps focus on free roam; city Taxi fares are separate. Snow and sand have distinct grip/drag, and Himalayan snowfall, desert soil and coastal water are original procedural approximations.
- See ASSET_GUIDE.md for all model and audio filenames and budget.

## Changelog (existing world systems)
- Expanded the existing world to approximately 2.56 km² with interconnected highway, Dhaba, village and Raj Bazaar, agricultural trails, winding river, monsoon bog, upper Ghat and quarry/brick yard. Added three checkpoint routes and minimap markings.
- Added depth-colored water with moving ripples, shoreline foam, splash particles and expanding tire ripple rings. Vegetation bends near the vehicle and sways in the wind.
- Detailed procedural cockpits with textured dash, gear lever, handbrake, live speed/RPM/fuel gauges, warning indicators, rain droplets, moving wipers and camera sway. Four light modes and Dawn weather option.
- Articulated human and cattle silhouettes with jointed limbs, cattle head and tail motion, nearby obstacle collision and horn/approach yielding. Added engine/environment/master volume controls, differentiated cabin filtering, river/rain/ambient layers and delayed thunder.
- 60 Hz physics with two substeps (120 Hz), anti-roll response and shared water-depth sampling. Visuals and physics remain lightweight procedural approximations rather than a commercial simulator.
- Grounded paint, muted sky and hill colors, layered foliage, textured rock, wet asphalt highlights, reduced tire mesh complexity, and crisp contact patches.
- Shared procedural maps, indexed rigid-mesh baking, sector culling, instanced foliage/rock/poles/milestones/parapets, compact terrain blend attributes, and throttled sun shadows. Particle and render budgets tuned per preset.
- Fixed 60 Hz vehicle solver with capped catch-up, nearby grid collision queries (also for pedestrians), softer impact impulses, independent suspension, selectable LO gear range, mud drag and intake flooding.
- Existing jobs, winch, towing, JCB, Raj Bazaar, HUD, garage, audio and multiplayer preserved. New F1 controls, N service, Shift LO/Sprint and Space jump. Audio mute remains available via the speaker button.
- Optional GLB models are loaded sequentially; oversized models fall back to the original procedural rig.

## Windows quick start

Extract the entire ZIP. Use the Vite server below for solo play and optional assets. No multiplayer server is needed for solo play.

For development or optional custom assets, install Node.js 24 LTS. Open a terminal inside indian-road and run

    npm install
    npm run dev

Open the URL printed by Vite, usually http://localhost:5173. Build a release with npm run build. An optional separate npm run build:offline produces procedural standalone HTML; the standard build does not inline the asset library. Add your optional files under public before starting Vite. See public/models/README.txt and public/textures/README.txt. The optional environment file is public/env.hdr. Imported meshes need named parts and compatible material names for customization. External packs are not included. For each optional vehicle GLB, aim for **10k–25k triangles with 512–1024 px textures**. GLBs over 50k triangles or textures above 1024 px are rejected by the laptop loader after decoding, before GPU attachment. Keep HDR skies at 2048×1024 or smaller, preferably 1024×512. Terrain texture input should be 512–1024 px; oversized overrides are ignored.

## Play with friends

Solo is the default. To host on Wi-Fi, install the project dependencies as above. In the first terminal run

    npm run dev -- --host

In a second terminal from the same project folder run

    npm install --prefix server
    npm run mp-server

Use ipconfig to find the host PC's Wi-Fi IPv4 address. On the same trusted private network, friends open http://HOST-IP:5173 in their browser and use ws://HOST-IP:3001 for Multiplayer. Substitute the actual address and Vite port. Allow Node on that private network if prompted. The host creates a room and shares the four-character code. Friends enter the same URL and code and choose Join Room, then Drive together. Disconnect with Play Offline Solo. Choose the same map before creating or joining a room. The server supports up to eight players per room and removes empty rooms.

For different cities, deploy the server directory to a Node web service with WebSocket upgrades and a free tier if available. Use server as root, npm install as build command and npm start as start command. The server reads PORT. Use a single instance. Enter its wss:// address on all clients. Friends can use PLAY.html locally, or you can host the contents of dist on a static HTTPS host. Do not expose the Vite development server publicly. Hosting limits, sleep and availability depend on the provider.

Rooms relay player movement, vehicle state, paint, plate, headlights, horn and quick chat at up to 18 Hz. Traffic, jobs, physics, money, weather, towing and collision outcomes are local. Remote players are visual proxies. NPC traffic, police alert, damage, taxi and other jobs are local. Codes are invitations, not authentication. Use trusted friends and nicknames. No accounts or database are required.

## Controls

| Action | Key |
| --- | --- |
| Drive or walk, steer | WASD or arrows |
| Brake, reverse | Hold S through a stop |
| Handbrake / on-foot jump | Space |
| Low range (driving toggle) / sprint (on foot, hold) | Shift |
| Dhaba fuel, repair, wash (stop in green ring) | N |
| Exit below 5 km/h or enter nearby vehicle | E |
| Look around on foot | Drag |
| Accept delivery on foot at Raj Bazaar | F |
| 4WD, diff lock | F, L |
| Manual or automatic, gear down or up | B, Q / X |
| Horn, cycle lights (off/low/high/roof LED), six cameras | G, H, C |
| Rear look | Hold Alt or Backspace |
| Temporary free look | Right-click drag |
| Maps / vehicle fleet | F2 / F3 |
| Police siren / Bus doors | I / T (vehicle specific) |
| Wipers (automatic in rain) | Y |
| Orbit camera | Drag and scroll in camera 5 |
| Vehicle shortcuts, recovery | 1–4, R |
| Attach or release closest winch anchor, reel | V, hold Z |
| Hitch or detach | T |
| Backhoe bucket, boom, swing | I / K, U / J, O / ; |
| Radio / mute all audio | M / speaker icon |
| Preset chat in a room | 5–9 |
| Photo mode | P, drag to look, WASD to fly, Space / Shift for height, Enter for PNG |
| Pause/Garage or back, resume, controls | Esc/Tab, Enter, F1 |

Touch controls appear automatically on phones and tablets. Hold left/right to steer. More opens the tool, radio, photo and loader controls. Drag to look on foot. Use Laptop Smooth for the smallest rendering budget. Settings can disable Road Life or enable timed weather transitions. Pick a local MP3 there or choose the synthesized dhol loop.

## Raj Bazaar district (Rampur map only)
Drive south from the Dhaba (towards increasing map Z) to the asphalt turn at z=198, then head west into the new Raj Bazaar neighborhood. The turquoise minimap marker identifies the delivery dispatch point. Stop, exit with E, walk into the turquoise ring and press F (or tap the delivery prompt). Get back into your vehicle and follow the gold marker; come to a near stop at the destination to receive ₹240–520. Three jobs rotate and the completed count is saved. The Raj Bazaar Cruise route in the existing garage checkpoints the paved loop. Choose Night for illuminated shop signs, or Monsoon for wet asphalt. Turn Road Life ON with Balanced or High for the bazaar rickshaw and pedestrians; Laptop Smooth retains the highway truck and cattle only. All buildings, signs, roads and missions are original; no commercial game data or branded model pack is bundled.

## Expanded Rampur world
- Highway extension: follow the main road south toward Z +325 to access the agricultural trail.
- Monsoon Bog Trial: follow the village trail east to (245, 105); use 4WD, diff lock, low range and winch.
- Quarry Cargo Route: head southeast from the ford toward (410, −190). Explore brick stacks and rough terrain.
- Mustard Country: follow the western farm road toward (−335, 190), then toward (−540, 55).
- Upper Ghat: beyond the original mountain route, continue north toward Z −385 and explore the expanded hills.
- The three new routes are in the existing Garage route selector. Existing cargo jobs continue to use their established delivery points.

## Things to try

- Start at the Dhaba. Walk to a parked vehicle or the utility pickup on the southwest side of the parking area. The green ring provides paid fuel, repairs and cleaning with a free reserve if cash is low.
- In deep mud use F, L and Shift for LO range, then B if necessary and Q down to first. Use V near a tree, pole or large rock within 25 m. Hold Z to pull. R recovers a flooded vehicle. The narrow bridge is on the main northbound road.
- Choose one of four cargoes in Settings before hitching. The blue map dot is the trolley. Stop within 7 m and press T. Follow the gold dot and slow to under 7 km/h at delivery. Severe tilt and impacts reduce the payout. Cargo selection is locked while towing.
- Drive a backhoe north to the Ghat shortcut near x 13, z −76. Approach from the west, lower the front bucket and push each obstruction into the marked ring for ₹450. Dirt jumps at (16, 116) and (−37, 96) reward a landing after sustained airtime. Route completion pays ₹500.
- Workshop purchases and cosmetics apply fleet-wide and save in localStorage. Starting money is ₹1,400. Saves are specific to the browser and origin. A different port or local file may have a separate save.
- Append ?profile=1 to the Vite URL for frame, draw-call and triangle counters. Laptop Smooth adapts resolution. Avoid treating an FPS target as a hardware guarantee.

## Package

The source, optional room server, ASSET_GUIDE.md, public asset instructions and a prebuilt offline copy are included. Dependencies, temporary scripts and QA artifacts are excluded. Verification limited to the requested TypeScript and Vite build. No browser, gameplay, FPS, thermal or multiplayer runtime testing was performed. Builds can emit non-blocking third-party lucide-react directive warnings. Known limitations: the bike/auto use the original four-contact solver with lean/three-wheel visual approximations; no full motorcycle rider balance dynamics. Police alert changes traffic behavior but not a full route-planning pursuit AI. Crowds are simple procedural walk/yield/fall/recovery behavior, not fully authored crossing/sitting or driver exit animations. Building landmarks are simplified modular scenery; not all requested individual landmarks, docks, cliff tunnels or bridges are authored. Damage detaches limited proxy pieces (not every door/hood/roof part), and does not simulate full structural crumpling, glass shards or damage to every AI mesh. Camera obstacle checks approximate walls with collision circles. Traffic and FPS have not been runtime tested. The standalone HTML contains only the built procedural game, not third-party asset packs. Actual 30–60 FPS is unverified. No external commercial models or recordings are included.

## Fleet 36 update — December 2026
This revision supersedes the old 15-vehicle roster and standalone instructions above. The full Vite ZIP uses external asset files rather than embedding a large art library in HTML. Install Node.js on Windows, extract the ZIP, open PowerShell in the indian-road directory, run npm install, then npm run dev. Open the printed address. Default Laptop Smooth remains 720p-class with a 1024 shadow map, dynamic resolution and Road Life OFF for new saves. Existing preferences are retained. Close heavy background applications. F3 provides 36 vehicles, search, favorites, sorting, stats, safe swap and park beside (on foot). F2 maps. F1 controls. WASD/arrows drive/walk; Shift low range/sprint; Space handbrake/jump; E enter/exit; B manual; Q/X gear; F 4WD (when available); L diff; H lights; G horn; brackets indicators; backslash hazards; Y wipers; V/Z winch; T tractor hitch or doors; I/K hydraulics or I emergency siren; U/J and O/semicolon boom/swing; N service; C camera; M radio; P photo; R recovery. For LAN rooms use npm run mp-server in a second terminal (port 3001) and the host's LAN address in Multiplayer. Use the same version on all clients. 
See BUGFIX_LOG.md and ASSET_GUIDE.md for exact implemented scope and limitations. No runtime benchmark was run; FPS is a target, not a guarantee. External model libraries and production-quality rigging are not included.
