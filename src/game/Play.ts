import {isTractor} from './VehicleRegistry'
import {walkRate,exitPoint} from './OnFootController'
import {isRampur,mapId,maps} from './Maps'
import * as T from 'three'
import type {Engine} from './Engine'
import {Walker,RoadRig,heading} from './Actors'
import {Jobs} from './Jobs'
import {box,paint,bake,group} from './Parts'
import {heightAt,road,bridgeZ,deck,onBridge} from './Terrain'
import {vehicles,spawn,parkingBays,clamp,type Obstacle,type Point} from './types'
import {cargo} from './Profile'
import {DRIVE_LIMIT} from './Regions'

const bays=parkingBays
const fleetDistance=[55,75,95,120]
const people:Point[]=[[-7,158],[-6,162],[-7,166],[70,51],[78,55],[-338,194],[247,134]]
const bearing=(x:number,z:number)=>Math.atan2(x,z)
export class Play{
 person=new Walker()
 jobs:Jobs
 fleet=new T.Group()
 bays=bays.map(([x,z],id)=>({x,z,yaw:0,r:1.65,id,rig:new RoadRig(id),fuel:100,hull:100,dirt:0}))
 truck=new RoadRig(12);auto=new RoadRig(9)
 traffic=[{x:0,z:209,r:1.68,dir:-1,v:0,rig:this.truck},{x:0,z:31,r:1.19,dir:1,v:0,rig:this.auto}]
 pedestrians=people.map(([x,z],i)=>({x,z,hit:{x,z,r:0},walker:new Walker(i>=3,i===0?0xc4a275:i===1?0x587283:i===4?0x454442:i===5?0xb9ad98:0x986341)}))
 life=new T.Group()
 exitScratch:Point=[0,0];near=-1;horn=0;service=false;jumpY=0;jumpVelocity=0;nextCreak=0;nextMoo=0;cycle=0;storm=0;flash=new T.PointLight(0xcadfff,0,125)
 constructor(public e:Engine){
  const p=e.physics
  this.jobs=new Jobs(e)
  e.scene.add(this.person.root,this.fleet,this.life,this.jobs.root,this.flash)
  this.person.root.visible=this.fleet.visible=this.jobs.root.visible=this.life.visible=false
  for(const a of this.bays){
   this.fleet.add(a.rig.root);p.dynamic.push(a);a.r=0
  }
  for(const t of this.traffic){this.life.add(t.rig.root);p.dynamic.push(t);t.r=0}
  for(const n of this.pedestrians){this.life.add(n.walker.root);p.dynamic.push(n.hit)}
  const bridge=group(e.scene);bridge.visible=isRampur;const brown=paint(0x70452b),tan=paint(0x996337)
  for(let k=0;k<56;k++){
   const z=bridgeZ-13.75+k*.5
   box(bridge,k%3?brown:tan,0,deck(z)-.087,z,3.05,.176,.485).rotation.x=.006*(z-bridgeZ)
   if(k%7===0)for(const side of [-1,1])box(bridge,brown,1.44*side,deck(z)-1.4,z,.14,3.2,.22)
  }
  bake(bridge)
 }
 reset(){
  const s=this.e.state
  this.jobs.unhook();this.jobs.detach();this.person.root.visible=s.foot=false;this.jumpY=this.jumpVelocity=0
  for(const a of this.bays){a.x=bays[a.id][0];a.z=bays[a.id][1];a.yaw=0;a.r=0}
  this.fleet.visible=this.life.visible=this.jobs.root.visible=false
  for(const t of this.traffic)t.r=0;for(const a of this.pedestrians)a.hit.r=0
 }
 park(){
  const p=this.e.physics,a=this.bays[p.car]
  a.x=p.x;a.z=p.z;a.yaw=p.yaw;a.fuel=p.fuel;a.hull=p.hull;a.dirt=p.dirt
 }
 arrange(){
  const e=this.e,p=e.physics
  this.fleet.visible=true;this.jobs.root.visible=isRampur
  for(const a of this.bays){
   a.r=a.id===p.car?0:Math.max(.55,vehicles[a.id].track*.65)
   a.rig.root.visible=a.r>0
   a.rig.move(a.x,a.z,a.yaw,0,0)
   a.rig.root.rotation.x=Math.atan((heightAt(a.x,a.z-1)-heightAt(a.x,a.z+1))*.5)
  }
 }
 clear(x:number,z:number){
  const p=this.e.physics
  if(Math.abs(x)>DRIVE_LIMIT||Math.abs(z)>DRIVE_LIMIT)return false
  for(const a of this.bays){
   const dx=x-a.x,dz=z-a.z,sn=Math.sin(a.yaw),cs=Math.cos(a.yaw)
   if(Math.abs(dx*cs-dz*sn)<vehicles[a.id].track*.5+.4&&Math.abs(dx*sn+dz*cs)<vehicles[a.id].length*.5+.4)return false
  }
  for(const o of p.nearby(x,z))if((x-o.x)**2+(z-o.z)**2<(o.r+.37)**2)return false
  if(this.e.profileData.life)for(const t of this.traffic){
   if(Math.abs(x-t.x)<1.48&&Math.abs(z-t.z)<(t.rig===this.truck?3.31:1.73))return false
  }
  for(const o of p.dynamic)if(o.r>0&&Math.hypot(o.x-x,o.z-z)<o.r+.36)return false
  const t=this.jobs.trailer.position
  return !isRampur||Math.hypot(x-t.x,z-t.z)>2
 }
 enter(){
  const e=this.e,p=e.physics,s=e.state,b=this.person.root
  if(!s.foot){
   if(Math.hypot(p.v,p.side)>1.38){e.notice('Slow to walking speed');return}
   this.park()
   for(let k=0;k<20;k++){
    const [x,z]=exitPoint(p.x,p.z,p.yaw,k,Math.max(2.33,p.spec.track*.8+1),this.exitScratch)
    if(!this.clear(x,z))continue
    this.jobs.unhook();p.v=p.side=p.omega=p.throttle=0
    b.position.set(x,heightAt(x,z),z);b.rotation.y=p.yaw
    s.warning='';this.jumpY=this.jumpVelocity=0;e.orbit=p.yaw;e.elevation=.28;b.visible=s.foot=true;e.active.doorOpen=true;s.cam=0;e.input.clear();this.walk(0);return
   }
   e.notice('No safe exit here')
  }else if(this.near>=0){
   const a=this.bays[this.near]
   if(a.id===p.car){b.visible=s.foot=false;s.near='';e.active.doorOpen=false;e.input.clear();e.snap=true}else e.select(a.id,[a.x,a.z],a.yaw)
  }else e.notice('Walk closer to a parked vehicle')
 }
 jump(){if(this.jumpY<=.001&&this.jumpVelocity<=0){this.jumpVelocity=3.45}}
 walk(dt:number){
  const e=this.e,b=this.person.root,pos=b.position,k=e.input
  const f=+(k.has('KeyW')||k.has('ArrowUp'))-+(k.has('KeyS')||k.has('ArrowDown')),r=+(k.has('KeyD')||k.has('ArrowRight'))-+(k.has('KeyA')||k.has('ArrowLeft'))
  const rate=walkRate(k.has('ShiftLeft')||k.has('ShiftRight'))
  const speed=rate/Math.max(1,Math.hypot(f,r)),sn=Math.sin(e.orbit),cs=Math.cos(e.orbit)
  const ox=pos.x,oz=pos.z,dx=(r*cs-f*sn)*dt*speed,dz=(-f*cs-r*sn)*dt*speed,ground=heightAt(pos.x,pos.z)
  if(f||r){
   b.rotation.y=heading(b.rotation.y,bearing(-dx,-dz),dt*14)
   if(this.clear(pos.x+dx,pos.z)&&Math.abs(heightAt(pos.x+dx,pos.z)-ground)<.56)pos.x+=dx
   if(this.clear(pos.x,pos.z+dz)&&Math.abs(heightAt(pos.x,pos.z+dz)-ground)<.56)pos.z+=dz
  }
  if(this.jumpY>0||this.jumpVelocity>0){this.jumpVelocity-=9.81*dt;this.jumpY=Math.max(0,this.jumpY+this.jumpVelocity*dt);if(!this.jumpY)this.jumpVelocity=0}
  pos.y=heightAt(pos.x,pos.z)+this.jumpY
  this.person.animate(dt>0?Math.hypot(pos.x-ox,pos.z-oz)/dt:0,dt,this.jumpY>0?"Jump":undefined)
  this.near=-1;let best=4.6
  for(const a of this.bays){const d=Math.hypot(a.x-pos.x,a.z-pos.z);if(d<best){best=d;this.near=a.id}}
  e.state.near=this.near<0?'':vehicles[this.near].name
 }
 update(dt:number){
  const e=this.e,p=e.physics,s=e.state,u=e.profileData,pos=s.foot?this.person.root.position:e.active.root.position
  const limit=fleetDistance[e.state.quality]
  for(const a of this.bays)a.rig.root.visible=a.r>0&&Math.abs(a.z-pos.z)<limit&&Math.abs(a.x-pos.x)<limit
  this.life.visible=u.life;this.horn-=dt
  for(const t of this.traffic){
   const enabled=isRampur&&u.life&&(t.rig===this.truck||s.quality>=1)
   t.r=enabled?(t.rig===this.truck?1.69:1.03):0;t.rig.root.visible=enabled
   if(!enabled)continue
   const ahead=t.z+Math.sign(t.dir)*5
   let wait=Math.hypot(t.x-pos.x,ahead-pos.z)<7||Math.hypot(t.x-p.x,ahead-p.z)<7||this.horn>0&&Math.hypot(pos.x-t.x,pos.z-t.z)<33
   for(const bay of this.bays)if(bay.r&&Math.hypot(t.x-bay.x,ahead-bay.z)<6)wait=true
   t.v+=clamp((wait?0:t.rig===this.truck?8:6)-t.v,-dt*13,dt*3)
   t.z+=t.dir*t.v*dt
   if(t.z<12)t.dir=1;else if(t.z>690)t.dir=-1
   t.x=road(t.z)+t.dir*2.05
   const yaw=Math.atan(road(t.z+.5)-road(t.z-.5))+(t.dir>0?Math.PI:0)
   t.rig.move(t.x,t.z,yaw,-e.time*t.v*2,0)
   t.rig.root.visible=Math.abs(t.z-pos.z)<95
  }
  for(const a of this.pedestrians){
   const b=a.walker.root,dist=Math.hypot(a.x-pos.x,a.z-pos.z)
   b.visible=isRampur&&u.life&&dist<57&&(s.quality>=1||a.walker.cattle);if(!b.visible){a.hit.r=0;continue}
   if(!b.position.z)b.position.set(a.x,0,a.z)
   const target=a.x+(dist<7||dist<15&&this.horn>0?Math.sign(a.x-pos.x)*2.1:0)
   const dx=clamp(target-b.position.x,-dt*1.45,dt*1.45)
   b.position.x+=dx;b.position.z=a.z+Math.sin(e.time*.63+a.x)*.79;b.position.y=heightAt(b.position.x,b.position.z)
   b.rotation.y=dx?Math.sign(-dx)*1.57:Math.cos(e.time*.63+a.x)>0?Math.PI:0
   a.walker.animate(dx?1.7:.43,dt)
   a.hit.x=b.position.x;a.hit.z=b.position.z;a.hit.r=a.walker.cattle?.70:.28
   if(a.walker.cattle&&dist<22&&e.time>this.nextMoo){this.nextMoo=e.time+17;e.audio.moo()}
  }
  if(u.cycle&&(this.cycle+=dt)>110){
   this.cycle=0;e.configure(s.weather===0?3:s.weather===3?4:s.weather===4?2:0,s.quality)
  }
  this.flash.intensity*=Math.exp(-dt*16)
  if(s.weather===1&&(this.storm+=dt)>12){
   this.storm=-Math.random()*12;this.flash.position.copy(pos);this.flash.position.y+=18;this.flash.intensity=4200
   e.audio.thunder(350+Math.random()*2200)
  }
  if(onBridge(pos.x,pos.z)&&(s.foot||Math.abs(p.v)>.2)&&e.time>this.nextCreak){this.nextCreak=e.time+.58;e.audio.tone(307,94,.38,.087,'triangle')}
  if(s.foot){this.walk(dt);return}
  s.warning=p.stalled?'Engine flooded · winch or R':p.intake>.2?'Intake submerged · keep moving':''
  if(isRampur)this.jobs.update(dt)
  const inside=Math.hypot(p.x+8,p.z-137)<3.5
  if(inside&&!this.service&&Math.abs(p.v)<1.65){this.serviceVehicle();this.service=true}
  if(!inside)this.service=false
 }
 serviceVehicle(explicit=false){
  const e=this.e,p=e.physics,u=e.profileData
  if(e.state.foot||Math.hypot(p.x+8,p.z-137)>3.5||Math.hypot(p.v,p.side)>1.65){
   if(explicit)e.notice('Stop in the green service ring');return
  }
  const price=Math.ceil((100-p.fuel)*1.4+(100-p.hull)*2+p.dirt*30)
  if(u.cash>=price){u.cash-=price;u.save();p.fuel=p.hull=100;p.dirt=0;e.damage.repair(e.active,p);e.audio.serviceSFX();e.notice('Service · ₹'+price)}
  else {p.fuel=Math.max(25,p.fuel);p.hull=Math.max(35,p.hull);p.dirt=0;e.audio.serviceSFX();e.notice('Free emergency reserve')}
  p.stalled=false;p.intake=0
 }
 status(){
  const j=this.jobs,s=this.e.state,p=this.e.physics
  s.cable=!!j.anchor;s.cash=this.e.profileData.cash
  s.targetX=j.attached?j.goal.position.x:j.trailer.position.x;s.targetZ=j.attached?j.goal.position.z:j.trailer.position.z
  s.delivery=j.attached
  if(!isRampur){s.job='';return}
  if(s.foot){s.job='';return}
  if(j.attached){
   const t=j.goal.position
   s.job=cargo[j.load]+' '+Math.round(j.remaining*100)+'% · '+Math.round(Math.hypot(t.x-p.x,t.z-p.z))+' m · '+(t.z<p.z?'N':'S')+(t.x<p.x?'E':'W')
  }else if(!s.foot&&isTractor(p.car)&&Math.hypot(p.x-j.trailer.position.x,p.z-j.trailer.position.z)<7.6)s.job='T · Hitch '+cargo[j.load]
  else s.job=p.car===3&&j.award<4?'Clear shortcut · 13, −76 · '+j.award+'/4':''
 }
}
