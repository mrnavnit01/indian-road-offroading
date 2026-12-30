import {Vector3} from 'three'
import {Sample,getTerrainSample,heightAt,surfaceAt,waterDepthAt} from './Terrain'
import {DRIVE_LIMIT} from './Regions'
import {vehicles,diesel,clamp,mix,spawn,type Obstacle,type Surface,type Point} from './types'
const friction={asphalt:1.04,gravel:.76,mud:.4,swamp:.26,water:.5,rock:.9,wood:.72,snow:.31,sand:.48}
const drag={asphalt:.15,gravel:.37,mud:1.15,swamp:2.05,water:1.6,rock:.51,wood:.24,snow:.47,sand:.98}
const sin=Math.sin,cos=Math.cos,abs=Math.abs
const slipForce=(x:number)=>Math.sin(1.39*Math.atan(x))
const empty:Obstacle[]=[]
const down=(keys:Set<string>,k:string)=>+keys.has(k)
class Wheel {
 x=0;z=0;y=0;angle=0;spin=0;travel=0;ground=true;load=0;slip=0
 sink=0;wetness=0;depth=0;normal=new Vector3(0,1,0)
 surface:Surface='gravel'
 constructor(public side:number,public axle:number,public long:number){}
}
export class VehiclePhysics{
 private sample=new Sample()
 dynamic:Obstacle[]=[]
 turbo=false;tyres=false;raised=false;snorkel=false;tank=false
 stalled=false;intake=0;dirt=0;bump=0;air=0;load=0;pullX=0;pullZ=0
 car=0;x=spawn[0];z=spawn[1];y=0;yaw=0;roll=0;pitch=0;v=0;side=0;vy=0;omega=0;rollRate=0;pitchRate=0
 gear=1;manual=false;awd=true;lock=false;lowRange=false;rpm=850;steer=0;fuel=100;hull=100
 damageSerial=0;hitX=0;hitZ=0;hitForce=0;armor=false;alignment=0;throttle=0;brake=false;reverse=0;impact=0;shift=0;accel=0;lateral=0
 lift=.22;boom=.59;swing=0;surface:Surface='gravel';analogSteer:number|null=null
 wheels:Wheel[]=[];wheelCar=-1
 private grid=new Map<number,Obstacle[]>()
 private objects:Obstacle[]=[]
 get obstacles(){return this.objects}
 set obstacles(items:Obstacle[]){
  this.objects=items;this.grid.clear()
  // Expand cells by the largest vehicle footprint once, not once per physics step.
  for(const obj of items){
   const margin=obj.r+7
   for(let x=Math.floor((obj.x-margin)/12);x<=Math.floor((obj.x+margin)/12);x++)
    for(let z=Math.floor((obj.z-margin)/12);z<=Math.floor((obj.z+margin)/12);z++){
     const key=x*256+z
     let cell=this.grid.get(key)
     if(!cell){cell=[];this.grid.set(key,cell)}
     cell.push(obj)
    }
  }
 }
 get com(){return this.spec.cg+(this.car===3?this.lift*.12:0)}
 nearby(x=this.x,z=this.z){
  return this.grid.get(Math.floor(x/12)*256+Math.floor(z/12))??empty
 }
 // Capsule contacts during fixed 60 Hz integration. The capsule covers the space between
 // the axles and both bumpers. Normal impulses leave tangential momentum intact.
 private collide(dt:number){
  const s=this.spec,sy=sin(this.yaw),cy=cos(this.yaw)
  const radius=(s.track+Math.max(s.width[0],s.width[1]))*.495
  const front=Math.max(.2,s.length*.5-radius),rear=front
  const inertia=.22*s.base*s.base+.13*s.track*s.track
  for(let pass=0;pass<3;pass++){
   const nearby=this.nearby()
   let touching=false
   for(let j=0;j<nearby.length+this.dynamic.length;j++){
    const obj=j<nearby.length?nearby[j]:this.dynamic[j-nearby.length];if(obj.r<=0)continue
    const dx=this.x-obj.x,dz=this.z-obj.z
    const along=clamp(-dx*sy-dz*cy,-front,rear)
    const a=dx*cy-dz*sy,b=dx*sy+dz*cy+along
    const d=Math.hypot(a,b),penetration=radius+obj.r-d
    if(penetration<=0)continue
    const nx=d>1e-6?a/d:1,nz=d>1e-6?b/d:0
    this.x+=(cy*nx+sy*nz)*(penetration+.0005)
    this.z+=(-sy*nx+cy*nz)*(penetration+.0005)
    touching=true
    const arm=along*nx
    const incoming=this.v*nz-this.side*nx-this.omega*arm
    if(incoming<=0||!dt)continue
    const impulse=incoming*(1.005+.012*clamp(incoming/10,0,1))/(1+arm*arm/inertia)
    this.v-=impulse*nz;this.side+=impulse*nx
    this.omega=clamp(this.omega+arm*impulse/inertia,-1.52,1.52)
    this.pitchRate=clamp(this.pitchRate-impulse*nz*.085,-1.18,1.18)
    this.rollRate=clamp(this.rollRate-impulse*nx*.12,-1.28,1.28)
    if(!this.impact&&incoming>1.35){
     this.vy=Math.max(this.vy,Math.min(.84,impulse*.11))
     this.hitX=nx;this.hitZ=nz;this.hitForce=incoming;this.damageSerial++;this.alignment=clamp(this.alignment+nx*incoming*.003,-.18,.18);this.hull=Math.max(0,this.hull-incoming*(this.armor?.46:.77));this.impact=.45
    }
   }
   if(!touching)break
  }
 }
 safe:Point=[...spawn]
 get spec(){return vehicles[this.car]}
 // Capsule clearance uses the same footprint as collision; candidate searches are bounded.
 canPlace(x:number,z:number,yaw:number,id=this.car,ignore?:Obstacle){
  const s=vehicles[id];if(!s||!Number.isFinite(x+z+yaw)||Math.max(Math.abs(x),Math.abs(z))>DRIVE_LIMIT-s.length*.5)return false
  const radius=(s.track+Math.max(...s.width))*.495,half=Math.max(.2,s.length*.5-radius),sn=sin(yaw),cs=cos(yaw)
  const clear=(o:Obstacle)=>{if(o===ignore||o.r<=0)return true;const dx=x-o.x,dz=z-o.z,a=dx*cs-dz*sn,b=dx*sn+dz*cs;return Math.hypot(a,b+clamp(-b,-half,half))>radius+o.r+.18}
  return this.nearby(x,z).every(clear)&&this.dynamic.every(clear)&&Math.abs(heightAt(x+sn*half,z+cs*half)-heightAt(x-sn*half,z-cs*half))<Math.max(1,s.length*.5)
 }
 findPlacement(x:number,z:number,yaw:number,id=this.car,ignore?:Obstacle):Point|undefined{
  if(this.canPlace(x,z,yaw,id,ignore))return [x,z]
  for(let r=3;r<=36;r+=3)for(let i=0;i<16;i++){const a=i*Math.PI/8,xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r;if(this.canPlace(xx,zz,yaw,id,ignore))return [xx,zz]}
  return undefined
 }
 private clearForRecovery(){return this.canPlace(this.x,this.z,this.yaw)}
 get displayGear(){return this.v<-.15||this.reverse>.28?'R':abs(this.v)<.12&&!this.throttle&&!this.manual?'N':String(this.gear)}
 constructor(){this.reset()}
 reset(pos:Point=spawn,yaw=0){
  this.yaw=clamp(yaw,-1e6,1e6)
  if(this.wheelCar!==this.car){this.wheels=this.spec.mounts.map(w=>new Wheel(w.side,w.axle,w.long));this.wheelCar=this.car}
  const safe=this.findPlacement(pos[0],pos[1],this.yaw)??this.findPlacement(spawn[0],spawn[1],0)
  this.x=clamp(safe?.[0]??pos[0],-DRIVE_LIMIT,DRIVE_LIMIT);this.z=clamp(safe?.[1]??pos[1],-DRIVE_LIMIT,DRIVE_LIMIT)
  this.stalled=false;this.intake=this.bump=this.air=0;this.pullX=this.pullZ=0
  this.collide(0);this.safe[0]=this.x;this.safe[1]=this.z
  this.omega=this.rollRate=this.pitchRate=this.pitch=this.roll=this.v=this.side=this.vy=0
  this.lift=.22;this.boom=.59;this.swing=0;this.gear=1;this.steer=this.accel=this.lateral=this.throttle=this.reverse=this.impact=this.shift=0;this.rpm=850
  this.y=heightAt(this.x,this.z)
  this.surface=surfaceAt(this.x,this.z)
  for(const w of this.wheels)w.travel=w.angle=w.slip=w.sink=w.spin=0
  // Settle on the four contacts before the first frame, including sloped starts.
  for(let i=0;i<85;i++)this.suspension(1/60)
  this.suspension(0)
 }
 changeGear(d:number){
  if(!this.manual)this.manual=true
  this.gear=clamp(this.gear+d,1,Math.min(this.lowRange?3:5,this.spec.gearRatios.length));this.shift=.2
 }
 suspension(dt:number){
  const s=this.spec,m=s.mass,cy=cos(this.yaw),sy=sin(this.yaw),sp=sin(this.pitch),cp=cos(this.pitch),sr=sin(this.roll),cr=cos(this.roll)
  const rx=cy*cr+sy*sp*sr,rz=-sy*cr+cy*sp*sr
  const count=this.wheels.length,k=m*s.spring*4/count,c=m*s.damper*4/count,sag=9.81*m/(count*k)
  let Fy=-9.81*m,Mx=this.accel*m*this.com,Mz=-this.lateral*m*this.com,correction=0,grounded=0
  for(const w of this.wheels){
   const a=s.track*w.side*.5,b=s.base*w.long
   const x=this.x+rx*a+sy*cp*b,z=this.z+rz*a+cy*cp*b,dy=cp*sr*a-sp*b
   const g=getTerrainSample(x,z,this.sample),r=s.r[w.axle]
   w.wetness=g.wetness;w.depth=clamp(g.waterDepth/(.7+r*.23),0,1)
   w.normal.copy(g.normal);w.surface=g.surfaceType;w.x=x;w.z=z
   // Cast down from the chassis along world -Y. The radius projected onto a
   // sloping contact plane gives the vertical center-to-hit distance.
   w.sink=mix(w.sink,w.surface==='swamp'?(.11+.11*abs(w.slip))*(this.tyres?.72:1):w.surface==='mud'?g.wetness*(.053+.096*abs(w.slip))*(this.tyres?.64:1):0,Math.min(1,dt*10))
   const radiusY=r/Math.max(.79,g.normal.y)-w.sink
   const rayLength=this.y+dy+r+s.travel-g.height
   const deflect=s.travel+radiusY-rayLength
   const compression=sag+deflect
   const extensionRate=this.vy+this.rollRate*a-this.pitchRate*b+
    ((this.side*cos(this.yaw)-this.v*sin(this.yaw)+this.omega*(z-this.z))*g.normal.x+
     (-this.v*cos(this.yaw)-this.side*sin(this.yaw)-this.omega*(x-this.x))*g.normal.z)/Math.max(.45,g.normal.y)
   w.ground=deflect>=-s.travel*.68
   if(dt&&w.ground&&abs(this.v)>2)this.bump=Math.max(this.bump,Math.min(.12,abs(deflect-w.travel)*1.9))
   w.travel=clamp(deflect,-s.travel*.68,s.travel*.75)
   w.y=Math.max(g.height+radiusY,this.y+dy+r-s.travel*.68)
   const bump=clamp((deflect/(s.travel+(this.raised?.062:0))-.38)/.42,0,1)
   const spring=k*compression-c*extensionRate+m*4.1*bump*bump-m*1.2*this.roll*w.side
   w.load=w.ground?clamp(spring*g.normal.y,0,m*13):0
   if(w.ground)grounded++
   Fy+=w.load;Mx-=b*w.load;Mz+=a*w.load
   correction=Math.max(correction,deflect-s.travel*.8)
  }
  const support=grounded/Math.max(1,this.wheels.length)
  Mz-=m*support*(5.4*this.roll+2.2*this.rollRate)
  if(this.surface==='water')Fy+=m*1.25*clamp(waterDepthAt(this.x,this.z)*2,0,1)
  if(correction>0){this.y+=correction;this.vy=Math.max(0,this.vy)}
  const floor=heightAt(this.x,this.z)-(s.clear+(this.raised?.099:0))*.65
  this.vy=clamp(this.vy+Fy/m*dt,-18,9)
  this.y=Math.max(floor,this.y+this.vy*dt)
  if(this.y<=floor)this.vy=Math.max(0,this.vy)
  this.pitchRate=clamp(this.pitchRate+(Mx/(m*(s.base*s.base*.223+this.com**2*.46))-this.pitchRate*1.65)*dt,-2,2)
  this.rollRate=clamp(this.rollRate+(Mz/(m*(s.track*s.track*.279+this.com**2*.49))-this.rollRate*1.85)*dt,-2,2)
  this.pitch=clamp(this.pitch+this.pitchRate*dt,-.85,.85);this.roll=clamp(this.roll+this.rollRate*dt,-.93,.93);if(s.drivetrain==="2W"){this.roll=mix(this.roll,clamp(-this.steer*Math.abs(this.v)*.045,-.62,.62),Math.min(1,dt*8));this.rollRate*=.7}
  return grounded
 }
 step(dt:number,input:Set<string>){
  dt=clamp(dt,0,1/60)
  if(dt===0)return
  this.integrate(dt*.5,input);this.integrate(dt*.5,input)
 }
 private integrate(dt:number,input:Set<string>){
  if(!Number.isFinite(this.x+this.y+this.z+this.yaw+this.v+this.vy+this.side+this.omega+this.pitch+this.roll+this.rollRate+this.pitchRate+this.rpm+this.throttle+this.steer+this.accel+this.lateral+this.intake)){this.reset(this.safe);this.fuel=clamp(this.fuel,0,100);this.hull=clamp(this.hull,0,100)}
  const s=this.spec,m=s.mass
  const gas=down(input,'KeyW')||down(input,'ArrowUp'),back=down(input,'KeyS')||down(input,'ArrowDown')
  const hand=down(input,'Space'),keyAxis=(down(input,'KeyD')||down(input,'ArrowRight'))-(down(input,'KeyA')||down(input,'ArrowLeft'))
  const axis=this.analogSteer!==null?clamp(this.analogSteer,-1,1):keyAxis
  if([3,30,32].includes(this.car)){
   this.lift=clamp(this.lift+dt*.58*(down(input,'KeyI')-down(input,'KeyK')),0,1)
   this.boom=clamp(this.boom+dt*.61*(down(input,'KeyU')-down(input,'KeyJ')),0,1)
   this.swing=clamp(this.swing+dt*(down(input,'KeyO')-down(input,'Semicolon')),-1.16,1.16)
  }
  this.surface=surfaceAt(this.x,this.z)
  const speed=abs(this.v)
  this.bump*=Math.exp(-dt*13)
  const wet=this.surface==='water',mud=this.surface==='mud'||this.surface==='swamp',depth=waterDepthAt(this.x,this.z)
  const intake=(this.snorkel?1.56:.47)+(this.raised?.09:0)
  this.intake=clamp(this.intake+dt*(depth>intake?(speed<3.2?1:.38):-2),0,3.2)
  if(this.intake>=3)this.stalled=true
  this.dirt=clamp(this.dirt+dt*(wet?-.62:mud?.028*(speed+this.throttle):0),0,1)
  this.reverse=back&&!gas&&this.v<.32?this.reverse+dt:0
  this.brake=!!(hand||back&&this.reverse<=.28||gas&&this.v<-.3)
  const direction=this.brake||this.stalled||!this.fuel||!this.hull?0:gas?1:this.reverse>.28?-1:0
  this.throttle=mix(this.throttle,abs(direction),Math.min(1,dt*(direction?(diesel(this.car)?3.6:5.3):8)))
  this.steer=mix(this.steer,axis*.575/(1+speed*.067)+this.alignment,Math.min(1,dt*6.2))
  this.shift=Math.max(0,this.shift-dt)
  const ratio=(direction<0?.227:s.gearRatios[clamp(this.gear-1,0,s.gearRatios.length-1)])*(this.lowRange?.54:1)
  const max=s.max*ratio
  const rev=speed/max
  let spin=0;for(const w of this.wheels)spin+=abs(w.slip)/this.wheels.length
  const target=clamp((.13+rev*.87+this.throttle*(.12+.3*spin))*s.red,800,s.red)
  this.rpm=mix(this.rpm,this.shift>.1?target*.8:target,Math.min(1,dt*10))
  if(this.stalled)this.rpm=0;else if(this.intake>.5)this.rpm*=.72+.24*sin(this.intake*32)
  if(!this.manual&&direction>=0&&!this.shift){
   const newGear=clamp(this.gear+(rev>.914?1:rev<.45?-1:0),1,Math.min(this.lowRange?3:5,this.spec.gearRatios.length))
   if(newGear!==this.gear){this.gear=newGear;this.shift=.23}
  }
  const band=clamp(this.rpm/s.red*3,0,3),low=Math.floor(band),torque=mix(s.torqueCurve[low],s.torqueCurve[Math.min(3,low+1)],band-low)*(1-.26*spin)
  const drive=(this.turbo?1.27:1)*(this.intake>.5?.52:1)/(1+this.load/m)*direction*this.throttle*torque*(this.shift>.14?.32:1)*clamp((1.04-rev)*8,0,1)*
   (this.car===2?4.88*(.45+.55*this.hull/100):this.car===3?3.66*(.45+.55*this.hull/100):Math.min(8.5,s.torque*34/m*(.45+.55*this.hull/100)))*(s.gearRatios.length===1?.9:(.27/ratio)**.68)
  const n=this.suspension(dt),cy=cos(this.yaw),sy=sin(this.yaw)
  this.air=n?0:this.air+dt
  let long=-this.pullX*sy-this.pullZ*cy,lat=this.pullX*cy-this.pullZ*sy,turn=0
  const crawl=this.awd&&this.lock&&(this.lowRange||this.gear===1)
  const base=this.lock?1.125:1,drives=(axle:number)=>this.awd||s.drivetrain==="FWD"?this.awd||axle===0:axle===1,drivenCount=Math.max(1,this.wheels.filter(w=>drives(w.axle)).length)
  for(const w of this.wheels){
   const b=w.long*s.base,a=w.side*s.track*.5
   w.angle=w.axle?0:Math.atan(Math.tan(this.steer)/(1-a*Math.tan(this.steer)/s.base))
   const driven=drives(w.axle)
   const forward=this.v+a*this.omega,right=this.side+b*this.omega
   const slip=(right*cos(w.angle)-forward*sin(w.angle))/Math.max(2.25,abs(forward))
   const mu=(w.surface==="mud"||w.surface==="swamp"?(this.tyres?1.38:1)*(crawl?1.39:1):1)*friction[w.surface]*s.grip*base*(1-.23*w.wetness-.13*w.depth)
   const limit=mu*w.load/m
   const demand=driven?drive/drivenCount:0
   const driveSlip=driven?demand/Math.max(.1,limit):0
   const excess=Math.max(0,abs(driveSlip)-.66)
   const targetSlip=clamp(driveSlip*.09+Math.sign(driveSlip)*excess*.52,-1,1)
   w.slip=mix(w.slip,targetSlip,1-Math.exp(-dt*(this.lock?17:11)))
   const power=driven&&limit>0?limit*slipForce(w.slip*8.1):0
   const wheelV=(forward*cos(w.angle)+right*sin(w.angle))*(hand&&w.axle?0:1)+w.slip*6
   w.spin=(w.spin-wheelV*dt/s.r[w.axle])%(2*Math.PI)
   if(!w.ground)continue
   const lateral=-limit*slipForce(slip*5.8)*(hand&&w.axle?.13:this.lock?.94:1)*Math.sqrt(Math.max(.2,1-(power/(limit+.01))**2*.78))
   const stop=(this.brake?(hand?10:8)*Math.min(1,mu*1.45)*(w.surface==="asphalt"?1-w.wetness*.48:1):0)
   const sink=(w.surface==='mud'||w.surface==='swamp')?w.wetness*((w.surface==='swamp'?.92:.47)+abs(w.slip)*(w.surface==='swamp'?1.2:.9)+.058*speed+.004*speed*speed):0
   const bow=w.depth*(.125*speed+.026*speed*speed)
   const rolling=drag[w.surface]*(this.awd?1:1.19)+sink*(crawl?(this.lowRange?.21:.36):this.awd?.73:1.19)+bow+this.load/m*.54
   const frictionForce=-clamp(this.v*6,-1,1)*(rolling+stop)*clamp(w.load/(m*9.81),0,.53)
   const fx=lateral*cos(w.angle)+power*sin(w.angle),fz=power*cos(w.angle)-lateral*sin(w.angle)+frictionForce
   const gx=w.normal.x*w.load/m,gz=w.normal.z*w.load/m
   lat+=fx+gx*cy-gz*sy;long+=fz-gx*sy-gz*cy
   turn+=b*fx+a*fz
  }
  this.accel=mix(this.accel,long,Math.min(1,dt*8));this.lateral=mix(this.lateral,lat,Math.min(1,dt*8))
  this.omega=clamp(this.omega+dt*(turn/(s.base*s.base*.22)-this.omega*(this.lock?1.23:.82)),-1.5,1.5)
  this.v=clamp(this.v+dt*(long-this.omega*this.side-.00135*speed*this.v),-s.max*.27,s.max*1.06)
  this.side=clamp(this.side+dt*(lat+this.omega*this.v-this.side*.38),-16,16)
  if(n&&speed<.15&&!direction&&abs(this.side)<.2&&(this.brake||abs(long)<.56&&abs(lat)<.6)){this.v=this.side=this.omega=0}
  this.yaw=(this.yaw+dt*this.omega)%(2*Math.PI)
  this.x+=(this.side*cy-this.v*sy)*dt;this.z+=(-this.v*cy-this.side*sy)*dt
  this.impact=Math.max(0,this.impact-dt)
  this.collide(dt)
  if(Math.max(abs(this.x),abs(this.z))>DRIVE_LIMIT){this.v*=-.18;this.side=0;this.x=clamp(this.x,-DRIVE_LIMIT+.1,DRIVE_LIMIT-.1);this.z=clamp(this.z,-DRIVE_LIMIT+.1,DRIVE_LIMIT-.1)}
  this.fuel=clamp(this.fuel-dt*(.005+this.throttle*.052)/(this.tank?1.8:1),0,100)
  if(n===this.wheels.length&&!this.impact&&this.clearForRecovery()&&this.surface!=='water'&&abs(this.roll)<.25&&Math.hypot(this.x-this.safe[0],this.z-this.safe[1])>10){this.safe[0]=this.x;this.safe[1]=this.z}
 }
}
