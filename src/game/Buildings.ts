import * as T from 'three'
import {box,cyl,paint} from './Parts'
// Shared palette; facade details merge into existing scenery sector batches.
export class Buildings{
 shutter=paint(0x646963,.45,.68);shade=paint(0xa6a298);recess=paint(0x272b2b);window=paint(0x4b666a,.24,.32);rail=paint(0x353837,.42);tank=paint(0x333638);damp=paint(0x74745d);sign=paint(0x9c6741)
 facade(g:T.Group,x:number,y:number,z:number,w:number,d:number,h:number){
  const front=z+d*.5
  box(g,this.damp,x,y+.18,front+.025,w,.36,.06)
  const n=Math.min(4,Math.max(1,Math.floor(w/3)))
  for(let k=0;k<n;k++){const xx=x-w*.5+(k+.5)*w/n,sw=w/n*.76
   box(g,this.recess,xx,y+1.28,front+.04,sw+.18,2.38,.08)
   box(g,this.shutter,xx,y+1.25,front+.10,sw,2.18,.09)
   for(let j=0;j<9;j++)box(g,this.rail,xx,y+.26+j*.23,front+.16,sw,.026,.035)
   box(g,this.sign,xx,y+2.69,front+.11,sw,.29,.09)
  }
  box(g,this.shade,x,y+2.95,front+.42,w+.16,.16,.94)
  if(h>5){
   box(g,this.shade,x,y+3.08,front+.49,w*.88,.17,.92)
   for(let k=0;k<Math.min(10,Math.floor(w));k++)box(g,this.rail,x-w*.43+k*w*.086,y+3.53,front+.91,.045,.74,.045)
   box(g,this.rail,x,y+3.92,front+.91,w*.86,.06,.06)
   box(g,this.shutter,x+w*.27,y+4.0,front+.20,.66,.45,.35)
  }
  cyl(g,this.tank,x+w*.28,y+h+.64,z+d*.25,.48,.94,12)
  for(let k=0;k<3;k++)cyl(g,this.rail,x+w*.28,y+h+.31+k*.28,z+d*.25,.49,.055,12)
 }
}
