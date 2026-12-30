import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {dispose} from './Parts'
export class AssetManager<TValue>{
 private cache=new Map<number,TValue>()
 constructor(private capacity:number,private release:(value:TValue)=>void){}
 touch(id:number,value:TValue){this.cache.delete(id);this.cache.set(id,value)}
 trim(active:number){for(const [id,value] of this.cache){if(this.cache.size<=this.capacity)break;if(id!==active){this.cache.delete(id);this.release(value)}}}
}
let queue:Promise<unknown>=Promise.resolve()
export function loadGLTF(url:string,dead:()=>boolean,limit=50000){
 const job=queue.then(async()=>{
  if(dead())return
  const decoder=new DRACOLoader().setDecoderPath(new URL('./decoders/draco/',document.baseURI).href).setWorkerLimit(1)
  const loader=new GLTFLoader().setDRACOLoader(decoder).setMeshoptDecoder(MeshoptDecoder)
  try{
   const response=await fetch(url);if(!response.ok)throw new Error('Asset unavailable')
   if(Number(response.headers.get('content-length'))>20*1024*1024)return
   const data=await response.arrayBuffer();if(dead()||data.byteLength>20*1024*1024)return
   const gltf=await loader.parseAsync(data,new URL('.',url).href)
   let triangles=0,pixels=0;const textures=new Set<T.Texture>()
   gltf.scene.traverse(o=>{if(o instanceof T.Mesh){triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o instanceof T.InstancedMesh?o.count:1);for(const m of Array.isArray(o.material)?o.material:[o.material])for(const v of Object.values(m))if(v instanceof T.Texture)textures.add(v)}})
   for(const t of textures){const img=t.image as {width?:number,height?:number}|undefined,w=img?.width??0,h=img?.height??0;pixels+=w*h;if(w>1024||h>1024)pixels=Infinity}
   if(dead()||triangles>limit||pixels>8*1024*1024){dispose(gltf.scene);return}
   return gltf
  }finally{decoder.dispose()}
 })
 queue=job.catch(()=>{});return job
}
