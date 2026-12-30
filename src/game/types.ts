import {mapId} from './Maps'
import {isMobileTouch} from './Platform'
export const clamp=(x:number,low:number,high:number)=>Number.isFinite(x)?Math.max(low,Math.min(x,high)):low
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t
export const smooth=(a:number,b:number,x:number)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
export function rng(seed=341714){return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296}
export type Surface='asphalt'|'gravel'|'mud'|'swamp'|'water'|'rock'|'wood'|'snow'|'sand'
export type Point=[number,number]
export const spawn:Point=[2.1,145]
export const parkingBays:Point[]=[[9,134],[9,141],[9,146],[-4.5,155],[-4.6,132], [17,130],[17,138],[17,146],[17,154],[17,162],[25,130],[25,140],[25,150],[25,164],[25,176]]
for(let i=15;i<36;i++)parkingBays.push([34+Math.floor((i-15)/7)*9,120+(i-15)%7*10])
export function spawnClear(x:number,z:number,r=0){
 if(Math.hypot(x-spawn[0],z-spawn[1])<6+r)return false
 for(const bay of parkingBays)if(Math.hypot(x-bay[0],z-bay[1])<5+r)return false
 return true
}
import {vehicles,vehicleIds,vehicleCategory,diesel} from './VehicleRegistry'
export {vehicles,vehicleIds,vehicleCategory,diesel}
export const weather=['Golden Hour','Monsoon Rain','Bright Noon','Night','Dawn']
export const quality=isMobileTouch?['Auto (Smart)','Mobile Smooth','Balanced','High']:['Laptop Smooth','Balanced','High','Ultra Realistic']
export const cameras=['Dynamic chase','Far cinematic','Bonnet','Cockpit','Free orbit','Low bumper']
export const routes:{name:string,points:Point[]}[]=[
 {name:'Free Roam',points:[]},
 {name:'Dhaba to Village',points:[[1,119],[25,104],[53,88],[74,60],[74,35]]},
 {name:'Nala Crossing',points:[[1,119],[25,104],[53,88],[74,60],[74,35],[56,9],[43,-9],[32,-34]]},
 {name:'Tractor Field Climb',points:[[0,110],[-10,82],[-43,68],[-78,57],[-114,38],[-136,12],[-121,-21]]},
 {name:'Rampur Ghat Summit',points:[[0,108],[-10,80],[-15,53],[-7,17],[1,-6],[0,-46],[32,-61],[67,-73],[79,-85],[70,-97],[33,-110],[-15,-123],[-58,-137],[-77,-150],[-64,-164],[-15,-181],[39,-197],[65,-212],[70,-226]]},
 {name:'Raj Bazaar Cruise',points:[[1,176],[0,198],[-22,198],[-49,198],[-49,225],[-21,225],[0,225]]},
 {name:'Monsoon Bog Trial',points:[[0,118],[53,88],[74,60],[135,77],[200,95],[245,105],[300,149],[250,260],[135,292],[0,325]]},
 {name:'Quarry Cargo Route',points:[[0,118],[74,60],[56,9],[32,-34],[135,-50],[220,-100],[320,-158],[410,-190]]},
 {name:'Mustard Country',points:[[0,176],[0,325],[-90,300],[-200,248],[-335,190],[-460,140],[-540,55]]},
 {name:'Grand Circuit',points:[[18,116],[65,100],[95,66],[101,21],[106,-18],[77,-61],[28,-61],[0,-46],[-63,-42],[-118,-31],[-136,12],[-114,38],[-78,57],[-43,68],[-10,82],[1,119],spawn]}
]
export const keys={
 'Driving':[['W / S','Gas / brake, hold to reverse'],['A / D','Steer · arrows also work'],['Space','Handbrake / drift'],['Shift','Toggle LO range'],['N','Dhaba service / wash'],['E','On-foot / exit / carjack'],['B','Auto / manual'],['Q / X','Downshift / upshift'],['F / L','4WD / diff lock'],['H','Off / low / high / roof lights'],['G','Horn / Accept Rival Race'],['Y','Wipers (manual)'],['[ / ] / \\','Left / right / hazards'],['C','Camera · drag & scroll in orbit'],['1–4','Quick vehicle change'],['R','Recover / restart']],
 'On foot':[['WASD / arrows','Move'],['Shift','Sprint'],['Space','Jump'],['Drag','Look around'],['E','Enter / carjack nearby vehicle'],['F','Accept Raj Bazaar delivery']],
 'Off-road & loader':[['V / Z','Winch on or off / hold to reel'],['T','Hitch trolley (tractors) / doors & hood'],['I','Police Siren / Hydraulics raise'],['K / U / J','Lower / Boom up / down'],['O / ;','Swing left / right']],
 'Switchers & tools':[['F3','Vehicle Switcher (36 vehicles)'],['F2','Map Switcher (City, Ghat, Snow, Desert, Coastal)'],['F1','Controls overlay'],['M','Desi Radio · speaker mutes all'],['P','Photo mode on / off'],['Esc / Tab','Garage / back'],['Enter','Drive / resume / save PNG'],['Alt / Backspace','Look back'],['5–9','Quick chat · number row']]
}
export type Mode='menu'|'drive'|'pause'
export type Obstacle={x:number,z:number,r:number,anchor?:boolean}
export const initial={
 targetX:8.8,targetZ:151,delivery:false,foot:false,photo:false,near:'',cash:0,room:'',network:'Offline',job:'',cable:false,warning:'',radio:false,
 map:mapId,selector:'',stars:0,district:'Dhaba Road',cityReady:false,cityTask:'',cityTargetX:-22,cityTargetZ:202.8,
 raceState:'',raceName:'',raceDist:0,raceRival:'',raceTime:0,raceTargetX:0,raceTargetZ:0,
 rivals:[] as {x:number,z:number,name:string}[],
 roadblocks:[] as {x:number,z:number}[],
 cinemaTimer:0,cinemaReason:'',mudSplatter:0,rainScreen:0,speedFx:0,baaratActive:false,
 mode:'menu' as Mode,car:0,weather:0,quality:0,route:0,cam:0,muted:false,help:false,
 speed:0,rpm:850,gear:'N',manual:false,awd:true,lock:false,lowRange:false,lights:true,lightMode:1,indicator:0,wipers:false,pitch:0,roll:0,
 fuel:100,hull:100,fps:0,x:spawn[0],z:spawn[1],yaw:0,surface:'gravel' as Surface,
 next:0,elapsed:0,distance:0,done:false,toast:'',ready:false,thumbnails:[] as string[],
}
export type Snapshot=typeof initial
export function clock(t:number){return String(Math.floor(t/60)).padStart(2,'0')+':'+(t%60).toFixed(1).padStart(4,'0')}
