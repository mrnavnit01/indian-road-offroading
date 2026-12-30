import {isBike,isAuto,isBus,isEmergency,isTractor,isTruck,isEV} from './VehicleRegistry'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {box,cyl,rod,ring,paint,plain,bake,mesh,group} from './Parts'
import {canvas,glow} from './Textures'
import {Cabin} from './Cabin'
import {vehicles,diesel,clamp} from './types'
import type {Profile} from './Profile'
import type {VehiclePhysics} from './VehiclePhysics'
const PI=Math.PI
export class Vehicle{
 importedBindings:{node:T.Object3D,name:string,base:T.Euler,mats:T.MeshStandardMaterial[]}[]=[]
 cabin:Cabin; roofEnabled=true;indicator=0;signalL=paint(0xe19c2e);signalR=paint(0xe19c2e);reverseLight=paint(0xf4f0d3);springs:T.Mesh[]=[];inspect=false;hydraulic?:T.Group;craneExtension?:T.Group; breakables:T.Group[]=[];doors:T.Group[]=[];siren=false;doorOpen=false;lightDamage=0;damageParts:T.Group[]=[]
 tyreMats:T.MeshStandardMaterial[]=[]
 plates:T.CanvasTexture[]=[]
 dirt={value:0};scuff={value:0};dent={value:new T.Vector3()};dentForce={value:0}
 led=paint(0x222222)
 extra=new T.Group()
 root=new T.Group()
 body=group(this.root)
 hubs:T.Group[]=[]
 rollers:T.Group[]=[]
 steer=new T.Group()
 front=group(this.body);pivot=group(this.body);back=group(this.pivot)
 paint: T.MeshStandardMaterial
 trim=paint(0x202323,.22,.52);iron=paint(0x454a47,.58,.44)
 chrome=paint(0xa8afae,.72,.3);rubber=paint(0x101216,.02,.9);tread=paint(0x222429,.05,.82)
 glass=new T.MeshPhysicalMaterial({color:0x25363c,metalness:.26,roughness:.22,transparent:true,opacity:.79,clearcoat:.55,side:T.FrontSide,depthWrite:false})
 light=paint(0xffedc8,.4,.17);brake=paint(0xb0140c);amber=paint(0xf77909);beacon=paint(0xff970a)
 lamps:T.SpotLight[]=[];glints:T.Sprite[]=[];beams:T.Mesh[]=[];tailGlows:T.Sprite[]=[]
 cockpit=new T.Vector3();bonnet=new T.Vector3();exhaust=new T.Vector3()
 get s(){return vehicles[this.id]}
 constructor(public id:number){
  const flake=canvas(256,256,(c,w,h)=>{
   c.fillStyle='#3c3c3c';c.fillRect(0,0,w,h)
   let seed=731
   for(let i=0;i<2400;i++){
    seed=(Math.imul(seed,1664525)+1013904223)|0;const x=(seed>>>0)%w
    seed=(Math.imul(seed,1664525)+1013904223)|0;const y=(seed>>>0)%h
    const v=38+((seed>>>16)%64);c.fillStyle=`rgb(${v},${v},${v})`;c.fillRect(x,y,1,1)
   }
   c.strokeStyle='rgba(120,120,120,0.22)';c.lineWidth=1
   for(let i=0;i<42;i++){
    seed=(Math.imul(seed,1664525)+1013904223)|0;const x=(seed>>>0)%w
    seed=(Math.imul(seed,1664525)+1013904223)|0;const y=(seed>>>0)%h
    c.beginPath();c.moveTo(x,y);c.lineTo(x+((seed&15)-8),y+((seed>>>4&15)-8));c.stroke()
   }
  },false)
  flake.wrapS=flake.wrapT=T.RepeatWrapping;flake.repeat.set(3,3)
  this.paint=new T.MeshStandardMaterial({color:this.s.color,metalness:.52,roughness:.30,roughnessMap:flake,envMapIntensity:1.15})
  this.light.emissive.set(0xffe7bb)
  this.amber.emissive.set(0xff6405);this.amber.emissiveIntensity=.34
  this.brake.emissive.set(0xff1002)
  const b=this.body,s=this.s
  box(b,this.trim,0,s.clear+.135,0,isBike(id)?.30:isAuto(id)?.85:Math.min(1.86,s.track*.85),.26,s.base+.72,.065)
  for(const mount of s.mounts){
   const {axle,side,long}=mount
   const hub=group(this.root,side*s.track/2,s.r[axle],long*s.base),roller=group(hub)
   this.wheel(roller,s.r[axle],s.width[axle],side||1)
   this.hubs.push(hub);this.rollers.push(roller)
   if(!isBike(id)){
    const spring=mesh(b,new T.CylinderGeometry(.065,.065,.34,9,1,true),this.iron,side*s.track*.44,s.r[axle]+.13,long*s.base)
    const points:T.Vector3[]=[];for(let k=0;k<=64;k++){const t=k/64,a=t*Math.PI*12;points.push(new T.Vector3(Math.cos(a)*.073,t*.34-.17,Math.sin(a)*.073))}
    const coil=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),64,.012,4,false),this.chrome);spring.add(coil);this.springs.push(spring)
    // Keep springs articulated by excluding them from rigid-body baking.
    const pivot=group(b);pivot.add(spring)
   }
  }
  if(id<2)this.car(id===1)
  else if(id===4){
   box(b,this.paint,0,.935,0,1.94,.664,4.78,.076)
   box(b,this.glass,0,1.63,-.43,1.84,.815,1.82)
   box(b,this.paint,0,2.049,-.43,1.93,.127,1.91,.045)
   box(b,this.trim,0,1.24,1.425,1.81,.134,1.81)
   for(const a of [-1,1]){
    box(b,this.paint,.912*a,1.426,1.446,.144,.462,1.83)
    box(b,this.light,.679*a,1.01,-2.407,.405,.206,.042)
    box(b,this.brake,.736*a,1.01,2.414,.234,.263,.055)
    for(const z of [-1.31,.45])box(b,this.paint,.876*a,1.64,z,.112,.803,.129)
   }
   box(b,this.paint,0,1.422,2.34,1.92,.44,.111)
   this.interior(.39,-.79,1.3);this.bonnet.set(0,1.53,-1.44);this.exhaust.set(.89,.52,2.44)
  }else if(id<5||isTractor(id))this.machine(id===3);else this.modern()
  this.plate(false);this.plate(true)
  for(const side of [-1,1])for(const end of [-1,1])box(b,side<0?this.signalL:this.signalR,side*s.track*.39,s.r[0]+.36,end*s.length*.5,.18,.13,.08,.018)
  box(b,this.reverseLight,s.track*.28,s.r[1]+.30,s.length*.5,.18,.12,.07,.015)
  for(const m of [this.signalL,this.signalR]){m.emissive.setHex(0xffa51a);m.emissiveIntensity=.05}
  this.reverseLight.emissive.setHex(0xffe9bd)
  for(const sign of [-1,1]){
   const x=sign*(id>=5?s.track*.39:id===0?.635:id===1?.712:.36),y=id>=5?s.r[0]+.42:id===0?1.074:id===1?1.02:1.27,z=id>=5?-s.base*.5-.55:id===0?-1.972:id===1||id===4?-2.39:-2.023
   const lamp=new T.SpotLight(0xffebc1,0,39,.52,.67,1.55)
   lamp.position.set(x,y,z-.025);lamp.target.position.set(x*2,-1,z-13)
   b.add(lamp,lamp.target);this.lamps.push(lamp)
   const glint=new T.Sprite(new T.SpriteMaterial({map:glow(),color:0xffe3a1,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
   glint.position.set(x,y,z-.09);b.add(glint);this.glints.push(glint)
   // Volumetric headlight cone for dusk/night/monsoon realism
   const coneGeo=new T.ConeGeometry(2.15,13.5,14,1,true)
   coneGeo.translate(0,-6.75,0);coneGeo.rotateX(-PI/2)
   const coneMat=new T.MeshBasicMaterial({color:0xffe8b8,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})
   const beam=new T.Mesh(coneGeo,coneMat)
   beam.position.set(x,y,z-.12);beam.rotation.x=.075;beam.castShadow=false
   b.add(beam);this.beams.push(beam)
   // Brake light glow trail sprite
   const tailGlow=new T.Sprite(new T.SpriteMaterial({map:glow(),color:0xff2014,blending:T.AdditiveBlending,transparent:true,opacity:.2,depthWrite:false}))
   tailGlow.position.set(sign*Math.max(.3,s.track*.36),s.r[1]+.36,s.length*.5+.14)
   tailGlow.scale.setScalar(.85);b.add(tailGlow);this.tailGlows.push(tailGlow)
  }
  const shade=new T.MeshBasicMaterial({map:glow(),color:0x120d09,transparent:true,opacity:.9,depthWrite:false})
  const shadow=mesh(b,new T.PlaneGeometry(4.6,s.base+4.2),shade,0,.034,0)
  shadow.rotation.x=-PI/2;shadow.castShadow=false
  for(const hub of this.hubs){
   const contact=mesh(hub,new T.PlaneGeometry(.99,1.36),shade,0,-hub.position.y+.025,0)
   contact.rotation.x=-PI/2;contact.castShadow=false
  }
  if(id!==0&&id<5)box(b,this.led,0,[0,2.16,2.94,3.11,2.18][id],[0,-.71,-.49,-.48,-1.31][id],1.25,.088,.1)
  bake(b);this.addDamageParts();this.lighting(true,false,0)
  this.trim.onBeforeCompile=this.paint.onBeforeCompile=shader=>{
   shader.uniforms.grime=this.dirt;shader.uniforms.damage=this.scuff;shader.uniforms.dentCenter=this.dent;shader.uniforms.dentAmount=this.dentForce
   shader.vertexShader='varying vec3 localPos;uniform vec3 dentCenter;uniform float dentAmount;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n localPos=position; transformed-=normal*dentAmount*exp(-dot(position-dentCenter,position-dentCenter)*2.8);')
   shader.fragmentShader='varying vec3 localPos;uniform float grime,damage;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    // Smooth organic vertical mud gradient on lower body & wheel wells (zero polka-dots!)
    float splash=sin(localPos.z*4.8+localPos.x*3.1)*.08+sin(localPos.z*11.3-localPos.x*7.2)*.04;
    float mudMask=grime*(1.-smoothstep(.28,.96,localPos.y+splash))*.82;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.15,.085),clamp(mudMask,0.,1.));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.40,.38),damage*(1.-smoothstep(.45,1.25,localPos.y))*.18);`)
  }
  b.add(this.extra)
  const map=canvas(640,88,()=>{});this.plates.push(map)
  const showSlogan=isTruck(id)||isBus(id)||isAuto(id)||isTractor(id)||id===4
  const panel=mesh(this.extra,new T.PlaneGeometry(1.18,.165),new T.MeshBasicMaterial({map}),0,id===4?1.36:isAuto(id)?.95:1.15,([2.368,2.459,1.998,2.04,2.42][id]??s.base*.5+.61))
  panel.castShadow=false;panel.visible=showSlogan
  this.cabin=new Cabin(this)
 }

 addDamageParts(){
  const b=this.body,s=this.s,w=Math.max(.4,s.track),len=s.base*.5+.59
  for(const sign of [-1,1]){
   const g=group(b,0,s.r[0]+.12,sign*len);box(g,this.iron,0,0,0,w*.95,.16,.14,.035);bake(g);this.breakables.push(g)
   const mirror=group(b,sign*(w*.55+.08),Math.max(.87,this.cockpit.y-.25),this.cockpit.z-.34)
   box(mirror,this.trim,0,0,0,.23,.14,.15,.025);box(mirror,this.chrome,0,0,.08,.18,.11,.02);bake(mirror);this.breakables.push(mirror)
  }
  if(!isBike(this.id)){
   const rack=group(b,0,this.cockpit.y+.27,this.cockpit.z-.04);box(rack,this.trim,0,0,0,Math.min(1.4,w*.8),.07,.20,.025);bake(rack);this.breakables.push(rack)
   const hood=group(b,0,this.bonnet.y-.13,this.bonnet.z+.28);box(hood,this.paint,0,0,0,Math.min(w*.82,1.8),.042,.50,.02);bake(hood);this.breakables.push(hood)
  }
  const glass=group(b,0,this.cockpit.y-.03,this.cockpit.z-.69)
  const crack=canvas(256,128,(c,w,h)=>{
   // Subtle edge-biased spiderweb crack (low opacity, glass refraction feel)
   c.strokeStyle='rgba(215,236,245,.34)';c.lineWidth=1.1
   const ox=w*.18,oy=h*.28
   for(let i=0;i<9;i++){
    const a=i*.68;c.beginPath();c.moveTo(ox,oy)
    c.lineTo(ox+Math.cos(a)*22,oy+Math.sin(a)*16)
    c.lineTo(ox+Math.cos(a+.22)*52,oy+Math.sin(a+.22)*36);c.stroke()
   }
  })
  mesh(glass,new T.PlaneGeometry(Math.max(.5,w*.75),.43),new T.MeshBasicMaterial({map:crack,transparent:true,depthWrite:false,side:T.DoubleSide}),0,0,0).castShadow=false
  glass.visible=false;this.damageParts.push(glass)
 }
 modern(){
  const b=this.body,s=this.s,id=this.id,w=Math.max(.68,s.track+.22),len=s.base+1.18,y=s.r[0]+.22
  const bus=isBus(id),truck=isTruck(id),auto=isAuto(id),bike=isBike(id),compact=[5,6,19,20,21].includes(id),sedan=[7,8].includes(id)
  if(bike){
   box(b,this.paint,0,.82,-.18,.36,.35,.65,.11);box(b,this.trim,0,.83,.43,.30,.14,.54,.04)
   box(b,this.iron,0,.53,.02,.31,.36,.44,.055)
   for(const a of [-1,1]){rod(b,this.chrome,[a*.16,.48,-.7],[a*.16,1.15,-.38],.035);rod(b,this.chrome,[a*.15,.36,.13],[a*.19,.35,.77],.045)}
   rod(b,this.chrome,[-.34,1.18,-.44],[.34,1.18,-.44],.025)
   cyl(b,this.light,0,1.02,-.66,.145,.13).rotation.x=PI/2
   this.cockpit.set(0,1.4,.04);this.bonnet.set(0,1.22,-.5);this.exhaust.set(.16,.39,.89)
   for(const hub of this.hubs)hub.position.x=0
   return
  }
  const height=bus?3.1:truck?2.93:auto?1.96:[15,16,17,18,26,35].includes(id)?2.05:id===19?1.83:compact?1.62:1.5
  const bodyH=bus?.84:truck?.62:auto?.55:.53
  // Beveled loft profile: tapered nose, broad cabin shoulders and rounded tail.
  const outline=new T.Shape();outline.moveTo(-w*.38,-len*.49);outline.quadraticCurveTo(-w*.5,-len*.45,-w*.5,-len*.30);outline.lineTo(-w*.5,len*.36);outline.quadraticCurveTo(-w*.49,len*.49,-w*.38,len*.49);outline.lineTo(w*.38,len*.49);outline.quadraticCurveTo(w*.5,len*.49,w*.5,len*.36);outline.lineTo(w*.5,-len*.30);outline.quadraticCurveTo(w*.5,-len*.49,w*.38,-len*.49);outline.closePath()
  const shell=new T.ExtrudeGeometry(outline,{depth:bodyH*.67,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.065,bevelThickness:.045,curveSegments:5});shell.rotateX(Math.PI/2)
  mesh(b,shell,this.paint,0,y+bodyH*.65,0)
  box(b,this.trim,0,y-.13,-len*.5,w*.94,.18,.13,.035)
  box(b,this.trim,0,y-.13,len*.5,w*.94,.18,.13,.035)
  const cabLen=bus?len*.92:truck?1.63:auto?len*.85:sedan?len*.54:len*.70
  const cabZ=bus?0:truck?-len*.5+.93:auto?.04:.12
  const cabLow=y+bodyH*.65,cabHigh=height-.13
  // Solid dark cabin interior core + rear seats so modern() SUVs (Rock Crawler etc.) are never hollow!
  box(b,this.trim,0,(cabLow+cabHigh)*.46,cabZ,w*.84,(cabHigh-cabLow)*.82,cabLen*.86)
  for(const sx of [-w*.24,w*.24]){
   box(b,this.trim,sx,cabLow+.28,cabZ+.28,.40,.46,.14,.04)
   box(b,this.trim,sx,cabLow+.56,cabZ+.28,.22,.16,.11,.04)
  }
  this.glass.opacity=.62;this.glass.color.setHex(0x16242c)
  box(b,this.glass,0,(cabLow+cabHigh)*.5,cabZ,w*.91,cabHigh-cabLow,cabLen,.06)
  box(b,auto?this.trim:this.paint,0,height-.065,cabZ,w*.98,.13,cabLen+.12,.045)
  for(const side of [-1,1]){
   for(let j=0;j<(bus?7:truck?2:3);j++){
    const z=cabZ-cabLen*.5+j*cabLen/(bus?6:truck?1:2)
    box(b,this.paint,side*w*.473,(cabLow+cabHigh)*.5,z,.105,cabHigh-cabLow+.02,.11)
   }
   box(b,this.light,side*w*.34,y+.18,-len*.505,w*.22,.17,.052,.025)
   box(b,this.brake,side*w*.36,y+.19,len*.505,w*.16,.18,.055,.018)
   if((bus&&side===-1)||!truck&&!auto&&!bus){const d=group(b,side*w*.506,cabLow,cabZ-cabLen*.42);box(d,this.paint,0,-.10,.34,.075,.46,.70,.025);box(d,this.glass,0,(cabHigh-cabLow)*.5,.35,.05,cabHigh-cabLow,.68);box(d,this.chrome,side*.05,.03,.57,.05,.055,.16,.009);bake(d);this.doors.push(d)}
  }
  if(truck&&id!==27&&id!==30&&id!==32){
   box(b,this.paint,0,y+.66,len*.17,w*.94,.81,len*.57,.04)
   for(let j=0;j<9;j++)for(const sign of [-1,1])box(b,this.iron,sign*w*.48,y+.66,len*.02+j*len*.052,.07,.73,.09)
  }
  if(id===8)box(b,paint(0xf5c246),0,height+.11,.02,.44,.20,.27,.025)
  if(isEmergency(id)){box(b,this.led,0,height+.10,.08,.92,.20,.24,.04);box(b,this.brake,-.37,height+.12,.08,.19,.17,.23);box(b,paint(0x376be0),.37,height+.12,.08,.19,.17,.23)}
  if(id===27){const tank=cyl(b,this.chrome,0,y+1.0,len*.16,w*.44,len*.59,20);tank.rotation.x=PI/2}
  if(id===30){this.hydraulic=group(b,0,y+.48,len*.44);box(this.hydraulic,this.paint,0,.32,-len*.28,w,.62,len*.56,.045);for(const side of [-1,1])box(this.hydraulic,this.iron,side*w*.48,.73,-len*.28,.075,.65,len*.56)}
  if(id===32){this.hydraulic=group(b,0,y+.70,.25);box(this.hydraulic,this.paint,0,.28,-1.15,.35,.38,2.8,.04);this.craneExtension=group(this.hydraulic,0,.28,-2.4);box(this.craneExtension,this.iron,0,0,-.6,.23,.22,2.2,.03);cyl(this.craneExtension,this.chrome,0,-.35,-1.65,.025,.7,8)}
  if(id===31){cyl(b,this.iron,0,s.r[0],-s.base*.5,s.r[0],s.track+.25,24).rotation.z=PI/2}
  if(id===18){box(b,this.iron,0,height+.08,0,w,.12,len*.54,.025);for(const side of [-1,1])rod(b,this.chrome,[side*w*.45,y,-len*.5],[side*w*.45,height+.1,len*.25],.045)}
  for(let j=0;j<5;j++)box(b,this.iron,0,y+.07+j*.047,-len*.505,w*.43,.024,.032)
  this.interior(auto?0:.37,cabZ-cabLen*.30,height-.30)
  this.bonnet.set(0,bus||truck?height-.35:y+bodyH+.10,-len*.46)
  this.exhaust.set(truck?w*.45:.33,truck?height-.10:.44,truck?cabZ+1:len*.51)
 }
 customize(u:Profile){
  this.paint.color.set(u.paint||this.s.color);this.roofEnabled=u.led;this.led.emissive.setHex(0)
  this.plates.forEach((map,i)=>{
   const el=map.image as HTMLCanvasElement,c=el.getContext('2d')!
   c.fillStyle=i===2?'#152026':(this.s.category==='Commercial'||this.s.category==='Trucks/Bus'||this.id===8||isAuto(this.id))?'#d7b34b':'#ecebe4';c.fillRect(0,0,el.width,el.height)
   if(i!==2){c.fillStyle='#315273';c.fillRect(0,0,44,el.height);c.font='bold 16px Arial';c.fillStyle='#fff';c.fillText('IND',22,el.height*.81)}
   c.fillStyle=i===2?'#ffda87':'#111b24';c.textAlign='center';c.font='700 68px Barlow, Arial'
   c.fillText(i===2?u.slogan:u.plate,el.width/2+(i===2?0:22),i===2?67:81,el.width-(i===2?18:64));map.needsUpdate=true
  })
 }
 wheel(p:T.Group,r:number,w:number,side:number){
  const m=this.trim,metal=this.chrome,work=diesel(this.id)
  const lathe=new T.LatheGeometry([[.44,-.48],[.72,-.5],[.85,-.46],[.93,-.37],[.947,.34],[.88,.46],[.71,.5],[.43,.47],[.44,-.48]].map(([x,y])=>new T.Vector2(x*r,y*w)),28)
  mesh(p,lathe,this.rubber,0,0,0).rotation.z=PI/2
  const width=w*.465*side
  const disc=(mat:T.Material,dep:number,rad:number,h:number,n=24)=>{
   cyl(p,mat,width*dep,0,0,rad*r,h,n).rotation.z=PI/2
  }
  const ridge=(mat:T.Material,dep:number,rad:number,h:number)=>{ring(p,mat,width*dep,0,0,r*rad,h).rotation.y=PI/2}
  disc(this.iron,0,.49,w*.85);disc(m,.94,.495,.035)
  ridge(this.tread,1,.81,.014);ridge(this.tread,1.058,.65,.006);ridge(metal,1.02,.524,.015)
  ridge(work?this.paint:this.iron,1.016,.472,.028);disc(this.iron,1.04,.232,.052)
  disc(work?this.paint:m,1.14,.16,.032,12);disc(metal,1.245,.074,.012,8)
  for(let i=0;i<8;i++){
   const a=i*PI/4,y=Math.cos(a),z=Math.sin(a)
   const spoke=box(p,work?metal:this.iron,width*1.04,y*r*.35,z*r*.35,.052,r*.29,r*.129)
   spoke.rotation.x=a
   cyl(p,metal,width*1.21,y*r*.185,z*r*.185,.015,.026,5).rotation.z=PI/2
   for(const offset of [0])cyl(p,metal,width*1.12,r*.46*Math.cos(a+offset),r*.46*Math.sin(a+offset),.008,.017,6).rotation.z=PI/2
  }
  const count=this.id>=5?12:work?20:28
  for(let i=0;i<count;i++){
   const a=i*2*PI/count
   for(const s of [-1,1]){
    const ang=a+s*.022
    const tread=box(p,this.tread,s*w*.231,r*.946*Math.cos(ang),r*.946*Math.sin(ang),w*.54,r*.103,r*(work?.144:.11))
    tread.rotation.set(ang,s*(work?.52:.26),0,'XYZ')
    if(!work&&i%2===0)box(p,this.tread,s*w*.438,r*.865*Math.cos(ang),r*.865*Math.sin(ang),w*.087,.063,.037).rotation.x=ang
   }
  }
  bake(p)
  // Preserve rubber/metal response but bake tiny bolts, spokes and treads into two draws.
  for(const hard of [false,true]){
   const parts:T.BufferGeometry[]=[]
   for(const part of [...p.children]){
    if(!(part instanceof T.Mesh)||!(part.material instanceof T.MeshStandardMaterial))continue
    if((part.material.metalness>.15)!==hard)continue
    const geo=part.geometry
    const col=new Float32Array(geo.attributes.position.count*3)
    for(let i=0;i<col.length;i+=3)part.material.color.toArray(col,i)
    geo.setAttribute('color',new T.BufferAttribute(col,3))
    parts.push(geo);p.remove(part)
   }
   if(parts.length){
    const surface=new T.MeshStandardMaterial({vertexColors:true,metalness:hard?.62:.04,roughness:hard?.29:.85})
    const wheelMesh=mesh(p,mergeGeometries(parts),surface,0,0,0)
    wheelMesh.castShadow=!hard
    if(!hard)this.tyreMats.push(surface)
    for(const geo of parts)geo.dispose()
   }
  }
 }
 plate(rear:boolean){
  const id=this.id,b=this.body
  const tex=canvas(512,112,c=>{
   c.fillStyle=id>1?'#ffc61e':'#fff9dd';c.fillRect(0,0,512,112)
   c.fillStyle='#17458d';c.fillRect(0,0,49,112);c.fillStyle='white';c.font='bold 19px Arial';c.fillText('IND',6,88)
   const code=['XX 4821','AK 1777','TN 3650','RD 7791'][id]??(String.fromCharCode(65+id%26,65+(id*3)%26)+' '+(1000+id*237))
   c.fillStyle='#101922';c.font='bold 74px Arial';c.fillText('UP 62 '+code,62,82,432)
  })
  this.plates.push(tex)
  const m=new T.MeshStandardMaterial({map:tex,roughness:.37})
  const z=rear?([2.109,2.418,1.841,1.96,2.48][id]??this.s.base*.5+.64):([-2.164,-2.47,-2.29,-2.06,-2.45][id]??-this.s.base*.5-.64),x=rear&&id!==1&&id!==9&&id!==10?-.526:0,y=rear?.663:id===2?.77:.581
  box(b,this.trim,x,y,z,isBike(id)?.31:.649,.17,.044,.015)
  mesh(b,new T.PlaneGeometry(isBike(id)?.29:.608,.135),m,x,y,z+(rear?.023:-.023)).rotation.y=rear?0:PI
 }
 interior(x:number,z:number,y:number){
  const b=this.body,t=this.trim
  box(b,t,x,y-.37,z+.37,.56,.145,.56,.054)
  box(b,t,x,y-.063,z+.625,.54,.69,.14,.065).rotation.x=.125
  box(b,t,x,y+.324,z+.67,.32,.22,.13,.046)
  rod(b,t,[x,y-.35,z-.15],[x,y,z],.052)
  const w=this.steer
  const pivot=group(b,x,y,z);pivot.rotation.x=-.48;pivot.add(w)
  ring(w,t,0,0,0,.198,.022);box(w,t,0,0,0,.128,.11,.072,.024)
  for(let i=0;i<3;i++){
   const a=i*2*PI/3+PI/2
   rod(w,this.iron,[0,0,0],[.19*Math.cos(a),-.19*Math.sin(a),0],.019)
  }
  bake(w)
  this.cockpit.set(x,y+.396,z+.506)
 }
 car(suv:boolean){
  const b=this.body,t=this.trim,m=this.paint,iron=this.iron,c=this.chrome
  const end=suv?2.36:1.937,rear=suv?2.36:1.982,roof=suv?1.974:2.053
  const start=suv?-.987:-.757
  box(b,m,0,.942,0,1.834,.641,rear+end,.115)
  box(b,t,0,.642,0,1.875,.185,rear+end,.074)
  box(b,m,0,1.244,(start-end)/2,1.766,.186,end+start+.057,.081)
  box(b,t,0,1.211,(rear+start)*.5,1.83,.057,rear-start,.021)
  box(b,t,0,roof-.025,(start+rear+.16)/2,1.857,.153,rear-start-.05,.061)
  box(b,suv?m:t,0,roof-.027,(start+rear+.16)/2,1.89,.115,rear-start-.063,.052)
  box(b,t,0,1.257,start+.14,1.71,.21,.384,.045)
  const sl=suv?.488:.196
  const windowZ=start+sl*.5
  const glass=this.glass;glass.opacity=.62;glass.color.setHex(0x18262e);glass.roughness=.14;glass.metalness=.38;glass.clearcoat=.85
  box(b,glass,0,1.619,windowZ,1.625,.672,.028).rotation.x=Math.atan(sl/.652)
  // Solid rear tailgate + dark recessed cabin interior (seats, headrests, rollbar) so Desi 4x4 is never hollow
  box(b,m,0,.97,rear-.06,1.76,.62,.11,.035)
  box(b,t,0,.84,rear-.42,1.66,.38,.92)
  for(const sx of [-.42,.42]){
   box(b,t,sx,1.22,rear-.52,.44,.52,.13,.04)
   box(b,t,sx,1.53,rear-.51,.24,.18,.11,.04)
  }
  rod(b,iron,[-.68,1.24,rear-.25],[-.68,1.88,rear-.25],.035)
  rod(b,iron,[.68,1.24,rear-.25],[.68,1.88,rear-.25],.035)
  rod(b,iron,[-.68,1.88,rear-.25],[.68,1.88,rear-.25],.035)
  box(b,glass,0,1.599,rear-.041,1.595,.617,.036)
  if(!suv)box(b,t,0,1.201,rear-.01,1.77,.10,.075)
  for(const s of [-1,1]){
   const X=(v:number)=>s*v
   const foot=start+.01,top=start+sl
   rod(b,t,[X(.812),1.243,foot],[X(.812),roof,top],.065)
   box(b,t,X(.845),1.598,rear-.087,.132,.786,.183,.036)
   box(b,t,X(.837),1.6,.544,.076,.723,.138)
   box(b,this.glass,X(.835),1.601,(rear+top)*.5,.025,.652,rear-top-.155)
   box(b,t,X(.832),1.285,(rear+start)*.5,.087,.082,rear-start)
   box(b,t,X(.959),.539,0,.212,.09,this.s.base-1,.035)
   box(b,iron,X(1.021),.56,0,.07,.04,this.s.base-1.06)
   for(const z of [start+.093,.547,...(suv?[1.451]:[])]){
    box(b,t,X(.919),.951,z,.009,.594,.013)
    if(!suv)for(const y of [.81,1.119])box(b,iron,X(.927),y,z,.026,.062,.093)
   }
   for(const z of suv?[.365,1.35]:[.368])box(b,suv?c:t,X(.939),1.133,z,.047,.044,.224,.016)
   rod(b,t,[X(.855),1.305,start+.257],[X(1.072),1.457,start+.259],.031)
   box(b,t,X(1.095),1.466,start+.242,.235,.155,.145,.052)
   box(b,c,X(1.095),1.469,start+.321,.205,.13,.012,.005)
   for(const z of [-this.s.base*.5,this.s.base*.5]){
    const arch=group(b,X(.897),.45,z),r=this.s.r[0]+.167
    for(let k=-3;k<=3;k++){
     const a=k*.429
     box(arch,t,0,Math.cos(a)*r,Math.sin(a)*r,.372,.184,r*.47,.036).rotation.x=a
    }
    bake(arch)
   }
   const tailZ=rear+.027
   box(b,t,X(.741),1.022,tailZ,.258,.347,.078,.032)
   box(b,this.brake,X(.741),1.025,tailZ+.042,.208,.256,.034,.015)
   box(b,this.amber,X(.741),1.044,tailZ+.065,.162,.049,.011)
   box(b,this.light,X(.741),.956,tailZ+.064,.14,.019,.015)
   box(b,t,X(.778),roof+.098,.65,.057,.067,2.535)
   for(const z of [-.39,.471,1.67])box(b,t,X(.769),roof+.057,z,.072,.095,.095)
   if(!suv){
    box(b,t,X(.708),1.327,-1.28,.043,.034,.843)
    box(b,iron,X(.842),1.25,-1.74,.064,.135,.081)
    box(b,this.amber,X(.938),1.149,-1.721,.043,.068,.15,.017)
   }
   rod(b,t,[X(.622),1.337,start-.012],[X(.058),1.403,start+.012],.011)
   rod(b,t,[X(.84),.439,1.12],[X(.84),.397,rear+.083],.053)
   box(b,this.brake,X(.443),.62,-end-.145,.1,.088,.142,.022)
   if(!suv)ring(b,this.brake,X(.481),.47,-end-.193,.064,.016)
  }
  box(b,t,0,.595,-end-.093,2.114,.239,.241,.053)
  box(b,iron,0,.373,-end+.066,1.236,.201,.184,.04).rotation.x=-.28
  for(let i=-3;i<=3;i++)box(b,t,i*.126,.368,-end-.039,.05,.084,.017)
  box(b,t,0,.59,rear+.022,2.054,.23,.187,.045)
  if(suv){
   box(b,t,0,1,-end-.026,1.735,.469,.086,.04)
   for(let i=-4;i<=4;i++)box(b,c,i*.118,1.008,-end-.084,.047,.379,.031,.013)
   for(const s of [-1,1]){
    box(b,this.light,.712*s,1.039,-end-.08,.345,.129,.033,.014)
    box(b,this.amber,.845*s,.915,-end-.078,.104,.057,.052)
    box(b,t,.836*s,1.631,1.526,.067,.69,.127)
   }
   box(b,c,0,1.249,-end-.032,1.665,.026,.065)
   box(b,m,0,roof,2.32,1.762,.09,.37,.04)
  }else{
   for(let i=-3;i<=3;i++){
    box(b,iron,.122*i,1.023,-end-.008,.101,.437,.041,.02)
    box(b,this.rubber,.122*i,1.023,-end-.036,.076,.391,.031,.015)
   }
   for(const s of [-1,1]){
    const x=.635*s
    ring(b,t,x,1.074,-end-.029,.17,.034)
    ring(b,c,x,1.074,-end-.062,.145,.015)
    cyl(b,this.light,x,1.074,-end-.065,.131,.036,36).rotation.x=PI/2
    box(b,c,x,1.075,-end-.091,.251,.017,.023)
    cyl(b,this.amber,x,.817,-end-.017,.048,.06).rotation.x=PI/2
    box(b,t,.776*s,.582,-end-.202,.229,.127,.063,.023)
    box(b,this.light,.776*s,.582,-end-.237,.126,.064,.021)
   }
   for(let j=0;j<5;j++)box(b,t,0,roof+.13,-.381+j*.5,1.574,.053,.054)
   for(const x of [-.748,.748])box(b,iron,x,roof+.19,.623,.04,.077,2.3)
   box(b,t,0,roof+.141,-.598,1.47,.147,.166,.027)
   for(let i=-8;i<=8;i++)box(b,this.led,i*.08,roof+.144,-.687,.057,.065,.017)
   rod(b,t,[.94,1.197,-.984],[.94,2.08,-.65],.065)
   box(b,t,.94,2.084,-.704,.155,.155,.219,.061)
   const spare=group(b,0,1.312,2.17);spare.rotation.y=-PI/2;this.wheel(spare,.44,.307,1)
   const decal=canvas(512,112,c=>{c.fillStyle='#171d21';c.font='italic 900 87px Arial';c.fillText('4×4',12,89);c.fillRect(173,55,314,23);c.fillRect(201,22,283,14)})
   for(const s of [-1,1])mesh(b,new T.PlaneGeometry(.68,.143),new T.MeshBasicMaterial({map:decal,transparent:true}),s*.921,1.168,-1.333).rotation.y=s*PI/2
  }
  this.interior(.391,start+.44,1.302);box(b,t,-.395,1.161,.335,.484,.598,.24,.081)
  this.bonnet.set(0,1.54,start-.098);this.exhaust.set(.84,.397,rear+.139)
 }
 machine(loader:boolean){
  const b=this.body,t=this.trim,m=this.paint,c=this.chrome
  const h=loader?2.96:2.79
  box(b,m,0,.895,.096,1.295,.59,3.39,.073)
  box(b,m,0,1.249,-1.162,1.039,.775,1.68,.095)
  box(b,t,0,1.231,-1.996,.889,.593,.069,.025)
  for(let j=0;j<9;j++)box(b,this.iron,0,.998+j*.062,-2.042,.742,.026,.03)
  for(const s of [-1,1]){
   box(b,this.light,.356*s,1.27,-2.054,.183,.151,.034,.014)
   box(b,m,.895*s,1.656,1.12,.635,.14,1.658,.049)
   box(b,this.brake,.935*s,1.668,1.951,.266,.094,.049)
   box(b,this.amber,.935*s,1.677,1.865,.329,.105,.152)
   rod(b,t,[.694*s,.95,1.294],[.694*s,h,1.294],.061)
   box(b,t,.776*s,.71,.055,.421,.081,.43)
   box(b,c,.771*s,.997,.02,.265,.057,.43)
   rod(b,t,[.649*s,2.19,-.083],[.99*s,2.275,-.202],.026)
   box(b,t,1.015*s,2.216,-.204,.203,.253,.091,.042)
   if(loader){
    rod(b,t,[.716*s,.86,-.404],[.716*s,h,-.327],.065)
    box(b,this.glass,.694*s,2.12,.511,.019,1.435,1.496)
   }
   box(b,this.iron,.531*s,1.376,-1.369,.035,.356,.766)
   for(let j=0;j<7;j++)box(b,t,.559*s,1.356,-1.651+j*.103,.027,.291,.046).rotation.x=.159
  }
  box(b,loader?m:paint(0xffeac2),0,h,.474,1.847,.16,2.088,.061)
  box(b,t,0,h-.106,.474,1.721,.097,1.945)
  cyl(b,t,-.409,1.967,-1.261,.076,1.282)
  cyl(b,this.iron,-.409,1.951,-1.261,.102,.657)
  cyl(b,t,-.409,2.61,-1.261,.103,.032).rotation.z=.28
  this.exhaust.set(-.409,2.615,-1.261)
  this.interior(0,.158,1.781)
  this.bonnet.set(.075,1.912,-.641)
  if(!loader){
   box(b,t,0,.716,-2.111,1.323,.342,.321,.032)
   for(let i=-4;i<=4;i++)box(b,this.iron,i*.135,.711,-2.242,.116,.346,.055)
   rod(b,t,[0,.47,1.339],[0,.47,2.078],.094)
   return
  }
  box(b,this.glass,0,2.151,-.348,1.307,1.339,.018)
  box(b,this.glass,0,2.118,1.297,1.307,1.38,.018)
  cyl(b,t,0,h+.125,.481,.127,.094);cyl(b,this.beacon,0,h+.249,.481,.102,.19)
  const f=this.front;f.position.set(0,1.327,-.15)
  for(const s of [-1,1]){
   rod(f,t,[.839*s,0,0],[.839*s,-.531,-2.575],.116)
   rod(f,m,[.824*s,.072,-.072],[.824*s,-.058,-1.685],.093)
   rod(f,c,[.824*s,-.058,-1.685],[.824*s,-.287,-2.644],.061)
   cyl(f,m,.842*s,0,0,.174,.318).rotation.z=PI/2
   box(f,m,s*1.113,-.576,-2.974,.093,.623,.794,.034)
  }
  box(f,m,0,-.488,-2.592,2.269,.826,.132,.057).rotation.x=-.17
  box(f,this.iron,0,-.909,-3.022,2.358,.118,.987)
  for(let j=-5;j<=5;j++)box(f,t,j*.21,-.924,-3.528,.106,.106,.282)
  this.pivot.position.set(0,1.043,1.78)
  const a=this.back
  rod(a,m,[0,0,0],[0,1.762,1.036],.201)
  rod(a,t,[0,1.728,1.036],[0,.188,1.958],.135)
  rod(a,c,[0,1.51,.656],[0,.622,1.634],.071)
  box(a,this.iron,0,.205,2.134,.647,.635,.531,.068).rotation.x=.24
  for(const k of [a,f])bake(k)
 }
 lighting(lights:boolean,brake:boolean,time:number,night=false){
  this.light.emissiveIntensity=lights?2.82:.09;this.brake.emissiveIntensity=brake?4:night?.96:.15
  this.beacon.emissive.set(0xff8000);this.beacon.emissiveIntensity=1.2+1.2*Math.sin(time*9)
  for(const a of this.lamps){a.visible=lights&&night;a.intensity=night?545:0}
  for(const a of this.glints){a.visible=lights;a.scale.setScalar(night?2.25:.84);a.material.opacity=night?.92:.58}
  for(const beam of this.beams){
   beam.visible=lights&&night
   ;(beam.material as T.MeshBasicMaterial).opacity=night?.085:0
  }
  for(const tg of this.tailGlows){
   tg.material.opacity=brake?.88:night?.42:.12
   tg.scale.setScalar(brake?1.55:night?.95:.62)
  }
 }
 setupCabin(p:VehiclePhysics,active:boolean,rain:boolean,wipers:boolean,t:number,mode:number){
  this.cabin.update(p,active,rain,wipers,t,mode)
  this.led.emissive.setHex(mode===3&&this.roofEnabled?0xeddebf:0);this.led.emissiveIntensity=mode===3?2:0
  for(const light of this.lamps)if(light.visible){light.intensity=mode>=2?690:280;light.distance=mode>=2?55:32}
 }
 update(p:VehiclePhysics,t:number,lights:boolean,night:boolean,idle=false,quality=0){
  const b=this.body
  this.root.position.set(p.x,p.y,p.z);this.root.rotation.y=p.yaw
  this.dirt.value=p.dirt;this.scuff.value=1-p.hull/100
  for(const m of this.tyreMats)m.color.setRGB(1+p.dirt*.40,1-p.dirt*.12,1-p.dirt*.39)
  b.rotation.set(p.pitch+p.impact*.045,0,p.roll+p.impact*Math.sin(t*39)*.098+(isAuto(this.id)?-p.steer*.18:0),'YXZ');b.position.y=(p.raised?.099:0)+Math.sin(t*17)*.0022
  for(let i=0;i<this.hubs.length;i++){
   const w=p.wheels[i];if(!w)continue;const hub=this.hubs[i],dx=w.x-p.x,dz=w.z-p.z
   hub.position.set(w.side===0?0:dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw),w.y-p.y,dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw))
   hub.rotation.set(0,idle&&i<2?-.19:-w.angle,p.roll*.52,'YXZ')
   this.rollers[i].rotation.x=w.spin
   const contact=hub.children[1];contact.visible=w.ground
   contact.position.y=-this.s.r[w.axle]/Math.max(.79,w.normal.y)+.025+w.sink
   if(this.springs[i])this.springs[i].scale.y=clamp(1-w.travel/.34,.4,1.6)
  }
  this.steer.rotation.z=-p.steer*2.26;this.front.rotation.x=-.124+p.lift*1.061
  this.pivot.rotation.y=p.swing;this.back.rotation.x=.417-p.boom*.9
  this.lighting(lights,p.brake,t,night)
  if(this.lightDamage>0){this.lamps[0].visible=false;this.glints[0].visible=false;if(this.lightDamage>1){this.lamps[1].visible=false;this.glints[1].visible=false}}
  if(quality===0&&this.lightDamage===0)this.lamps[1].visible=false
  for(const d of this.doors)d.rotation.y+=( (this.doorOpen?(d.position.x<0?-1:1):0)-d.rotation.y)*.14
  if(this.hydraulic){this.hydraulic.rotation.x=this.id===30?p.lift*.8:-p.lift*.9;this.hydraulic.rotation.y=this.id===32?p.swing:0}
  if(this.craneExtension)this.craneExtension.position.z=-2.4-p.lift*2.4
  const blink=Math.sin(t*8)>0;this.signalL.emissiveIntensity=blink&&(this.indicator===1||this.indicator===3)?4:.05;this.signalR.emissiveIntensity=blink&&(this.indicator===2||this.indicator===3)?4:.05
  this.reverseLight.emissiveIntensity=p.displayGear==='R'?3:.05
  for(const {node,name,base,mats} of this.importedBindings){
   if(name.startsWith('door_'))node.rotation.y=base.y+(this.doorOpen?(name.endsWith('l')?-1:1)*.85:0)
   else if(name==='hood'||name==='trunk'||name==='tailgate')node.rotation.x=base.x+(this.doorOpen?.45:0)
   else if(name==='steering_wheel')node.rotation.z=base.z-p.steer*2.26
   else if(name==='speed_needle')node.rotation.z=base.z-Math.min(1,Math.abs(p.v)/this.s.max)*4.5
   else if(name==='rpm_needle')node.rotation.z=base.z-Math.min(1,p.rpm/this.s.red)*4.5
   else if(name.startsWith('loader_')||name==='dump_bed'||name==='crane_boom')node.rotation.x=base.x-p.lift*.7
   else if(name.startsWith('backhoe_'))node.rotation.x=base.x-p.boom*.55
   else if(name==='radiator_fan'||name==='driveshaft')node.rotation.z=base.z+t*(name==='radiator_fan'?p.rpm*.025:p.v)
   else if(name.startsWith('indicator_')||name.startsWith('brakelight_')||name.startsWith('beacon_')){
    const enabled=name.startsWith('indicator_l')?blink&&(this.indicator===1||this.indicator===3):name.startsWith('indicator_r')?blink&&(this.indicator===2||this.indicator===3):name.startsWith('brakelight')?p.brake:this.siren&&blink
    for(const mat of mats){mat.emissive.setHex(name.startsWith('indicator')?0xffa51a:0xff210c);mat.emissiveIntensity=enabled?3:.05}
   }
  }
  if(this.inspect&&this.breakables[5])this.breakables[5].rotation.x=.45
  if(isEmergency(this.id)&&this.siren){this.led.emissive.setHex(Math.sin(t*12)>0?0xff1710:0x255cff);this.led.emissiveIntensity=3}
 }
}
