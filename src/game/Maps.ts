export const maps=[
 {name:'Purvanchal City & Bypass',desc:'Chowks, apartments, traffic signals and urban deliveries',weather:2},
 {name:'Rampur Ghat & Village',desc:'Original village, river, quarry and mountain roads',weather:0},
 {name:'Himalayan Snow & Cliff Pass',desc:'Snow-covered hills, icy roads and pine forests',weather:2},
 {name:'Rajasthan Thar Desert',desc:'Dunes, sandstone settlements and desert highway',weather:0},
 {name:'Monsoon Coastal Highway',desc:'Palm-lined coast, wet roads and water crossings',weather:1}
] as const
let selected=1
try{const n=sessionStorage.getItem('indian.map');if(n!==null&&Number.isInteger(+n)&&+n>=0&&+n<maps.length)selected=+n}catch{}
export const mapId=selected
export const isRampur=mapId===1
export function saveMap(id:number){sessionStorage.setItem('indian.map',String(id))}
export const cityGrid=80
export const cityRoadDistance=(x:number,z:number)=>Math.min(Math.abs(x-Math.round(x/cityGrid)*cityGrid),Math.abs(z-Math.round(z/cityGrid)*cityGrid))
export function mapRoad(z:number){return mapId===0?0:mapId===2?32*Math.sin(z*.017)+14*Math.sin(z*.039):mapId===3?16*Math.sin(z*.009):30*Math.sin(z*.012)}
export function alternateGround(x:number,z:number,d:number){
 const noise=Math.sin(x*.19+z*.13)*Math.cos(z*.16)*.09
 const flatten=Math.max(0,Math.min(1,(d-4)/18))
 if(mapId===0)return 3.78+noise*.09+flatten*Math.max(0,(Math.max(Math.abs(x),Math.abs(z))-430)/120)*Math.sin(x*.035)*Math.cos(z*.025)*3
 if(mapId===2)return 5+Math.max(0,160-z)*.11+5*Math.sin(z*.015)+flatten*(9*Math.sin(x*.026)*Math.cos(z*.014)+4*Math.cos(x*.057))+noise
 if(mapId===3)return 4+2*Math.sin(z*.018)+flatten*(6+5*Math.sin(x*.027+z*.02)*Math.cos(z*.025)+2*Math.sin(x*.063))+noise
 const shore=Math.max(0,Math.min(1,(x-65)/48))
 return (3.5+flatten*(1.1*Math.sin(x*.031)*Math.cos(z*.021))+noise)*(1-shore)+(.15+.25*Math.sin(z*.06))*shore
}
