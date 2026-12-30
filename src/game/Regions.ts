// Coordinate registry shared by terrain, missions, map and scenery.
import {isRampur} from './Maps'
import type {Point} from './types'
export const WORLD_HALF=isRampur?800:704
export const DRIVE_LIMIT=WORLD_HALF-18
export const bog:Point=[245,105]
export const quarry:Point=[410,-190]
export const farm:Point=[-335,190]
export const expandedTracks:Point[][]=[
 [[0,325],[-90,300],[-200,248],[-335,190],[-460,140],[-540,55],[-510,-42],[-340,-80],[-150,-60],[-15,-46]],
 [[74,60],[135,77],[200,95],[245,105],[300,149],[250,260],[135,292],[0,325]],
 [[32,-34],[135,-50],[220,-100],[320,-158],[410,-190],[475,-240],[390,-330],[190,-370],[0,-385]]
]
export function regionName(x:number,z:number){
 if(Math.hypot(x-245,z-105)<67)return 'Monsoon Mud Bog'
 if(Math.hypot(x-410,z+190)<100)return 'Brick Bhatta & Quarry'
 if(x<-175&&z>5)return 'Mustard & Wheat Fields'
 if(z<-240)return 'Rampur Upper Ghat'
 if(z>260)return 'NH-44 Highway'
 return ''
}
