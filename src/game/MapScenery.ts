import {Buildings} from './Buildings'
import * as T from 'three'
import {box,cyl,paint,bake,group,mesh,plain} from './Parts'
import {heightAt,road} from './Terrain'
import {mapId,cityGrid} from './Maps'
import {rng,spawnClear,type Obstacle} from './types'
export const signalPhase=(time:number)=>Math.floor(time/12)%2
export class MapScenery{
 signals:{red:T.Mesh,amber:T.Mesh,green:T.Mesh,axis:number}[]=[]
 root=new T.Group()
 constructor(parent:T.Object3D,obstacles:Obstacle[]){
  parent.add(this.root)
  const r=rng(3189),palette=[0xd8c3a5,0xc4a482,0x8ea8a4,0xd4a99a,0xb8b2a6,0x99a6b5,0xd1b87c,0xb39784]
  const wallMats=palette.map(c=>paint(mapId===3?0xc89a66:c))
  const trim=paint(0x3a4145),glass=paint(0x284759,.35,.18),warm=plain(0xffe0b2),roof=paint(0x6e5c4e),walk=paint(0x9b9990),white=plain(0xddd9c6),bark=paint(0x5d442b),foliage=paint(0x3f6e33),lampGlow=plain(0xffdfa0)
  const facades=new Buildings()
  const cells=new Map<string,T.Group>()
  const sector=(x:number,z:number)=>{const key=Math.floor(x/80)+':'+Math.floor(z/80);let g=cells.get(key);if(!g){g=group(this.root);g.userData={x,z};cells.set(key,g)}return g}
  const building=(x:number,z:number,w:number,d:number,h:number)=>{
   if(!spawnClear(x,z,Math.max(w,d)*.5))return
   const g=sector(x,z),y=heightAt(x,z),wall=wallMats[Math.floor(r()*wallMats.length)]
   box(g,wall,x,y+h*.5,z,w,h,d,.04);box(g,roof,x,y+h+.18,z,w+.28,.36,d+.28);box(g,trim,x,y+h+.58,z,w+.12,.52,d+.12)
   facades.facade(g,x,y,z,w,d,h)
   const floors=Math.min(7,Math.floor(h/2.8)),cols=Math.min(6,Math.floor(w/2.4)),sCols=Math.min(6,Math.floor(d/2.4))
   for(let f=1;f<floors;f++){
    const wy=y+1.5+f*2.7
    for(let n=0;n<cols;n++){
     const wx=x-w*.5+1.2+n*2.3,m=(f+n)%4===0?warm:glass
     box(g,m,wx,wy,z+d*.5+.04,1.15,1.25,.06)
     box(g,m,wx,wy,z-d*.5-.04,1.15,1.25,.06)
    }
    for(let n=0;n<sCols;n++){
     const wz=z-d*.5+1.2+n*2.3,m=(f+n+1)%5===0?warm:glass
     box(g,m,x+w*.5+.04,wy,wz,.06,1.25,1.15)
     box(g,m,x-w*.5-.04,wy,wz,.06,1.25,1.15)
    }
   }
   for(let dx=-w/2+2;dx<w/2;dx+=4)for(let dz=-d/2+2;dz<d/2;dz+=4)obstacles.push({x:x+dx,z:z+dz,r:2.4})
  }
  if(mapId===0){
   for(let x=-320;x<400;x+=cityGrid)for(let z=-320;z<400;z+=cityGrid){
    const g=sector(x,z)
    for(const side of [-1,1]){
     for(let k=6;k<cityGrid-6;k+=10){
      const len=Math.min(10.05,cityGrid-6-k+.05)
      box(g,walk,x+side*5.6,heightAt(x+side*5.6,z+k+len*.5)+.09,z+k+len*.5,1.5,.18,len)
      box(g,walk,x+k+len*.5,heightAt(x+k+len*.5,z+side*5.6)+.09,z+side*5.6,len,.18,1.5)
     }
     for(let k=-3;k<=3;k++)box(g,white,x+k*.9,heightAt(x,z+side*6)+.03,z+side*6,.52,.018,2.6)
     // Roadside neem trees and warm street lamps
     for(const pos of [22,58]){
      const tx=x+side*7.8,tz=z+pos,ty=heightAt(tx,tz)
      cyl(g,bark,tx,ty+1.8,tz,.14,3.6,6,.22)
      mesh(g,new T.DodecahedronGeometry(1.75,0),foliage,tx,ty+4.2,tz)
      obstacles.push({x:tx,z:tz,r:.25})
     }
     const lx=x+side*6.8,lz=z+40,ly=heightAt(lx,lz)
     cyl(g,trim,lx,ly+2.8,lz,.08,5.6,6)
     box(g,trim,lx-side*.55,ly+5.55,lz,1.1,.12,.12)
     box(g,lampGlow,lx-side*1.05,ly+5.48,lz,.42,.12,.22)
    }
    for(const a of [-1,1])for(const b of [-1,1]){
     const xx=x+18*a,zz=z+18*b;building(xx,zz,15,15,6+r()*20)
    }
    if(Math.abs(x)<240&&Math.abs(z)<240){
     for(const axis of [0,1]){
      const xx=x+(axis?6:-6),zz=z+(axis?-6:6),y=heightAt(xx,zz)
      cyl(g,trim,xx,y+2,zz,.09,4,8);box(g,trim,xx,y+3.7,zz,.38,.91,.25)
      const red=mesh(this.root,new T.SphereGeometry(.12,8,6),plain(0xff1414),xx,y+4,zz+.14)
      const amber=mesh(this.root,new T.SphereGeometry(.12,8,6),plain(0xffbe27),xx,y+3.7,zz+.14)
      const green=mesh(this.root,new T.SphereGeometry(.12,8,6),plain(0x30f27a),xx,y+3.4,zz+.14)
      this.signals.push({red,amber,green,axis})
     }
    }
   }
  }else{
   const bark=paint(0x5d4832),leaves=paint(mapId===2?0x384c42:mapId===3?0x827345:0x456a38)
   for(let k=0;k<420;k++){
    const z=r()*1400-700,x=road(z)+(r()<.5?-1:1)*(9+r()*100)
    if(!spawnClear(x,z,2)||mapId===4&&x>61)continue
    const g=sector(x,z),y=heightAt(x,z),h=mapId===2?5+r()*6:mapId===4?5+r()*5:2+r()*3
    cyl(g,bark,x,y+h*.45,z,.12,h*.9,6,.22)
    if(mapId===2)for(let i=0;i<3;i++)mesh(g,new T.ConeGeometry(2.0-i*.45,h*.52,7),leaves,x,y+h*(.5+i*.2),z)
    else for(let i=0;i<6;i++){const a=i*Math.PI/3;box(g,leaves,x+Math.sin(a)*.85,y+h,z+Math.cos(a)*.85,.31,.11,2.3).rotation.set(.25, a,0)}
    obstacles.push({x,z,r:.38,anchor:true})
   }
   for(let i=0;i<18;i++){const z=-540+i*65,x=road(z)-16-r()*9;building(x,z,7,6,3+r()*4)}
  }
  for(const g of cells.values())bake(g)
 }
 update(x:number,z:number,time:number,q:number){
  const distance=[145,205,280,380][q]
  for(const a of this.root.children)if(a.userData.x!==undefined)a.visible=(a.userData.x-x)**2+(a.userData.z-z)**2<distance**2
  const phase=signalPhase(time),amber=time%12>10.5
  for(const a of this.signals){const close=a.red.position.distanceToSquared({x,y:a.red.position.y,z} as T.Vector3)<distance*distance; a.red.visible=close&&a.axis!==phase;a.amber.visible=close&&a.axis===phase&&amber;a.green.visible=close&&a.axis===phase&&!amber}
 }
}
