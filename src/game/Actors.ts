import {loadGLTF} from './AssetManager'
import {HumanCharacter,type HumanState} from './HumanCharacter'
import {isBike,isAuto,isBus,isTruck,isTractor} from './VehicleRegistry'
import {asset} from './Assets'
import {dispose} from './Parts'
import * as T from 'three'
import {group,mesh,box,paint,bake,cyl,plain,rod} from './Parts'
import {canvas} from './Textures'
import {vehicles,clamp} from './types'
import {heightAt} from './Terrain'

export function label(parent:T.Object3D,y:number,text:string,width=3){
 const map=canvas(512,88,()=>{})
 const sprite=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}))
 sprite.position.y=y;sprite.scale.set(width,width*.172,1)
 parent.add(sprite);write(sprite,text);return sprite
}
export function write(sprite:T.Sprite,text:string){
 const tex=sprite.material.map!,c=(tex.image as HTMLCanvasElement).getContext('2d')!
 c.clearRect(0,0,512,88);c.fillStyle='rgba(9,16,23,.87)';c.fillRect(0,0,512,88)
 c.font='700 45px Barlow, sans-serif';c.textAlign='center';c.fillStyle='#fff5dc';c.fillText(text,256,59,485);tex.needsUpdate=true
}
export class Walker{
 root=new T.Group()
 limbs:T.Group[]=[];knees:T.Group[]=[]
 step=0;head?:T.Group;tail?:T.Group;character?:HumanCharacter
 constructor(public cattle=false,color=0xbb4217){
  const chest=paint(color,0,.95),skin=paint(0x9d5833,0,.88),pants=paint(0x333a40,0,.9),hair=paint(0x231d19,0,.94),horn=paint(0x8e836e,0,.85),hoof=paint(0x1f1b18,0,.92)
  const b=this.root
  const oval=(p:T.Object3D,m:T.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>{
   const g=mesh(p,new T.SphereGeometry(1,10,7),m,x,y,z);g.scale.set(sx,sy,sz);return g
  }
  if(cattle){
   // Sculpted Desi Zebu Cow / Buffalo silhouette: tapered chest, shoulder hump, snout, ears, curved horns, hooves
   oval(b,chest,0,1.06,.12,.38,.40,.84)
   oval(b,chest,0,1.14,-.34,.41,.36,.44)
   oval(b,chest,0,1.44,-.40,.22,.22,.28) // Desi cow shoulder hump
   box(b,chest,0,.92,-.48,.16,.24,.34,.06) // Dewlap
   this.head=group(b,0,1.24,-.72)
   oval(this.head,chest,0,.04,-.22,.20,.26,.34)
   oval(this.head,hair,0,-.09,-.49,.16,.13,.15) // Snout/muzzle
   for(const d of [-1,1]){
    oval(this.head,chest,d*.26,.11,-.14,.18,.065,.10).rotation.z=d*.42 // Drooping ear
    cyl(this.head,horn,.14*d,.30,-.15,.018,.28,7,.052).rotation.set(-.25,0,-d*.52) // Curved horn
    oval(this.head,hair,.165*d,.08,-.28,.025,.032,.034)
   }
   this.tail=group(b,0,1.28,.86);cyl(this.tail,chest,0,-.29,.05,.028,.58,6).rotation.x=-.12
   oval(this.tail,hair,0,-.58,.08,.048,.11,.05);bake(this.tail);bake(this.head)
  }else{
   oval(b,chest,0,1.24,0,.252,.355,.17);oval(b,pants,0,.94,.005,.21,.17,.15)
   cyl(b,skin,0,1.54,0,.083,.15,8)
   oval(b,skin,0,1.69,0,.143,.195,.145);oval(b,hair,0,1.79,.025,.148,.107,.145)
   oval(b,skin,0,1.67,-.147,.038,.053,.04)
   for(const d of [-1,1]){oval(b,hair,d*.059,1.706,-.127,.025,.015,.017);oval(b,skin,d*.145,1.69,.008,.031,.059,.033)}
  }
  for(let i=0;i<4;i++){
   const arm=i>1,s=i%2?1:-1,L=cattle?.42:arm?.27:.405,rad=cattle?.082:arm?.075:.098
   const joint=group(b,cattle?.245*s:(arm?.267:.128)*s,cattle?.91:arm?1.41:.89,cattle?(arm?.56:-.55):0)
   const lower=group(joint,0,-L,0)
   cyl(joint,cattle?chest:arm?chest:pants,0,-L*.5,0,rad,L,8,rad*.78)
   cyl(lower,cattle?chest:arm?skin:pants,0,-L*.46,0,rad*.72,L*.92,8,rad*.57)
   if(arm&&!cattle)oval(lower,skin,0,-L,0,.061,.085,.055)
   else box(lower,cattle?hoof:hair,0,-L,-.035,cattle?.12:.18,.11,cattle?.15:.24,.024)
   bake(lower);bake(joint);this.limbs.push(joint);this.knees.push(lower)
  }
  bake(b)
  // Ground contact AO shadow so humans & cows never look floating
  const ao=new T.Mesh(new T.CircleGeometry(cattle?.95:.38,14),new T.MeshBasicMaterial({color:0x100e0b,transparent:true,opacity:.32,depthWrite:false}))
  ao.rotation.x=-Math.PI/2;ao.position.y=.025;b.add(ao)
 }
 async loadHuman(dead:()=>boolean){
  const url=asset('models/humans/player.glb')||asset('models/human.glb');if(!url||this.cattle)return
  try{
   const gltf=await loadGLTF(url,dead,25000);if(!gltf)return;const root=gltf.scene
   let tris=0,tooLarge=false
   root.traverse(o=>{if(o instanceof T.Mesh){tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;for(const mat of Array.isArray(o.material)?o.material:[o.material])for(const value of Object.values(mat))if(value instanceof T.Texture&&(value.image?.width>1024||value.image?.height>1024))tooLarge=true}})
   const b=new T.Box3().setFromObject(root),dim=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3())
   const clips=['idle','walk','run'].map(name=>gltf.animations.find(a=>a.name.toLowerCase().includes(name)))
   if(dead()||tooLarge||tris>25000||dim.y<.001||!clips[0]||!clips[1]){dispose(root);return}
   const scale=1.75/dim.y;root.scale.setScalar(scale);root.position.set(-c.x*scale,-b.min.y*scale,-c.z*scale)
   for(const child of this.root.children)child.visible=false
   this.root.add(root);this.character=new HumanCharacter(root,gltf.animations);this.character.update('Idle',0)
  }catch{console.warn('Using procedural pedestrian')}
 }
 animate(speed:number,dt:number,state?:HumanState){
  if(this.character){this.character.update(state??(speed<.1?'Idle':speed>4?'Run':'Walk'),dt);return}
  this.step+=dt*speed*2.7
  const a=Math.sin(this.step)*Math.min(.74,speed*.21)
  this.limbs[0].rotation.x=this.limbs[3].rotation.x=a
  this.limbs[1].rotation.x=this.limbs[2].rotation.x=-a
  for(let i=0;i<4;i++)this.knees[i].rotation.x=(i===0||i===3?Math.max(0,-a):Math.max(0,a))*(this.cattle?.75:1.2)*(i>1&&!this.cattle?-1:1)
  if(this.head)this.head.rotation.x=speed<.6?-.21+.19*Math.sin(this.step*.7):.05
  if(this.tail)this.tail.rotation.z=Math.sin(this.step*.46)*.27
 }
}
// Detailed multi-part vehicle proxy (shared materials/geometries for fast Intel UHD FPS).
const sharedDark=paint(0x1b2126,.22,.56)
const sharedRubber=paint(0x14171a,.02,.92)
const sharedRim=paint(0x98a0a6,.66,.32)
const sharedGlass=new T.MeshPhysicalMaterial({color:0x1b3340,metalness:.36,roughness:.16,clearcoat:.75,transparent:true,opacity:.86})
const sharedTail=paint(0xc42018,.2,.3)
const sharedTimber=paint(0x7c3e21,.05,.82)
export class RoadRig{
 root=new T.Group()
 color=paint(0xffa226,.38,.34)
 wheels:T.Group[]=[]
 lamp=plain(0xfff1c4)
 plate:T.Sprite
 constructor(public id:number){
  const b=this.root,truck=isTruck(id),auto=isAuto(id),bike=isBike(id),work=isTractor(id)||id===3,bus=isBus(id),suv=id===0||id===1||id===4||id===14||id===15||id===16||id===26||id===35
  const spec=vehicles[id],w=truck||bus?2.22:auto?1.32:bike?.44:spec.track+.22,len=spec.base+1.16
  this.color.color.setHex(spec?.color??(truck?0xc64424:0xeeba21))
  const lowerY=spec.clear+.26,bodyH=truck?.62:bus?.92:auto?.54:bike?.34:.58
  const cabLen=bus?len*.90:truck?1.58:auto?len*.78:bike?.52:suv?len*.68:len*.54
  const cabZ=bus?0:truck?-len*.5+.96:auto?.05:bike?.05:.16
  const cabH=bus?1.38:truck?1.15:auto?.92:bike?.22:.68
  const cabBase=lowerY+bodyH*.88
  // Main chassis lower body + beveled sill/bumpers
  if(bike){
   // Detailed motorcycle / Bullet / scooter with forks, fuel tank, seat, exhaust, headlight & SEATED RIDER
   box(b,sharedDark,0,.54,.04,.28,.34,.52,.05) // Engine crankcase
   box(b,this.color,0,.86,-.18,.34,.32,.62,.09) // Sculpted fuel tank
   box(b,sharedDark,0,.84,.36,.28,.16,.58,.05) // Stepped seat
   box(b,this.color,0,.64,.72,.22,.16,.44,.04) // Rear fender
   box(b,this.color,0,.62,-.70,.20,.14,.34,.04) // Front fender
   for(const s of [-1,1]){
    rod(b,sharedRim,[s*.13,.38,-.72],[s*.13,1.16,-.38],.032) // Front fork tubes
    rod(b,sharedRim,[s*.14,.38,.12],[s*.17,.36,.78],.038) // Exhaust silencer pipe
   }
   rod(b,sharedRim,[-.34,1.18,-.42],[.34,1.18,-.42],.024) // Handlebar
   cyl(b,this.lamp,0,1.02,-.62,.13,.12,10).rotation.x=Math.PI/2 // Round headlight
   box(b,sharedTail,0,.78,.94,.16,.10,.06,.02) // Tail light
   // Seated motorcyclist silhouette
   const riderShirt=paint(0x284b63,0,.9),riderSkin=paint(0x9d5833,0,.88),helmet=paint(0x22262b,.2,.4)
   box(b,riderShirt,0,1.28,.16,.34,.48,.24,.06).rotation.x=.18 // Torso
   mesh(b,new T.SphereGeometry(.14,10,8),helmet,0,1.62,.06) // Helmet head
   for(const s of [-1,1]){
    rod(b,riderShirt,[s*.19,1.42,.12],[s*.28,1.18,-.36],.052) // Arms on handlebars
    rod(b,sharedDark,[s*.14,.92,.22],[s*.20,.56,.06],.065) // Thigh/leg
    box(b,riderSkin,s*.28,1.18,-.36,.07,.07,.07,.02)
   }
  }else{
   box(b,this.color,0,lowerY+bodyH*.45,0,w,bodyH,len,.08)
   box(b,sharedDark,0,lowerY+.02,-len*.5-.02,w*.98,.20,.14,.04)
   box(b,sharedDark,0,lowerY+.02,len*.5+.02,w*.98,.20,.14,.04)
   // Front radiator grille slats
   for(let g=-2;g<=2;g++)box(b,sharedDark,g*w*.12,lowerY+bodyH*.42,-len*.505,w*.06,bodyH*.48,.05)
   // Cabin with sloped windshield, solid roof, pillars & side mirrors
   box(b,sharedDark,0,cabBase+cabH*.32,cabZ,w*.84,cabH*.60,cabLen*.86) // Solid dark cabin interior core
   box(b,sharedGlass,0,cabBase+cabH*.45,cabZ,w*.91,cabH*.88,cabLen*.94,.05)
   const ws=box(b,sharedGlass,0,cabBase+cabH*.46,cabZ-cabLen*.48,w*.88,cabH*.92,.05)
   ws.rotation.x=bus||truck?.12:.46
   box(b,auto?sharedDark:this.color,0,cabBase+cabH*.95,cabZ,w*.93,.11,cabLen*.96,.04)
   for(const s of [-1,1]){
    box(b,this.color,s*w*.455,cabBase+cabH*.45,cabZ-cabLen*.43,.09,cabH*.9,.11)
    box(b,this.color,s*w*.455,cabBase+cabH*.45,cabZ+cabLen*.43,.10,cabH*.9,.14)
    box(b,sharedDark,s*(w*.52+.06),cabBase+.14,cabZ-cabLen*.36,.16,.11,.10,.03)
    for(const az of [-len*.31,len*.31])box(b,sharedDark,s*w*.49,spec.r[0]+.18,az,.10,.26,spec.r[0]*1.9,.04)
   }
  }
  if(bus)box(b,this.color,0,lowerY+.72,0,w,1.15,len*.98,.06)
  if(truck){box(b,sharedTimber,0,cabBase+.72,len*.18,w*.97,1.52,len*.58,.04);for(let s of [-1,1])box(b,sharedDark,s*w*.49,cabBase+.72,len*.18,.06,1.45,len*.57)}
  if(work)cyl(b,sharedDark,.52,1.82,-1.18,.062,1.38)
  if(id===3){box(b,this.color,0,.48,-2.42,2.1,.68,.58);box(b,sharedDark,0,1.55,2.28,.25,2.5,.27).rotation.x=.42}
  if(id===0)cyl(b,sharedRubber,0,lowerY+bodyH*.52,len*.52,.41,.22,12).rotation.x=Math.PI/2 // Spare tire on Rival Thar
  // Detailed treaded tires with metallic rims
  for(let i=0;i<4;i++){
   const side=i%2?1:-1,rear=i>=2,r=work&&rear?.66:truck?.54:auto?.29:bike?.31:.40
   const hub=group(b,bike||auto&&!rear?0:w*.46*side,r,len*.31*(rear?1:-1))
   if(bike||auto&&!rear)hub.visible=i%2===0
   cyl(hub,sharedRubber,0,0,0,r,bike?.12:.28,14).rotation.z=Math.PI/2
   cyl(hub,sharedRim,side*.08,0,0,r*.58,bike?.13:.16,10).rotation.z=Math.PI/2
   box(hub,sharedDark,side*.12,0,0,.04,r*.85,.08)
   this.wheels.push(hub)
   if(!rear&&!bike){
    box(b,this.lamp,side*w*.34,lowerY+bodyH*.45,-len*.51,.26,.16,.06,.02)
    box(b,sharedTail,side*w*.34,lowerY+bodyH*.48,len*.51,.22,.16,.06,.02)
   }
  }
  this.plate=label(b,truck?1.92:bike?1.0:lowerY+bodyH*.26,truck?'HORN OK PLEASE':bike?'':'UP 62 XX 4821',truck?1.75:1.0)
  this.plate.position.z=len*.5+.09
  this.plate.visible=!bike
  bake(b)
  // Soft ground contact shadow under every AI car, truck, auto & motorcycle
  const ao=new T.Mesh(new T.PlaneGeometry(bike?.85:w*1.12,len*1.06),new T.MeshBasicMaterial({color:0x0f0d0a,transparent:true,opacity:.30,depthWrite:false}))
  ao.rotation.x=-Math.PI/2;ao.position.y=.028;b.add(ao)
 }
 move(x:number,z:number,yaw:number,spin:number,turn:number){
  this.root.position.set(x,heightAt(x,z),z);this.root.rotation.y=yaw
  for(let i=0;i<4;i++)this.wheels[i].rotation.set(spin,i<2?-turn:0,0,'YXZ')
 }
}
export function heading(a:number,b:number,t:number){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*clamp(t,0,1)}
