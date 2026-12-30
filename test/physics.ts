import {VehiclePhysics} from '../src/game/VehiclePhysics'
import {getTerrainSample,heightAt,setWet} from '../src/game/Terrain'
import {DRIVE_LIMIT} from '../src/game/Regions'
import {spawn,vehicles,rng,type Point} from '../src/game/types'
function check(ok:boolean,msg:string){if(!ok)throw Error(msg)}
const dt=1/120,p=new VehiclePhysics(),random=rng(3)
const run=(n:number,...keys:string[])=>{const held=new Set(keys);for(let i=0;i<n;i++)p.step(dt,held)}
for(let i=0;i<vehicles.length;i++){
 p.car=i;p.awd=['4WD','6WD'].includes(p.spec.drivetrain);p.fuel=100;p.hull=100
 for(const pos of [spawn,[74,35],[0,-11],[67,-73],[-37,-148]] as Point[]){
  p.reset(pos)
  for(const w of p.wheels){
   const g=getTerrainSample(w.x,w.z),bottom=w.y-(vehicles[i].r[w.axle]/Math.max(.79,g.normal.y)-w.sink)
   check(w.ground&&Math.abs(bottom-g.height)<.01,'Contact error '+i+' '+pos+' '+(bottom-g.height))
  }
 }
 p.reset();run(480,'KeyW');console.log(vehicles[i].name,p.v,p.z,p.pitch,p.gear)
 check(p.v>Math.min(3,vehicles[i].max*.2)&&p.z<spawn[1]-3,'failed acceleration '+vehicles[i].name)
 run(500,'Space');check(Math.abs(p.v)<.5,'brake')
 run(300,'KeyS');check(p.v<-.5,'reverse')
 p.reset();run(260,'KeyW','KeyD');check(p.x>spawn[0]+.3,'right turn')
 p.reset();run(260,'KeyW','KeyA');check(p.x<spawn[0]-.3,'left turn')
 p.reset();p.x=NaN;p.v=Infinity;run(3);check(Number.isFinite(p.x+p.y+p.z+p.v),'NaN guard')
 for(let j=0;j<25;j++){
  setWet(j%2===0)
  p.fuel=100;p.hull=100
  p.reset([random()*460-230,random()*460-230],random()*6)
  const held=new Set(['KeyW',j%3===0?'KeyD':''])
  for(let k=0;k<370;k++){
   p.step(dt,held)
   check(Number.isFinite(p.y)&&p.y>=heightAt(p.x,p.z)-p.spec.clear-.12,'chassis sank')
   check(Math.max(Math.abs(p.x),Math.abs(p.z))<=DRIVE_LIMIT+1,'escaped')
   for(const w of p.wheels)check(w.y>=heightAt(w.x,w.z)+p.spec.r[w.axle]-w.sink-.001,'wheel sank')
  }
 }
}
p.car=3;p.fuel=100;p.hull=100;p.reset();run(240,'KeyO','KeyI','KeyU');check(p.swing>1&&p.lift===1&&p.boom===1,'hydraulics')
console.log('All '+vehicles.length+' vehicles (2/3/4/6/10-wheel & EV) passed contacts, controls, recovery, bounds and stress steps.')
