import {isRampur,mapId} from '../game/Maps'
import {useEffect,useRef} from 'react'
import {field,lane,road,river,heightAt,townRoutes} from '../game/Terrain'
import {WORLD_HALF,expandedTracks,bog,quarry,farm} from '../game/Regions'
import {routes,type Point,type Snapshot} from '../game/types'
let map:HTMLCanvasElement
const size=512
function paint(){
 map=document.createElement('canvas');map.width=map.height=size
 const c=map.getContext('2d')!
 c.translate(256,256);c.scale(size/(WORLD_HALF*2),size/(WORLD_HALF*2))
 for(let x=-WORLD_HALF;x<WORLD_HALF;x+=5)for(let z=-WORLD_HALF;z<WORLD_HALF;z+=5){
  const h=heightAt(x,z)
  c.fillStyle='hsl('+(h<10?99:42)+',18%,'+(19+h*.29+(h%2.5<.24?6:0))+'%)';c.fillRect(x,z,5,5)
 }
 const path=(arr:Point[],w:number,col:string)=>{
  c.lineWidth=w;c.strokeStyle=col;c.beginPath();arr.forEach(([x,z])=>c.lineTo(x,z));c.stroke()
 }
 const strip=Array.from({length:Math.floor(WORLD_HALF/2)+1},(_,i)=>i*4-WORLD_HALF)
 if(!isRampur){if(mapId===0){for(let a=-400;a<=400;a+=80){path([[a,-440],[a,440]],9,'#c5c1b2');path([[-440,a],[440,a]],9,'#c5c1b2')}}else path(strip.map(z=>[road(z),z]),8,'#c5c1b2');return}
 c.fillStyle='#41474a';c.fillRect(-67,179,59,54);
 for(const rect of [[-22,182],[-36,182],[-49,182],[-22,207],[-36,207],[-65,207]]){c.fillStyle='#6e7380';c.fillRect(rect[0],rect[1],10,9)}
 for(const branch of townRoutes)path(branch,7,'#c5c1b2');
 path(strip.map(z=>[road(z),z]),8,'#c5c1b2');path(lane,4,'#d5a261');path(field,4,'#d5a261');for(const row of expandedTracks)path(row,6,'#c4a27a')
 path(strip.map(x=>[x,river(x)]),13,'#4ca5c7');path([[0,-25],[0,3]],4,'#ddae76')
}
export function MiniMap({s}:{s:Snapshot}){
 const ref=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
  if(!map)paint()
  const c=ref.current!.getContext('2d')!
  c.save();c.fillStyle='#171e1d';c.fillRect(0,0,320,320)
  c.translate(160,160);c.scale(1.23,1.23);c.translate(-s.x,-s.z)
  c.drawImage(map,-WORLD_HALF,-WORLD_HALF,WORLD_HALF*2,WORLD_HALF*2)
  const points=routes[s.route].points.slice(s.next)
  c.beginPath();c.moveTo(s.x,s.z)
  points.forEach(([x,z])=>c.lineTo(x,z));c.strokeStyle='#ffe391';c.lineWidth=2;c.setLineDash([6,4]);c.stroke()
  c.setLineDash([])
  function dot(x:number,z:number,r:number,col:string){c.beginPath();c.arc(x,z,r,0,7);c.fillStyle=col;c.fill();c.lineWidth=1.6;c.strokeStyle='white';c.stroke()}
  dot(-8,137,5,'#00cf84');if(isRampur){dot(bog[0],bog[1],6,'#a88757');dot(quarry[0],quarry[1],5,'#e1ac73');dot(farm[0],farm[1],5,'#97b45c')}
  const dxCity=s.cityTargetX-s.x,dzCity=s.cityTargetZ-s.z,distCity=Math.hypot(dxCity,dzCity),cityColor=s.cityTask?'#f0bd5e':'#54efdb'
  if((isRampur||s.cityTask)&&distCity>111)dot(s.x+dxCity/distCity*110,s.z+dzCity/distCity*110,4,cityColor)
  else if(isRampur||s.cityTask)dot(s.cityTargetX,s.cityTargetZ,5,cityColor)
  if(isRampur)dot(s.targetX,s.targetZ,s.delivery?6:4,s.delivery?'#ffb436':'#498df4')
  if(s.car===3)dot(21,-79,5,'#fa5423')
  if(s.delivery){
   const dx=s.targetX-s.x,dz=s.targetZ-s.z,d=Math.hypot(dx,dz)
   if(d>111)dot(s.x+dx/d*110,s.z+dz/d*110,6,'#ffb436')
  }
  points.forEach(([x,z],i)=>dot(x,z,i?3:7,i?'#ebac36':'#ff6326'))
  // Rival racers (red/orange dots)
  for(const rv of s.rivals){dot(rv.x,rv.z,5,'#ff3c1f')}
  // Police roadblocks (blinking red/blue markers)
  for(const rb of s.roadblocks){dot(rb.x,rb.z,4.5,'#2e8cff')}
  // Race finish flag
  if(s.raceState==='active'){dot(s.raceTargetX,s.raceTargetZ,7,'#ffd500')}
  c.translate(s.x,s.z);c.rotate(-s.yaw)
  c.beginPath();c.moveTo(0,-15);c.lineTo(-10,11);c.lineTo(0,7);c.lineTo(10,11);c.closePath();c.fillStyle='#ff6515';c.fill();c.strokeStyle='white';c.lineWidth=3;c.stroke();c.restore()
 },[s])
 return <div className="map"><canvas aria-label="Route map" ref={ref} width={320} height={320}/><b>N</b></div>
}
