import * as T from 'three'
import {heightAt} from './Terrain'
import type {Vehicle} from './Vehicles'
import type {VehiclePhysics} from './VehiclePhysics'
import {box,paint,group} from './Parts'
export class DamageSystem{
 serial=0;lastHull=100;activeId=-1
 debris=Array.from({length:25},()=>({root:new T.Group(),v:new T.Vector3(),spin:new T.Vector3(),life:0}))
 cursor=0
 constructor(scene:T.Scene){
  for(const d of this.debris){box(d.root,paint(0x45484a,.5,.55),0,0,0,.52,.14,.18,.02);d.root.visible=false;scene.add(d.root)}
 }
 repair(car:Vehicle,p:VehiclePhysics){for(const g of car.breakables){g.visible=true;g.rotation.set(0,0,0)}for(const g of car.damageParts)g.visible=false;car.lightDamage=0;car.dentForce.value=0;p.alignment=0}
 update(dt:number,car:Vehicle,p:VehiclePhysics){
  if(this.activeId!==car.id){this.activeId=car.id;this.lastHull=p.hull;this.serial=p.damageSerial}
  if(p.hull>this.lastHull+1&&p.hull>=99)this.repair(car,p)
  this.lastHull=p.hull
  if(p.damageSerial!==this.serial){
   this.serial=p.damageSerial
   const idx=Math.abs(p.hitX)>Math.abs(p.hitZ)?(p.hitX>0?3:1):(p.hitZ>0?2:0)
   const part=car.breakables[idx];car.dent.value.set(-p.hitX*car.s.track*.5,car.s.r[0]+.45,-p.hitZ*(car.s.base*.5+.45));car.dentForce.value=Math.min(.22,car.dentForce.value+p.hitForce*.008)
   if(part&&p.hitForce>5){
    part.rotation.z+=.15*Math.sign(p.hitX||1)
    if(p.hitForce>10&&part.visible){
     part.visible=false;const d=this.debris[this.cursor++%this.debris.length];d.root.visible=true;d.root.position.copy(part.getWorldPosition(d.root.position));d.root.rotation.copy(car.root.rotation);d.life=7;d.v.set(p.hitX*2,Math.min(4,p.hitForce*.15),p.hitZ*2);d.spin.set(2,4,-2)
    }
   }
   if(p.hitForce>15&&car.breakables[5])car.breakables[5].rotation.x=.55;if(p.hull<50&&p.hitForce>10){car.damageParts[0].visible=true;if(Math.abs(p.hitZ)>.45)car.lightDamage=Math.min(2,car.lightDamage+1)}
  }
  for(const d of this.debris){if(d.life<=0)continue;d.life-=dt;if(d.life<=0){d.root.visible=false;continue}d.v.y-=9.81*dt;d.root.position.addScaledVector(d.v,dt);d.root.rotation.x+=d.spin.x*dt;d.root.rotation.z+=d.spin.z*dt
   const floor=heightAt(d.root.position.x,d.root.position.z)+.11;if(d.root.position.y<floor){d.root.position.y=floor;d.v.y=Math.abs(d.v.y)*.28;d.v.x*=.89;d.v.z*=.89;d.spin.multiplyScalar(.91)}
  }
 }
}
