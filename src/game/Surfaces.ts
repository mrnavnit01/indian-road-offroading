import {mapId} from './Maps'
import * as T from 'three'
import {asset} from './Assets'
import {periodicNoise} from './Textures'
import {rng,clamp} from './types'
const tiles=['grass','mud','gravel','asphalt','rock']
const palettes=[[66,104,48],[96,61,39],[132,96,68],[46,48,50],[102,99,88]]
if(mapId===2){palettes[0]=[198,211,216];palettes[2]=[216,225,229];palettes[4]=[115,125,131]}
if(mapId===3){palettes[0]=[171,128,72];palettes[2]=[211,168,103];palettes[4]=[159,114,76]}
const N=512,area=N*N
function array(){
 const t=new T.DataArrayTexture(new Uint8Array(area*4*5),N,N,5)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
 t.anisotropy=2;t.needsUpdate=true
 return t
}
// Albedo and roughness share a sample. The second array stores tangent normals.
export function landscape(){
 const albedo=array(),normal=array()
 albedo.colorSpace=T.SRGBColorSpace
 const color=albedo.image.data as Uint8Array,nrm=normal.image.data as Uint8Array
 const wet={value:0},detail={value:55}
 const rand=rng(921)
 let dead=false
 const rockColor=new T.DataTexture(color.subarray(area*16),N,N)
 const rockNormal=new T.DataTexture(nrm.subarray(area*16),N,N)
 rockColor.colorSpace=T.SRGBColorSpace
 for(const t of [rockColor,rockNormal]){
  t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true
 }
 async function external(layer:number,channel:string){
  const url=['webp','png','jpg','jpeg'].map(ext=>asset('textures/'+tiles[layer]+'/'+channel+'.'+ext)||asset('textures/'+tiles[layer]+'_'+channel+'.'+ext)).find(Boolean)
  if(!url)return
  const img=new Image();img.src=url;await img.decode()
  if(dead||img.width>1024||img.height>1024)return
  const c=document.createElement('canvas');c.width=c.height=N
  const ctx=c.getContext('2d')!;ctx.drawImage(img,0,0,N,N)
  const pixels=ctx.getImageData(0,0,N,N).data
  const tex=channel==='normal'?normal:albedo,dst=tex.image.data as Uint8Array
  for(let j=0;j<area*4;j+=4){
   const k=layer*area*4+j
   if(channel==='roughness')dst[k+3]=pixels[j+1]
   else {dst[k]=pixels[j];dst[k+1]=pixels[j+1];dst[k+2]=pixels[j+2]}
  }
  tex.needsUpdate=true
  if(layer===4){rockColor.needsUpdate=true;rockNormal.needsUpdate=true}
 }
 for(let l=0;l<5;l++){
  const f=periodicNoise(6,rand),g=periodicNoise(32,rand),fine=periodicNoise(116,rand)
  const heights=new Float32Array(area),base=palettes[l]
  for(let j=0;j<area;j++){
   const u=(j%N)/N,v=Math.floor(j/N)/N
   const broad=f(u,v)-.5,pebble=g(u,v)-.5,d=fine(u,v)-.5,dust=rand()-.5
   const cut=l===3?Math.max(0,1-Math.abs(broad+pebble*.22+d*.063)*86):l===1?Math.sin(u*Math.PI*6)*.22:0
   const relief=l===0?pebble*.42+d*.45+dust*.5:l===1?broad*.8+pebble*.42+d*.22+cut:
    l===2?pebble*.56+d*.72+dust*.44:l===3?dust*.22-cut*.69+d*.14:Math.abs(broad)*1.4+pebble*.66+d*.28
   heights[j]=relief
   const k=(l*area+j)*4
   for(let a=0;a<3;a++)color[k+a]=clamp(base[a]*(1+relief*.78+broad*.34+dust*.16+(l===3?(broad>.16?-.19:broad<-.19?.12:0):0)+(l===4&&a===1&&pebble>.13?.11:0)),3,248)
   // Mud: matte dry soil (high roughness) with glossy wet puddles only in low depressions
   color[k+3]=l===1?clamp(broad<-.12?72:232+relief*22,60,252):clamp([217,210,210,184,198][l]+relief*58,52,252)
  }
  for(let j=0;j<area;j++){
   const i=(l*area+j)*4,x=j%N
   const dx=heights[j+(x===0?N-1:-1)]-heights[j+(x===N-1?1:1-N)]
   const dz=heights[(j+area-N)%area]-heights[(j+N)%area]
   const a=127/Math.sqrt(1+dx*dx+dz*dz)
   nrm[i]=128+dx*a;nrm[i+1]=128+dz*a;nrm[i+2]=128+a;nrm[i+3]=255
  }
  for(const ch of ['albedo','normal','roughness'])void external(l,ch).catch(()=>console.warn('Keeping procedural',tiles[l],ch))
 }
 const mat=new T.MeshStandardMaterial({roughness:1,vertexColors:true})
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{layers:{value:albedo},bumps:{value:normal},damp:wet,detailEnd:detail})
  shader.vertexShader='attribute vec4 splat; varying vec4 weights; varying vec2 coords;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n weights=splat; coords=position.xz;')
  shader.fragmentShader=`
   uniform highp sampler2DArray layers,bumps;
   uniform float damp,detailEnd;
   varying vec4 weights;
   varying vec2 coords;
   void coat(float weight,float id,float freq,vec2 dx,vec2 dy,float fade,inout vec4 surface,inout vec2 slope){
    if(weight<.001)return;
    vec3 uvw=vec3(coords*freq,id);
    surface+=textureGrad(layers,uvw,dx*freq,dy*freq)*weight;
    if(fade>.01)slope+=(textureGrad(bumps,uvw,dx*freq,dy*freq).rg*2.-1.)*weight*fade;
   }
  `+shader.fragmentShader.replace('#include <map_fragment>',`
    vec4 surf=vec4(0.);vec2 gradient=vec2(0.);
    vec2 dx=dFdx(coords),dy=dFdy(coords);
    float fade=1.-smoothstep(detailEnd*.57,detailEnd,vViewPosition.z);
    coat(weights.x,0.,.25,dx,dy,fade,surf,gradient);
    coat(weights.y,1.,.21,dx,dy,fade,surf,gradient);
    coat(weights.z,2.,.36,dx,dy,fade,surf,gradient);
    coat(weights.w,3.,.18,dx,dy,fade,surf,gradient);
    coat(max(0.,1.-dot(weights,vec4(1.))),4.,.19,dx,dy,fade,surf,gradient);
    diffuseColor.rgb*=surf.rgb*(1.-.27*damp-.19*weights.y);
  `).replace('#include <roughnessmap_fragment>',`
    float roughnessFactor=clamp(surf.a*(1.-.30*damp)-weights.y*.15-weights.w*damp*.24,.18,1.);
  `).replace('#include <normal_fragment_maps>',`
    vec3 delta=mat3(viewMatrix)*vec3(gradient.x,0.,gradient.y);
    normal=normalize(normal+.77*(delta-normal*dot(normal,delta)));
  `)
 }
 mat.addEventListener('dispose',()=>{dead=true;albedo.dispose();normal.dispose()})
 return {mat,wet,detail,rock:new T.MeshStandardMaterial({map:rockColor,normalMap:rockNormal,roughness:.87})}
}
