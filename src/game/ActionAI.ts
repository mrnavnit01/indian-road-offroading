import * as T from 'three'
import {RoadRig, Walker, heading, label} from './Actors'
import {box, cyl, group, paint, plain, ring, bake, dispose} from './Parts'
import {heightAt, road} from './Terrain'
import {DRIVE_LIMIT} from './Regions'
import {isRampur, mapId} from './Maps'
import {clamp, type Obstacle} from './types'
import type {Engine} from './Engine'

type Rival = {
 name: string
 id: number
 rig: RoadRig
 marker: T.Mesh
 tag: T.Sprite
 x: number
 z: number
 yaw: number
 v: number
 spin: number
 targetX: number
 targetZ: number
 hit: Obstacle
 revTimer: number
 racing: boolean
 color: number
}

type PoliceUnit = {
 rig: RoadRig
 barR: T.Mesh
 barB: T.Mesh
 x: number
 z: number
 yaw: number
 v: number
 spin: number
 hit: Obstacle
 active: boolean
}

type Roadblock = {
 root: T.Group
 parts: {mesh: T.Object3D; hit: Obstacle; broken: boolean; vx: number; vy: number; vz: number; life: number}[]
 x: number
 z: number
 active: boolean
}

type Cow = {
 walker: Walker
 x: number
 z: number
 homeX: number
 homeZ: number
 yaw: number
 wanderPhase: number
 hit: Obstacle
}

export class ActionAI {
 root = new T.Group()
 rivals: Rival[] = []
 police: PoliceUnit[] = []
 roadblocks: Roadblock[] = []
 cows: Cow[] = []

 // Baarat (Village Wedding Procession)
 baaratRoot = new T.Group()
 baaratDancers: {walker: Walker; angle: number; radius: number}[] = []
 baaratLights: T.Mesh[] = []
 baaratLight = new T.PointLight(0xffb44c, 0, 26)
 baaratX = 0
 baaratZ = 185
 baaratDir = -1
 baaratNextBeat = 0

 // Race state
 raceState: '' | 'offer' | 'active' | 'won' | 'lost' = ''
 raceRival?: Rival
 raceFinish = new T.Group()
 raceTargetX = 0
 raceTargetZ = 0
 raceTime = 0
 raceOfferCooldown = 0
 raceEndTimer = 0
 policeSirenTimer = 0

 constructor(public e: Engine) {
  e.scene.add(this.root)
  this.buildRivals()
  this.buildPolice()
  this.buildRoadblocks()
  this.buildCows()
  this.buildBaarat()
  this.buildRaceGoal()
 }

 buildRivals() {
  const specs = [
   {name: 'Rival Thar', id: 0, color: 0xff4518, ox: -3.2, oz: 120},
   {name: 'Rival Scorpio', id: 1, color: 0xff8c1a, ox: 2.8, oz: 82},
   {name: 'Rival Bullet', id: 10, color: 0xff2a4b, ox: -2.4, oz: 45},
   {name: 'Rival Bolero', id: 4, color: 0xffb300, ox: 3.1, oz: 205}
  ]
  const ringGeo = new T.RingGeometry(2.35, 2.7, 28)
  ringGeo.rotateX(-Math.PI / 2)
  for (const sp of specs) {
   const rig = new RoadRig(sp.id)
   rig.color.color.setHex(sp.color)
   const marker = new T.Mesh(ringGeo, new T.MeshBasicMaterial({color: sp.color, transparent: true, opacity: 0.42, depthWrite: false, side: T.DoubleSide}))
   marker.position.y = 0.09
   rig.root.add(marker)
   const tag = label(rig.root, sp.id === 10 ? 2.3 : 2.85, sp.name, 1.9)
   tag.material.depthTest = true
   tag.visible = false
   const z = sp.oz
   const x = road(z) + sp.ox
   const hit: Obstacle = {x, z, r: sp.id === 10 ? 0.65 : 1.45}
   this.e.physics.dynamic.push(hit)
   this.root.add(rig.root)
   this.rivals.push({
    name: sp.name, id: sp.id, rig, marker, tag,
    x, z, yaw: 0, v: 6, spin: 0,
    targetX: x, targetZ: z - 80,
    hit, revTimer: Math.random() * 5, racing: false, color: sp.color
   })
  }
 }

 buildPolice() {
  for (let i = 0; i < 3; i++) {
   const rig = new RoadRig(14)
   rig.color.color.setHex(0xedf0f2)
   const barR = box(rig.root, plain(0xff1e1e), -0.35, 2.25, 0.1, 0.42, 0.18, 0.24)
   const barB = box(rig.root, plain(0x2878ff), 0.35, 2.25, 0.1, 0.42, 0.18, 0.24)
   const hit: Obstacle = {x: 0, z: 0, r: 0}
   this.e.physics.dynamic.push(hit)
   rig.root.visible = false
   this.root.add(rig.root)
   this.police.push({rig, barR, barB, x: 0, z: 0, yaw: 0, v: 0, spin: 0, hit, active: false})
  }
 }

 buildRoadblocks() {
  const red = paint(0xd92626), white = paint(0xf2f0e6), orange = paint(0xff6b14), dark = paint(0x1f2429)
  const spots = isRampur ? [88, 22, -52] : [65, -40, 210]
  for (const z of spots) {
   const rbRoot = new T.Group()
   const x = road(z)
   rbRoot.position.set(x, heightAt(x, z), z)
   const parts: Roadblock['parts'] = []
   for (let i = -2; i <= 2; i++) {
    const px = i * 1.9
    const piece = new T.Group()
    piece.position.set(px, 0, 0)
    if (i % 2 === 0) {
     // Police barricade sawhorse
     box(piece, white, 0, 0.72, 0, 1.55, 0.38, 0.14)
     box(piece, red, 0, 0.72, 0.08, 0.45, 0.38, 0.04)
     box(piece, red, -0.52, 0.72, 0.08, 0.32, 0.38, 0.04)
     box(piece, red, 0.52, 0.72, 0.08, 0.32, 0.38, 0.04)
     box(piece, dark, -0.62, 0.36, 0, 0.09, 0.72, 0.45)
     box(piece, dark, 0.62, 0.36, 0, 0.09, 0.72, 0.45)
    } else {
     // Reflective traffic cone
     cyl(piece, orange, 0, 0.42, 0, 0.09, 0.84, 8, 0.32)
     cyl(piece, white, 0, 0.48, 0, 0.15, 0.14, 8, 0.19)
     box(piece, dark, 0, 0.04, 0, 0.58, 0.08, 0.58)
    }
    bake(piece)
    rbRoot.add(piece)
    const hit: Obstacle = {x: x + px, z, r: 0}
    this.e.physics.dynamic.push(hit)
    parts.push({mesh: piece, hit, broken: false, vx: 0, vy: 0, vz: 0, life: 0})
   }
   rbRoot.visible = false
   this.root.add(rbRoot)
   this.roadblocks.push({root: rbRoot, parts, x, z, active: false})
  }
 }

 buildCows() {
  const spots = isRampur
   ? [[-1.2, 169], [0.8, 171], [-0.4, 72], [1.6, 69], [-0.8, 11]]
   : [[1.1, 122], [-1.3, 125], [0.4, 48], [-1.0, 172]]
  for (let i = 0; i < spots.length; i++) {
   const [ox, z] = spots[i]
   const x = road(z) + ox
   const walker = new Walker(true, i % 2 === 0 ? 0xc8b39a : 0x3f3731)
   const hit: Obstacle = {x, z, r: 0.72}
   this.e.physics.dynamic.push(hit)
   this.root.add(walker.root)
   this.cows.push({
    walker, x, z, homeX: x, homeZ: z,
    yaw: Math.random() * Math.PI * 2, wanderPhase: i * 1.9, hit
   })
  }
 }

 buildBaarat() {
  const cart = group(this.baaratRoot, 0, 0, 0)
  box(cart, paint(0xa62140), 0, 0.75, 0, 2.2, 0.85, 3.1, 0.06)
  box(cart, paint(0xffbe2e), 0, 1.38, 0, 2.3, 0.16, 3.2, 0.04)
  // Dhol drum + festive arch
  cyl(cart, paint(0x7c3e18), 0, 1.85, 0, 0.42, 0.85, 12).rotation.z = Math.PI / 2
  const colors = [0xff2e88, 0xffd500, 0x00e5ff, 0x4dff6b, 0xff6b00]
  for (let i = 0; i < 10; i++) {
   const a = (i / 10) * Math.PI * 2
   const bulb = new T.Mesh(new T.SphereGeometry(0.14, 7, 6), plain(colors[i % colors.length]))
   bulb.position.set(Math.cos(a) * 1.45, 2.35 + Math.sin(a * 2) * 0.28, Math.sin(a) * 1.65)
   cart.add(bulb)
   this.baaratLights.push(bulb)
  }
  this.baaratLight.position.set(0, 3.1, 0)
  this.baaratRoot.add(this.baaratLight)
  for (let i = 0; i < 8; i++) {
   const walker = new Walker(false, colors[i % colors.length])
   this.baaratRoot.add(walker.root)
   this.baaratDancers.push({walker, angle: (i / 8) * Math.PI * 2, radius: 2.8 + (i % 2) * 0.9})
  }
  this.baaratRoot.position.set(road(this.baaratZ), heightAt(road(this.baaratZ), this.baaratZ), this.baaratZ)
  this.root.add(this.baaratRoot)
 }

 buildRaceGoal() {
  const r = ring(this.raceFinish, plain(0xff9f1c), 0, 0.35, 0, 5.2, 0.22)
  r.rotation.x = Math.PI / 2
  const col = new T.Mesh(
   new T.CylinderGeometry(5.2, 5.2, 16, 24, 1, true),
   new T.MeshBasicMaterial({color: 0xffb703, transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false})
  )
  col.position.y = 8
  this.raceFinish.add(col)
  label(this.raceFinish, 10.5, 'FINISH LINE', 6.5)
  this.raceFinish.visible = false
  this.root.add(this.raceFinish)
 }

 acceptRace() {
  if (this.raceState !== 'offer' || !this.raceRival) return false
  const e = this.e, p = e.physics
  this.raceState = 'active'
  this.raceTime = 0
  const dir = -Math.cos(p.yaw) >= 0 ? 1 : -1
  this.raceTargetZ = clamp(p.z + dir * 210, -DRIVE_LIMIT + 40, DRIVE_LIMIT - 40)
  this.raceTargetX = road(this.raceTargetZ)
  this.raceFinish.position.set(this.raceTargetX, heightAt(this.raceTargetX, this.raceTargetZ), this.raceTargetZ)
  this.raceFinish.visible = true
  this.raceRival.racing = true
  this.raceRival.x = p.x + 3.2
  this.raceRival.z = p.z
  this.raceRival.yaw = p.yaw
  this.raceRival.v = Math.max(6, Math.abs(p.v) + 2)
  e.audio.horn(1)
  e.notice('Race started vs ' + this.raceRival.name + '!')
  return true
 }

 onHorn() {
  if (this.raceState === 'offer') {
   this.acceptRace()
  }
 }

 reset() {
  this.raceState = ''
  this.raceRival = undefined
  this.raceFinish.visible = false
  this.raceOfferCooldown = 0
  for (const r of this.rivals) r.racing = false
  for (const rb of this.roadblocks) {
   rb.active = false
   rb.root.visible = false
   for (const pt of rb.parts) {
    pt.broken = false
    pt.hit.r = 0
    pt.life = 0
   }
  }
 }

 update(dt: number) {
  const e = this.e, p = e.physics, s = e.state, t = e.time
  if (s.mode !== 'drive') return
  const px = s.foot ? e.play.person.root.position.x : p.x
  const pz = s.foot ? e.play.person.root.position.z : p.z

  // Cooldown timers
  this.raceOfferCooldown = Math.max(0, this.raceOfferCooldown - dt)
  if (this.raceEndTimer > 0) {
   this.raceEndTimer -= dt
   if (this.raceEndTimer <= 0 && (this.raceState === 'won' || this.raceState === 'lost')) {
    this.raceState = ''
    this.raceRival = undefined
   }
  }

  // 1. AGGRESSIVE AI RIVALS
  s.rivals = []
  let nearestOffer: Rival | undefined
  for (const r of this.rivals) {
   const dPlayer = Math.hypot(r.x - px, r.z - pz)
   r.marker.scale.setScalar(1 + Math.sin(t * 3 + r.id) * 0.06)
   r.tag.visible = dPlayer < 48

   if (r.racing && this.raceState === 'active') {
    const dx = this.raceTargetX - r.x
    const dz = this.raceTargetZ - r.z
    const dist = Math.hypot(dx, dz)
    const desiredYaw = Math.atan2(-dx, -dz)
    r.yaw = heading(r.yaw, desiredYaw, dt * 3.8)
    // Rubber-band slightly so race feels exciting and fair
    const playerDist = Math.hypot(this.raceTargetX - p.x, this.raceTargetZ - p.z)
    const baseSpeed = r.id === 10 ? 22 : r.id === 1 ? 21 : 19.5
    const targetSpeed = dist > playerDist + 18 ? baseSpeed + 5 : dist < playerDist - 22 ? baseSpeed - 4 : baseSpeed
    r.v += clamp(targetSpeed - r.v, -dt * 12, dt * 8)
    r.x += -Math.sin(r.yaw) * r.v * dt
    r.z += -Math.cos(r.yaw) * r.v * dt
    // Emit corner drift smoke!
    if (Math.random() < dt * 10) {
     e.world.effects.burst(r.x, heightAt(r.x, r.z) + 0.35, r.z, (Math.random() - 0.5) * 1.4, 0.8, (Math.random() - 0.5) * 1.4, 0xcabca4, 0.75, 0.55, 0.5)
    }
    if (dist < 7) {
     r.racing = false
     this.raceState = 'lost'
     this.raceEndTimer = 4
     this.raceFinish.visible = false
     this.raceOfferCooldown = 14
     e.notice(r.name + ' won the race!')
    }
   } else {
    // Roam aggressively along the road & weave near player
    if (dPlayer > 220) {
     const spawnZ = clamp(pz + (Math.random() < 0.5 ? -1 : 1) * (45 + Math.random() * 50), -DRIVE_LIMIT + 40, DRIVE_LIMIT - 40)
     r.z = spawnZ
     r.x = road(spawnZ) + (Math.random() < 0.5 ? -2.8 : 2.8)
    }
    const targetZ = pz - 32 + Math.sin(t * 0.45 + r.id) * 60
    const targetX = road(targetZ) + Math.sin(t * 1.2 + r.id * 2) * 3.4
    const dx = targetX - r.x, dz = targetZ - r.z
    const desiredYaw = Math.atan2(-dx, -dz)
    r.yaw = heading(r.yaw, desiredYaw, dt * 2.5)
    const targetSpeed = dPlayer < 16 ? 9 : 13.5
    r.v += clamp(targetSpeed - r.v, -dt * 9, dt * 5)
    r.x += -Math.sin(r.yaw) * r.v * dt
    r.z += -Math.cos(r.yaw) * r.v * dt
    // Occasionally honk when close
    if (dPlayer < 20 && (r.revTimer -= dt) <= 0) {
     r.revTimer = 9 + Math.random() * 6
     if (!s.foot && Math.random() < 0.5) e.audio.tone(360, 320, 0.28, 0.08, 'sawtooth')
    }
    if (!s.foot && this.raceState === '' && this.raceOfferCooldown <= 0 && dPlayer < 24) {
     nearestOffer = r
    }
   }

   r.x = clamp(r.x, -DRIVE_LIMIT + 10, DRIVE_LIMIT - 10)
   r.z = clamp(r.z, -DRIVE_LIMIT + 10, DRIVE_LIMIT - 10)
   r.spin -= r.v * dt / 0.42
   r.hit.x = r.x; r.hit.z = r.z
   r.rig.root.visible = dPlayer < 190
   if (r.rig.root.visible) r.rig.move(r.x, r.z, r.yaw, r.spin, 0)
   s.rivals.push({x: r.x, z: r.z, name: r.name})
  }

  if (this.raceState === 'offer' && (!this.raceRival || Math.hypot(this.raceRival.x - px, this.raceRival.z - pz) > 36)) {
   this.raceState = ''
   this.raceRival = undefined
  }
  if (nearestOffer && this.raceState === '') {
   this.raceState = 'offer'
   this.raceRival = nearestOffer
  }
  if (this.raceState === 'active' && this.raceRival) {
   this.raceTime += dt
   const playerDist = Math.hypot(this.raceTargetX - p.x, this.raceTargetZ - p.z)
   s.raceDist = Math.round(playerDist)
   s.raceTime = this.raceTime
   if (playerDist < 8.5) {
    this.raceRival.racing = false
    this.raceState = 'won'
    this.raceEndTimer = 4.5
    this.raceFinish.visible = false
    this.raceOfferCooldown = 14
    e.play.jobs.pay(1000, 'Race Victory vs ' + this.raceRival.name)
    e.director.trigger('win', 'RACE VICTORY!', 1.5, 0.38)
   }
  }
  s.raceState = this.raceState
  s.raceRival = this.raceRival?.name ?? ''
  s.raceTargetX = this.raceTargetX
  s.raceTargetZ = this.raceTargetZ

  // 2. DYNAMIC POLICE PURSUIT & TACTICAL ROADBLOCKS
  const wanted = s.stars > 0 || (e.profileData.police && Math.abs(p.v) > 25)

  if (wanted && !s.foot && (this.policeSirenTimer -= dt) <= 0) {
   this.policeSirenTimer = 0.72
   if (!e.audio.sample('siren', 0.14)) e.audio.tone(660, 1080, 0.42, 0.08, 'triangle')
  }

  for (let i = 0; i < this.police.length; i++) {
   const u = this.police[i]
   const shouldActive = s.stars > i && !s.foot
   if (shouldActive && !u.active) {
    u.active = true
    u.z = clamp(pz + (i === 0 ? 34 : i === 1 ? -48 : 65), -DRIVE_LIMIT + 30, DRIVE_LIMIT - 30)
    u.x = road(u.z) + (i % 2 ? -3 : 3)
    u.v = 10
    u.hit.r = 1.45
    u.rig.root.visible = true
   }
   if (!shouldActive) {
    u.active = false
    u.hit.r = 0
    u.rig.root.visible = false
    continue
   }
   const flash = Math.sin(t * 14 + i) > 0
   ;(u.barR.material as T.MeshBasicMaterial).color.setHex(flash ? 0xff1e1e : 0x420a0a)
   ;(u.barB.material as T.MeshBasicMaterial).color.setHex(!flash ? 0x2a84ff : 0x0a1c42)
   const aimX = px + (i === 1 ? -2.6 : i === 2 ? 2.6 : 0)
   const aimZ = pz + (i === 1 ? -4 : i === 2 ? 3 : 0)
   const dx = aimX - u.x, dz = aimZ - u.z, dist = Math.hypot(dx, dz)
   u.yaw = heading(u.yaw, Math.atan2(-dx, -dz), dt * 3.6)
   const targetSpeed = dist > 10 ? Math.min(22, Math.abs(p.v) + 6) : Math.max(8, Math.abs(p.v))
   u.v += clamp(targetSpeed - u.v, -dt * 12, dt * 8)
   u.x += -Math.sin(u.yaw) * u.v * dt
   u.z += -Math.cos(u.yaw) * u.v * dt
   u.spin -= u.v * dt / 0.42
   u.hit.x = u.x; u.hit.z = u.z
   u.rig.move(u.x, u.z, u.yaw, u.spin, 0)
  }

  // Tactical Roadblocks activate when wanted >= 1
  s.roadblocks = []
  for (const rb of this.roadblocks) {
   const show = s.stars >= 1
   rb.active = show
   rb.root.visible = show
   if (show) s.roadblocks.push({x: rb.x, z: rb.z})
   for (const pt of rb.parts) {
    if (!show) { pt.hit.r = 0; continue }
    if (pt.broken) {
     if (pt.life > 0) {
      pt.life -= dt
      pt.vy -= 9.81 * dt
      pt.mesh.position.x += pt.vx * dt
      pt.mesh.position.y = Math.max(0, pt.mesh.position.y + pt.vy * dt)
      pt.mesh.position.z += pt.vz * dt
      pt.mesh.rotation.x += dt * 4.5
      pt.mesh.rotation.z += dt * 3.2
     }
     continue
    }
    pt.hit.r = 0.72
    const d = Math.hypot(p.x - pt.hit.x, p.z - pt.hit.z)
    if (!s.foot && d < 2.25 && Math.abs(p.v) > 2.2) {
     pt.broken = true
     pt.hit.r = 0
     pt.life = 4.5
     pt.vx = -Math.sin(p.yaw) * Math.max(6, Math.abs(p.v)) + (Math.random() - 0.5) * 4
     pt.vy = 4.2 + Math.random() * 2.5
     pt.vz = -Math.cos(p.yaw) * Math.max(6, Math.abs(p.v)) + (Math.random() - 0.5) * 4
     e.audio.tone(180, 58, 0.25, 0.28, 'sawtooth')
     e.world.effects.burst(pt.hit.x, heightAt(pt.hit.x, pt.hit.z) + 0.6, pt.hit.z, 0, 2.5, 0, 0xffaa22, 0.45, 0.35, 6)
     e.notice('Smashed Police Roadblock!')
    }
   }
  }

  // 3. COW HERD ON ASPHALT
  const honking = e.play.horn > 0
  for (const c of this.cows) {
   const d = Math.hypot(c.x - px, c.z - pz)
   c.walker.root.visible = d < 120
   if (!c.walker.root.visible) { c.hit.r = 0; continue }
   let move = 0.2
   if (d < 16 && (honking || Math.abs(p.v) > 4)) {
    const pushDir = Math.sign(c.x - road(c.z) || 1)
    c.x += pushDir * dt * 1.45
    c.yaw = heading(c.yaw, pushDir > 0 ? -Math.PI / 2 : Math.PI / 2, dt * 4)
    move = 1.6
   } else {
    c.wanderPhase += dt * 0.35
    c.x += clamp(c.homeX + Math.sin(c.wanderPhase) * 1.3 - c.x, -dt * 0.4, dt * 0.4)
    c.yaw = heading(c.yaw, Math.cos(c.wanderPhase) > 0 ? -Math.PI / 2 : Math.PI / 2, dt * 1.5)
   }
   c.hit.x = c.x; c.hit.z = c.z; c.hit.r = 0.72
   c.walker.root.position.set(c.x, heightAt(c.x, c.z), c.z)
   c.walker.root.rotation.y = c.yaw
   c.walker.animate(move, dt)
  }

  // 4. VILLAGE WEDDING PROCESSION (BAARAT)
  const bDist = Math.hypot(this.baaratX - px, this.baaratZ - pz)
  s.baaratActive = bDist < 38
  this.baaratRoot.visible = bDist < 150
  if (this.baaratRoot.visible) {
   const bSpeed = honking && bDist < 20 ? 0.4 : 1.15
   this.baaratZ += this.baaratDir * bSpeed * dt
   if (this.baaratZ < 60) this.baaratDir = 1
   else if (this.baaratZ > 235) this.baaratDir = -1
   this.baaratX = road(this.baaratZ) + (mapId === 0 ? 1.8 : 0.6)
   this.baaratRoot.position.set(this.baaratX, heightAt(this.baaratX, this.baaratZ), this.baaratZ)
   this.baaratLight.intensity = bDist < 42 ? 18 + Math.sin(t * 9) * 8 : 0
   const palette = [0xff2e88, 0xffd500, 0x00e5ff, 0x4dff6b, 0xff6b00]
   for (let i = 0; i < this.baaratLights.length; i++) {
    const m = this.baaratLights[i].material as T.MeshBasicMaterial
    m.color.setHex(palette[(i + Math.floor(t * 6)) % palette.length])
   }
   for (const d of this.baaratDancers) {
    d.angle += dt * 1.1
    const dx = Math.cos(d.angle) * d.radius
    const dz = Math.sin(d.angle) * d.radius
    d.walker.root.position.set(dx, Math.abs(Math.sin(t * 7 + d.angle)) * 0.22, dz)
    d.walker.root.rotation.y = -d.angle + Math.PI / 2
    d.walker.animate(2.4, dt)
   }
   if (bDist < 28 && t > this.baaratNextBeat) {
    this.baaratNextBeat = t + 0.36
    e.audio.tone(138, 52, 0.19, 0.14 * (1 - bDist / 30), 'triangle')
   }
  }
 }

 dispose() {
  dispose(this.root)
 }
}
