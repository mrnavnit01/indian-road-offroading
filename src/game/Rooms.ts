import {mapId} from './Maps'
import * as T from 'three'
import {Walker,RoadRig,heading,label,write} from './Actors'
import {phrases} from './Profile'
import {dispose} from './Parts'
import {mix} from './types'
import type {Engine} from './Engine'
class Peer{
 walker=new Walker()
 car:RoadRig
 tag:T.Sprite
 root=new T.Group()
 stamp=0;chat=0;plate='';name=''
 lastHorn=0
 constructor(public v:number[]){
  this.car=new RoadRig(v[0]);this.root.add(this.car.root,this.walker.root)
  this.tag=label(this.root,3,'')
  this.root.position.set(v[1],v[2],v[3]);this.root.rotation.y=v[4];this.lastHorn=v[10]
 }
 receive(v:number[],name:string,plate:string,e:Engine){
  if(this.car.id!==v[0]){
   this.root.remove(this.car.root);dispose(this.car.root);this.car=new RoadRig(v[0]);this.root.add(this.car.root);this.plate=''
  }
  this.v=v
  if(plate!==this.plate){this.plate=plate;write(this.car.plate,plate)}
  if(this.name!==name){this.name=name;write(this.tag,name)}
  this.car.color.color.setHex(v[11]);this.car.lamp.color.setHex(v[9]?0xffefab:0x404247)
  if(this.lastHorn!==v[10]&&this.root.position.distanceTo(e.camera.position)<50)e.audio.horn(v[12])
  this.lastHorn=v[10]
 }
 update(dt:number){
  const a=this.v,t=1-Math.exp(-dt*15),pos=this.root.position,foot=!!a[5]
  const speed=Math.hypot(a[1]-pos.x,a[3]-pos.z)*14
  pos.set(mix(pos.x,a[1],t),mix(pos.y,a[2],t),mix(pos.z,a[3],t))
  this.root.rotation.y=heading(this.root.rotation.y,a[4],t)
  this.car.root.visible=!foot;this.walker.root.visible=foot
  if(foot)this.walker.animate(speed,dt)
  else{
   this.car.root.rotation.x=mix(this.car.root.rotation.x,a[8],t)
   for(let i=0;i<4;i++){
    const wheel=this.car.wheels[i]
    wheel.rotation.set(heading(wheel.rotation.x,a[7],t),i<2?mix(wheel.rotation.y,-a[6],t):0,0,'YXZ')
   }
  }
  if(this.chat>0&&(this.chat-=dt)<=0)write(this.tag,this.name)
 }
}
export class Rooms{
 ws?:WebSocket
 peers=new Map<string,Peer>()
 timer=0;horn=0
 constructor(public e:Engine){}
 remove(id:string){
  const peer=this.peers.get(id)
  if(peer){this.e.scene.remove(peer.root);dispose(peer.root);this.peers.delete(id)}
 }
 offline(status='Offline'){
  const old=this.ws;this.ws=undefined;old?.close()
  for(const id of this.peers.keys())this.remove(id)
  this.e.state.room='';this.e.state.network=status;this.e.sync()
 }
 connect(url:string,name:string,code:string,create:boolean){
  this.offline('Connecting…')
  try{
   if(!/^wss?:\/\//i.test(url))throw Error()
   const ws=this.ws=new WebSocket(url)
   const timeout=setTimeout(()=>{if(this.ws===ws&&!this.e.state.room)this.offline('Timeout · offline')},8000)
   ws.onopen=()=>ws.send(JSON.stringify({type:create?'create':'join',name,code,map:mapId}))
   ws.onclose=ev=>{clearTimeout(timeout);if(this.ws===ws)this.offline((ev.reason||'Disconnected')+' · offline')}
   ws.onmessage=ev=>{
    if(this.ws!==ws||typeof ev.data!=='string'||ev.data.length>2048)return
    let m
    try{m=JSON.parse(ev.data)}catch{return}
    if(!m)return
    if(m.type==='room'&&/^[A-Z0-9]{4}$/.test(m.code)){
     clearTimeout(timeout);this.e.state.room=m.code;this.e.state.network='Connected';this.e.sync()
    }
    if(typeof m.id!=='string')return
    if(m.type==='leave')this.remove(m.id)
    let peer=this.peers.get(m.id)
    if(m.type==='chat'&&peer&&phrases[m.index]){
     write(peer.tag,phrases[m.index]);peer.chat=3
    }
    if(m.type!=='state'||!Array.isArray(m.v)||m.v.length!==13||!Number.isInteger(m.v[0])||m.v[0]<0||m.v[0]>35||!m.v.every(Number.isFinite)||typeof m.name!=='string'||typeof m.plate!=='string')return
    if(!peer&&this.peers.size<7){peer=new Peer(m.v);this.peers.set(m.id,peer);this.e.scene.add(peer.root)}
    peer?.receive(m.v,m.name,m.plate,this.e)
   }
  }catch{this.offline('Invalid server URL · offline')}
 }
 say(index:number){
  if(this.ws?.readyState===1&&this.e.state.room){this.ws.send(JSON.stringify({type:'chat',index}));this.e.notice(phrases[index])}
  else this.e.notice('Join a room in the garage')
 }
 update(dt:number){
  if(this.ws?.readyState!==1||!this.e.state.room)return
  for(const peer of this.peers.values())peer.update(dt)
  this.timer+=dt;if(this.timer<1/18||this.ws.bufferedAmount>16384)return
  this.timer%=1/18
  const e=this.e,p=e.physics,s=e.state,actor=s.foot?e.play.person.root:e.active.root,v=actor.position
  this.ws.send(JSON.stringify({type:'state',v:[s.car,v.x,v.y,v.z,actor.rotation.y,+s.foot,p.steer,p.wheels[0].spin,p.pitch,+s.lights,this.horn,e.active.paint.color.getHex(),e.profileData.horn],plate:e.profileData.plate}))
 }
}
