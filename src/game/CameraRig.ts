import type {Vector3} from 'three'
import type {VehiclePhysics} from './VehiclePhysics'

// Check nearby obstacle cells along the camera line, not the entire world.
export function pullCamera(center:Vector3,desired:Vector3,p:VehiclePhysics){
 const dx=desired.x-center.x,dz=desired.z-center.z,dy=desired.y-center.y
 for(let i=2;i<=12;i++){
  const t=i/12,x=center.x+dx*t,z=center.z+dz*t
  for(const o of p.nearby(x,z))if((x-o.x)**2+(z-o.z)**2<(o.r+.25)**2&&Math.hypot(center.x-o.x,center.z-o.z)>o.r+.4){
   const f=Math.max(.13,(i-1.5)/12);desired.set(center.x+dx*f,center.y+dy*f+.3,center.z+dz*f);return
  }
 }
}

// AI Cinematic Director Camera: triggers 0.35x Slow-Motion + dramatic angle cuts
// on massive stunts, high-speed drifts, hard police crashes, or race victories.
export class CinematicDirector {
 timer = 0
 duration = 1.5
 scale = 1
 reason = ''
 angle = 0
 lastHitSerial = 0
 cooldown = 0

 trigger(_kind: string, reason: string, duration = 1.5, scale = 0.35) {
  if (this.cooldown > 0) return
  this.timer = duration
  this.duration = duration
  this.scale = scale
  this.reason = reason
  this.angle = (Math.random() < 0.5 ? 1 : -1) * (0.95 + Math.random() * 0.6)
  this.cooldown = 7.5
 }

 update(dt: number, p: VehiclePhysics, active: boolean) {
  this.cooldown = Math.max(0, this.cooldown - dt)
  if (!active) {
   this.timer = 0
   this.scale = 1
   this.reason = ''
   return 1
  }
  if (this.timer > 0) {
   this.timer = Math.max(0, this.timer - dt)
   if (this.timer <= 0) {
    this.scale = 1
    this.reason = ''
   }
   return this.scale
  }
  // Auto-detect dramatic moments
  if (p.damageSerial !== this.lastHitSerial) {
   this.lastHitSerial = p.damageSerial
   if (p.hitForce > 14.5) {
    this.trigger('crash', 'HEAVY IMPACT', 1.25, 0.35)
   }
  } else if (p.air > 0.62 && Math.abs(p.v) > 9) {
   this.trigger('jump', 'MEGA AIRTIME', 1.45, 0.38)
  } else if (Math.abs(p.side) > 8.5 && Math.abs(p.v) > 13 && p.surface === 'asphalt') {
   this.trigger('drift', 'DRIFT ACTION', 1.15, 0.48)
  }
  return 1
 }
}
