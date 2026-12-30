# Optional local asset library
All paths below are relative to public/. No external art pack ships with this project. A 100–500 MB library is an on-disk collection, not the runtime memory target. Use original assets or ones licensed for your game. Restart Vite/build to refresh the recursive inventory after adding files.

## Vehicle slots
| ID | Vehicle | GLB path |
|---|---|---|
| 0 | Desi 4×4 | models/vehicles/jeep.glb |
| 1 | Indian SUV | models/vehicles/suv.glb |
| 2 | Farm Tractor | models/vehicles/tractor.glb |
| 3 | Backhoe | models/vehicles/jcb.glb |
| 4 | Utility Pickup | models/vehicles/pickup.glb |
| 5 | Compact Urban SUV | models/vehicles/crossover.glb |
| 6 | City Hatchback | models/vehicles/hatchback.glb |
| 7 | Highway Sedan | models/vehicles/sedan.glb |
| 8 | Indian City Taxi | models/vehicles/taxi.glb |
| 9 | Auto-Rickshaw | models/vehicles/auto.glb |
| 10 | Classic Desi Motorcycle | models/vehicles/motorcycle.glb |
| 11 | Delivery Tempo | models/vehicles/tempo.glb |
| 12 | Highway Cargo Truck | models/vehicles/truck.glb |
| 13 | Roadways Bus | models/vehicles/bus.glb |
| 14 | Police PCR Van | models/vehicles/police.glb |
| 15 | Hardtop 4×4 | models/vehicles/hardtop.glb |
| 16 | Luxury Expedition SUV | models/vehicles/expedition.glb |
| 17 | Desert Rally 4×4 | models/vehicles/rally.glb |
| 18 | Rock Crawler 4×4 | models/vehicles/crawler.glb |
| 19 | Tall Family Hatchback | models/vehicles/tall-hatch.glb |
| 20 | Entry Micro Car | models/vehicles/micro.glb |
| 21 | Electric City Compact | models/vehicles/electric.glb |
| 22 | Cruiser Motorcycle | models/vehicles/cruiser.glb |
| 23 | Gearless City Scooter | models/vehicles/scooter.glb |
| 24 | Battery E-Rickshaw | models/vehicles/e-rickshaw.glb |
| 25 | Maxi Cargo Pickup | models/vehicles/maxi-pickup.glb |
| 26 | Tourist Traveller Van | models/vehicles/tourist-van.glb |
| 27 | Milk Dairy Tanker | models/vehicles/dairy-tanker.glb |
| 28 | Heavy 4WD Tractor | models/vehicles/heavy-tractor.glb |
| 29 | Vintage Tractor | models/vehicles/vintage-tractor.glb |
| 30 | Hydraulic Tipper Truck | models/vehicles/tipper.glb |
| 31 | Road Roller Compactor | models/vehicles/roller.glb |
| 32 | Mobile Telescopic Crane | models/vehicles/crane.glb |
| 33 | Heavy Multi-Axle Lorry | models/vehicles/lorry.glb |
| 34 | City Low-Floor Bus | models/vehicles/city-bus.glb |
| 35 | Ambulance Van | models/vehicles/ambulance.glb |

Legacy models/<id>.glb remains supported. Prefer self-contained GLB (no external URI), -Z forward, +Y up, meters, correct pivot origins. 10k–25k triangles and 512–1024px maps recommended; actual loader rejects >50k triangles, >20 MiB GLB, >1024px on either texture dimension, or >8 million texture pixels total after decode. Draco and Meshopt compressed GLB supported via bundled local decoder and Meshopt library. Only active detailed vehicle retained; other parked/network/traffic cars use procedural proxies. Decoder queue is serial. No guarantee individual third-party GLBs will orient correctly or stay within physical RAM during decode.

## Node conventions
Four-wheel rig roots: wheel_fl, wheel_fr, wheel_rl, wheel_rr; separate rigid hubs with mesh children. Geometry bounds classify front/back/left/right and align tread. Additional axle names wheel_ml, wheel_mr, wheel_rl2, wheel_rr2 are recommended for authoring; imported multi-axle/bike/auto models currently remain rigid unless four-wheel binding succeeds. Procedural wheel models are fully animated.
Named imported parts supported (use suitable local axes/pivots): door_fl, door_fr, door_rl, door_rr, hood, trunk, tailgate, steering_wheel, speed_needle, rpm_needle, loader_boom, loader_bucket, backhoe_boom, backhoe_arm, backhoe_bucket, dump_bed, crane_boom, radiator_fan, driveshaft, indicator_l_*, indicator_r_*, brakelight_*, beacon_*. Material names BodyPaint or Paint for recoloring. FrontLoader and RearBoom rigid groups supported for original JCB. Other suggested names for future rig authoring: suspension_arm_*, spring_*, caliper_*, gear_lever, wiper_l, wiper_r, bumper_f, bumper_r, mirror_l, mirror_r, headlight_*, taillight_*, exhaust_tip, hydraulic_ram_*. These do not yet have complete automatic animation or imported detach binding. Existing procedural damage proxies/cabin remain.
 
## Human
models/humans/player.glb (legacy models/human.glb). 8k–15k triangles recommended; hard cap 25k. Rig upright, feet at ground, facing -Z; named clips Idle, Walk, Run, Jump, SitIdle, DriveSteering, EnterCar, ExitCar, DodgeHorn, StumbleRecover. Idle and Walk required for loading. State machine accepts named clips, but current player calls locomotion/jump only; full seat alignment/IK, NPC animation binding and collision recovery clips are not integrated. NPCs/cattle use articulated fallback.

## Environment
env/sky.hdr (legacy env.hdr), 1024×512 preferred, max 2048×1024; PMREM environment map.
textures/{grass,mud,gravel,asphalt,rock}/{albedo,normal,roughness}.webp (PNG/JPEG also supported) or textures/grass_albedo.webp etc. 512px ideal. Existing terrain tile blending, wet roughness and procedural PBR fallbacks apply. 
models/buildings/, models/props/, models/foliage/ are reserved layout folders for future streamed scene assets; recursive inventory finds them but active scenery remains procedural; no arbitrary hot-swapping/rig support promised. 
audio/{impact,door,horn,splash,siren,thunder}.{ogg,wav,mp3}: short (<10 seconds), <2 MB; local radio MP3 picker is separate. Existing synthesized original rhythm and vehicle audio remains.

## Suggested budgets
| Kind | Triangle target | Texture target |
|---|---:|---|
| Player vehicle | 10–25k | 512–1024 px |
| Human | 8–15k | 512 px |
| Building/prop (future) | 1–8k | 512 px atlas |
| Foliage (future) | 100–1k | 512 px cutout |
| Nearby traffic | procedural proxies | shared materials |
| Library on disk | 100–500 MB optional | not preloaded |
Use Laptop Smooth, 1280×720 baseline, Road Life OFF if FPS suffers. Never bulk-import 36 high-detail meshes into the live scene.
