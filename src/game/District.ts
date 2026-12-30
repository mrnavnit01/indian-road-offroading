import {mapId,isRampur,maps} from './Maps'
import * as T from 'three'
import {box,bake,group,paint,plain,mesh,cyl,ring} from './Parts'
import {regionName} from './Regions'
import {heightAt} from './Terrain'
import {canvas} from './Textures'
import {label,RoadRig,Walker,heading} from './Actors'
import type {Engine} from './Engine'
import type {Obstacle,Point} from './types'

export const market:Point=[-22,202.8]
export const townName='Raj Bazaar'
const trafficLoop:Point[]=[[-47,196],[-47,223],[-2,223],[-2,196]]
const deliveryList=[
 {name:'Tea supplies',target:[2,174] as Point,amount:240},
 {name:'Workshop parcel',target:[-2,123] as Point,amount:360},
 {name:'Village groceries',target:[73,62] as Point,amount:520}
]

export function buildDistrict(parent:T.Object3D,obstacles:Obstacle[]){
 const root=group(parent),concrete=paint(0x948e82),trim=paint(0x2e3c40),glass=paint(0x264556,.5,.23),warm=plain(0xffcfa1)
 const colors=[0xb8a18f,0x8f9f96,0xc5b49b,0x9e9aa6], neon=[0xca899c,0x89bcb0,0xd4ab79,0x9caac2]
 const shops=['RAJ TEA HOUSE','RAMPUR MOTORS','NIGHT BAZAAR','CITY MART','ROADSIDE CAFE','GUEST HOUSE']
 const materials=colors.map(c=>paint(c))
 const neonM=neon.map(c=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.72,roughness:.5}))
 const blocks=[[-17,187],[-31,187],[-44,187],[-17,212],[-31,212],[-60,212]]
 for(let i=0;i<blocks.length;i++){
  const [x,z]=blocks[i],y=heightAt(x,z),w=10.8,d=9.2, floors=i===1||i===5?4:i===3?2:3,h=floors*3.15
  const a=group(root,x,y,z),wall=materials[i%4], facing=z<198?1:-1
  box(a,concrete,0,.15,0,w+.5,.4,d+.5)
  box(a,wall,0,h/2,0,w,h,d)
  box(a,trim,0,h+.06,0,w+.5,.28,d+.5)
  box(a,concrete,0,h+.63,0,w+.28,.98,d+.28)
  box(a,wall,0,h+1.55,-1.8,3.4,2.4,3.1)
  for(let level=1;level<floors;level++){
   const fy=3.15*level+1.33
   for(const side of [-1,1]){
    for(const tx of [-3.65,0,3.65]){
     box(a,(level+i+Math.round(tx))%3===0?warm:glass,tx,fy,side*(d/2+.025),2.15,1.61,.035)
     box(a,trim,tx,fy-1.01,side*(d/2+.17),2.4,.15,.42)
    }
    for(const tz of [-2.7,2.7])box(a,glass,side*(w/2+.025),fy,tz,.035,1.61,2.15)
   }
   box(a,concrete,0,fy-1.5,0,w+.22,.14,d+.2)
  }
  for(const offset of [-2.6,2.6]){
   box(a,glass,offset,1.35,facing*(d/2+.07),4.75,2.5,.13)
   box(a,trim,offset,1.35,facing*(d/2+.18),.12,2.5,.13)
  }
  box(a,trim,0,2.87,facing*(d/2+.8),w+.3,.28,1.7)
  box(a,neonM[i%4],0,2.79,facing*(d/2+1.68),w,.075,.09)
  const tex=canvas(512,96,(c,w,h)=>{
   c.fillStyle='#152025';c.fillRect(0,0,w,h);c.fillStyle=['#ffc1df','#84fff2','#ffe1a2','#a8c7ff'][i%4]
   c.font='bold 47px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(shops[i],w/2,h/2,w-24)
  })
  const sign=mesh(a,new T.PlaneGeometry(8.8,1.02),new T.MeshBasicMaterial({map:tex}),0,3.5,facing*(d/2+.035))
  sign.rotation.y=facing===1?0:Math.PI
  bake(a)
  for(const dx of [-3.5,0,3.5])for(const dz of [-2.6,2.6])obstacles.push({x:x+dx,z:z+dz,r:2.65})
 }
 // Raised sidewalks fitted to the height grid, crosswalk paint, street furniture.
 const civic=group(root),stripe=plain(0xd8dac9)
 for(const z of [198,225])for(const side of [-1,1]){
  for(let x=-47;x<=-7;x+=4){
   if(Math.abs(x+49)<5)continue
   box(civic,concrete,x,heightAt(x,z+side*4.7)+.02,z+side*4.7,4,.12,1.25)
  }
 }
 for(let i=0;i<8;i++){
  const x=-5-i*.78
  box(civic,stripe,x,heightAt(x,198)+.035,198,.42,.018,5.2)
 }
 const lamp=plain(0xffe1b4)
 for(const [x,z] of [[-10,204],[-36,203],[-44,220],[-10,220],[-53,198]]){
  const y=heightAt(x,z)
  cyl(civic,trim,x,y+2.6,z,.095,5.3,8);box(civic,trim,x,y+5.1,z-.58,.13,.13,1.2);box(civic,lamp,x,y+5.08,z-1.16,.54,.13,.31)
  obstacles.push({x,z,r:.19,anchor:true})
 }
 bake(civic)
 return root
}

export class CityJobs{
 root=new T.Group()
 start=group(this.root,market[0],heightAt(...market)+.18,market[1])
 finish=group(this.root)
 active=-1
 auto=new RoadRig(9)
 traffic={x:-47,z:196,r:0};leg=1;spin=0;speed=0
 vendors=[{x:-25,z:204.1,actor:new Walker(false,0x2d8889)},{x:-35,z:203.3,actor:new Walker(false,0xb85c38)}]
 constructor(public e:Engine){
  const a=ring(this.start,plain(0x56efdb),0,0,0,1.5,.078);a.rotation.x=-Math.PI/2;a.castShadow=false
  label(this.start,2.5,'Raj Bazaar · Delivery',5)
  const b=ring(this.finish,plain(0xf0bd5e),0,0,0,3.3,.095);b.rotation.x=-Math.PI/2;b.castShadow=false
  label(this.finish,3,'Deliver here',4)
  this.finish.visible=false;this.root.visible=false;e.scene.add(this.root)
  this.root.add(this.auto.root);e.physics.dynamic.push(this.traffic)
  for(const a of this.vendors)this.root.add(a.actor.root)
 }
 reset(){this.traffic.r=0;this.active=-1;this.start.visible=true;this.finish.visible=false}
 accept(){
  const e=this.e,b=e.play.person.root.position
  if(!e.state.foot||this.active>=0||Math.hypot(b.x-market[0],b.z-market[1])>4){return}
  this.active=e.profileData.cityDeliveries%deliveryList.length
  const job=deliveryList[this.active];this.finish.position.set(job.target[0],heightAt(...job.target)+.15,job.target[1])
  this.finish.visible=true;this.start.visible=false;e.notice(job.name+' · ₹'+job.amount+' · return to your vehicle')
  e.audio.tone(510,740,.22,.16)
 }
 update(dt=0){
  const e=this.e,s=e.state,p=e.physics
  if(!isRampur){this.root.visible=false;this.traffic.r=0;s.district=maps[mapId].name;s.cityReady=false;s.cityTask="";return}
  this.root.visible=s.mode==='drive'||s.mode==='pause'
  const pos=s.foot?e.play.person.root.position:p
  s.district=regionName(pos.x,pos.z)||(pos.x<-6&&pos.x>-71&&pos.z>178&&pos.z<233?townName:pos.z<-55?'Rampur Ghat':pos.z<15?'River Valley':pos.x>38?'Devgarh Village':'Dhaba Road')
  const enabled=e.profileData.life&&this.root.visible&&s.quality>=1
  this.auto.root.visible=enabled&&Math.hypot(pos.x-this.traffic.x,pos.z-this.traffic.z)<65
  this.traffic.r=enabled?1.25:0
  if(enabled){
   const t=this.traffic,target=trafficLoop[this.leg],dx=target[0]-t.x,dz=target[1]-t.z,dist=Math.hypot(dx,dz)
   const blocked=Math.hypot(pos.x-t.x,pos.z-t.z)<6||e.play.horn>0&&Math.hypot(pos.x-t.x,pos.z-t.z)<18
   this.speed+=Math.max(-dt*8,Math.min(dt*2.5,(blocked?0:4.8)-this.speed))
   const step=Math.min(dist,this.speed*dt)
   if(dist>.001){t.x+=dx/dist*step;t.z+=dz/dist*step}
   if(dist<.15)this.leg=(this.leg+1)%trafficLoop.length
   this.spin-=step/.32
   const yaw=heading(this.auto.root.rotation.y,Math.atan2(-dx,-dz),Math.min(1,dt*6))
   this.auto.move(t.x,t.z,yaw,this.spin,0)
  }
  for(const n of this.vendors){
   const actor=n.actor;actor.root.visible=enabled&&Math.hypot(pos.x-n.x,pos.z-n.z)<45
   if(actor.root.visible){const x=n.x+Math.sin(e.time*.6+n.z)*.9;actor.root.position.set(x,heightAt(x,n.z),n.z);actor.root.rotation.y=Math.cos(e.time*.6+n.z)>0?-Math.PI/2:Math.PI/2;actor.animate(.55,dt)}
  }
  s.cityReady=s.foot&&this.active<0&&Math.hypot(pos.x-market[0],pos.z-market[1])<4
  s.cityTargetX=this.active<0?market[0]:deliveryList[this.active].target[0]
  s.cityTargetZ=this.active<0?market[1]:deliveryList[this.active].target[1]
  s.cityTask=this.active<0?'':deliveryList[this.active].name+' · ₹'+deliveryList[this.active].amount+' · '+Math.round(Math.hypot(pos.x-s.cityTargetX,pos.z-s.cityTargetZ))+' m'
  if(this.active>=0&&!s.foot&&Math.hypot(p.x-s.cityTargetX,p.z-s.cityTargetZ)<4.5&&Math.abs(p.v)<1.6){
   const job=deliveryList[this.active];e.profileData.cityDeliveries++;e.play.jobs.pay(job.amount,job.name+' delivered');this.reset();s.cityTask=''
  }
 }
}
