import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export const paint=(color:number,metalness=.06,roughness=.64)=>new T.MeshStandardMaterial({color,metalness,roughness})
export const plain=(color:number)=>new T.MeshBasicMaterial({color})
export const group=(parent:T.Object3D,x=0,y=0,z=0)=>{
 const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
}
export const mesh=(p:T.Object3D,geo:T.BufferGeometry,m:T.Material,x:number,y:number,z:number)=>{
 const a=new T.Mesh(geo,m);a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;p.add(a);return a
}
export const box=(p:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,r=0)=>
 mesh(p,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z)
export const cyl=(p:T.Object3D,m:T.Material,x:number,y:number,z:number,r:number,h:number,n=16,r2=r)=>
 mesh(p,new T.CylinderGeometry(r,r2,h,n),m,x,y,z)
export const ring=(p:T.Object3D,m:T.Material,x:number,y:number,z:number,r:number,thick:number)=>
 mesh(p,new T.TorusGeometry(r,thick,6,28),m,x,y,z)
export function rod(p:T.Object3D,m:T.Material,a:number[],b:number[],r:number,n=8){
 const start=new T.Vector3(...a),end=new T.Vector3(...b),d=end.clone().sub(start)
 const bar=cyl(p,m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,d.length(),n)
 bar.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return bar
}
// Bake rigid details by material. Articulated child groups keep their pivots.
export function bake(p:T.Object3D){
 const batches=new Map<T.Material,T.BufferGeometry[]>()
 for(const a of [...p.children]){
  if(!(a instanceof T.Mesh)||a instanceof T.InstancedMesh||a.material.transparent)continue
  a.updateMatrix()
  const geo=a.geometry.clone()
  if(!geo.index){const n=geo.attributes.position.count,ids=n>65535?new Uint32Array(n):new Uint16Array(n);for(let i=0;i<n;i++)ids[i]=i;geo.setIndex(new T.BufferAttribute(ids,1))}
  geo.applyMatrix4(a.matrix)
  if(!batches.has(a.material))batches.set(a.material,[])
  batches.get(a.material)!.push(geo)
  p.remove(a);a.geometry.dispose()
 }
 for(const [mat,batch] of batches){
  const geo=mergeGeometries(batch)
  mesh(p,geo,mat,0,0,0)
  for(const a of batch)a.dispose()
 }
}
export function dispose(root:T.Object3D,keepShared=false){
 const resources=new Set<{dispose:()=>void}>()
 root.traverse(o=>{
  if(o instanceof T.InstancedMesh||o instanceof T.Light)resources.add(o)
  if(o instanceof T.Mesh||o instanceof T.Points||o instanceof T.Line||o instanceof T.Sprite){
   if(o.geometry)resources.add(o.geometry)
   for(const mat of Array.isArray(o.material)?o.material:[o.material]){
    resources.add(mat)
    for(const val of Object.values(mat))if(val instanceof T.Texture&&!(keepShared&&val.userData.shared))resources.add(val)
    if(mat instanceof T.ShaderMaterial)for(const u of Object.values(mat.uniforms))if(u.value instanceof T.Texture)resources.add(u.value)
   }
  }
 })
 for(const r of resources)r.dispose()
}
