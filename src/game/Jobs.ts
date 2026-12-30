import {isRampur} from './Maps'
import * as T from 'three'
import {box,group,paint,plain,cyl,ring,bake,mesh,rod} from './Parts'
import {DRIVE_LIMIT} from './Regions'
import {heightAt,jumps,onBridge} from './Terrain'
import {cargo,payouts} from './Profile'
import {label,heading,write} from './Actors'
import {clamp,type Point,type Obstacle} from './types'
import type {Engine} from './Engine'
const destinations:Point[]=[[68,54],[-72,57],[39,-30],[66,-83]]
const up=new T.Vector3(0,1,0)
function marker(parent:T.Object3D,x:number,z:number,name:string,col:number,r=3){
 const m=group(parent,x,heightAt(x,z)+.22,z)
 ring(m,plain(col),0,0,0,r,.072).rotation.x=Math.PI/2
 label(m,3,name,4);return m
}
export class Jobs{
 root=new T.Group();trailer=group(this.root,8.8,heightAt(8.8,151),151)
 items:T.Group[]=[];wheels:T.Group[]=[]
 attached=false;load=0;remaining=1;lastRoll=0;award=0
 goal=marker(this.root,68,54,'Unload here',0xffb436,5)
 title=label(this.trailer,2.89,'T · Cargo')
 cable=cyl(this.root,paint(0x939296,.72),0,0,0,.028,1,6)
 anchor?:Obstacle;length=0;dir=new T.Vector3()
 debris:{mesh:T.Mesh,hit:Obstacle,done:boolean}[]=[]
 pit=marker(this.root,21,-79,'Clear debris here',0xff6c17,5)
 airtime=0;launch=0;bonus=0;track=-1
 constructor(public e:Engine){
  const b=this.trailer,iron=paint(0x203138),wood=paint(0xb8884e),red=paint(0xc94a22),rubber=paint(0x16191b)
  box(b,iron,0,.68,0,2.02,.24,3.34)
  for(const s of [-1,1]){
   box(b,red,s*.983,1.066,0,.089,.731,3.36)
   box(b,red,0,1.066,s*1.651,1.98,.731,.121)
   rod(b,iron,[s*.87,.56,-1.36],[0,.49,-2.71],.077)
   for(const z of [-.66,.66]){
    const wheel=group(b,s*1.062,.409,z)
    cyl(wheel,rubber,0,0,0,.419,.271,16).rotation.z=Math.PI/2
    box(wheel,wood,s*.15,0,0,.044,.52,.13)
    bake(wheel);this.wheels.push(wheel)
   }
  }
  bake(b)
  const sack=paint(0xcfa864)
  for(let i=0;i<4;i++){
   const g=group(b);this.items.push(g)
   if(i===0)for(let k=0;k<75;k++)box(g,red,(k%5-2)*.359,.917+Math.floor(k/25)*.227,(Math.floor(k/5)%5-2)*.604,.34,.218,.581)
   if(i===1)for(let k=0;k<16;k++)box(g,sack,(k%2-.5)*.91,1.024+Math.floor(k/8)*.422,(Math.floor(k/2)%4-1.5)*.777,.87,.445,.745,.178)
   if(i===2)mesh(g,new T.SphereGeometry(.99,14,8),sack,0,1,0).scale.set(.94,.57,1.56)
   if(i===3)for(let k=0;k<8;k++)cyl(g,wood,(k%4-1.5)*.441,1.041+.425*Math.floor(k/4),0,.216,3.15,10).rotation.x=Math.PI/2
   bake(g)
  }
  for(let i=0;i<4;i++){
   const x=10+i*1.7,z=-73-i%2*3
   const obj=i%2?cyl(this.root,wood,x,0,z,.47,2,9):mesh(this.root,new T.DodecahedronGeometry(.92),paint(0x5b5149),x,0,z)
   if(i%2)obj.rotation.z=Math.PI/2
   obj.position.y=heightAt(x,z)+.48
   const hit={x,z,r:isRampur?.87:0};this.debris.push({mesh:obj,hit,done:false});e.physics.dynamic.push(hit)
  }
  for(const [x,z] of jumps)marker(this.root,x,z,'Air time + ₹250',0x67ddfa,3.3)
  this.goal.visible=this.cable.visible=false
  this.refresh()
 }
 refresh(){
  if(this.attached)return
  this.load=this.e.profileData.load
  for(let i=0;i<4;i++)this.items[i].visible=i===this.load
  write(this.title,'T · '+cargo[this.load])
 }
 pay(value:number,why:string){
  const a=this.e.profileData;a.cash+=value;a.save();this.e.notice(why+' + ₹'+value);this.e.audio.tone(549,938,.36,.17)
 }
 hitch(){
  const p=this.e.physics,t=this.trailer.position
  if(this.attached){this.detach();this.e.notice('Trolley parked');return}
  if(Math.hypot(t.x-p.x,t.z-p.z)>7.6||Math.abs(p.v)>2){this.e.notice('Stop by the trolley · 9, 151');return}
  this.attached=true;this.goal.visible=true;this.title.visible=false
  const [x,z]=destinations[this.load];this.goal.position.set(x,heightAt(x,z)+.27,z)
  this.trailer.rotation.y=p.yaw
  t.x=p.x+Math.sin(p.yaw)*5;t.z=p.z+Math.cos(p.yaw)*5
  this.e.notice('Deliver '+cargo[this.load]+' · ₹'+payouts[this.load])
 }
 detach(){
  this.goal.visible=this.attached=false;this.title.visible=true;this.e.physics.load=0
 }
 unhook(){
  this.anchor=undefined;this.cable.visible=false;this.e.physics.pullX=this.e.physics.pullZ=0
 }
 winch(){
  if(this.anchor){this.unhook();this.e.notice('Winch released');return}
  const p=this.e.physics;let best=25
  for(const o of p.nearby()){
   if(!o.anchor)continue
   const d=Math.hypot(p.x-o.x,p.z-o.z)
   if(d<best){best=d;this.anchor=o}
  }
  this.length=best;this.e.notice(this.anchor?'Attached · hold Z to reel':'No anchor within 25 m')
 }
 update(dt:number){
  const e=this.e,p=e.physics,a=this.anchor,s=e.state
  if(a){
   const dx=a.x-p.x,dz=a.z-p.z,d=Math.max(.01,Math.hypot(dx,dz))
   if(e.input.has('KeyZ'))this.length=Math.max(1.3,this.length-dt*3.2)
   const force=clamp((d-this.length)*7,0,7.5)
   p.pullX=dx/d*force;p.pullZ=dz/d*force
   const dy=heightAt(a.x,a.z)-p.y-.3
   this.dir.set(dx,dy,dz);this.cable.scale.y=this.dir.length()
   this.cable.position.set(p.x+dx/2,p.y+.7+dy/2,p.z+dz/2)
   this.cable.quaternion.setFromUnitVectors(up,this.dir.normalize());this.cable.visible=true
   if(d>32)this.unhook()
  }
  if(this.attached){
   const t=this.trailer,b=t.position
   const reach=p.car===3?3.93:2.24
   const x=p.x+reach*Math.sin(p.yaw),z=p.z+reach*Math.cos(p.yaw)
   const angle=Math.atan2(b.x-x,b.z-z)
   const yaw=heading(p.yaw,angle,Math.min(1,1.44/Math.max(.001,Math.abs(Math.atan2(Math.sin(angle-p.yaw),Math.cos(angle-p.yaw))))))
   const sn=Math.sin(yaw),cs=Math.cos(yaw)
   const nx=x+2.71*sn,nz=z+2.71*cs
   if(Math.max(Math.abs(nx),Math.abs(nz))>DRIVE_LIMIT){this.detach();e.notice('Trolley detached at boundary');return}
   for(const w of this.wheels)w.rotation.x-=dt*p.v/.419
   b.set(nx,heightAt(nx,nz),nz)
   const roll=Math.atan2(heightAt(nx+cs,nz-sn)-heightAt(nx-cs,nz+sn),2)-p.lateral*.046
   t.rotation.set(Math.atan2(heightAt(x,z)-b.y,2.71),yaw,roll,'YXZ')
   p.load=450+(this.load===0?1350:this.load===1?810:this.load===2?1730:1580)*this.remaining
   if(Math.abs(roll)>.41||p.impact>.36){
    this.remaining=Math.max(.2,this.remaining-dt*.19)
    this.items[this.load].scale.y=this.remaining
    s.warning='Load slipping · slow down'
   }
   const d=Math.hypot(b.x-this.goal.position.x,b.z-this.goal.position.z)
   if(d<6&&Math.abs(p.v)<2){
    this.pay(Math.round(payouts[this.load]*this.remaining),cargo[this.load])
    this.detach();this.items[this.load].scale.y=this.remaining=1
    t.position.set(8.8,heightAt(8.8,151),151);t.rotation.set(0,0,0);this.refresh()
   }
  }
  const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw)
  for(const o of this.debris){
   if(o.done)continue
   const h=o.hit,dx=h.x-p.x,dz=h.z-p.z,front=-dx*sn-dz*cs
   const pushing=p.car===3&&p.lift<.43&&front>1.9&&front<5.05&&Math.abs(dx*cs-dz*sn)<1.95
   h.r=pushing?0:.87
   if(pushing&&p.v>0){
    const step=dt*p.v*1.08
    h.x-=step*sn;h.z-=step*cs
    o.mesh.position.set(h.x,heightAt(h.x,h.z)+.48+p.lift*.9,h.z);o.mesh.rotation.x+=step*.5
    if(Math.hypot(h.x-21,h.z+79)<5){o.done=true;h.r=0;this.pay(450,'Shortcut cleared');this.award++;if(this.award===4)this.pit.visible=false}
   }
  }
  this.bonus-=dt
  for(let i=0;i<jumps.length;i++)if(Math.hypot(jumps[i][0]-p.x,jumps[i][1]-p.z)<4&&p.v>6)this.launch=1.4
  this.launch-=dt
  if(this.airtime>.13&&!p.air&&this.launch>0&&this.bonus<0){
   this.pay(250,'Air time');this.bonus=12
  }
  this.airtime=p.air
 }
}
