import * as T from 'three'
import {rng,clamp,mix} from './types'
export function canvas(w:number,h:number,paint:(c:CanvasRenderingContext2D,w:number,h:number)=>void,srgb=true){
 const el=document.createElement('canvas');el.width=w;el.height=h
 paint(el.getContext('2d')!,w,h)
 const tex=new T.CanvasTexture(el)
 if(srgb)tex.colorSpace=T.SRGBColorSpace
 tex.anisotropy=2
 return tex
}
export function periodicNoise(n:number,random:()=>number){
 const data=Float32Array.from({length:n*n},random)
 return (u:number,v:number)=>{
  let x=u*n,y=v*n;const i=Math.floor(x),j=Math.floor(y)
  x-=i;y-=j;x=x*x*(3-2*x);y=y*y*(3-2*y)
  const a=(i+n)%n,b=(i+1+n)%n,c=((j+n)%n)*n,d=((j+1+n)%n)*n
  return mix(mix(data[a+c],data[b+c],x),mix(data[a+d],data[b+d],x),y)
 }
}
export function grain(size=1024){
 const rand=rng(473)
 const oct=[4,10,32,96,246].map(n=>periodicNoise(n,rand))
 const tile=canvas(size,size,(ctx,w,h)=>{
  const img=ctx.createImageData(w,h),a=img.data
  for(let i=0;i<w*h;i++){
   const u=(i%w)/w,v=Math.floor(i/w)/h
   const p=oct[0](u,v)*34+oct[1](u,v)*24+oct[2](u,v)*37+oct[3](u,v)*35+oct[4](u,v)*47+rand()*65
   const k=clamp(91+p,0,255)
   a[i*4]=a[i*4+1]=a[i*4+2]=k;a[i*4+3]=255
  }
  ctx.putImageData(img,0,0)
  for(let i=0;i<15500;i++){
   const x=rand()*w,y=rand()*h,r=(.35+rand()**4*2.9)*w/1024
   ctx.fillStyle='rgba(45,32,24,.31)';ctx.beginPath();ctx.ellipse(x,y+r*.3,r*1.2,r,rand(),0,7);ctx.fill()
   ctx.fillStyle=rand()<.5?'#fffbebb0':'#90867c91';ctx.beginPath();ctx.ellipse(x,y-r*.31,r,r*.67,rand(),0,7);ctx.fill()
  }
 })
 tile.wrapS=tile.wrapT=T.RepeatWrapping
 const bump=tile.clone();bump.colorSpace=T.NoColorSpace
 const rough=bump.clone()
 return {map:tile,bumpMap:bump,roughnessMap:rough}
}
let sharedCloud:T.CanvasTexture|undefined,sharedGlow:T.CanvasTexture|undefined
export function cloudNoise(){
 if(sharedCloud)return sharedCloud
 const rand=rng(987),layers=[5,10,20,40,80,160,320].map(n=>periodicNoise(n,rand))
 const noise=canvas(512,512,(c,w,h)=>{
  const img=c.createImageData(w,h)
  for(let i=0;i<w*h;i++){
   let f=0
   for(let k=0;k<layers.length;k++)f+=layers[k](i%w/w,Math.floor(i/w)/h)*.57**k
   const j=i*4;img.data[j]=img.data[j+1]=img.data[j+2]=f*113;img.data[j+3]=255
  }c.putImageData(img,0,0)
 },false)
 noise.wrapS=noise.wrapT=T.RepeatWrapping;sharedCloud=noise;return noise
}
export function glow(){
 if(sharedGlow)return sharedGlow
 sharedGlow=canvas(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'#fff');g.addColorStop(.22,'#ffffff88');g.addColorStop(.6,'#ffffff32');g.addColorStop(1,'#ffffff00')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 });sharedGlow.userData.shared=true;return sharedGlow
}

export function clearTextureCache(){sharedCloud=undefined;sharedGlow=undefined}
