import {isBike,isAuto,isTractor} from './VehicleRegistry'
import * as T from 'three'
import {box,cyl,group,mesh,paint,plain,rod,bake} from './Parts'
import {canvas} from './Textures'
import {clamp} from './types'
import type {VehiclePhysics} from './VehiclePhysics'
import type {Vehicle} from './Vehicles'

const tau=Math.PI*2
export class Cabin{
 root=new T.Group()
 wipers:T.Group[]=[]
 wheel:T.Group
 cabinLight:T.PointLight
 shifter:T.Group
 handbrake:T.Group
 instrument:T.CanvasTexture
 rain:T.Mesh
 phase=0;lastDraw=-1
 constructor(public car:Vehicle){
  const b=this.root,mount=car.cockpit,id=car.id,closed=!isTractor(id)&&!isBike(id)
  const dash=paint(id===3?0x34342d:0x292d2c,.04,.88),trim=paint(0x171d20,.15,.66),steel=paint(0x929b98,.64,.35)
  const grain=canvas(512,512,(c,w,h)=>{
   c.fillStyle='#818381';c.fillRect(0,0,w,h)
   let seed=281;for(let i=0;i<6000;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;const x=(seed>>>0)%w;seed=(Math.imul(seed,1664525)+1013904223)|0;const y=(seed>>>0)%h;c.fillStyle=i%2?'#6c6f6b':'#989a96';c.fillRect(x,y,1,2)}
  });grain.wrapS=grain.wrapT=T.RepeatWrapping
  const bump=grain.clone();bump.colorSpace=T.NoColorSpace;dash.bumpMap=bump;dash.bumpScale=.025;dash.map=grain
  const y=mount.y-.42,z=mount.z-.64,dw=isBike(id)?.58:isAuto(id)?.98:isTractor(id)?.82:car.s.mass>5000?1.98:1.68
  // Full-width recessed dark-charcoal dashboard extending cleanly door-to-door
  box(b,dash,0,y,z,dw,.26,.52,.075)
  box(b,trim,mount.x,y+.12,z+.11,.62,.22,.16,.055)
  // Soft cabin bounce fill light so steering wheel, hands & dash never go pitch black
  this.cabinLight=new T.PointLight(0xffeed8,2.4,2.8,1.5)
  this.cabinLight.position.set(mount.x,mount.y+.18,mount.z-.18)
  b.add(this.cabinLight)
  // Contoured 3D steering wheel + 3 spokes + horn pad + steering column + animated 9-and-3 hands
  const wheelPivot=group(b,mount.x,y+.11,z+.30)
  wheelPivot.rotation.x=-.42
  this.wheel=group(wheelPivot)
  const skin=paint(0x9b5b38,0,.88),sleeve=paint(0x284359,0,.9)
  if(isBike(id)){
   rod(this.wheel,steel,[-.34,0,0],[.34,0,0],.018,8)
   for(const s of [-1,1]){
    box(this.wheel,trim,s*.28,0,0,.13,.042,.042,.015)
    rod(this.wheel,skin,[s*.26,0,.02],[s*.32,-.14,.28],.042,8)
    rod(this.wheel,sleeve,[s*.32,-.14,.28],[s*.38,-.24,.48],.052,8)
   }
  }else{
   mesh(this.wheel,new T.TorusGeometry(.185,.022,10,28),trim,0,0,0)
   cyl(this.wheel,trim,0,0,0,.068,.045,14).rotation.x=Math.PI/2
   for(const ang of [Math.PI/2,Math.PI*1.18,Math.PI*1.82]){
    rod(this.wheel,steel,[0,0,0],[Math.cos(ang)*.175,Math.sin(ang)*.175,0],.016,6)
   }
   rod(wheelPivot,trim,[0,0,-.02],[0,-.04,-.24],.034,8)
   // Articulated hands & forearms gripping wheel at 9-and-3
   for(const s of [-1,1]){
    const h=mesh(this.wheel,new T.SphereGeometry(.038,8,7),skin,s*.185,.01,.01);h.scale.set(.95,1.2,.85)
    rod(this.wheel,skin,[s*.195,0,.03],[s*.26,-.12,.24],.036,7)
    rod(this.wheel,sleeve,[s*.26,-.12,.24],[s*.32,-.22,.42],.046,7)
   }
  }
  this.instrument=canvas(512,224,()=>{})
  const panel=mesh(b,new T.PlaneGeometry(.54,.19),new T.MeshBasicMaterial({map:this.instrument,toneMapped:false}),mount.x,y+.14,z+.171)
  panel.rotation.x=-.12;panel.castShadow=false
  for(const sign of [-1,1]){
   const x=sign*(dw*.38);box(b,trim,x,y+.064,z+.253,.21,.08,.028)
   for(let i=0;i<4;i++)box(b,steel,x,y+.04+i*.017,z+.272,.18,.008,.008)
  }
  const center=mount.x>0?-.16:.29
  box(b,trim,center,y-.05,z+.27,.26,.12,.23,.025)
  this.shifter=group(b,center,y-.05,mount.z-.24)
  rod(this.shifter,steel,[0,0,0],[0,.28,0],.025,8);box(this.shifter,trim,0,.29,0,.09,.079,.095,.025)
  this.handbrake=group(b,center-.14,y-.12,mount.z+.09)
  rod(this.handbrake,trim,[0,0,0],[0,.08,-.23],.034)
  if(closed){
   box(b,trim,0,mount.y+.34,mount.z-.72,.28,.065,.034,.018)
   box(b,steel,0,mount.y+.34,mount.z-.738,.24,.045,.008)
   // Two articulated wiper blades pivot just above the lower glass edge.
   for(const sign of [-1,1]){
    const pivot=group(b,sign*.39,mount.y-.25,mount.z-.73)
    rod(pivot,trim,[0,0,0],[0,.43,0],.015,6)
    box(pivot,trim,0,.41,0,.028,.35,.025)
    pivot.rotation.z=-.92;this.wipers.push(pivot);bake(pivot)
   }
  }
  const droplets=canvas(512,256,(c,w,h)=>{
   let seed=42;for(let i=0;i<180;i++){
    seed=(Math.imul(seed,1664525)+1013904223)|0;const x=(seed>>>0)%w;seed=(Math.imul(seed,1664525)+1013904223)|0;const y=(seed>>>0)%h
    const r=1+(i%4);c.strokeStyle='rgba(220,231,230,.32)';c.lineWidth=1;c.beginPath();c.moveTo(x,y);c.lineTo(x-2,y+r*4);c.stroke()
    c.fillStyle='rgba(190,210,210,.18)';c.beginPath();c.ellipse(x,y,r,r*.6,0,0,tau);c.fill()
   }
  })
  this.rain=mesh(b,new T.PlaneGeometry(id===3?1.25:1.6,.69),new T.MeshBasicMaterial({map:droplets,transparent:true,opacity:.68,depthWrite:false,side:T.DoubleSide}),0,mount.y+.035,mount.z-.755)
  this.rain.castShadow=false;this.rain.visible=false
  // Keep the instrument and glass separate from the baked rigid cabin trim.
  b.visible=false;car.body.add(b)
 }
 update(p:VehiclePhysics,active:boolean,rain:boolean,wiping:boolean,time:number,lightMode:number){
  this.root.visible=active
  if(!active)return
  this.shifter.rotation.x=p.displayGear==='R'?.24:p.gear%2?-.24:.24
  this.shifter.rotation.z=(p.gear-3)*.075
  this.handbrake.rotation.x=p.brake?.25:0
  this.wheel.rotation.z=-p.steer*2.15
  this.cabinLight.intensity=lightMode>0?3.1:2.2
  const sweep=(rain||wiping)&&this.wipers.length>0
  for(const w of this.wipers)w.rotation.z=sweep?-.82+(1-Math.cos(time*5.4))*.94:-.96
  this.rain.visible=rain&&this.wipers.length>0
  if(this.rain.visible){const m=this.rain.material as T.MeshBasicMaterial;m.opacity=(sweep?.43:.75)+.10*Math.sin(time*5.4)+p.dirt*.1}
  if(time-this.lastDraw<.095)return
  this.lastDraw=time
  const c=(this.instrument.image as HTMLCanvasElement).getContext('2d')!,lit=lightMode>0
  c.fillStyle='#0d191b';c.fillRect(0,0,512,224)
  this.gauge(c,128,103,Math.abs(p.v)*3.6/180,'km/h',Math.round(Math.abs(p.v)*3.6),lit)
  this.gauge(c,384,103,p.rpm/p.spec.red,'RPM',Math.round(p.rpm),lit)
  c.font='bold 23px Arial';c.textAlign='center';c.fillStyle='#e4dac1';c.fillText(p.displayGear,256,103)
  c.fillStyle='#445350';c.fillRect(215,120,82,10);c.fillStyle=p.fuel<18?'#d19953':'#91b79a';c.fillRect(215,120,82*p.fuel/100,10)
  c.font='bold 16px Arial';c.fillStyle=p.awd?'#a1d9a0':'#59605b';c.fillText('4WD',178,211);c.fillStyle=p.lock?'#e8ae60':'#59605b';c.fillText('DIFF',256,211);c.fillStyle=lit?'#91bcdb':'#59605b';c.fillText('LIGHT',334,211)
  this.instrument.needsUpdate=true
 }
 gauge(c:CanvasRenderingContext2D,x:number,y:number,ratio:number,name:string,value:number,lit:boolean){
  const a=.78*Math.PI,span=1.44*Math.PI
  c.lineWidth=5;c.strokeStyle='#465657';c.beginPath();c.arc(x,y,79,a,a+span);c.stroke()
  for(let i=0;i<=10;i++){const k=a+i/10*span;c.strokeStyle=lit?'#d9e8d5':'#a4aeaa';c.lineWidth=i%5===0?4:2;c.beginPath();c.moveTo(x+Math.cos(k)*66,y+Math.sin(k)*66);c.lineTo(x+Math.cos(k)*76,y+Math.sin(k)*76);c.stroke()}
  const k=a+clamp(ratio,0,1)*span;c.strokeStyle='#dd8262';c.lineWidth=4;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(k)*60,y+Math.sin(k)*60);c.stroke()
  c.fillStyle='#d5decf';c.font='bold 25px Arial';c.textAlign='center';c.fillText(String(value),x,y+45);c.font='16px Arial';c.fillText(name,x,y+65)
 }
}
