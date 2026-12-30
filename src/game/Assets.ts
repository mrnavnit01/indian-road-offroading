import * as T from 'three'
import {loadGLTF} from './AssetManager'
import {HDRLoader as RGBELoader} from 'three/addons/loaders/HDRLoader.js'
import {vehicleIds} from './types'
import type {Vehicle} from './Vehicles'
import {dispose} from './Parts'

declare const __FILES__:string[]
const files=new Map((typeof __FILES__==='undefined'?[]:__FILES__).map(x=>[x.toLowerCase(),x]))
export function asset(path:string){
 const file=files.get(path.toLowerCase())
 return file&&location.protocol!=='file:'?new URL('./'+file,document.baseURI).href:undefined
}
export async function reflection(renderer:T.WebGLRenderer,dead:()=>boolean){
 const url=asset('env.hdr')||asset('env/sky.hdr')
 if(!url)return
 // The non-deprecated RGBE reader in three r188 is HDRLoader.
 const image=await new RGBELoader().loadAsync(url)
 if(dead()||image.image.width>2048||image.image.height>1024){image.dispose();return}
 const pm=new T.PMREMGenerator(renderer)
 try{return pm.fromEquirectangular(image)}finally{pm.dispose();image.dispose()}
}

const bounds=(node:T.Object3D)=>new T.Box3().setFromObject(node,true)
const center=(node:T.Object3D)=>bounds(node).getCenter(new T.Vector3())
const extent=(node:T.Object3D)=>bounds(node).getSize(new T.Vector3())
const wheelName=/(wheel|tyre|tire|rim|pneu|chakra)/i
const excluded=/steer|spare|flywheel|wheelhouse|wheelarch|fender/i
// Only select rigid roots. Nested tire, brake and rim meshes travel with their parent.
function parts(root:T.Object3D,pattern:RegExp){
 const result:T.Object3D[]=[]
 function visit(node:T.Object3D){
  if(node!==root&&pattern.test(node.name)&&!excluded.test(node.name)&&!bounds(node).isEmpty()){
   result.push(node);return
  }
  for(const child of node.children)visit(child)
 }
 visit(root);return result
}
export async function model(car:Vehicle,dead:()=>boolean){
 const url=asset('models/vehicles/'+vehicleIds[car.id]+'.glb')||asset('models/'+vehicleIds[car.id]+'.glb')
 if(!url)return false
 const gltf=await loadGLTF(url,dead);if(!gltf)return false;const source=gltf.scene
 if(dead()){dispose(source);return false}
 // Reject oversized optional assets before they are attached/uploaded to the GPU.
 let triangles=0,oversized=false
 const textures=new Set<T.Texture>()
 source.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o instanceof T.InstancedMesh?o.count:1)
  for(const mat of Array.isArray(o.material)?o.material:[o.material])for(const v of Object.values(mat)){
   if(v instanceof T.Texture)textures.add(v)
  }
 })
 for(const t of textures){const img=t.image as {width?:number,height?:number}|undefined;if(img&&((img.width??0)>1024||(img.height??0)>1024))oversized=true}
 if(triangles>50000||oversized){console.warn('Asset exceeds laptop budget:',url);dispose(source);return false}
 const rig=new T.Group();rig.add(source)
 const s=car.s,size=extent(rig)
 if(!Number.isFinite(size.length())||Math.min(size.x,size.y,size.z)<.00001){dispose(source);return false}
 if(size.x>size.z)rig.rotation.y=Math.PI/2
 rig.updateMatrixWorld(true)
 const nodes=parts(rig,wheelName).filter(n=>{
  const dim=extent(n),all=extent(rig)
  return dim.x<all.x*.54&&dim.z<all.z*.55
 })
 const front=nodes.find(x=>/front|(^|[_ .-])f[lr]/i.test(x.name))
 if(front&&center(front).z>center(rig).z)rig.rotation.y+=Math.PI
 rig.updateMatrixWorld(true)
 const mid=center(rig),span=extent(rig)
 const wheels:T.Object3D[][]=[[],[],[],[]]
 if(nodes.length){
  const xs=nodes.map(n=>center(n).x),zs=nodes.map(n=>center(n).z)
  const x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2
  for(const node of nodes){const p=center(node);wheels[(p.x>x?1:0)+(p.z>z?2:0)].push(node)}
 }
 const movable=wheels.every(row=>row.length)
 const axes=wheels.map(row=>row.reduce((b,n)=>b.union(bounds(n)),new T.Box3()))
 const positions=axes.map(b=>b.getCenter(new T.Vector3()))
 const vec=(i:number)=>axes[i].getSize(new T.Vector3())
 const axleCenter=(i:number)=>positions[i].clone().lerp(positions[i+1],.5)
 const nose=axleCenter(0),tail=axleCenter(2)
 const base=tail.z-nose.z,track=((positions[1].x-positions[0].x)+(positions[3].x-positions[2].x))*.5
 const split=s.mounts.length===4&&movable&&base>.16*span.z&&track>.23*span.x&&axes.every((_,i)=>vec(i).y>.02*span.y)
 const pivot=split?nose.clone().lerp(tail,.5):mid
 const k=split?s.base/base:(s.base+1.3)/span.z
 const scaleX=split?s.track/track:Math.min(k,(s.track+s.width[1])/span.x)
 const floor=split?Math.min(...axes.map(a=>a.min.y)):bounds(rig).min.y
 rig.scale.set(Math.abs(Math.cos(rig.rotation.y))>.5?scaleX:k,k,Math.abs(Math.cos(rig.rotation.y))>.5?k:scaleX)
 rig.position.set(-pivot.x*scaleX,-floor*k,-pivot.z*k)
 rig.updateMatrixWorld(true)
 rig.traverse(o=>{if(o instanceof T.Mesh){
  o.castShadow=o.receiveShadow=true
  for(const material of Array.isArray(o.material)?o.material:[o.material]){
   if(material instanceof T.MeshStandardMaterial&&/paint|bodycolou?r/i.test(material.name)){
    material.color=car.paint.color
   }
  }
 }})
 // Keep the original lighting, camera mounts and contact patches.
 for(const o of car.body.children)if(o!==car.extra&&o!==car.cabin.root&&!car.breakables.includes(o as T.Group)&&!car.damageParts.includes(o as T.Group)&&!(o instanceof T.Light||o instanceof T.Sprite||o instanceof T.Mesh&&o.material.depthWrite===false&&o.geometry.type==='PlaneGeometry'))o.visible=false
 for(const roll of car.rollers)for(const child of roll.children)child.visible=false
 if(split)wheels.forEach((row,i)=>{
  const wheel=new T.Group(),a=i>>1
  const box=row.reduce((b,n)=>b.union(bounds(n)),new T.Box3())
  wheel.position.copy(box.getCenter(new T.Vector3()))
  wheel.updateMatrixWorld()
  for(const n of row)wheel.attach(n)
  const dims=box.getSize(new T.Vector3())
  wheel.position.set(0,0,0)
  wheel.scale.set(s.width[a]/Math.max(.001,dims.x),2*s.r[a]/dims.y,2*s.r[a]/Math.max(.001,dims.z))
  car.rollers[i].add(wheel)
 })
 // Loader meshes may expose one rigid assembly for each hydraulic arm.
 if(car.id===3){
  for(const [name,host] of [[/^FrontLoader$/i,car.front],[/^RearBoom$/i,car.back]] as const){
   for(const part of parts(rig,name)){
    const joint=new T.Group()
    joint.position.copy(host.position);if(host===car.back)joint.position.add(car.pivot.position)
    joint.updateMatrixWorld(true);joint.attach(part);joint.position.set(0,0,0)
    for(const o of host.children)o.visible=false
    host.visible=true;car.pivot.visible=true;host.add(joint)
   }
  }
 }
 rig.traverse(node=>{
  const name=node.name.toLowerCase()
  if(/^(door_|hood$|trunk$|tailgate$|wiper_|steering_wheel$|speed_needle$|rpm_needle$|loader_boom$|loader_bucket$|backhoe_boom$|backhoe_arm$|backhoe_bucket$|dump_bed$|crane_boom$|radiator_fan$|driveshaft$|indicator_[lr]_|brakelight_|beacon_)/.test(name)){
   const mats=node instanceof T.Mesh?(Array.isArray(node.material)?node.material:[node.material]):[]
   car.importedBindings.push({node,name,base:node.rotation.clone(),mats:mats.filter((m):m is T.MeshStandardMaterial=>m instanceof T.MeshStandardMaterial)})
  }
 })
 car.body.add(rig)
 return true
}
