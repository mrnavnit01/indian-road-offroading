import {mapId,isRampur,cityRoadDistance,mapRoad,alternateGround} from './Maps'
import * as T from 'three'
import {clamp,mix,smooth,rng,type Point,type Surface} from './types'
import {landscape} from './Surfaces'
import {WORLD_HALF,bog,quarry,expandedTracks} from './Regions'

export const river=(x:number)=>-11+Math.sin(x*.038)*6+3*Math.sin(.091*x)+smooth(160,350,Math.abs(x))*Math.sin(x*.008)*36
export const road=(z:number)=>!isRampur?mapRoad(z):z>=260?24*Math.sin((z-260)*.008)*smooth(260,340,z):z>=114?0:z> -45?-15*Math.sin(Math.PI*smooth(114,-45,z))**2:z> -219?78*Math.sin((-z-45)*Math.PI/70)*smooth(-44,-65,z):z> -240?76-((z+219)**2*.066):47+75*Math.sin((-z-240)*.024)*smooth(-240,-280,z)
export const lane:Point[]=[[0,118],[25,104],[53,88],[74,60],[74,35],[56,9],[43,-9],[32,-34],[0,-46]]
export const field:Point[]=[[-10,82],[-43,68],[-78,57],[-114,38],[-136,12],[-121,-21],[-63,-42],[0,-46]]
function path(points:Point[],x:number,z:number){
 let d=1e6
 for(let i=1;i<points.length;i++){
  const [a,b]=points[i-1],[c,e]=points[i],u=c-a,v=e-b
  const t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v),0,1)
  d=Math.min(d,(a+u*t-x)**2+(b+v*t-z)**2)
 }return Math.sqrt(d)
}
export function track(x:number,z:number){if(!isRampur)return Math.abs(x-road(z)-25-Math.sin(z*.06)*5);let d=Math.min(path(lane,x,z),path(field,x,z));if(x>65||x<-120||Math.abs(z)>230)for(const row of expandedTracks)d=Math.min(d,path(row,x,z));return d}
export const townRoutes:Point[][]=[[[-49,198],[0,198]],[[-49,225],[0,225]],[[-49,198],[-49,225]]]
export const inTown=(x:number,z:number)=>mapId===0?Math.abs(x)<440&&Math.abs(z)<440:isRampur&&x>-69&&x<-6&&z>178&&z<233
export function townRoad(x:number,z:number){
 if(!isRampur)return mapId===0&&Math.abs(x)<445&&Math.abs(z)<445?cityRoadDistance(x,z):100
 if(x<-54||x>4||z<193||z>230)return 100
 return Math.min(path(townRoutes[0],x,z),path(townRoutes[1],x,z),path(townRoutes[2],x,z))
}
export const distRoad=(x:number,z:number)=>Math.abs(x-road(z))/Math.hypot(1,(road(z+.5)-road(z-.5)))
export const inPad=(x:number,z:number)=>x>-21&&x<12&&z>127&&z<166
const size=WORLD_HALF*2,N=size,step=1,S=N+1
const heights=new Float32Array(S*S);heights.fill(NaN)
const sin=Math.sin,cos=Math.cos
export let monsoon=false
export function setWet(v:boolean){monsoon=v}
export const jumps:Point[]=[[16,116],[-37,96],[421,-165],[433,-199]]
export const bridgeZ=river(0)
export function onBridge(x:number,z:number){return isRampur&&Math.abs(x)<1.52&&Math.abs(z-bridgeZ)<14}
export function deck(z:number){return 4.17-.003*(z-bridgeZ)**2}
function expRut(x:number,z:number){return Math.exp(-Math.pow(Math.sin(x*.32+z*.08)*3,2))}
function ground(x:number,z:number){
 if(!isRampur)return alternateGround(x,z,Math.min(distRoad(x,z),townRoad(x,z)))
 const slope=smooth(-46,-226,z),border=smooth(750,800,Math.max(Math.abs(x),Math.abs(z)))
 const rough=sin(x*.41+z*.46)*.5+cos(z*.79-x*.27)*.25+sin(x*2-z)*.25
 const d=Math.min(distRoad(x,z),townRoad(x,z)),p=track(x,z),r=Math.abs(z-river(x)),onRoad=d<4.8
 const hub=smooth(34,15,Math.hypot(x,(z-145)*.69))
 const wash=smooth(13,4,r)
 const uneven=smooth(5,16,d)*smooth(3,9,p)
 const big=sin(.062*x+cos(z*.05))*sin(.058*z)*2.15+sin(x*.041-z*.025)*1.3
 const foothills=smooth(70,210,Math.abs(x))*(4+big*1.55)+slope*(5+big*1.7)
 const upper=smooth(-235,-700,z)*55
 let h=3.6+37*slope+upper+uneven*foothills+big*(.23+.35*uneven)+.085*rough*(.32+uneven)
 h+=smooth(5,25,d)*smooth(3,16,p)*(.15*sin(x*.23)*cos(z*.49)+.12*rough)
 if(p<3.7)h-=.126*Math.exp(-((p-1)**2)*6)+.036*rough
 if(onRoad){
  h+=.08*(1-d/5)+.18*smooth(1.6,.3,Math.abs(z-104))
  h-=.135*smooth(1.7,.2,Math.hypot(d-1.8,(z%21)-7))
 }
 h=mix(h,3.72+rough*.009,hub)
 const urban=smooth(0,6,Math.min(x+72,7-x,z-175,237-z))
 h=mix(h,3.78+rough*.008,urban)
 h=mix(h,.84+.095*rough-.68*smooth(6,1.7,r),wash)
 const bx=x-bog[0],bz=z-bog[1],bd=Math.hypot(bx,bz)
 if(bd<48)h=mix(h,3.34+.23*sin(bx*.42)*cos(bz*.31)-.21*expRut(bx,bz),smooth(48,29,bd))
 const qd=Math.hypot(x-quarry[0],z-quarry[1])
 if(qd<65)h=mix(h,45.5+1.15*sin(x*.29)*cos(z*.37)*smooth(2.5,8,p),smooth(65,32,qd))
 for(const [ax,az] of jumps){
  const run=z-az
  if(run>-1.5&&run<8)h+=1.52*smooth(4,2,Math.abs(x-ax))*smooth(-1.5,0,run)*Math.max(0,1-run/8)
 }
 return h+border*(15+big*1.3)
}
function gridHeight(i:number,j:number){const k=i+j*S;let h=heights[k];if(!Number.isFinite(h)){h=ground(i-WORLD_HALF,j-WORLD_HALF);heights[k]=h}return h}
// Vertices and triangle barycentric queries use the same (x,z) grid and diagonal.
export function heightAt(x:number,z:number,normal?:T.Vector3,base=false){
 if(!base&&onBridge(x,z)){
  if(normal)normal.set(0,1,.006*(z-bridgeZ)).normalize()
  return deck(z)
 }
 const u=clamp(x+WORLD_HALF,0,N-1e-6),v=clamp(z+WORLD_HALF,0,N-1e-6)
 const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,h=gridHeight(i,j),l=gridHeight(i+1,j),m=gridHeight(i,j+1),r=gridHeight(i+1,j+1)
 const first=a+b<=1,dx=first?l-h:r-m,dz=first?m-h:r-l
 if(normal)normal.set(-dx,step,-dz).normalize()
 return first?h+a*dx+b*dz:r+(a-1)*dx+(b-1)*dz
}
export const waterLevel=1.38
export const bogLevel=3.23
export function waterDepthAt(x:number,z:number,h=heightAt(x,z)){if(!isRampur)return mapId===4&&x>65?Math.max(0,waterLevel-h):0;if(onBridge(x,z))return 0;const bd=Math.hypot(x-bog[0],z-bog[1]);return bd<30?Math.max(0,bogLevel-h):Math.abs(z-river(x))<11?Math.max(0,waterLevel-h):0}
export function surfaceAt(x:number,z:number,h=heightAt(x,z)):Surface{
 if(!isRampur){if(mapId===4&&h<waterLevel&&x>65)return "water";if(Math.min(distRoad(x,z),townRoad(x,z))<4.8)return mapId===2?"snow":"asphalt";return mapId===2?"snow":mapId===3?"sand":mapId===4&&x>38?"mud":"gravel"}
 if(onBridge(x,z)&&h>3)return "wood"
 const w=Math.abs(z-river(x))
 if(w<10&&h<waterLevel)return 'water'
 if(w<10)return 'mud'
 const bd=Math.hypot(x-bog[0],z-bog[1])
 if(bd<27)return 'swamp'
 if(bd<39)return 'mud'
 if(distRoad(x,z)<(z< -57?3.85:4.72)&& (z> -58||z< -240||sin(z*.15)>.18))return 'asphalt'
 if(townRoad(x,z)<3.85)return 'asphalt'
 if(inTown(x,z)||inPad(x,z))return 'gravel'
 const d=track(x,z)
 if(d<3.9 && (z<76||sin(z*.19)<-.45))return 'mud'
 return z< -49?'rock':'gravel'
}
export class Sample{normal=new T.Vector3();height=0;surfaceType:Surface='gravel';wetness=0;waterDepth=0;roadBlend=0}
export function getTerrainSample(x:number,z:number,out=new Sample(),base=false){
 const height=heightAt(x,z,out.normal,base),surfaceType=surfaceAt(x,z,height)
 const wetness=surfaceType==='water'||surfaceType==='swamp'||Math.hypot(x-bog[0],z-bog[1])<39?1:surfaceType==='mud'?(monsoon?1:.72):monsoon?.65:0
 out.height=height;out.surfaceType=surfaceType;out.wetness=wetness;out.waterDepth=waterDepthAt(x,z,height);out.roadBlend=surfaceType==='asphalt'?1-smooth(3.5,5,Math.min(distRoad(x,z),townRoad(x,z))):0;return out
}
export function makeTerrain(){
 const group=new T.Group(),R=rng(556),scratch=new Sample(),material=landscape(),mat=material.mat
 const seg=64,count=N/seg
 type Chunk={mesh:T.Mesh,x:number,z:number,ix:number,iz:number,lod:number,far:T.BufferGeometry}
 const chunks:Chunk[]=[]
 function tile(ix:number,iz:number,lod:number){
  const stride=lod===0?1:lod===1?4:8,geo=new T.BufferGeometry(),pos:number[]=[],uv:number[]=[],rgb:number[]=[],weights:number[]=[],idx:number[]=[]
  const ids=new Int32Array((seg+1)**2);ids.fill(-1)
  function vertex(i:number,j:number){
   const key=i+j*(seg+1);if(ids[key]>=0)return ids[key]
   const n=ids[key]=pos.length/3,x=ix*seg+i-WORLD_HALF,z=iz*seg+j-WORLD_HALF
   const {height,surfaceType:s,roadBlend}=getTerrainSample(x,z,scratch,true)
   pos.push(x,height,z);uv.push(x*.129,z*.129)
   const d=Math.min(distRoad(x,z),townRoad(x,z)),p=track(x,z),noise=.48+.24*sin(x*.52+z*.12)+.13*cos(z*.96)+.15*sin(x*1.81-z*.92)
   const mud=s==='mud'||s==='swamp'||s==='water'?1:0,grass=(s==='gravel'||s==='rock')&&!inPad(x,z)&&!inTown(x,z)?smooth(5.5,8,d+noise)*smooth(3.5,6,p)*(s==='rock'?.32:1):0
   const ash=s==='asphalt'?Math.max(.6,roadBlend):s==='snow'&&Math.min(distRoad(x,z),townRoad(x,z))<4.8?.45:0
   weights.push(grass,mud,s==='rock'?0:Math.max(0,1-grass-ash-mud),ash)
   const shade=.8+noise*.22+.04*sin(x*4.1+z*1.29)
   rgb.push(shade,shade,shade);return n
  }
  for(let j=0;j<seg;j+=stride)for(let i=0;i<seg;i+=stride){
   if(lod===0||i>0&&j>0&&i+stride<seg&&j+stride<seg){
    const a=vertex(i,j),b=vertex(i,j+stride),c=vertex(i+stride,j),d=vertex(i+stride,j+stride);idx.push(a,b,c,c,b,d)
   }else{
    const edge:number[]=[]
    for(let k=0;k<stride;k+=i===0?1:stride)edge.push(vertex(i,j+k))
    for(let k=0;k<stride;k+=j+stride===seg?1:stride)edge.push(vertex(i+k,j+stride))
    for(let k=0;k<stride;k+=i+stride===seg?1:stride)edge.push(vertex(i+stride,j+stride-k))
    for(let k=0;k<stride;k+=j===0?1:stride)edge.push(vertex(i+stride-k,j))
    const center=vertex(i+stride/2,j+stride/2)
    for(let k=0;k<edge.length;k++)idx.push(center,edge[k],edge[(k+1)%edge.length])
   }
  }
  geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('splat',new T.Uint8BufferAttribute(Uint8Array.from(weights,v=>Math.round(clamp(v,0,1)*255)),4,true))
  geo.setAttribute('color',new T.Uint8BufferAttribute(Uint8Array.from(rgb,v=>Math.round(clamp(v,0,1)*255)),3,true))
  geo.computeVertexNormals();geo.computeBoundingSphere();return geo
 }
 // Coarse tiles are cheap and resident; fine tiles are streamed and disposed as the player moves.
 for(let ix=0;ix<count;ix++)for(let iz=0;iz<count;iz++){
  const far=tile(ix,iz,2),mesh=new T.Mesh(far,mat);mesh.visible=false;mesh.receiveShadow=true;group.add(mesh)
  chunks.push({mesh,x:(ix+.5)*seg-WORLD_HALF,z:(iz+.5)*seg-WORLD_HALF,ix,iz,lod:2,far})
 }
 const lines:number[]=[],tint:number[]=[]
 for(let z=-WORLD_HALF+20;z<WORLD_HALF-20;z+=.75){
  if(isRampur&&(Math.abs(z-river(road(z)))<14||z< -58&&z> -240&&sin(z*.15)<=.18))continue
  for(const dx of [-3.55,0,3.55]){
   if(!dx&&Math.floor(z/4)%2===0)continue
   const dz=.755,w=.065+R()*.018,c=new T.Color(dx?0xddd6c1:0xd4a44b).multiplyScalar(.6+.38*R())
   for(const [du,dv] of [[-w,0],[-w,dz],[w,0],[w,0],[-w,dz],[w,dz]]){
    const x=road(z+dv)+dx+du;lines.push(x,heightAt(x,z+dv)+.031,z+dv);tint.push(c.r,c.g,c.b)
   }
  }
 }
 const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(lines,3));lg.setAttribute('color',new T.Float32BufferAttribute(tint,3));lg.computeVertexNormals()
 const line=new T.Mesh(lg,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));line.receiveShadow=true;group.add(line)
 const farLimit=[380,530,690,900],midLimit=[220,260,330,430],nearLimit=[78,92,112,140]
 function setLod(c:Chunk,lod:number){
  if(c.lod===lod)return
  if(c.mesh.geometry!==c.far)c.mesh.geometry.dispose()
  c.mesh.geometry=lod===2?c.far:tile(c.ix,c.iz,lod);c.lod=lod
 }
 function update(x:number,z:number,q:number,initial=false){
  // First prioritize the closest tiles. Upgrade a bounded number per frame.
  let budget=initial?24:q===0?2:3
  for(const c of chunks){
   const d=(c.x-x)**2+(c.z-z)**2;c.mesh.visible=d<farLimit[q]**2
   if(d>(midLimit[q]+80)**2&&c.lod!==2)setLod(c,2)
   else if(c.lod===0&&d>(nearLimit[q]+28)**2)setLod(c,1)
   c.mesh.receiveShadow=d<100**2
  }
  while(budget-->0){
   let best:Chunk|undefined,bestD=Infinity,target=2
   for(const c of chunks){const d=(c.x-x)**2+(c.z-z)**2,lod=d<nearLimit[q]**2?0:d<midLimit[q]**2?1:2;if(lod<c.lod&&d<bestD){best=c;bestD=d;target=lod}}
   if(!best)break;setLod(best,target)
  }
 }
 update(3.9,145,0,true)
 return {group,...material,update,disposeCache(){for(const c of chunks)if(c.mesh.geometry!==c.far)c.far.dispose()}}
}
