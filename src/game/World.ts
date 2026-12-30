import {mapId,isRampur} from './Maps'
import {MapScenery} from './MapScenery'
import * as T from 'three'
import {Atmosphere} from './Atmosphere'
import {buildDistrict} from './District'
import {box,cyl,mesh,rod,bake,group,paint,plain,ring} from './Parts'
import {heightAt,distRoad,track,inPad,inTown,road,river,makeTerrain,setWet,waterLevel,bogLevel} from './Terrain'
import {canvas,cloudNoise,glow} from './Textures'
import {rng,spawn,spawnClear,type Point,type Obstacle} from './types'
import {Effects} from './Effects'
import type {Vehicle} from './Vehicles'
import type {VehiclePhysics} from './VehiclePhysics'
import {bog,quarry,farm,WORLD_HALF} from './Regions'
import {canopy,crag} from './Vegetation'
const pi=Math.PI
const districtDistance=[110,175,245,345],sectorDistance=[160,250,360,480],instanceDistance=[.72,1.05,1.55,2.35],shadowDistance=[14,22,32,48],receiveDistance=[22,34,52,75]
const rand=rng(73437)
const pick=(a:number[])=>a[Math.floor(rand()*a.length)]
class Batch{
 transforms:T.Matrix4[]=[];colors:T.Color[]=[]
 constructor(public geo:T.BufferGeometry,public material:T.Material){}
 add(x:number,y:number,z:number,w:number,h:number,d:number,col:number,ry=0,rz=0,rx=0){
  this.transforms.push(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new T.Vector3(w,h,d)))
  this.colors.push(new T.Color(col))
 }
 build(p:T.Object3D,cast=true,distance=240,cell=99){
  const groups=new Map<number,number[]>()
  this.transforms.forEach((m,i)=>{
   const key=Math.floor(m.elements[12]/cell)*64+Math.floor(m.elements[14]/cell)
   let row=groups.get(key)
   if(!row){row=[];groups.set(key,row)}
   row.push(i)
  })
  for(const row of groups.values()){
   const obj=new T.InstancedMesh(this.geo,this.material,row.length)
   row.forEach((i,j)=>{obj.setMatrixAt(j,this.transforms[i]);obj.setColorAt(j,this.colors[i])})
   obj.computeBoundingSphere()
   obj.userData={distance,cast};obj.castShadow=cast;obj.receiveShadow=true
   p.add(obj)
  }
 }
}
function bladeGeometry(){
 const g=new T.BufferGeometry(),vertices:number[]=[]
 for(let i=0;i<7;i++){
  const x=rand()-.5,z=rand()-.5,y=.5+rand(),a=rand()*6.28,w=.032+rand()*.052
  vertices.push(x,0,z,x+w*Math.sin(a),0,z+w*Math.cos(a),x+rand()*.45-.22,y,z+.24)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.computeVertexNormals();return g
}
function palmFrond(){
 const data:number[]=[]
 for(let i=0;i<20;i++){
  const u=i/20,v=(i+1)/20
  const curve=(t:number)=>1.89*t-2.47*t*t
  for(const s of [-1,1]){
   const w=(.035+.17*Math.sin(u*pi))*s
   data.push(u,curve(u),0,v,curve(v),0,v+.08,curve(v)-.19,w,u,curve(u),0,v+.08,curve(v)-.19,w,u+.081,curve(u)-.18,w*.91)
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data,3));g.computeVertexNormals();return g
}
export class World{
 quality=0
 batches:T.InstancedMesh[]=[]
 sectors:{root:T.Group,x:number,z:number}[]=[]
 atmosphere:Atmosphere
 terrain=makeTerrain()
 props=new T.Group()
 obstacles:Obstacle[]=[]
 materials=new Map<number,T.MeshStandardMaterial>()
 repair:Point=[-8,137]
 district:T.Group; alternate?:MapScenery
 water:T.Mesh
 gate=new T.Group()
 service=new T.Group()
 effects:Effects
 grassTime={value:0};grassPlayer={value:new T.Vector2()}
 birds:T.Group[]=[]
 bulbs:T.PointLight[]=[]
 constructor(public scene:T.Scene,renderer:T.WebGLRenderer){
  this.atmosphere=new Atmosphere(scene,renderer)
  scene.add(this.terrain.group,this.props,this.gate,this.service)
  if(isRampur){this.settlement();this.roadside();this.district=buildDistrict(this.props,this.obstacles);this.expansion();this.fields();this.forest()}else{this.district=new T.Group();this.alternate=new MapScenery(this.props,this.obstacles);this.board(-13,137,3.2,5,1.8,pi/2,"SERVICE","FUEL • REPAIR","#175d48");if(mapId===0){this.board(-10,81,3.0,4,1.3,pi/2,"PURVANCHAL","CITY BYPASS");this.board(12,241,3,4,1.3,-pi/2,"DISTRICT","HOSPITAL","#325c7f");this.board(-10,321,3,4,1.3,pi/2,"POLICE","CHOWKI","#30465b")}else if(mapId===2)this.board(road(-75)+7,-75,3,4,1.3,pi,"SLOW","ICE PASS");else if(mapId===3)this.board(road(-60)+7,-60,3,4,1.3,pi,"THAR","DUNE ROUTE");else this.board(road(-85)+7,-85,3,4,1.3,pi,"COAST","BACKWATERS")}
  this.sectorBake()
  this.props.traverse(a=>{if(a instanceof T.InstancedMesh)this.batches.push(a)})
  this.water=this.createWater();scene.add(this.water);if(!isRampur){this.water.visible=false;if(mapId===4){const sea=new T.Mesh(new T.PlaneGeometry(740,1600),new T.MeshPhysicalMaterial({color:0x365c66,roughness:.19,metalness:.1,clearcoat:.8,bumpMap:cloudNoise(),bumpScale:.21}));sea.rotation.x=-pi/2;sea.position.set(435,waterLevel,0);scene.add(sea)}}
  const puddle=new T.Mesh(new T.PlaneGeometry(57,57,1,1),new T.MeshStandardMaterial({color:0x604835,roughness:.19,metalness:.14,bumpMap:cloudNoise(),bumpScale:.13,transparent:true,opacity:.74,depthWrite:false}));puddle.rotation.x=-pi/2;puddle.position.set(bog[0],bogLevel,bog[1]);scene.add(puddle);puddle.visible=isRampur
  this.makeGate(this.gate,0xffa422);this.makeGate(this.service,0x53f3b1)
  this.service.position.set(this.repair[0],heightAt(...this.repair),this.repair[1])
  const wing=plain(0x312d29)
  for(let i=0;i<12;i++){
   const bird=group(scene)
   for(const s of [-1,1])box(bird,wing,.333*s,0,0,.742,.054,.177).rotation.z=.34*s
   bake(bird);this.birds.push(bird)
  }
  this.effects=new Effects(scene)
 }
 sectorBake(){
  const sectors=new Map<number,{root:T.Group,x:number,z:number}>()
  for(const part of [...this.props.children]){
   if(!(part instanceof T.Mesh)||part instanceof T.InstancedMesh)continue
   const cx=Math.floor(part.position.x/104),cz=Math.floor(part.position.z/104),key=cx*64+cz
   let sector=sectors.get(key)
   if(!sector){sector={root:group(this.props),x:(cx+.5)*104,z:(cz+.5)*104};sectors.set(key,sector)}
   sector.root.add(part)
  }
  for(const sector of sectors.values()){bake(sector.root);this.sectors.push(sector)}
 }
 mat(color:number){
  if(!this.materials.has(color))this.materials.set(color,paint(color))
  return this.materials.get(color)!
 }
 obstacle(x:number,z:number,r:number,anchor=false){this.obstacles.push({x,z,r,anchor})}
 board(x:number,z:number,y:number,width:number,h:number,ry:number,line1:string,line2:string,col='#175d48',ink='#fff9df'){
  const tex=canvas(1024,512,(ctx,w,v)=>{
   ctx.fillStyle=col;ctx.fillRect(0,0,w,v)
   ctx.strokeStyle=ink;ctx.lineWidth=12;ctx.strokeRect(22,22,w-44,v-44)
   ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.font='700 154px "Noto Sans Devanagari", Arial';ctx.fillText(line1,w/2,166,w-72)
   ctx.font='700 146px Barlow, Arial';ctx.fillText(line2,w/2,357,w-72)
  })
  const g=group(this.props,x,heightAt(x,z)+y,z);g.rotation.y=ry
  box(g,this.mat(0x454534),0,0,0,width+.062,h+.061,.107)
  mesh(g,new T.PlaneGeometry(width,h),new T.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0x544935}),0,0,.061)
  for(const s of [-1,1])cyl(g,this.mat(0x797970),s*width*.345,-y*.53,-.047,.062,y+.2)
  if(line2!=="SHREE RAM DHABA")this.obstacle(x,z,width*.39)
 }
 settlement(){
  const b=this.props,M=(col:number)=>this.mat(col),x=-14,z=163,y=heightAt(x,z)
  const brass=M(0xc49543),wood=M(0x723e1d),roof=M(0x984233),blue=M(0x166d85),dark=M(0x242724),cream=M(0xcbb08b)
  box(b,M(0xa18971),x+1,y+.045,z,10,.18,13)
  box(b,cream,x-1.9,y+1.98,z,4,3.9,11)
  box(b,dark,x+.11,y+1.66,z,.12,2.885,8)
  box(b,roof,x+.45,y+4.099,z,9.845,.215,12.852).rotation.z=-.077
  for(let k=-13;k<=13;k++)box(b,k%2?brass:roof,x+5.279,y+3.476,z+k*.47,.15,.59,.473)
  for(const dz of [-5.86,0,5.86]){cyl(b,wood,x+4.95,y+1.85,z+dz,.099,3.79);this.obstacle(x+4.95,z+dz,.14)}
  box(b,blue,x+.834,y+.733,z,1.4,1.391,7)
  box(b,wood,x+.85,y+1.492,z,1.571,.088,7.16)
  this.board(x+4.437,z,4.98,8.4,2.247,pi/2,'चाय • खाना','SHREE RAM DHABA','#a82c10','#ffdf87')
  for(let j=-4;j<=4;j+=2){
   const light=plain(0xffe69d)
   rod(b,dark,[x+4.46,y+3.7,z+j],[x+4.46,y+3.13,z+j],.018)
   cyl(b,brass,x+4.46,y+3.121,z+j,.081,.146,10,.242)
   mesh(b,new T.SphereGeometry(.107,10,7),light,x+4.46,y+3,z+j)
   const flare=new T.Sprite(new T.SpriteMaterial({map:glow(),color:0xffbb47,depthWrite:false,blending:T.AdditiveBlending}))
   flare.position.set(x+4.46,y+2.98,z+j);flare.scale.setScalar(1.36);b.add(flare)
   if(j===0){const lamp=new T.PointLight(0xffa447,26,13);lamp.position.set(x+4.5,y+2.8,z+j);b.add(lamp);this.bulbs.push(lamp)}
  }
  for(const dz of [-4.22,.09,4]){
   const a=x+3.17,c=z+dz
   box(b,wood,a,y+.63,c,1.23,.126,2.382)
   for(let j=-7;j<=7;j++)box(b,j%2?cream:roof,a,y+.704,c+j*.143,1.14,.032,.105)
   for(const s of [-1,1])for(const k of [-1,1])cyl(b,wood,a+.546*s,y+.39,c+1.088*k,.063,.67)
   this.obstacle(a,c,.944)
  }
  for(let j=-4;j<=4;j++)this.obstacle(x-1.3,z+j,2.1)
  this.board(-12,136,2.43,3.424,1.4,pi/2,'ईंधन • मरम्मत','FUEL + REPAIR','#15635d')
  for(const s of [-1,1]){
   this.obstacle(-11,137+s*1.61,.49)
   box(b,roof,-11,4.53,137+s*1.61,.778,1.721,.829,.095)
   box(b,cream,-10.602,4.78,137+s*1.61,.056,.492,.632)
  }
  for(let k=-3;k<=3;k++)this.obstacle(x+1,z+k,.86)
  const villages:Point[]=[[59,53],[60,67],[89,68],[95,42],[81,23],[44,48],[-102,98],[-91,112],[-82,107],[-62,116],[30,183],[42,198]]
  // Weathered plaster/brick Canvas texture with lower-wall damp grime
  const plasterTex=canvas(256,256,(c,w,h)=>{
   c.fillStyle='#c4b49a';c.fillRect(0,0,w,h)
   for(let i=0;i<1600;i++){const x=rand()*w,y=rand()*h;c.fillStyle=i%2?'rgba(95,78,58,.14)':'rgba(235,224,204,.12)';c.fillRect(x,y,2+rand()*4,2+rand()*3)}
   const gr=c.createLinearGradient(0,h*.65,0,h);gr.addColorStop(0,'rgba(72,62,48,0)');gr.addColorStop(1,'rgba(64,56,42,.52)');c.fillStyle=gr;c.fillRect(0,h*.65,w,h*.35)
  })
  const plasterMat=(col:number)=>new T.MeshStandardMaterial({color:col,map:plasterTex,bumpMap:plasterTex,bumpScale:.04,roughness:.92,metalness:0})
  const chajjaMat=paint(0x8a7d6c,0,.9),frameMat=paint(0x4b3120,0,.88),thatchMat=paint(0xa68959,0,.96)
  for(const [X,Z] of villages){
   const Y=heightAt(X,Z),wall=plasterMat(pick([0xc7b192,0xb87c5d,0x8ea39d,0xd1bda0]))
   box(b,wall,X,Y+1.6,Z,7,4.2,5.8)
   box(b,M(0x5a5042),X,Y+.26,Z,7.18,.52,5.96) // Damp stone plinth
   for(const s of [-1,1]){
    // Corrugated pitched terracotta/rusty roof with eaves overhang
    box(b,roof,X,Y+4.04,Z+s*1.82,8.15,.22,4.05).rotation.x=.30*s
    // Recessed wooden door with frame & chajja sunshade
    box(b,frameMat,X+1,Y+1.26,Z+s*2.91,1.52,2.62,.10)
    box(b,dark,X+1,Y+1.22,Z+s*2.94,1.24,2.40,.08)
    box(b,chajjaMat,X+1,Y+2.64,Z+s*3.18,1.76,.12,.62)
    // Recessed framed window with chajja overhang
    box(b,frameMat,X-1.66,Y+1.82,Z+s*2.91,1.56,1.42,.10)
    box(b,dark,X-1.66,Y+1.82,Z+s*2.94,1.28,1.14,.08)
    box(b,chajjaMat,X-1.66,Y+2.60,Z+s*3.15,1.82,.11,.56)
    // Side window + frame
    box(b,frameMat,X+s*3.52,Y+1.82,Z,.10,1.28,1.34)
    box(b,dark,X+s*3.55,Y+1.82,Z,.08,1.02,1.08)
    this.obstacle(X+1.7*s,Z,2.831)
   }
   // Textured haystacks (natural muted straw, not bright yellow!)
   for(let i=0;i<2;i++){
    const a=X+5.1,c=Z+i*2.4,Y=heightAt(a,c)
    cyl(b,thatchMat,a,Y+.72,c,1.12,1.55,10,1.28)
    cyl(b,M(0x967a4e),a,Y+1.94,c,.18,1.02,10,1.22)
    this.obstacle(a,c,1)
   }
  }
 }
 roadside(){
  const b=this.props,con=this.mat(0xb6ab93),black=this.mat(0x292622),white=this.mat(0xfff2d8),orange=this.mat(0xfbac0b)
  this.board(-6.94,148.3,3.022,3.49,1.777,2.21,'रामपुर घाट','←  RAMPUR GHAT')
  this.board(8.9,96,2.544,3.45,1.55,0,'धीमे चलें','DRIVE SLOW','#f6c52c','#221e1a')
  this.board(-5,-51,2.467,3.816,1.535,-.25,'पहाड़ी चढ़ाई','STEEP CLIMB')
  this.board(84,-85,2.483,3.46,1.614,-.56,'तीव्र मोड़','SHARP TURN','#ffad13','#271e15')
  this.board(77,46,2.48,3,1.66,.21,'हॉर्न प्लीज़','HORN PLEASE','#1f7592')
  this.board(78,-227,2.69,4.17,1.83,0,'रामपुर घाट','SUMMIT  •  41 m')
  const milestones=new Batch(new T.BoxGeometry(),new T.MeshLambertMaterial())
  for(const [x,z,txt,yaw] of [[7.99,153,'RAMPUR 2 KM',2.69],[-6.4,111,'DEVGARH 8 KM',.22],[-21,54,'RAMPUR 2 KM',.3],[7,180,'NH-44',2.733]] as const){
   const y=heightAt(x,z)
   milestones.add(x,y+.611,z,.916,1.32,.411,0xd7d1bf,yaw)
   milestones.add(x,y+1.262,z,.929,.494,.446,0xc38e37,yaw)
   const tex=canvas(512,512,c=>{
    c.fillStyle='#22201a';c.font='bold 81px Barlow';c.textAlign='center';c.fillText('NH-44',256,93)
    c.fillText(txt.split(' ')[0],256,254,494);c.font='bold 137px Barlow';c.fillText(txt.slice(txt.indexOf(' ')+1),256,443,462)
   })
   mesh(b,new T.PlaneGeometry(.861,1.288),new T.MeshBasicMaterial({map:tex,transparent:true}),x+.234*Math.sin(yaw),y+.74,z+.234*Math.cos(yaw)).rotation.y=yaw
   this.obstacle(x,z,.4)
  }
  milestones.build(b,false,125,65)
  const pole=new Batch(new T.BoxGeometry(),new T.MeshLambertMaterial())
  let prev:number[]=[]
  for(let z=229;z> -50;z-=23){
   const x=road(z)-8.13,y=heightAt(x,z)
   pole.add(x,y+4.72,z,.292,9.821,.276,0xb9b8a9)
   for(const dy of [8.247,9.26])pole.add(x,y+dy,z,2.412,.143,.142,0x3a3230)
   this.obstacle(x,z,.17,true)
   for(const dx of [-1,0,1]){
    pole.add(x+dx,y+9.456,z,.096,.396,.105,0x342d27)
    if(prev.length){
     const curve=new T.QuadraticBezierCurve3(new T.Vector3(x+dx,y+9.613,z),new T.Vector3((prev[0]+x)*.5+dx,y+6.698,z+11.5),new T.Vector3(prev[0]+dx,prev[1]+9.613,z+23))
     mesh(b,new T.TubeGeometry(curve,11,.024,4),black,0,0,0)
    }
   }
   prev=[x,y]
  }
  pole.build(b)
  const barriers=new Batch(new T.BoxGeometry(),new T.MeshLambertMaterial())
  for(let z=-60;z> -226;z-=3.81){
   const x=road(z),slope=(road(z+.2)-road(z-.2))/.4
   for(const s of [-1,1]){
    const X=x+5.45*s/Math.hypot(1,slope),Z=z-5.45*s*slope/Math.hypot(1,slope),Y=heightAt(X,Z)
    const turn=Math.atan(slope)
    barriers.add(X,Y+.328,Z,.638,.869,1.672,0x9c978a,turn)
    barriers.add(X,Y+.725,Z,.651,.218,1.722,s===1?0xd3d0c1:0xb78a37,turn)
    for(const t of [-.55,0,.55])this.obstacle(X+Math.sin(turn)*t,Z+Math.cos(turn)*t,.38)
   }
  }
  barriers.build(b,true,155,64)
  for(let i=-5;i<=5;i++){
   const x=i*.834+road(104)
   box(b,i%2?orange:black,x,heightAt(x,104)+.013,104,.818,.053,.573)
  }
  for(let i=-3;i<=3;i++)for(const s of [-1,1]){
   const x=73+s*5.13,z=51+i*3,y=heightAt(x,z)
   this.obstacle(x,z,.105)
   const bamboo=this.mat(0x826c50)
   rod(b,bamboo,[x,y-.22,z],[x+.076,y+1.429,z],.065)
   for(const d of [.45,1.086])rod(b,bamboo,[x,y+d,z],[x,heightAt(x,z+3)+d,z+3],.056)
  }
 }
 expansion(){
  const b=this.props,brick=this.mat(0x8c5941),ash=this.mat(0x5d5b54),earth=this.mat(0x9f8564),sheet=this.mat(0x777e78)
  // Highway continuation: electricity, crash barriers, markers and a distant freight yard.
  const roadside=new Batch(new T.BoxGeometry(),new T.MeshLambertMaterial())
  for(let z=260;z<755;z+=31){
   const x=road(z),y=heightAt(x-8,z);roadside.add(x-8,y+4.3,z,.24,8.6,.28,0x8d8d80);roadside.add(x-8,y+8.1,z,2,.12,.13,0x5c5144);this.obstacle(x-8,z,.21,true)
   if(z%2===0)for(const sign of [-1,1])roadside.add(x+sign*5.4,heightAt(x+sign*5.4,z)+.45,z,.36,.9,.35,0xb9b4a2)
  }
  for(let z=-244;z>-730;z-=5.8){
   const x=road(z),slope=(road(z+.5)-road(z-.5))
   for(const sign of [-1,1]){
    const px=x+sign*5.2,pz=z,y=heightAt(px,pz)
    roadside.add(px,y+.46,pz,.55,.95,2.2,0x97938a,Math.atan(slope))
    this.obstacle(px,pz,.6)
   }
  }
  roadside.build(b,true,200,100)
  this.board(road(314)+7,314,2.8,3.5,1.4,pi,'राष्ट्रीय राजमार्ग','NH-44 • JAUNPUR 28 KM')
  this.board(-82,301,2.3,3.4,1.4,0,'सरसों • गेहूँ','FARM ROAD')
  this.board(212,95,2.6,3.8,1.5,pi/2,'कीचड़ • सावधान','MONSOON BOG')
  this.board(380,-162,2.9,4,1.5,.4,'ईंट भट्ठा','BRICK BHATTA / QUARRY')
  this.board(road(-690)+7,-690,3.3,4.5,1.6,0,'रामपुर घाट','UPPER GHAT VIEWPOINT')
  this.board(road(-445)+7,-445,2.9,3.8,1.55,0,'सावधान पत्थर','WATCH FOR FALLING ROCKS')
  const stake=new Batch(new T.CylinderGeometry(.065,.09,1,6),new T.MeshLambertMaterial())
  for(let i=0;i<22;i++){
   const a=i/22*pi*2,x=bog[0]+Math.sin(a)*34,z=bog[1]+Math.cos(a)*34
   if(track(x,z)<5)continue
   stake.add(x,heightAt(x,z)+.9,z,1,1.8,1,0x9c8152);this.obstacle(x,z,.13,true)
  }
  stake.build(b,false,120,64)
  // Brick kiln and loading stacks, with maneuvering space along the quarry track.
  const x=quarry[0]+18,z=quarry[1]+22,y=heightAt(x,z)
  cyl(b,brick,x,y+1.5,z,5.8,3,18,6.7);cyl(b,brick,x,y+9,z,1.1,15,16,1.68)
  cyl(b,ash,x,y+16.5,z,1.2,.65,16,1.2);this.obstacle(x,z,6.5)
  for(let i=0;i<5;i++){
   const px=x+9+i*3.2,pz=z-11,py=heightAt(px,pz)
   box(b,brick,px,py+.65,pz,2.3,1.3,2.1);for(let j=0;j<4;j++)box(b,earth,px,py+.23+j*.27,pz-1.06,2.31,.032,.05)
   this.obstacle(px,pz,1.55)
  }
  const sx=x-9,sz=z+12,sy=heightAt(sx,sz)
  box(b,earth,sx,sy+1.6,sz,8,3.2,6);box(b,sheet,sx,sy+3.3,sz,9,.2,7).rotation.z=.08
  this.obstacle(sx,sz,4.2)
  for(const [px,pz] of [[-325,211],[-395,166],[-475,153]]){
   const py=heightAt(px,pz);box(b,earth,px,py+1.25,pz,6,2.5,5);box(b,sheet,px,py+2.65,pz,7.2,.2,6.3).rotation.x=.13
   this.obstacle(px,pz,2.8)
  }
 }
 fields(){
  const grass=new T.MeshLambertMaterial({side:T.DoubleSide})
  grass.onBeforeCompile=s=>{
   s.uniforms.clock=this.grassTime;s.uniforms.playerXZ=this.grassPlayer
   s.vertexShader='uniform float clock;uniform vec2 playerXZ;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.x+=.18*position.y*sin(clock*1.9+instanceMatrix[3].z*.55+instanceMatrix[3].x); float bend=1.-smoothstep(1.1,3.1,length(instanceMatrix[3].xz-playerXZ));transformed.y*=1.-.82*bend;transformed.x+=position.y*bend*.65;')
  }
  const tufts=new Batch(bladeGeometry(),grass),stone=new Batch(crag(),this.terrain.rock),grit=new Batch(new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial())
  for(let i=0;i<11500;i++){
   const x=rand()*440-220,z=rand()*415-195
   if(inTown(x,z)||distRoad(x,z)<5.46||track(x,z)<3.8||inPad(x,z)||Math.abs(z-river(x))<9)continue
   const h=rand()*.55+.185
   tufts.add(x,heightAt(x,z)-.086,z,1.35,h,1.36,pick([0x6c743e,0x506039,0x8b8b49,0x777c40]),rand()*6)
  }
  for(const [cx,cz] of [[47,69],[-46,86],[15,167],[-51,165],[-68,35],[91,19]]){
   for(let i=0;i<850;i++){
    const x=cx+rand()*21-10.5,z=cz+rand()*19-9.5
    if(inTown(x,z)||track(x,z)<4.41||distRoad(x,z)<5.55)continue
    tufts.add(x,heightAt(x,z)-.073,z,1,.434+rand()*.371,1,pick([0x777a39,0x9c8e46,0x9d8741,0x63713a]),rand()*6)
   }
  }
  for(let i=0;i<2450;i++){
   const x=rand()*443-219,z=i<1050?river(x)+(rand()-.5)*22:rand()*-166-52
   if(Math.abs(x)<3||Math.hypot(x-13,z+76)<14||distRoad(x,z)<5.194||track(x,z)<4)continue
   const scale=.091+rand()**3*(i<1050?.469:2.1)
   if(Math.hypot(x-13,z+76)<15||Math.hypot(x-16,z-116)<10||Math.hypot(x+37,z-96)<10||!spawnClear(x,z,scale))continue
   const batch=scale<.31?grit:stone
   batch.add(x,heightAt(x,z)-.111,z,scale,.72*scale,scale*.81,pick([0xaaa99b,0xb7b1a2,0x929085,0x9b9a87]),rand()*pi)
   if(scale>=.31)this.obstacle(x,z,scale*.99,true)
  }
  for(let i=0;i<1770;i++){
   const x=rand()*20-5,z=rand()*28+129
   if(distRoad(x,z)<4.65&&rand()<.925)continue
   const r=.012+rand()**4*.071
   if(Math.hypot(x-13,z+76)<15||Math.hypot(x-16,z-116)<10||Math.hypot(x+37,z-96)<10||Math.hypot(x-spawn[0],z-spawn[1])<4.8)continue
   grit.add(x,heightAt(x,z),z,r,r*.371,r*.654,pick([0x824d2b,0x574337,0xbb865a,0xc69a67]),rand()*pi)
  }
  const farmColors=[0xa49a35,0x8c8837,0x6f8044,0x84964d]
  for(let i=0;i<9200;i++){
   const x=rand()*1500-750,z=rand()*1500-750
   if(Math.abs(x)<225&&Math.abs(z)<235||distRoad(x,z)<6||track(x,z)<5||Math.abs(z-river(x))<13||Math.hypot(x-bog[0],z-bog[1])<45||Math.hypot(x-quarry[0],z-quarry[1])<70)continue
   const h=.35+rand()*.7;tufts.add(x,heightAt(x,z)-.06,z,1.5,h,1.5,0x788047,rand()*6)
  }
  for(let row=0;row<70;row++)for(let col=0;col<46;col++){
   const x=farm[0]-65+row*1.9,z=farm[1]-45+col*2.25
   if(track(x,z)<5||distRoad(x,z)<6)continue
   tufts.add(x,heightAt(x,z),z,1.2,.72+rand()*.51,1.2,farmColors[Math.floor(row/14)%4],.15)
  }
  for(let i=0;i<185;i++){
   const x=quarry[0]+(rand()-.5)*115,z=quarry[1]+(rand()-.5)*96
   if(track(x,z)<6||Math.hypot(x-quarry[0]-18,z-quarry[1]-22)<20||Math.hypot(x-421,z+165)<10||Math.hypot(x-433,z+199)<10)continue
   const r=.45+rand()**2*1.75;stone.add(x,heightAt(x,z),z,r,r*.85,r*.92,0xa5a194,rand()*pi);this.obstacle(x,z,r*.86,true)
  }
  tufts.build(this.props,false,70,80);stone.build(this.props,true,142,72);grit.build(this.props,false,46,45)
 }
 forest(){
  const barkMap=canvas(512,512,(c,w,h)=>{
   c.fillStyle='#8c7964';c.fillRect(0,0,w,h);const r=rng(38)
   for(let i=0;i<580;i++){const x=r()*w;c.strokeStyle=i%2?'#5b4c3d':'#ab967c';c.lineWidth=1+r()*3;c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x-12,120,x+17,320,x-4,h);c.stroke()}
  });barkMap.wrapS=barkMap.wrapT=T.RepeatWrapping
  const bump=barkMap.clone();bump.colorSpace=T.NoColorSpace
  const bark=new Batch(new T.CylinderGeometry(.68,1.1,1,7),new T.MeshStandardMaterial({map:barkMap,bumpMap:bump,bumpScale:.12,roughness:.92}))
  const leaves=canopy(),foliage=new Batch(leaves.geo,leaves.material)
  leaves.material.onBeforeCompile=s=>{s.uniforms.clock=this.grassTime;s.vertexShader='uniform float clock;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.x+=.085*position.y*sin(clock*1.25+instanceMatrix[3].x*.06+instanceMatrix[3].z*.07);')}
  const fronds=new Batch(palmFrond(),new T.MeshLambertMaterial({side:T.DoubleSide}))
  const tree=(x:number,z:number,palm:boolean,h:number)=>{
   if(Math.hypot(x-13,z+76)<15||Math.hypot(x-16,z-116)<10||Math.hypot(x+37,z-96)<10||!spawnClear(x,z,1.1)||this.obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+1))return
   const y=heightAt(x,z),width=palm?.212:h*.048,lean=rand()*.14-.07
   bark.add(x,y+h*.48,z,width,h*1.12,width,0x5c4028,0,lean)
   this.obstacle(x,z,width,true)
   if(palm){
    for(let i=0;i<13;i++)fronds.add(x-lean*h*.5,y+h,z,2.77+rand()*.761,1.31+rand(),3,pick([0x2c541c,0x597329,0x355516,0x71842d]),i*2.4,rand()*.56-.113)
   }else{
    for(let i=0;i<10;i++){
     const a=i*2.406,d=(.18+rand()*.37)*h
     const X=x+d*Math.cos(a),Z=z+d*Math.sin(a),Y=y+h*(1.192+rand()*.27)-d*.771
     const r=h*(.24+rand()*.19)
     foliage.add(X,Y,Z,r,r*.88,r,pick([0x8b9665,0x9a9d70,0xa1ab77,0x688352,0x8d9e68]),a,rand()*.56-.28,rand()*.94-.47)
     if(i<5)bark.add((x+X)*.5,y+h*.79,(z+Z)*.5,width*.55,h*.685,width*.55,0x614329,-a,-.741)
    }
   }
  }
  for(const [x,z,h] of [[-8,178,11],[-16,152,10],[-27,161,15],[-13,143,9],[11,173,13],[16,135,12],[8,111,11]])tree(x,z,true,h)
  for(let i=0;i<476;i++){
   const x=rand()*454-227,z=rand()*455-222
   if(inTown(x,z)||distRoad(x,z)<8.15||track(x,z)<5.816||inPad(x,z)||Math.abs(z-river(x))<9.5||Math.hypot(x-4,z-145)<18)continue
   tree(x,z,rand()<.185&&z> -30,4.1+rand()*5.54)
  }
  for(let i=0;i<970;i++){
   const x=rand()*1500-750,z=rand()*1500-750
   if(Math.abs(x)<230&&Math.abs(z)<240||distRoad(x,z)<9||track(x,z)<7||Math.abs(z-river(x))<13||Math.hypot(x-bog[0],z-bog[1])<37||Math.hypot(x-quarry[0],z-quarry[1])<75||Math.hypot(x-farm[0],z-farm[1])<95)continue
   tree(x,z,z>0&&rand()<.17,4.5+rand()*7.5)
  }
  // Bog anchors stay outside the wheel ruts.
  for(const [x,z] of [[220,78],[275,84],[271,133],[219,139]])if(track(x,z)>6)tree(x,z,false,7.5)
  bark.build(this.props,true,240,100);foliage.build(this.props,true,240,100);fronds.build(this.props,true,220,100)
 }
 createWater(){
  const n=600,width=8,pos:number[]=[],idx:number[]=[],depth:number[]=[],edge:number[]=[]
  for(let i=0;i<=n;i++){
   const x=i/n*WORLD_HALF*2-WORLD_HALF
   for(let j=0;j<=width;j++){
    const u=j/width,z=river(x)+(u*2-1)*10.5
    pos.push(x,waterLevel,z);depth.push(Math.max(0,waterLevel-heightAt(x,z,undefined,true)));edge.push(Math.abs(u*2-1))
    if(i<n&&j<width){const a=i*(width+1)+j;idx.push(a,a+1,a+width+1,a+width+1,a+1,a+width+2)}
   }
  }
  const geo=new T.BufferGeometry()
  geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('depth',new T.Float32BufferAttribute(depth,1));geo.setAttribute('edge',new T.Float32BufferAttribute(edge,1));geo.computeVertexNormals()
  const uv=[];for(let i=0;i<pos.length;i+=3)uv.push(pos[i]/8,pos[i+2]/4)
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const noise=cloudNoise()
  const mat=new T.MeshPhysicalMaterial({color:0x2d6866,metalness:.14,roughness:.22,clearcoat:.42,clearcoatRoughness:.28,opacity:.72,transparent:true,depthWrite:false,bumpMap:noise,bumpScale:.18,envMapIntensity:.85})
  const phase={value:0}
  mat.userData.phase=phase
  mat.onBeforeCompile=shader=>{
   shader.uniforms.phase=phase
   shader.vertexShader='uniform float phase;attribute float depth,edge;varying vec3 waterInfo;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n waterInfo=vec3(depth,edge,position.x); transformed.y+=.016*sin(position.x*2.1+phase*2.2)+.014*cos(position.z*3.6-phase*1.5);')
   shader.fragmentShader='uniform float phase;varying vec3 waterInfo;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    // Translucent shallow riverbed tint -> deep teal-green river water + delicate shore foam
    vec3 shallowCol=vec3(.52,.50,.36);
    vec3 deepCol=vec3(.11,.31,.33);
    diffuseColor.rgb=mix(shallowCol,deepCol,smoothstep(.05,.95,waterInfo.x));
    float ripple=.5+.5*sin(waterInfo.z*3.4+phase*2.5)*cos(waterInfo.y*9.-phase*1.8);
    float foam=smoothstep(.76,.98,waterInfo.y)*smoothstep(.15,.8,ripple);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.87,.84),foam*.36);
    diffuseColor.a=mix(.46,.84,smoothstep(.04,.75,waterInfo.x));`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    normal=normalize(normal+vec3(sin(waterInfo.z*3.2+phase*2.4)+cos(waterInfo.z*1.7-phase*1.3),cos(waterInfo.y*6.-phase*1.9),0.)*.065);`)
  }
  const water=new T.Mesh(geo,mat);water.receiveShadow=true;return water
 }
 makeGate(parent:T.Group,color:number){
  const r=ring(parent,new T.MeshBasicMaterial({color,transparent:true,opacity:.68,depthWrite:false,side:T.DoubleSide}),0,.12,0,3.45,.075);r.rotation.x=pi/2
  const pillar=mesh(parent,new T.CylinderGeometry(3.45,3.45,.55,36,1,true),new T.MeshBasicMaterial({color,transparent:true,opacity:.09,side:T.DoubleSide,depthWrite:false}),0,.32,0)
  pillar.castShadow=false
  const arrow=mesh(parent,new T.ConeGeometry(.28,.56,4),new T.MeshBasicMaterial({color,transparent:true,opacity:.72}),0,1.45,0);arrow.rotation.z=pi
 }
 configure(w:number,q:number){
  this.quality=q;setWet(w===1);this.atmosphere.configure(w,q)
  this.terrain.wet.value=w===1?1:0;this.terrain.detail.value=[46,70,110,160][q]
  this.effects.quality=q;this.effects.raining=w===1
 }
 update(dt:number,t:number,car:Vehicle,physics:VehiclePhysics,cam:T.Camera,point?:Point,anchor=car.root.position){
  this.atmosphere.update(t,anchor,cam)
  for(const lamp of this.bulbs)lamp.visible=this.atmosphere.weather===3
  this.grassTime.value=t;this.grassPlayer.value.set(physics.x,physics.z)
  const {x,z}=cam.position,q=this.quality
  this.district.visible=Math.hypot(x+29,z-205)<districtDistance[q]
  for(const sector of this.sectors){
   const dist=(sector.x-x)**2+(sector.z-z)**2;sector.root.visible=dist<sectorDistance[q]**2
  }
  this.terrain.update(anchor.x,anchor.z,q);this.alternate?.update(anchor.x,anchor.z,t,q)
  for(const batch of this.batches){
   const sphere=batch.boundingSphere!,dist=(sphere.center.x-x)**2+(sphere.center.z-z)**2
   batch.visible=dist<(sphere.radius+batch.userData.distance*instanceDistance[q])**2
   batch.castShadow=batch.userData.cast&&dist<(sphere.radius+shadowDistance[q])**2
   batch.receiveShadow=dist<(sphere.radius+receiveDistance[q])**2
  }
  const map=(this.water.material as T.MeshPhysicalMaterial).bumpMap!
  ;(this.water.material as T.Material).userData.phase.value=t
  map.offset.set(t*.054,t*.027)
  this.gate.visible=!!point
  if(point)this.gate.position.set(point[0],Math.max(waterLevel,heightAt(...point)),point[1])
  this.service.children[2].position.y=this.gate.children[2].position.y=3.26+Math.sin(t*3)*.304
  this.service.rotation.y=this.gate.rotation.y=t
  for(let i=0;i<this.birds.length;i++){const a=this.birds[i];a.visible=q>=2||q===1&&i<6||q===0&&i<3;if(!a.visible)continue;const angle=t*.118+i*.47;a.position.set(-48+Math.cos(angle)*(32+i),22+Math.cos(angle*3)*2+i*.65,168+Math.sin(angle)*(38+i));a.rotation.y=-angle;a.rotation.z=Math.sin(t*2+i)*.53}
  this.effects.update(dt,physics,car)
 }
}
