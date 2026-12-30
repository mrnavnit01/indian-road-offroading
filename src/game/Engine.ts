import {mapId,maps,saveMap,isRampur} from './Maps'
import {DamageSystem} from './DamageSystem'
import {TrafficPedAI} from './TrafficPedAI'
import {pullCamera,CinematicDirector} from './CameraRig'
import {ActionAI} from './ActionAI'
import {renderVehicleThumbnail,seedThumbnail} from './ThumbnailGenerator'
import {isMobileTouch} from './Platform'
import {RuntimeGuardian} from './RuntimeGuardian'
import * as T from 'three'
import {model} from './Assets'
import {AssetManager} from './AssetManager'
import {isTractor,isEmergency,isBus} from './VehicleRegistry'
import type {Point} from './types'
import {World} from './World'
import {Vehicle} from './Vehicles'
import {VehiclePhysics} from './VehiclePhysics'
import {AudioEngine} from './AudioEngine'
import {dispose} from './Parts'
import {heightAt,river} from './Terrain'
import {clamp,mix,initial,routes,vehicles,spawn,cameras,type Snapshot} from './types'
import {Rooms} from './Rooms'
import {Play} from './Play'
import {Profile} from './Profile'
import {CityJobs} from './District'
import {clearTextureCache} from './Textures'
import {DRIVE_LIMIT} from './Regions'
const V=T.Vector3
const ratioCap=[1,1.25,1.5,2],pixelCap=[921600,2304000,4147200,8294400]
const physicsDt=1/60
const widths=[1,1.069,1.192,1.47,1.1],levels=[1.036,1.023,1.272,1.381,1.07]
export class Engine{
 scene=new T.Scene()
 camera=new T.PerspectiveCamera(42,1,.045,2000)
 renderer:T.WebGLRenderer
 physics=new VehiclePhysics()
 audio=new AudioEngine()
 state:Snapshot={...initial,thumbnails:[]}
 profileData=new Profile()
 rooms=new Rooms(this)
 play:Play
 city:CityJobs;damage:DamageSystem;traffic:TrafficPedAI;lastSiren=0
 director=new CinematicDirector();action!:ActionAI;guardian=new RuntimeGuardian()
 mudSplatter=0;rainScreen=0
 target=new V();desired=new V();orientation=new T.Quaternion()
 photoYaw=0;photoPitch=0;panel=false
 world:World
 cars:Vehicle[]=[]
 input=new Set<string>()
 profile=new URLSearchParams(location.search).has('profile')
 resolution=1;lastScale=0;pixelRatio=1;shadowAt=-1;lastFrame=0;dirty=true
 frame=0;then=0;time=0;lag=0;lastUpdate=0;fpsTime=0;frames=0;noticeEnd=0;Ltime=0
 drag=false;mouseX=0;mouseY=0;orbit=.68;elevation=.19;zoom=1.08;lastDrag=-10
 snap=true;heading=0
 removed=false
 isMobile=typeof window!=='undefined'&&window.matchMedia?.('(pointer: coarse)').matches
 wakeLock?:WakeLockSentinel
 get active(){return this.ensureCar(this.state.car)}
 cache=new AssetManager<Vehicle>(1,car=>{this.scene.remove(car.root);dispose(car.root,true);delete this.cars[car.id];this.requested.delete(car)})
 requested=new WeakSet<Vehicle>()
 ensureCar(id:number){let car=this.cars[id];if(!car){car=new Vehicle(id);this.cars[id]=car;car.customize(this.profileData)}this.cache.touch(id,car);return car}
 async loadOne(car:Vehicle){if(this.requested.has(car))return;this.requested.add(car);try{if(await model(car,()=>this.removed||this.state.car!==car.id||this.cars[car.id]!==car)){this.dirty=true;this.shadowAt=-1}else if(this.state.car!==car.id)this.requested.delete(car)}catch{console.warn("Using procedural "+car.s.name)}}
 constructor(public canvas:HTMLCanvasElement,public emit:(s:Snapshot)=>void,public fail:(s:string)=>void){
  const context=canvas.getContext('webgl2',{antialias:false,alpha:true,powerPreference:'high-performance'})
  if(!context)throw Error('WebGL 2 unavailable. Enable hardware acceleration in Chrome or Edge, then reload.')
  const renderer=this.renderer=new T.WebGLRenderer({canvas,context,antialias:false,alpha:true})
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.shadowMap.enabled=true
  // Three r188 consolidates the removed PCFSoftShadowMap into PCFShadowMap.
  renderer.shadowMap.type=T.PCFShadowMap
  this.world=new World(this.scene,renderer)
  this.physics.obstacles=this.world.obstacles
  for(let i=0;i<4;i++)this.cars.push(new Vehicle(i))
  this.play=new Play(this);void this.play.person.loadHuman(()=>this.removed)
  this.city=new CityJobs(this);this.damage=new DamageSystem(this.scene);this.traffic=new TrafficPedAI(this);this.action=new ActionAI(this)
  this.applyProfile()
  // Default quality: Mobile Smooth (0) on phone, Laptop Smooth (0) on desktop
  this.state.quality=isMobileTouch?Math.min(2,this.profileData.graphics):this.profileData.graphics
  this.state.weather=maps[mapId].weather;this.world.configure(this.state.weather,this.state.quality)
  this.renderer.shadowMap.autoUpdate=false
  this.renderCards()
  this.scene.add(this.active.root)
  void this.loadModels()
  this.resize()
  renderer.shadowMap.autoUpdate=false
  window.addEventListener('resize',this.resize)
  window.addEventListener('keydown',this.keydown)
  window.addEventListener('keyup',this.keyup)
  window.addEventListener('blur',this.blur);document.addEventListener('visibilitychange',this.visibility)
  window.addEventListener('error',this.onWinError)
  window.addEventListener('unhandledrejection',this.onRejection)
  window.addEventListener('pointerdown',this.unlock)
  canvas.addEventListener('webglcontextlost',this.lost)
  canvas.addEventListener('webglcontextrestored',this.restored)
  canvas.addEventListener('pointerdown',this.begin)
  canvas.addEventListener('pointermove',this.move)
  canvas.addEventListener('pointerup',this.end)
  canvas.addEventListener('pointercancel',this.end);canvas.addEventListener('lostpointercapture',this.end)
  canvas.addEventListener('contextmenu',this.noMenu)
  canvas.addEventListener('wheel',this.wheel,{passive:false})
  this.state.ready=true
  this.frame=requestAnimationFrame(this.loop)
 }
 async loadModels(){for(const car of this.cars)this.cache.touch(car.id,car);this.cache.trim(this.state.car);void this.loadOne(this.active)}
 renderCards(){
  const r=this.renderer,stage=new T.Scene(),cam=new T.PerspectiveCamera(28,2,.1,80)
  stage.environment=this.scene.environment
  const light=new T.DirectionalLight(0xfff0da,3)
  light.position.set(3,7,-4);stage.add(light,new T.HemisphereLight(0xe8f2ff,0xffcdb1,1.88))
  this.state.thumbnails=[]
  r.setPixelRatio(1);r.setSize(368,184,false)
  for(const car of this.cars.slice(0,4)){
   stage.add(car.root)
   const scale=[1,1.08,1.21,1.586][car.id],y=[1.07,1.04,1.43,1.57][car.id]
   cam.position.set(4.831*scale,2.772*scale,-3.503*scale);cam.lookAt(0,y,0)
   r.render(stage,cam)
   const url=r.domElement.toDataURL('image/png')
   this.state.thumbnails.push(url);seedThumbnail(car.id,url)
   stage.remove(car.root)
  }
 }
 ensureThumbnail(id:number){
  if(this.removed||this.state.thumbnails[id]||!Number.isInteger(id)||!vehicles[id])return
  const url=renderVehicleThumbnail(this.renderer,this.scene.environment,id)
  if(url){
   this.state.thumbnails[id]=url
   this.emit({...this.state,thumbnails:[...this.state.thumbnails]})
  }
 }
 resize=()=>{
  const w=this.canvas.clientWidth||window.innerWidth,h=this.canvas.clientHeight||window.innerHeight
  const q=this.state.quality
  this.pixelRatio=this.isMobile?this.resolution:Math.min(ratioCap[q],Math.sqrt(pixelCap[q]/(w*h)))*this.resolution
  this.renderer.setDrawingBufferSize(w,h,this.pixelRatio)
  this.dirty=true
  this.camera.aspect=w/h;this.camera.updateProjectionMatrix()
 }
 unlock=()=>this.audio.unlock()
 onWinError=(ev:ErrorEvent)=>{this.guardian.record(mapId,this.physics.car,this.state.fps,this.state.quality,this.physics.surface,'Error: '+(ev.message||'unknown'));this.profileData.save()}
 onRejection=(ev:PromiseRejectionEvent)=>{this.guardian.record(mapId,this.physics.car,this.state.fps,this.state.quality,this.physics.surface,'Promise: '+String(ev.reason).slice(0,80))}
 restored=()=>{this.dirty=true;this.shadowAt=-1;this.notice('Graphics restored');this.frame=requestAnimationFrame(this.loop)}
 haptic(ms=14){try{if(this.profileData.haptics&&navigator.vibrate)navigator.vibrate(ms)}catch{}}
 setAnalogSteer(v:number|null){this.physics.analogSteer=v}
 copyBugReport(){
  const txt=this.guardian.exportReport({map:mapId,car:this.physics.car,fps:this.state.fps,q:this.state.quality,res:this.resolution,steerMode:this.profileData.steerMode})
  try{void navigator.clipboard.writeText(txt);this.notice('Bug report copied!')}catch{window.prompt('Copy Bug Report:',txt)}
 }
 lost=(e:Event)=>{e.preventDefault();cancelAnimationFrame(this.frame);this.input.clear();this.profileData.save();this.guardian.record(mapId,this.physics.car,this.state.fps,this.state.quality,this.physics.surface,'WebGL context lost');this.fail('The graphics context was lost. Close other apps and reload.')}
 visibility=()=>{
  if(document.hidden){
   this.blur();this.audio.mute(true)
   void this.wakeLock?.release().catch(()=>{});this.wakeLock=undefined
  }else{
   this.audio.mute(this.state.muted)
   if(this.state.mode==='drive')void this.requestWakeLock()
  }
 }
 async requestWakeLock(){
  try{
   const nav=navigator as Navigator&{wakeLock?:{request:(type:'screen')=>Promise<WakeLockSentinel>}}
   if(!this.wakeLock&&nav.wakeLock)this.wakeLock=await nav.wakeLock.request('screen')
  }catch{}
 }
 blur=()=>{this.input.clear();this.Ltime=0;this.drag=false;this.then=0;if(this.state.mode==='drive')this.pause()}
 begin=(e:PointerEvent)=>{
  if(this.state.mode==='drive'&&this.state.cam!==4&&!this.state.foot&&!this.state.photo&&e.button!==2)return
  e.preventDefault();this.canvas.setPointerCapture(e.pointerId);this.drag=true;this.mouseX=e.clientX;this.mouseY=e.clientY
 }
 move=(e:PointerEvent)=>{
  if(!this.drag)return
  if(this.state.photo){
   this.photoYaw-=(e.clientX-this.mouseX)*.006;this.photoPitch=clamp(this.photoPitch-(e.clientY-this.mouseY)*.006,-1.48,1.48)
   this.mouseX=e.clientX;this.mouseY=e.clientY;return
  }
  this.orbit-=(e.clientX-this.mouseX)*.008
  this.elevation=clamp(this.elevation+(e.clientY-this.mouseY)*.006,.033,1.3)
  this.mouseX=e.clientX;this.mouseY=e.clientY;this.lastDrag=this.time
 }
 noMenu=(e:Event)=>e.preventDefault()
 end=()=>{this.drag=false}
 wheel=(e:WheelEvent)=>{
  if(this.state.mode!=='drive'||this.state.cam===4){e.preventDefault();this.zoom=clamp(this.zoom+e.deltaY*.001,.75,1.85)}
 }
 notice(msg:string){this.state.toast=msg;this.noticeEnd=this.time+2.32}
 applyProfile(){
  const u=this.profileData,p=this.physics
  this.audio.volumes(u.volume,u.engineVolume,u.worldVolume)
  p.armor=u.has(5);p.turbo=u.has(0);p.tyres=u.has(1);p.raised=u.has(2);p.snorkel=u.has(3);p.tank=u.has(4)
  this.cars.forEach(car=>car.customize(u))
  this.play.jobs.refresh();this.dirty=true;this.shadowAt=-1
 }
 sync(){
  const p=this.physics,s=this.state
  Object.assign(s,{speed:Math.round(Math.hypot(p.v,p.side)*3.6),rpm:p.rpm,gear:p.displayGear,manual:p.manual,awd:p.awd,lock:p.lock,lowRange:p.lowRange,pitch:p.pitch*57.296,roll:p.roll*57.296,fuel:p.fuel,hull:p.hull,x:p.x,z:p.z,yaw:p.yaw,surface:p.surface})
  if(this.play){
   this.play.status()
   if(s.foot){const b=this.play.person.root;s.x=b.position.x;s.z=b.position.z;s.yaw=b.rotation.y;const goal=routes[s.route].points[s.next];if(goal)s.distance=Math.hypot(s.x-goal[0],s.z-goal[1])}
  }
  s.radio=this.audio.radio
  if(!this.removed)this.emit({...s})
 }
 select(id:number,location?:Point,yaw?:number){
  const p=this.physics,s=this.state
  if(!Number.isInteger(id)||!vehicles[id])return false
  if(s.car===id&&!s.foot)return true
  const old=this.play.bays[p.car],slot=this.play.bays[id],foot=s.foot
  const loc=location??(foot?[this.play.person.root.position.x,this.play.person.root.position.z]:[p.x,p.z]),angle=yaw??p.yaw
  const safe=p.findPlacement(loc[0],loc[1],angle,id,slot)
  if(!safe){this.notice('No safe vehicle clearance nearby');this.sync();return false}
  this.play.jobs.unhook();this.play.jobs.detach();this.play.park()
  if(id!==p.car&&!location){old.x=slot.x;old.z=slot.z;old.yaw=slot.yaw}
  s.foot=false;this.play.person.root.visible=false;s.near=''
  this.active.doorOpen=false;this.scene.remove(this.active.root);s.car=p.car=id;slot.r=0
  if(s.mode!=='menu')this.play.arrange()
  p.reset(safe,angle);p.fuel=slot.fuel;p.hull=slot.hull;p.dirt=slot.dirt;p.alignment=0;p.manual=false;p.awd=['4WD','6WD'].includes(p.spec.drivetrain);p.lock=false;p.lowRange=false
  const car=this.active;this.scene.add(car.root);this.cache.trim(id);void this.loadOne(car)
  this.dirty=true;this.shadowAt=-1;this.audio.click();this.snap=true;s.indicator=0;this.applyProfile();this.notice(vehicles[id].name);this.sync();return true
 }
 parkBeside(id:number){const p=this.physics,s=this.state;if(!s.foot||id===p.car){this.notice('Choose a different vehicle while on foot');this.sync();return}const pos=this.play.person.root.position,slot=this.play.bays[id];const active=this.play.bays[p.car],prior=active.r;active.r=Math.max(1,p.spec.length*.5);const safe=p.findPlacement(pos.x+4,pos.z+3,p.yaw,id,slot);active.r=prior;if(!safe){this.notice('No safe parking spot');this.sync();return}slot.x=safe[0];slot.z=safe[1];slot.yaw=p.yaw;this.play.arrange();this.notice(vehicles[id].name+' parked nearby');this.closeSelector()}
 configure(weather:number,quality:number){
  const s=this.state
  if(s.weather!==weather){s.lightMode=weather===3?2:weather===0||weather===4?1:0;s.lights=s.lightMode>0}
  this.resolution=1;this.lastScale=performance.now();this.shadowAt=-1
  s.weather=weather;s.quality=quality
  if(this.profileData.graphics!==quality){this.profileData.graphics=quality;this.profileData.save()}
  this.world.configure(weather,quality);this.resize();this.audio.click();this.sync()
 }
 route(id:number){
  const s=this.state;s.route=isRampur?id:0;s.next=s.elapsed=0;s.done=false
  this.audio.click();if(s.mode==='pause'){this.play.jobs.unhook();this.play.jobs.detach();this.physics.reset();s.foot=this.play.person.root.visible=false;this.snap=true;this.dirty=true}
  this.sync()
 }
 drive(){
  const s=this.state
  if(s.mode==='menu'){
   this.play.arrange();this.physics.reset();s.cam=0;this.orbit=2.57;this.zoom=1;this.elevation=.28;this.snap=true;s.toast=''
  }
  this.audio.unlock();this.audio.click();this.input.clear();s.mode='drive';s.help=false;this.then=0;this.lag=0;this.fpsTime=0;this.frames=0;void this.requestWakeLock();this.sync()
 }
 pause(help=false){
  const s=this.state
  if(s.mode==='drive'){s.mode='pause';s.photo=false;this.orbit=.68;this.elevation=.19;this.zoom=1.08;this.snap=true;this.input.clear();this.Ltime=0;this.audio.update(this.physics,false)}
  s.help=help;this.sync()
 }
 home(){
  this.state.mode='menu';if(this.state.car>=4)this.select(0);this.play.reset();this.city.reset();this.action.reset();this.city.root.visible=false;this.state.help=false;this.physics.reset();this.physics.hull=this.physics.fuel=100
  this.route(0);this.orbit=.68;this.elevation=.19;this.zoom=1.08;this.snap=true;this.sync()
 }
 keydown=(e:KeyboardEvent)=>{
  if(this.state.selector&&(e.code==="Escape"||e.code==="F2"||e.code==="F3")){e.preventDefault();this.closeSelector();return}
  if(this.panel||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.target instanceof HTMLTextAreaElement||e.target instanceof HTMLElement&&e.target.isContentEditable)return
  if(e.metaKey||e.ctrlKey||e.altKey&&!['AltLeft','AltRight'].includes(e.code))return
  if(['Enter','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','F1','F2','F3','Backspace','AltLeft','AltRight','Tab'].includes(e.code))e.preventDefault()
  if(!e.repeat)this.press(e.code)
 }
 keyup=(e:KeyboardEvent)=>this.release(e.code)
 toggleMute(){const s=this.state;s.muted=!s.muted;this.audio.mute(s.muted);this.sync()}
 press(code:string){
  const s=this.state,p=this.physics
  this.unlock()
  if(code==='F2'||code==='F3'){if(s.selector){s.selector='';this.panel=false}else{s.selector=code==='F2'?'map':'vehicle';this.panel=true;this.input.clear()}this.sync();return}
  if(code==='F1'||code==='Slash'){if(s.help){s.help=false;this.sync()}else this.pause(true);return}
  if(s.photo&&code!=='KeyP'&&code!=='Escape'&&code!=='Tab'){
   if(code==='Enter')this.capture()
   else this.input.add(code)
   return
  }
  if(s.mode==='drive'&&(code==='KeyP'||s.photo&&(code==='Escape'||code==='Tab'))){
   s.photo=!s.photo;this.input.clear();this.drag=false
   if(s.photo){
    const rot=new T.Euler().setFromQuaternion(this.camera.quaternion,'YXZ')
    this.photoYaw=rot.y;this.photoPitch=rot.x
   }else this.snap=true
   this.sync();return
  }
  if(code==='Escape'||code==='Tab'){
   if(s.help){s.help=false;this.sync()}else if(s.mode==='drive')this.pause();else if(s.mode==='pause')this.drive()
   return
  }
  if(s.help)return
  if(code==='Enter'&&s.mode!=='drive'){this.drive();return}
  if(!s.foot&&/^Digit[1-4]$/.test(code)){this.select(Number(code[5])-1);return}
  if(s.mode!=='drive')return
  if(code==='KeyN'){this.play.serviceVehicle(true);if(p.hull>=99)this.damage.repair(this.active,p);this.sync();return}
  if(s.foot&&code==='Space'){this.play.jump();return}
  if(!s.foot&&(code==='ShiftLeft'||code==='ShiftRight')){p.lowRange=!p.lowRange;if(p.lowRange)p.gear=Math.min(3,p.gear);this.notice(p.lowRange?'Low range engaged':'High range engaged');this.sync();return}
  if(s.foot&&code==='KeyF'){this.city.accept();this.city.update();this.sync();return}
  if(code==='KeyE'){this.audio.door();if(!(s.foot&&this.traffic.take()))this.play.enter();this.sync();return}
  if(code==='KeyM'){this.audio.switchRadio(!this.audio.radio);this.notice(this.audio.radio?'Desi radio on':'Radio off');this.sync();return}
  if(/^Digit[5-9]$/.test(code)){this.rooms.say(Number(code[5])-5);return}
  this.input.add(code)
  if(s.foot)return
  switch(code){
   case 'KeyV':this.play.jobs.winch();break
   case 'BracketLeft':s.indicator=s.indicator===1?0:1;break
   case 'BracketRight':s.indicator=s.indicator===2?0:2;break
   case 'Backslash':s.indicator=s.indicator===3?0:3;break
   case 'KeyT':if(isBus(s.car)){this.active.doorOpen=!this.active.doorOpen;this.audio.door();this.notice(this.active.doorOpen?'Bus doors open':'Bus doors closed')}else if(isRampur&&isTractor(s.car))this.play.jobs.hitch();else{this.active.doorOpen=!this.active.doorOpen;this.audio.door();this.notice(this.active.doorOpen?'Inspect open':'Inspect closed')};break
   case 'KeyI':if(isEmergency(s.car)){this.active.siren=!this.active.siren;this.notice(this.active.siren?'Siren on':'Siren off')}break
   case 'KeyF':if(!['4WD','6WD'].includes(p.spec.drivetrain)){this.notice('Fixed '+p.spec.drivetrain+' drivetrain');break}p.awd=!p.awd;this.notice(p.awd?'4WD engaged':'2WD engaged');break
   case 'KeyL':p.lock=!p.lock;break
   case 'KeyH':s.lightMode=(s.lightMode+1)%4;s.lights=s.lightMode>0;this.notice(['Lights off','Low beam','High beam','Roof LED'][s.lightMode]);break
   case 'KeyY':s.wipers=!s.wipers;this.notice(s.wipers?'Wipers on':'Wipers auto in rain');break
   case 'KeyG':this.audio.horn(this.profileData.horn,this.physics.car);this.play.horn=3;this.rooms.horn++;this.action.onHorn();break
   case 'KeyB':p.manual=!p.manual;this.notice(p.manual?'Manual transmission':'Automatic transmission');break
   case 'KeyX':case 'KeyQ':p.changeGear(code==='KeyX'?1:-1);break
   case 'KeyC':s.cam=(s.cam+1)%6;this.snap=true;this.notice(cameras[s.cam]);break
   case 'KeyR':{
    this.play.jobs.unhook();this.play.jobs.detach()
    const broken=p.hull<=0||p.fuel<=0
    p.reset(broken?spawn:p.safe,broken?0:p.yaw)
    if(broken){p.fuel=Math.max(25,p.fuel);p.hull=Math.max(35,p.hull);s.next=s.elapsed=0;s.done=false}
    this.snap=true;this.notice('Vehicle recovered');break
   }
  }
  this.sync()
 }
 release(code:string){
  this.input.delete(code)
 }
 mission(dt:number){
  const s=this.state,p=this.physics,points=routes[s.route].points,target=points[s.next]
  if(!target)return
  s.elapsed+=dt;s.distance=Math.hypot(p.x-target[0],p.z-target[1])
  if(s.distance<5.65){
   s.next++;s.done=s.next===points.length;if(s.done)this.play.jobs.pay(500,'Route complete')
   this.audio.tone(485,986,.285,.24)
   if(!s.done)this.notice('Checkpoint '+s.next+' / '+points.length)
  }
 }
 capture(){
  this.renderer.render(this.scene,this.camera)
  this.canvas.toBlob(blob=>{
   if(!blob)return
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Rampur-'+Date.now()+'.png';a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  },'image/png')
 }
 view(dt:number){
  const s=this.state,p=this.physics,cam=this.camera,car=this.active
  const center=s.foot?this.play.person.root.position:car.root.position,aspect=cam.aspect
  if(s.photo){
   const k=this.input,d=dt*9
   cam.rotation.set(this.photoPitch,this.photoYaw,0,'YXZ')
   cam.translateX((+k.has('KeyD')-+k.has('KeyA'))*d);cam.translateZ((+k.has('KeyS')-+k.has('KeyW'))*d)
   const pos=cam.position
   pos.x=clamp(pos.x,-DRIVE_LIMIT,DRIVE_LIMIT);pos.z=clamp(pos.z,-DRIVE_LIMIT,DRIVE_LIMIT)
   pos.y=clamp(pos.y+d*(+k.has('Space')-+(k.has('ShiftLeft')||k.has('ShiftRight'))),heightAt(pos.x,pos.z)+.35,210)
   return
  }
  if(this.director.timer>0&&!s.foot&&s.mode==='drive'){
   // AI Cinematic Director slow-mo angle cut
   cam.fov=48
   const a=p.yaw+this.director.angle+(1.5-this.director.timer)*.35
   this.desired.set(Math.sin(a)*5.9,1.45,Math.cos(a)*5.9).add(center)
   this.target.copy(center).y+=0.9
   cam.position.lerp(this.desired,1-Math.exp(-dt*7.5))
   cam.position.y=Math.max(cam.position.y,heightAt(cam.position.x,cam.position.z)+.55)
   cam.lookAt(this.target);cam.updateProjectionMatrix();return
  }
  const w=this.canvas.clientWidth,h=this.canvas.clientHeight
  cam.clearViewOffset()
  const target=this.target.copy(center),desired=this.desired
  if(s.mode==='menu'||s.mode==='pause'){
   // Crisp 3/4 Front-Side Hero Showcase Camera framing 100% of vehicle + shadow above bottom bar
   const mobile=aspect<.97,scale=Math.max(widths[s.car]??0.9,car.s.length/3.9)
   const d=Math.max(mobile?6.4:8.1,(mobile?7.4:12.6)/aspect)*scale*this.zoom
   const a=this.orbit+(this.drag?0:.11*Math.sin(this.time*.28))
   target.y+=Math.max(.85,(levels[s.car]??car.s.cameraHeight*.65)*.82)
   desired.set(Math.sin(a)*Math.cos(this.elevation),Math.sin(this.elevation),-Math.cos(a)*Math.cos(this.elevation)).multiplyScalar(d).add(target)
   cam.fov=mobile?42:34
   cam.setViewOffset(w,h,mobile?0:-w*.11,h*(mobile?.08:.12),w,h)
   cam.position.copy(desired);cam.lookAt(target)
  }else if(s.foot){
   cam.fov=62;target.y+=1.23
   const d=4.29*Math.cos(this.elevation)
   desired.set(Math.sin(this.orbit)*d,4.29*Math.sin(this.elevation),Math.cos(this.orbit)*d).add(target)
   pullCamera(center,desired,p);cam.position.lerp(desired,1-Math.exp(-dt*11));cam.position.y=Math.max(cam.position.y,heightAt(cam.position.x,cam.position.z)+.45)
   cam.lookAt(target)
  }else if(s.cam===2||s.cam===3){
   cam.fov=s.cam===3?78:69
   const mount=s.cam===2?car.bonnet:car.cockpit
   cam.position.copy(car.body.localToWorld(desired.copy(mount)))
   cam.quaternion.copy(car.body.getWorldQuaternion(this.orientation))
   cam.rotateX(s.cam===3?-.12+p.accel*.004:-.09);if(s.cam===3){cam.rotateZ(p.lateral*.006);cam.position.y+=Math.sin(this.time*31)*Math.min(.028,Math.abs(p.vy)*.015)}
  }else{
   cam.fov=clamp(58+Math.abs(p.v)*.354+(aspect<.94?13:0),57,83)
   const k=this.snap?1:1-Math.exp(-dt*6.1)
   this.heading+=Math.atan2(Math.sin(p.yaw-this.heading),Math.cos(p.yaw-this.heading))*k
   const a=this.heading,extra=Math.max(-1.0,(car.s.length-3.8)*.75)
   target.y+=Math.max(1.02,car.s.cameraHeight*.78)+extra*.18
   if(s.cam===5){desired.set(-Math.sin(a)*2.2,.68,-Math.cos(a)*2.2).add(center);target.copy(center);target.x-=Math.sin(a)*10;target.z-=Math.cos(a)*10;target.y+=.72}else if(s.cam===4||this.drag||this.time-this.lastDrag<1.8){
    const dist=(7.8+extra)*this.zoom
    desired.set(Math.sin(this.orbit-a)*Math.cos(this.elevation),Math.sin(this.elevation),-Math.cos(this.orbit-a)*Math.cos(this.elevation)).multiplyScalar(dist).add(target)
   }else{
    // Dynamic bounding-box Chase Camera so all 4 wheels, bumper, plate & road ahead stay visible
    const d=(s.cam===1?11.8:7.35)+extra+(aspect<.94?1.9:0)
    const lookBack=this.input.has("AltLeft")||this.input.has("AltRight")||this.input.has("Backspace");const sign=lookBack?-1:1
    desired.set(sign*Math.sin(a)*d,(s.cam===1?4.55:2.38)+extra*.38,sign*Math.cos(a)*d).add(center)
    desired.y+=Math.sin(this.time*36)*Math.min(.045,Math.abs(p.vy)*.032)
    target.x-=Math.sin(a)*2.2;target.z-=Math.cos(a)*2.2
   }
   for(let i=1;i<=8;i++){
    const t=i/8,ground=heightAt(mix(center.x,desired.x,t),mix(center.z,desired.z,t))
    desired.y=Math.max(desired.y,center.y+(ground+.53-center.y-1.2*(1-t))/t)
   }
   if(s.cam!==5)pullCamera(center,desired,p);cam.position.lerp(desired,s.cam===4||this.snap?1:1-Math.exp(-dt*13))
   cam.position.y=Math.max(cam.position.y,heightAt(cam.position.x,cam.position.z)+.61)
   cam.lookAt(target)
  }
  if(s.mode==='drive'&&!s.foot)cam.position.y+=(p.bump+p.impact*.09)*Math.sin(this.time*46)
  cam.updateProjectionMatrix();this.snap=false
 }
 loop=(now:number)=>{
  if(this.removed)return
  try{
   if(this.state.mode==='drive'&&this.state.quality===0&&now-this.lastFrame<15.1&&!this.dirty||this.state.mode==='pause'&&!this.drag&&now-this.lastFrame<31&&!this.dirty||this.state.mode==='menu'&&!this.drag&&now-this.lastFrame<31&&!this.dirty){
    this.frame=requestAnimationFrame(this.loop);return
   }
   this.lastFrame=now;this.dirty=false
   const rawDt=this.then?(now-this.then)*.001:physicsDt,realDt=clamp(rawDt,0,3*physicsDt)
   this.then=now
   const s=this.state,p=this.physics
   const timeScale=this.director.update(realDt,p,s.mode==='drive'&&!s.foot&&!s.photo&&!s.selector)
   const dt=realDt*timeScale
   if(s.mode!=='pause'&&!s.photo&&!s.selector)this.time+=dt
   if(s.mode==='drive'&&!s.photo&&!s.selector){
    this.play.update(dt)
    this.city.update(dt);this.traffic.update(dt);this.action.update(dt)
    if(!s.foot){
     const spinningInMud=p.surface==='mud'&&Math.abs(p.v)>3&&p.throttle>.4
     this.mudSplatter=clamp(this.mudSplatter+(spinningInMud?realDt*.65:p.surface==='water'?-realDt*.9:-realDt*.08),0,1)
     this.rainScreen=clamp(this.rainScreen+(s.weather===1?realDt*.75:-realDt*.55),0,1)
     s.mudSplatter=this.mudSplatter;s.rainScreen=this.rainScreen
     s.speedFx=clamp((Math.abs(p.v)*3.6-85)/95,0,1)
     s.cinemaTimer=this.director.timer;s.cinemaReason=this.director.reason
     this.lag+=dt
     let steps=0
     while(this.lag>=physicsDt&&steps<5){p.step(physicsDt,this.input);this.lag-=physicsDt;steps++}
     if(steps){
      p.suspension(0)
      const fixMsg=this.guardian.watchPhysics(realDt,p,mapId,s.fps,s.quality)
      if(fixMsg){this.notice(fixMsg);this.haptic(25)}
     }if(isRampur)this.mission(dt);this.damage.update(dt,this.active,p)
    }
   }
   if(this.time>=this.noticeEnd)s.toast=''
   const car=this.active
   if(car.siren&&s.mode==="drive"&&this.time-this.lastSiren>.65){this.lastSiren=this.time;if(!this.audio.sample("siren",.18))this.audio.tone(640,1050,.52,.15,"triangle")}
   car.indicator=s.indicator;car.update(p,this.time,s.lights,s.weather===3,s.mode==='menu',s.quality)
   if(s.mode==='drive'&&s.indicator>0)this.audio.tickTock(true)
   car.setupCabin(p,s.mode==='drive'&&!s.foot&&!s.photo&&s.cam===3,s.weather===1,s.wipers,this.time,s.lightMode)
   this.view(dt)
   this.rooms.update(dt)
   this.audio.update(p,s.mode==='drive'&&!s.selector&&!s.foot&&!s.photo&&!p.stalled,s.cam===3,s.weather===1,Math.abs(p.z-river(p.x)),s.weather===3,!!this.play.jobs.anchor&&this.input.has('KeyZ'),[3,30,32].includes(p.car)&&(this.input.has('KeyI')||this.input.has('KeyK')||this.input.has('KeyU')||this.input.has('KeyJ')),s.mode==='drive')
   this.world.update(s.mode==='pause'||s.photo?0:dt,this.time,car,p,this.camera,routes[s.route].points[s.next],s.photo?this.camera.position:s.foot?this.play.person.root.position:car.root.position)
   const moving=s.foot||Math.abs(p.v)>.75||this.drag
   const shadowPeriod=s.mode==='menu'?.22:s.quality===0?(moving?.067:.32):s.quality===1?(moving?.038:.24):s.quality===2?(moving?0:.16):0
   if(this.time-this.shadowAt>=shadowPeriod||!this.world.atmosphere.sun.shadow.map){
    this.renderer.shadowMap.needsUpdate=true;this.shadowAt=this.time
   }
   this.renderer.render(this.scene,this.camera)
   if(!this.fpsTime)this.fpsTime=now
   this.frames++;if(now-this.fpsTime>900){s.fps=Math.round(1000*this.frames/(now-this.fpsTime));this.frames=0;this.fpsTime=now
    if(this.profile){
     const {calls,triangles}=this.renderer.info.render
     console.table({mode:s.mode,fps:s.fps,calls,triangles,pixelRatio:this.pixelRatio.toFixed(2),shadowSize:this.world.atmosphere.sun.shadow.mapSize.x})
    }
    if(s.mode==='drive'&&!s.photo&&this.state.quality===0){
     const minScale=isMobileTouch?.65:.75
     const next=this.guardian.tickGovernor(.9,s.fps,this.resolution,isMobileTouch?this.profileData.autoGraphics:true,minScale)
     if(next!==this.resolution){this.resolution=next;this.lastScale=now;this.resize()}
    }
   }
   if((s.mode==='drive'&&now-this.lastUpdate>74)||this.lastUpdate===0){this.sync();this.lastUpdate=now}
   this.frame=requestAnimationFrame(this.loop)
  }catch(error){this.fail(String(error))}
 }
 switchMap(id:number){if(id===mapId){this.closeSelector();return}try{saveMap(id);this.dispose();location.reload()}catch{this.notice("Map switch unavailable: allow session storage")}}
 closeSelector(){this.panel=false;this.state.selector="";this.input.clear();this.lag=0;this.then=0;this.dirty=true;this.sync()}
 garageRepair(){const u=this.profileData,p=this.physics;if(u.cash<100){this.notice("Not enough cash");return}u.cash-=100;u.save();p.hull=p.fuel=100;p.dirt=0;p.stalled=false;this.damage.repair(this.active,p);this.notice("Garage repair complete");this.sync()}
 spawnVehicle(id:number){if(this.select(id))this.closeSelector()}
 dispose(){
  if(this.removed)return;this.removed=true;this.rooms.offline();cancelAnimationFrame(this.frame)
  window.removeEventListener('resize',this.resize);window.removeEventListener('keydown',this.keydown);window.removeEventListener('keyup',this.keyup);window.removeEventListener('blur',this.blur);document.removeEventListener('visibilitychange',this.visibility);window.removeEventListener('pointerdown',this.unlock)
  const el=this.canvas
  el.removeEventListener('contextmenu',this.noMenu)
  window.removeEventListener('error',this.onWinError);window.removeEventListener('unhandledrejection',this.onRejection)
  el.removeEventListener('webglcontextlost',this.lost);el.removeEventListener('webglcontextrestored',this.restored);el.removeEventListener('pointerdown',this.begin);el.removeEventListener('pointermove',this.move);el.removeEventListener('pointerup',this.end);el.removeEventListener('pointercancel',this.end);el.removeEventListener('lostpointercapture',this.end);el.removeEventListener('wheel',this.wheel)
  this.cars.forEach(car=>this.scene.add(car.root))
  void this.wakeLock?.release().catch(()=>{});this.wakeLock=undefined
  this.world.terrain.disposeCache();this.world.atmosphere.dispose();this.audio.dispose();this.action.dispose();this.play.person.character?.dispose();dispose(this.scene);clearTextureCache()
  this.renderer.dispose();this.renderer.forceContextLoss()
 }
}
