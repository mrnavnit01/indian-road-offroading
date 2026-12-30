# Static bug audit — Fleet 36
Scope: existing Vite/React/Three project, not a rewrite. No browser, screenshots, localhost runs or runtime benchmark were performed. The requested compiler + production build is the only execution check. The following are concrete findings addressed in this revision, not a claim that every possible bug has been eliminated.

| Finding | Fix |
|---|---|
| Vehicle properties were scattered across 15-entry arrays and fixed-ID special cases. | Central 36-entry VehicleRegistry with unique performance parameters, gear/torque curves, mass, CG, suspension and physical wheel mounts. |
| Four-wheel assumption affected bikes and auto rickshaws. | Two/three physical contacts respectively, six and ten for selected commercial vehicles; rebuild contacts when vehicle ID changes; fixed obsolete hub index access. |
| Changing vehicle from on-foot and traffic duplicated switching logic, bypassed reset and could retain old drivetrain. | Shared guarded select path, target clearance check, bounded nearby search, fresh contacts, velocity reset, drivetrain/gear/lock reset and parking state update. |
| Switching could place long or wide vehicle in obstacles. | Clearance capsule uses registry dimensions and nearby collision grid; candidate search rejects slopes and boundaries; failed garage placement keeps original vehicle. Recovery retains fallback search; pathological fully blocked areas are not proven safe. |
| Parking beside player could intersect active vehicle. | Temporarily reserve active vehicle footprint during new parked placement. |
| On-foot movement animation used input even if blocked. | Use actual distance moved; airborne player requests Jump animation. |
| Menu search and text input could activate driving hotkeys. | Ignore textareas, editable elements, inputs and selects; reset key state and time accumulator when selector closes. |
| Tab visibility or pointer-capture loss could leave input/drag stuck. | Visibility-change handler, blur reset, lostpointercapture listener and corresponding cleanup. |
| Large frame dt allowed excessive catch-up after a pause. | Cap at 3/60 seconds; existing 60 Hz solver with two substeps and finite-state recovery retained. |
| Front bumper camera sat behind chassis. | Correct forward offset; add obstacle pull-in to on-foot camera. |
| Every selected full vehicle persisted in the scene cache; initial models were loaded even when not selected. | Active-only LRU, lazy model requests, disposed evicted meshes/materials, shared glow kept during eviction; late async asset loads discarded. |
| Asset discovery only read one directory level and case lookup was inconsistent. | Recursive asset inventory, case-normalized lookup; nested model and texture paths plus compatibility paths. |
| Optional GLBs lacked Draco/Meshopt support and cumulative texture budget. | Single queued decoder, local Draco files, Meshopt decoder, reject over 20 MiB / 50k triangles / 1024px / 8M texture pixels; human cap 25k triangles. |
| Original human animation only Idle/Walk/Run. | Named AnimationMixer state module with fallback clip selection and cleanup; actual player locomotion uses Idle/Walk/Run/Jump. |
| Generic parked/traffic proxies misidentified new classes. | Registry class predicates used for bus, bike, auto, commercial and tractor proxy silhouettes. |
| Hidden Rampur landslide colliders existed in other maps. | Set debris collision radius to zero outside Rampur. |
| Existing radio cleanup could create a new audio context on disposal. | Unlock only when radio enabled or local file selected; prevent disposed engine reopening, disconnect local media node, clear samples and interval. |
| Old protocol rejected vehicle IDs above 14. | Client and server accept IDs 0–35; all participants must update. |
| WebGL context loss could keep pending animation work. | Cancel frame and clear input on loss. |
| Fixed per-model grip and sound class logic failed to represent new vehicle classes. | Registry driven wheel distribution/torque and audio profile selection; EV and bike frequencies differentiated. |
| F3 list hardcoded 15 entries and coarse categories. | 36 roster, search, class tabs, sorting and persistent favorites, six stat bars, park beside option. |
| City buildings had repetitive plain facades. | Shared batched shutter/chajja/balcony/tank facade components. |
| Original indicators lacked a control path. | Add left/right/hazard bindings, reverse lamps, hydraulic/door/siren context actions. |
| Some fallback model loading used unsupported texture image TypeScript types. | Explicit size shape; TypeScript compile then Vite build passed. |
 
## Retained systems and limits
Existing shared terrain height grid, decal polygon offset, atmospheric shadow bias, raycast wheels, collision impulse cap, pooled damage debris, HUD snapshot cadence, saved economy, maps, minimap, weather, routes, jobs, damage shader, audio and room system remain. Runtime clipping, visual quality, collision correctness, full button behavior and actual FPS have not been verified. New mechanical details are stylized engineering approximations; several high-detail GLB bindings still require authoring and testing. No actual 100–500 MB art pack was provided; no assets were fabricated to fill that size. 
