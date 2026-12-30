import {mapId} from './Maps'
import {diesel as dieselClass} from './types'
import * as T from 'three'
import {heightAt,waterDepthAt} from './Terrain'
import {glow} from './Textures'
import type {VehiclePhysics} from './VehiclePhysics'
import type {Vehicle} from './Vehicles'
const rand=Math.random
const max=1400
const particleBudget=[320,580,900,1400],particleDensity=[.57,.86,1.25,1.65],rainBudget=[760,1600,2400,3400],rutBudget=[2200,3000,4096,6144]
export class Effects{
 tmp=new T.Vector3();scale=new T.Vector3();up=new T.Vector3(0,1,0);q=new T.Quaternion();turn=new T.Quaternion();matrix=new T.Matrix4();tint=new T.Color()
 hit=0
 quality=0;raining=false
 particles=Array.from({length:max},()=>({v:new T.Vector3(),life:0,total:1,gravity:0,size:.4}))
 pos=new T.BufferAttribute(new Float32Array(max*3),3)
 colors=new T.BufferAttribute(new Float32Array(max*4),4)
 sizes=new T.BufferAttribute(new Float32Array(max),1)
 rain=new T.BufferAttribute(new Float32Array(1700*6),3)
 cloud:T.Points
 drops:T.LineSegments
 ruts:T.InstancedMesh;rutIndex=0
 tracks:T.InstancedMesh
 ripple:T.InstancedMesh;ringCursor=0;ringClock=0;rings=Array.from({length:48},()=>({x:0,y:0,z:0,t:0}))
 trails=Array.from({length:620},()=>({t:0,m:new T.Matrix4()}))
 cursor=0;mark=0;dist=0;time=0
 constructor(scene:T.Scene){
  const g=new T.BufferGeometry()
  g.setAttribute('position',this.pos);g.setAttribute('tint',this.colors);g.setAttribute('diameter',this.sizes)
  const cloud=this.cloud=new T.Points(g,new T.ShaderMaterial({
   uniforms:{spriteMap:{value:glow()}},
   vertexShader:`attribute vec4 tint;attribute float diameter;varying vec4 paint;
   void main(){paint=tint;vec4 v=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(diameter*850./max(.1,-v.z),0.,186.);gl_Position=projectionMatrix*v;}`,
   fragmentShader:`uniform sampler2D spriteMap;varying vec4 paint;void main(){gl_FragColor=paint*texture2D(spriteMap,gl_PointCoord);
   #include <colorspace_fragment>
   }`,transparent:true,depthWrite:false
  }))
  cloud.frustumCulled=false;scene.add(cloud)
  const rainGeo=new T.BufferGeometry();rainGeo.setAttribute('position',this.rain)
  this.drops=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xd8ecfc,transparent:true,opacity:.24,depthWrite:false}))
  this.drops.frustumCulled=false;scene.add(this.drops)
  for(let i=0;i<1700;i++)this.rain.setXYZ(i*2,rand()*44-22,rand()*29-9,rand()*44-22)
  const mat=new T.MeshBasicMaterial({color:0x372419,opacity:.48,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})
  const geo=new T.PlaneGeometry(1,1);geo.rotateX(-Math.PI/2)
  this.tracks=new T.InstancedMesh(geo,mat,this.trails.length);this.tracks.frustumCulled=false
  this.ruts=new T.InstancedMesh(geo,new T.MeshBasicMaterial({color:0x261207,opacity:.73,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}),6144)
  this.ruts.count=0;this.ruts.frustumCulled=false;scene.add(this.ruts)
  this.tracks.count=0;scene.add(this.tracks)
  const rippleGeo=new T.RingGeometry(.87,1,24);rippleGeo.rotateX(-Math.PI/2)
  this.ripple=new T.InstancedMesh(rippleGeo,new T.MeshBasicMaterial({color:0xd3e5dd,transparent:true,opacity:.27,depthWrite:false,side:T.DoubleSide}),this.rings.length)
  this.ripple.count=0;this.ripple.frustumCulled=false;scene.add(this.ripple)
 }
 burst(x:number,y:number,z:number,vx:number,vy:number,vz:number,col:number,duration:number,r:number,gravity:number){
  const budget=particleBudget[this.quality],i=this.cursor++%budget,p=this.particles[i],c=this.tint.setHex(col)
  this.pos.setXYZ(i,x,y,z);this.colors.setXYZW(i,c.r,c.g,c.b,1)
  p.v.set(vx,vy,vz);p.total=p.life=duration;p.size=r;p.gravity=gravity
 }
 update(dt:number,p:VehiclePhysics,car:Vehicle){
  if(!dt)return
  const speed=Math.abs(p.v),density=particleDensity[this.quality],budget=particleBudget[this.quality]
  this.cloud.geometry.setDrawRange(0,budget)
  this.time+=dt
  if(p.impact>this.hit){
   for(let i=0;i<18;i++)this.burst(p.x-Math.sin(p.yaw)*1.83,p.y+.62,p.z-Math.cos(p.yaw)*1.83,rand()*7-3.5,1.2+rand()*4,rand()*7-3.5,i%3===0?0xfff1a8:i%2?0xff9e1c:0x956444,.52,i%2?.14:.52,8.5)
  }
  this.hit=p.impact
  if(p.surface==='water'&&rand()<speed*dt*5*density){
   const a=rand()<.5?-1:1,sn=Math.sin(p.yaw),cs=Math.cos(p.yaw),f=p.v>0?1:-1
   this.burst(p.x+cs*a-sn*f*1.79,1.42,p.z-sn*a-cs*f*1.79,a*cs*speed*.52,Math.min(3,speed*.31),-a*sn*speed*.52,0xd8ffff,.66,.52,5)
  }
  this.drops.visible=this.raining||mapId===2
  if(this.raining||mapId===2){
   this.drops.position.copy(car.root.position)
   const count=rainBudget[this.quality];this.drops.geometry.setDrawRange(0,count)
   for(let i=0;i<count;i+=2){
    const x=this.rain.getX(i),z=this.rain.getZ(i);let y=this.rain.getY(i)-dt*(mapId===2?2.6:18)
    if(y< -8)y+=29
    this.rain.setY(i,y);this.rain.setXYZ(i+1,x+(mapId===2?.04:.14),y+(mapId===2?.045:.48),z-.09)
   }this.rain.needsUpdate=true
  }else if(rand()<dt*12*density){
   this.burst(p.x+rand()*22-11,p.y+rand()*6,p.z+rand()*22-11,.4,.18,.14,0xffd393,2.4,.056,0)
  }
  if(rand()<dt*density*(5+p.throttle*22)){
   const a=car.body.localToWorld(this.tmp.copy(car.exhaust)),heavyDiesel=(dieselClass(p.car)||p.surface==='swamp')&&p.throttle>.28
   this.burst(a.x,a.y,a.z,(rand()-.5)*.45,heavyDiesel?2.25:.55,(rand()-.5)*.45,heavyDiesel?0x1a1715:0xb4b2a9,heavyDiesel?1.25:.6,heavyDiesel?.68:.28,heavyDiesel?-.45:0)
  }
  if(p.surface==='water'&&speed>1&&rand()<dt*speed*density*3){
   const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw),side=rand()<.5?-1:1
   this.burst(p.x+sn*2+side*cs,1.43,p.z+cs*2-side*sn,cs*side*1.7,.15,-sn*side*1.7,0xa5e4e8,1.16,.89,0)
  }
  this.ringClock+=dt
  if(this.ringClock>.15&&speed>.25){
   this.ringClock=0
   for(const w of p.wheels){const dep=waterDepthAt(w.x,w.z);if(dep<.05)continue
    const r=this.rings[this.ringCursor++%this.rings.length];r.x=w.x;r.z=w.z;r.y=heightAt(w.x,w.z)+dep+.024;r.t=1.5
   }
  }
  let ringCount=0
  for(const r of this.rings){if(r.t<=0)continue;r.t-=dt;if(r.t<=0)continue
   const size=.24+(1.5-r.t)*1.03;this.matrix.makeScale(size,1,size);this.matrix.setPosition(r.x,r.y,r.z);this.ripple.setMatrixAt(ringCount++,this.matrix)
  }
  this.ripple.count=ringCount;this.ripple.instanceMatrix.needsUpdate=true
  if(p.hull<48&&rand()<dt*9){const a=car.body.localToWorld(this.tmp.set(0,car.bonnet.y-.12,car.bonnet.z));this.burst(a.x,a.y,a.z,.1,.65,.19,p.hull<20?0x454141:0xc4c6c2,1.4,.48,0)}
  this.dist+=dt*speed
  for(const w of p.wheels){
   if(!w.ground)continue
   const water=w.surface==='water',swamp=w.surface==='swamp',mud=w.surface==='mud'||swamp
   if(w.surface!=='asphalt'&&w.surface!=='wood'&&rand()<dt*density*(speed+Math.abs(w.slip)*6)*(water?14:swamp?11:mud?6:2.8)){
    for(let i=0;i<(water?5:swamp?4:mud?3:1);i++)this.burst(w.x,w.y-.168,w.z,(rand()-.46)*3+Math.sin(p.yaw)*(p.v*.32+Math.sign(p.v||1)*Math.abs(w.slip)*2.2),rand()*(water?5.5:swamp?4.6:mud?3.92:1.17),(rand()-.46)*3+Math.cos(p.yaw)*(p.v*.32+Math.sign(p.v||1)*Math.abs(w.slip)*2.2),water?0xe3f6ff:swamp?0x3a2414:mud?0x6d361d:w.surface==="snow"?0xe6f0f2:w.surface==="sand"?0xc49a62:0xcc9460,water?.785:swamp?.88:mud?.675:1.45,water?.58:swamp?.32:mud?.195:.845,water||mud?9:0)
   }
   if(!water&&this.dist>.257&&(w.surface!=='asphalt'||p.brake||Math.abs(p.side)>1.9)){
    const tr=this.trails[this.mark++%this.trails.length];tr.t=mud?0:this.time+17
    const q=this.q.setFromUnitVectors(this.up,w.normal)
    q.multiply(this.turn.setFromAxisAngle(this.up,p.yaw-w.angle))
    tr.m.compose(this.tmp.set(w.x,heightAt(w.x,w.z)+.026,w.z),q,this.scale.set(p.spec.width[w.axle]+w.sink,1,Math.min(this.dist+.03,1)))
    if(mud){
     const capacity=rutBudget[this.quality]
     this.ruts.setMatrixAt(this.rutIndex++%capacity,tr.m)
     this.ruts.count=Math.min(capacity,this.rutIndex)
     this.ruts.instanceMatrix.needsUpdate=true
    }
   }
  }
  if(this.dist>.257)this.dist=0
  const matrix=this.matrix
  let count=0
  for(const tr of this.trails)if(tr.t>this.time){
   matrix.copy(tr.m);matrix.scale(this.scale.set(Math.min(1,(tr.t-this.time)/7),1,1));this.tracks.setMatrixAt(count++,matrix)
  }
  this.tracks.count=count;this.tracks.instanceMatrix.needsUpdate=true
  for(let i=0;i<budget;i++){const a=this.particles[i]
   if(a.life<=0)continue
   a.life=Math.max(0,a.life-dt);const f=a.life/a.total
   this.pos.setXYZ(i,this.pos.getX(i)+a.v.x*dt,this.pos.getY(i)+a.v.y*dt,this.pos.getZ(i)+a.v.z*dt)
   a.v.y-=a.gravity*dt;this.colors.setW(i,f*(a.gravity?.97:.57));this.sizes.setX(i,a.size*(2.35-f*1.49))
  }
  this.pos.needsUpdate=this.colors.needsUpdate=this.sizes.needsUpdate=true
 }
}
