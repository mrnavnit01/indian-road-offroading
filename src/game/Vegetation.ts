import * as T from 'three'
import {canvas} from './Textures'
import {rng} from './types'
// Branches and leaf clusters are cut out by alpha testing, with no transparency sort.
export function canopy(){
 const r=rng(361)
 const map=canvas(512,512,c=>{
  c.lineCap='round'
  for(let i=0;i<52;i++){
   const a=r()*Math.PI*2,d=Math.sqrt(r())*182,x=256+Math.cos(a)*d,y=245+Math.sin(a)*d
   c.strokeStyle='#604b2d';c.lineWidth=3
   c.beginPath();c.moveTo(256,339);c.quadraticCurveTo(x,305,x,y);c.stroke()
   for(let k=0;k<88;k++){
    const t=r()*Math.PI*2,f=Math.sqrt(r())*64
    const px=x+Math.cos(t)*f,py=y+Math.sin(t)*f
    const value=Math.floor(24+r()*31-py*.036)
    c.fillStyle='hsl('+(77+r()*32)+', '+(23+r()*27)+'%, '+value+'%)'
    c.beginPath();c.ellipse(px,py,3+r()*5,6+r()*8,t+.7,0,Math.PI*2);c.fill()
   }
  }
 })
 const geo=new T.PlaneGeometry(2.76,2.68)
 const material=new T.MeshLambertMaterial({map,alphaTest:.48,side:T.DoubleSide})
 return {geo,material}
}
export function crag(){
 const geo=new T.IcosahedronGeometry(1,1)
 const p=geo.getAttribute('position')
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const n=.93+.079*Math.sin(11*x+5*z-y)+.064*Math.cos(10*y-12*z)
  const band=Math.sin(15*(y+.18*x-.11*z))*.055
  p.setXYZ(i,x*(n+band)+.13*y,Math.min(.83,y*n+.11*x),z*(n+band))
 }
 geo.computeVertexNormals()
 return geo
}
