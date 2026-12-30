import type {Point} from './types'
// Reuse the same speed and clearance policy for exiting the original fleet and entering traffic.
export function walkRate(sprint:boolean){return sprint?6.6:3.3}
export function exitPoint(x:number,z:number,yaw:number,index:number,radius:number,out:Point):Point{
 const a=yaw+Math.PI*(index%2)+Math.floor(index/2)*.316
 out[0]=x+Math.cos(a)*radius;out[1]=z-Math.sin(a)*radius
 return out
}
