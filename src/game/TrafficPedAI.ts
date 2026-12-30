import * as T from 'three'
import {RoadRig,Walker,heading} from './Actors'
import type {Engine} from './Engine'
import {mapId,cityGrid} from './Maps'
import {heightAt,road} from './Terrain'
import {signalPhase} from './MapScenery'
import {clamp,vehicles} from './types'
type Car={rig:RoadRig,x:number,z:number,r:number,v:number,dir:number,axis:number,spin:number,active:boolean,respawn:number}
export class TrafficPedAI{
 root=new T.Group()
 cars:Car[]=[]
 people:{walker:Walker,x:number,z:number,r:number,baseX:number,baseZ:number,phase:number,active:boolean,fall:number}[]=[]
 near?:Car;alert=0;lastHit=0;quiet=0;clock=0;taxiStage=0;taxiX=0;taxiZ=0
 constructor(public e:Engine){
  e.scene.add(this.root)
  if(mapId!==0)return
  const ids=[6,7,8,9,5,0,11,10,13,12,14,2,4]
  for(let i=0;i<40;i++){
   const rig=new RoadRig(ids[i%ids.length]),a={rig,x:0,z:0,r:0,v:0,dir:i%2?1:-1,axis:i%3?0:1,spin:0,active:false,respawn:0}
   this.root.add(rig.root);rig.root.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false});rig.root.visible=false;this.cars.push(a);e.physics.dynamic.push(a)
  }
  for(let i=0;i<72;i++){
   const walker=new Walker(false,[0x857754,0x6e777c,0xa75039,0x71886c,0xd6c4a0][i%5])
   const a={walker,x:0,z:0,r:0,baseX:0,baseZ:0,phase:i*2.2,active:false,fall:0}
   walker.root.visible=false;walker.root.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false});this.root.add(walker.root);this.people.push(a);e.physics.dynamic.push(a)
  }
 }
 activate(a:Car,i:number,x:number,z:number){
  const axis=a.axis,along=(axis?x:z)+(i%2?1:-1)*(65+(i*23)%105)
  const across=Math.round((axis?z:x)/cityGrid)*cityGrid+((i%5)-2)*cityGrid+2.3*a.dir
  a.x=axis?along:across;a.z=axis?across:along
  if(Math.abs(a.x)>410||Math.abs(a.z)>410){a.x=clamp(a.x,-390,390);a.z=clamp(a.z,-390,390)}
  a.active=true;a.v=0;a.r=Math.max(.5,vehicles[a.rig.id].track*.65);a.rig.root.visible=true
 }
 take(){
  const a=this.near
  if(!a||!a.active||a.v>3)return false
  const e=this.e,p=e.physics,id=a.rig.id,loc:[number,number]=[a.x,a.z],yaw=a.rig.root.rotation.y
  a.r=0;a.active=false;a.respawn=e.time+10;a.rig.root.visible=false
  if(!e.select(id,loc,yaw)){a.active=true;a.r=Math.max(.5,vehicles[id].track*.65);a.respawn=0;a.rig.root.visible=true;return false}
  if(e.profileData.police){this.alert=Math.min(3,this.alert+1);this.quiet=0}
  const driver=this.people.find(a=>!a.active||Math.hypot(a.x-loc[0],a.z-loc[1])>80)
  if(driver){driver.baseX=driver.x=loc[0]+2.4;driver.baseZ=driver.z=loc[1];driver.active=true;driver.fall=.6}
  e.notice('Driving '+vehicles[id].name);this.near=undefined;return true
 }
 update(dt:number){
  const e=this.e,s=e.state,p=e.physics
  if(mapId!==0)return
  const enabled=e.profileData.life,center=s.foot?e.play.person.root.position:p,n=[18,26,36,40][s.quality],count=[26,40,60,72][s.quality],rad=[150,165,180,180][s.quality]
  this.root.visible=enabled
  let nearest=4.8;this.near=undefined
  if(e.profileData.police&&p.damageSerial!==this.lastHit&&p.hitForce>12){this.alert=Math.min(3,this.alert+1);this.quiet=0}
  this.lastHit=p.damageSerial
  if(!e.profileData.police||Math.hypot(p.x+8,p.z-137)<6)this.alert=0
  if(this.alert&&Math.abs(p.v)>12&&(this.quiet+=dt)>35){this.alert--;this.quiet=0}
  s.stars=this.alert
  for(let i=0;i<this.cars.length;i++){
   const a=this.cars[i],dist=Math.hypot(center.x-a.x,center.z-a.z)
   if(!enabled||i>=n||e.time<a.respawn){a.r=0;a.active=false;a.rig.root.visible=false;continue}
   if(!a.active||dist>rad+30||Math.max(Math.abs(a.x),Math.abs(a.z))>439)this.activate(a,i,center.x,center.z)
   const axis=a.axis,along=axis?a.x:a.z,phase=(along+cityGrid*.5)%cityGrid,intersection=Math.abs(along-Math.round(along/cityGrid)*cityGrid)
   const offset=along-Math.round(along/cityGrid)*cityGrid;let stop=intersection<12&&intersection>4&&offset*a.dir<0&&signalPhase(e.time)!==axis
   const dx=axis?a.dir:0,dz=axis?0:a.dir
   if(Math.hypot(a.x+dx*5-center.x,a.z+dz*5-center.z)<6)stop=true
   for(const b of this.cars)if(b!==a&&b.active&&Math.hypot(a.x+dx*5-b.x,a.z+dz*5-b.z)<4){stop=true;break}
   let target=stop?0:vehicles[a.rig.id].max*.24
   // Indian Road Chaos: Auto-rickshaws cut across lanes; bikes weave through traffic!
   if(a.rig.id===9){
    const weave=Math.sin(e.time*1.3+i*2.1)*1.45*dt
    if(axis)a.z+=weave;else a.x+=weave
   }else if(a.rig.id===10||a.rig.id===23){
    const weave=Math.sin(e.time*2.2+i*1.7)*2.1*dt
    if(axis)a.z+=weave;else a.x+=weave
   }else if(a.rig.id===12&&Math.hypot(a.x-center.x,a.z-center.z)<14&&e.play.horn>0&&Math.sin(e.time*6+i)>.95){
    e.audio.tone(175,148,.28,.08,'sawtooth')
   }
   if(a.rig.id===14&&this.alert>0&&!s.foot){
    const d=Math.hypot(p.x-a.x,p.z-a.z)
    if(intersection<3&&d<140){a.axis=Math.abs(p.x-a.x)>Math.abs(p.z-a.z)?1:0;a.dir=(a.axis?p.x-a.x:p.z-a.z)>0?1:-1}
    if(d>9&&d<140&&!stop)target=Math.min(14,Math.max(6,Math.abs(p.v)+2))
    a.rig.lamp.color.setHex(Math.sin(e.time*11)>0?0xff2720:0x377cff)
   }else a.rig.lamp.color.setHex(s.weather===3?0xffefb0:0xc9bfa1)
   a.v+=clamp(target-a.v,-dt*10,dt*4);a.x+=dx*a.v*dt;a.z+=dz*a.v*dt;a.spin-=a.v*dt/.38
   a.rig.move(a.x,a.z,axis?-a.dir*Math.PI/2:a.dir>0?Math.PI:0,a.spin,0)
   a.rig.root.visible=Math.hypot(center.x-a.x,center.z-a.z)<rad
   if(s.foot&&a.v<3){const d=Math.hypot(center.x-a.x,center.z-a.z);if(d<nearest){nearest=d;this.near=a}}
  }
  for(let i=0;i<this.people.length;i++){
   const a=this.people[i],d=Math.hypot(center.x-a.x,center.z-a.z)
   if(!enabled||i>=count){a.active=false;a.r=0;a.walker.root.visible=false;continue}
   if(!a.active||d>rad){a.active=true;a.baseX=Math.round(center.x/80)*80+(i%5-2)*80+6.5;a.baseZ=center.z+(i%9-4)*22;a.x=a.baseX;a.z=a.baseZ}
   const time=e.time+a.phase
   const danger=Math.hypot(p.x-a.x,p.z-a.z)<4.8&&!s.foot
   if(danger&&Math.abs(p.v)>2.5)a.fall=1.6
   a.fall=Math.max(0,a.fall-dt)
   const jumpY=a.fall>1.1?Math.sin((a.fall-1.1)*Math.PI*2)*.42:0
   a.x+=clamp(a.baseX+(danger?Math.sign(a.x-p.x||1)*3.6:0)-a.x,-dt*3.2,dt*3.2)
   a.z=a.baseZ+Math.sin(time*.13)*12
   const b=a.walker.root;b.position.set(a.x,heightAt(a.x,a.z)+jumpY,a.z);b.rotation.y=Math.cos(time*.13)>0?Math.PI:0;b.rotation.z=a.fall>.4?Math.min(1.35,a.fall*1.2):0
   if(danger&&a.fall>.4&&a.walker.limbs.length>=4){a.walker.limbs[2].rotation.x=-2.2;a.walker.limbs[3].rotation.x=-2.2+Math.sin(e.time*18)*.4}
   b.visible=Math.hypot(center.x-a.x,center.z-a.z)<rad;a.r=b.visible&&!a.fall?.25:0;a.walker.animate(a.fall?0:1.5,dt)
  }
  if(s.foot&&this.near)s.near='Take '+vehicles[this.near.rig.id].name
  if(s.car===8&&!s.foot){
   if(!this.taxiStage){this.taxiX=Math.round(p.x/80)*80+3;this.taxiZ=Math.round(p.z/80)*80+20;this.taxiStage=1}
   s.cityTask=(this.taxiStage===1?'Pick up fare':'Drop off fare')+' · '+Math.round(Math.hypot(p.x-this.taxiX,p.z-this.taxiZ))+' m'
   s.cityTargetX=this.taxiX;s.cityTargetZ=this.taxiZ
   if(Math.hypot(p.x-this.taxiX,p.z-this.taxiZ)<5&&Math.abs(p.v)<1.5){if(this.taxiStage===1){this.taxiX+=this.taxiX>300?-80:80;this.taxiZ+=this.taxiZ>300?-60:60;this.taxiStage=2;e.notice('Passenger aboard')}else{this.taxiStage=0;e.play.jobs.pay(320,'Taxi fare')}}
  }
 }
}
