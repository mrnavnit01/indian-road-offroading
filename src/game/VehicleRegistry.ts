const baseVehicles=[
 {name:'Desi 4×4',type:'Jeep',color:0x92503a,power:147,torque:340,mass:1690,grip:1.07,clear:.32,base:2.42,track:1.73,r:[.463,.463],width:[.345,.345],travel:.31,max:36,red:6000},
 {name:'Indian SUV',type:'SUV',color:0xc1bfb0,power:208,torque:450,mass:2290,grip:.99,clear:.22,base:2.91,track:1.76,r:[.415,.415],width:[.314,.314],travel:.23,max:47,red:6500},
 {name:'Farm Tractor',type:'Tractor',color:0x315e77,power:68,torque:390,mass:2740,grip:1.22,clear:.49,base:2.32,track:1.72,r:[.45,.79],width:[.255,.52],travel:.22,max:11,red:2700},
 {name:'Backhoe',type:'Loader',color:0xc49a39,power:99,torque:510,mass:7130,grip:1.15,clear:.39,base:2.52,track:1.89,r:[.565,.714],width:[.405,.49],travel:.24,max:13,red:3000},
 {name:'Utility Pickup',type:'Pickup',color:0x495a43,power:153,torque:390,mass:2040,grip:1.04,clear:.29,base:2.92,track:1.78,r:[.43,.43],width:[.34,.34],travel:.28,max:33,red:5300},
 {name:'Compact Urban SUV',type:'Crossover',color:0x476c77,power:118,torque:200,mass:1280,grip:1.0,clear:0.21,base:2.5,track:1.61,r:[0.35,0.35],width:[0.25,0.25],travel:0.2,max:43,red:6500},
 {name:'City Hatchback',type:'Hatchback',color:0xa52f35,power:90,torque:140,mass:970,grip:1.03,clear:0.16,base:2.42,track:1.46,r:[0.31,0.31],width:[0.22,0.22],travel:0.17,max:43,red:6800},
 {name:'Highway Sedan',type:'Sedan',color:0x758a94,power:135,torque:190,mass:1320,grip:1.04,clear:0.14,base:2.7,track:1.54,r:[0.32,0.32],width:[0.23,0.23],travel:0.18,max:54,red:6800},
 {name:'Indian City Taxi',type:'Taxi',color:0xf7bc35,power:86,torque:150,mass:1230,grip:0.99,clear:0.16,base:2.65,track:1.55,r:[0.31,0.31],width:[0.22,0.22],travel:0.19,max:42,red:6200},
 {name:'Auto-Rickshaw',type:'Auto',color:0x348453,power:12,torque:24,mass:430,grip:0.79,clear:0.19,base:1.97,track:1.18,r:[0.245,0.245],width:[0.15,0.16],travel:0.15,max:18,red:5300},
 {name:'Classic Desi Motorcycle',type:'Motorcycle',color:0x942a29,power:25,torque:32,mass:185,grip:1.02,clear:0.19,base:1.4,track:0.35,r:[0.32,0.33],width:[0.115,0.14],travel:0.16,max:36,red:8500},
 {name:'Delivery Tempo',type:'Mini Truck',color:0xe0d8bb,power:65,torque:140,mass:1740,grip:0.88,clear:0.22,base:2.3,track:1.55,r:[0.34,0.38],width:[0.22,0.28],travel:0.25,max:27,red:4200},
 {name:'Highway Cargo Truck',type:'Truck',color:0xb25731,power:250,torque:950,mass:9500,grip:0.83,clear:0.39,base:4.6,track:2.05,r:[0.54,0.58],width:[0.34,0.44],travel:0.32,max:30,red:2600},
 {name:'Roadways Bus',type:'Bus',color:0xd9d5bc,power:210,torque:850,mass:11200,grip:0.87,clear:0.28,base:5.3,track:2.12,r:[0.52,0.54],width:[0.36,0.4],travel:0.25,max:30,red:2800},
 {name:'Police PCR Van',type:'Police',color:0xe8e6db,power:160,torque:270,mass:2190,grip:1.0,clear:0.24,base:2.86,track:1.72,r:[0.4,0.4],width:[0.29,0.29],travel:0.23,max:46,red:6200},
 {name:'Hardtop 4×4',type:'Hardtop',color:5136464,power:155,torque:380,mass:1860,grip:1.09,clear:0.33,base:2.45,track:1.77,r:[0.46,0.46],width:[0.32,0.32],travel:0.3,max:38,red:6200},
 {name:'Luxury Expedition SUV',type:'Expedition',color:2373699,power:204,torque:500,mass:2500,grip:1.01,clear:0.28,base:2.85,track:1.82,r:[0.45,0.45],width:[0.33,0.33],travel:0.26,max:48,red:5800},
 {name:'Desert Rally 4×4',type:'Rally',color:14268282,power:132,torque:195,mass:1050,grip:1.12,clear:0.29,base:2.38,track:1.5,r:[0.4,0.4],width:[0.26,0.26],travel:0.33,max:44,red:7200},
 {name:'Rock Crawler 4×4',type:'Crawler',color:10441269,power:180,torque:430,mass:1980,grip:1.29,clear:0.52,base:2.65,track:1.93,r:[0.61,0.61],width:[0.43,0.43],travel:0.43,max:24,red:5400},
 {name:'Tall Family Hatchback',type:'Tall hatch',color:11843497,power:82,torque:125,mass:1030,grip:1.01,clear:0.18,base:2.4,track:1.48,r:[0.31,0.31],width:[0.2,0.2],travel:0.19,max:40,red:6200},
 {name:'Entry Micro Car',type:'Micro',color:7176597,power:54,torque:89,mass:790,grip:0.91,clear:0.16,base:2.33,track:1.39,r:[0.29,0.29],width:[0.18,0.18],travel:0.16,max:34,red:6200},
 {name:'Electric City Compact',type:'EV',color:10335669,power:110,torque:220,mass:1390,grip:1.08,clear:0.17,base:2.48,track:1.5,r:[0.32,0.32],width:[0.23,0.23],travel:0.18,max:41,red:10500},
 {name:'Cruiser Motorcycle',type:'Cruiser',color:2436398,power:31,torque:38,mass:215,grip:1.02,clear:0.16,base:1.48,track:0.4,r:[0.33,0.34],width:[0.12,0.15],travel:0.15,max:37,red:7200},
 {name:'Gearless City Scooter',type:'Scooter',color:11974826,power:11,torque:11,mass:112,grip:0.95,clear:0.15,base:1.27,track:0.34,r:[0.235,0.235],width:[0.1,0.11],travel:0.12,max:25,red:7800},
 {name:'Battery E-Rickshaw',type:'E-auto',color:4029831,power:4.5,torque:18,mass:385,grip:0.82,clear:0.18,base:1.99,track:1.19,r:[0.23,0.23],width:[0.14,0.16],travel:0.14,max:11,red:5500},
 {name:'Maxi Cargo Pickup',type:'Maxi pickup',color:14012610,power:82,torque:220,mass:2170,grip:0.99,clear:0.22,base:3.26,track:1.65,r:[0.37,0.4],width:[0.26,0.3],travel:0.25,max:34,red:4500},
 {name:'Tourist Traveller Van',type:'Tourist van',color:15129007,power:115,torque:300,mass:2950,grip:0.94,clear:0.22,base:3.67,track:1.75,r:[0.39,0.42],width:[0.28,0.31],travel:0.23,max:36,red:4400},
 {name:'Milk Dairy Tanker',type:'Tanker',color:7838120,power:100,torque:260,mass:3400,grip:0.88,clear:0.25,base:3.12,track:1.7,r:[0.38,0.43],width:[0.28,0.32],travel:0.25,max:30,red:4200},
 {name:'Heavy 4WD Tractor',type:'Heavy tractor',color:10365992,power:95,torque:540,mass:3900,grip:1.32,clear:0.55,base:2.68,track:1.98,r:[0.56,0.87],width:[0.36,0.56],travel:0.28,max:12,red:2500},
 {name:'Vintage Tractor',type:'Vintage tractor',color:6515530,power:42,torque:205,mass:1900,grip:1.04,clear:0.46,base:2.11,track:1.53,r:[0.35,0.68],width:[0.23,0.4],travel:0.2,max:9,red:2300},
 {name:'Hydraulic Tipper Truck',type:'Tipper',color:11238458,power:205,torque:800,mass:8300,grip:0.84,clear:0.41,base:4.05,track:2.02,r:[0.5,0.55],width:[0.34,0.42],travel:0.31,max:25,red:2600},
 {name:'Road Roller Compactor',type:'Roller',color:13279544,power:85,torque:390,mass:7000,grip:0.92,clear:0.22,base:2.72,track:1.85,r:[0.64,0.63],width:[0.36,0.46],travel:0.13,max:7,red:2200},
 {name:'Mobile Telescopic Crane',type:'Crane',color:13673544,power:170,torque:720,mass:10300,grip:0.8,clear:0.34,base:4.2,track:2.1,r:[0.49,0.54],width:[0.34,0.41],travel:0.25,max:19,red:2400},
 {name:'Heavy Multi-Axle Lorry',type:'Lorry',color:9193780,power:350,torque:1500,mass:16500,grip:0.82,clear:0.4,base:5.8,track:2.22,r:[0.56,0.61],width:[0.34,0.4],travel:0.33,max:30,red:2500},
 {name:'City Low-Floor Bus',type:'City bus',color:5668498,power:195,torque:760,mass:10500,grip:0.9,clear:0.2,base:5.6,track:2.13,r:[0.48,0.53],width:[0.34,0.4],travel:0.24,max:28,red:2700},
 {name:'Ambulance Van',type:'Ambulance',color:15657433,power:140,torque:310,mass:2650,grip:1.02,clear:0.22,base:3.08,track:1.76,r:[0.38,0.39],width:[0.28,0.29],travel:0.23,max:42,red:5800},
]

export const vehicleIds=['jeep', 'suv', 'tractor', 'jcb', 'pickup', 'crossover', 'hatchback', 'sedan', 'taxi', 'auto', 'motorcycle', 'tempo', 'truck', 'bus', 'police', 'hardtop', 'expedition', 'rally', 'crawler', 'tall-hatch', 'micro', 'electric', 'cruiser', 'scooter', 'e-rickshaw', 'maxi-pickup', 'tourist-van', 'dairy-tanker', 'heavy-tractor', 'vintage-tractor', 'tipper', 'roller', 'crane', 'lorry', 'city-bus', 'ambulance']
export const vehicleCategory=['Off-Road', 'Off-Road', 'Agri/JCB', 'Agri/JCB', 'Off-Road', 'City', 'City', 'City', 'City', 'Bikes/Auto', 'Bikes/Auto', 'Commercial', 'Trucks/Bus', 'Trucks/Bus', 'Emergency', 'Off-Road', 'Off-Road', 'Off-Road', 'Off-Road', 'City', 'City', 'City', 'Bikes/Auto', 'Bikes/Auto', 'Bikes/Auto', 'Commercial', 'Commercial', 'Commercial', 'Agri/JCB', 'Agri/JCB', 'Agri/JCB', 'Agri/JCB', 'Agri/JCB', 'Trucks/Bus', 'Trucks/Bus', 'Emergency']
export type WheelMount={side:number;axle:0|1;long:number}
export const isBike=(id:number)=>[10,22,23].includes(id)
export const isAuto=(id:number)=>[9,24].includes(id)
export const isBus=(id:number)=>[13,34].includes(id)
export const isEmergency=(id:number)=>[14,35].includes(id)
export const isTractor=(id:number)=>[2,28,29].includes(id)
export const diesel=(id:number)=>[2,3,4,11,12,13,16,25,26,27,28,29,30,31,32,33,34,35].includes(id)
export const isEV=(id:number)=>id===21||id===24
export const isTruck=(id:number)=>[11,12,25,27,30,32,33].includes(id)
export const vehicleRegistry=baseVehicles.map((spec,id)=>{
 const drivetrain=isBike(id)?'2W':isAuto(id)?'RWD':id===12||id===30||id===33||id===32?'6WD':vehicleCategory[id]==='Off-Road'||id===3||id===28?'4WD':vehicleCategory[id]==='City'&&id!==7?'FWD':'RWD'
 const mounts:WheelMount[]=[]
 const add=(side:number,axle:0|1,long:number)=>mounts.push({side,axle,long})
 if(isBike(id)){add(0,0,-.5);add(0,1,.5)}
 else if(isAuto(id)){add(0,0,-.5);add(-1,1,.5);add(1,1,.5)}
 else {
  add(-1,0,-.5);add(1,0,-.5);add(-1,1,.5);add(1,1,.5)
  if([12,30,32,33].includes(id)){add(-1,1,.18);add(1,1,.18)}
  if(id===33){add(-.66,1,.5);add(.66,1,.5);add(-.66,1,.18);add(.66,1,.18)}
 }
 const heavy=spec.mass>5000,work=isTractor(id)||id===3||id>=30&&id<=32
 return {...spec,id,key:vehicleIds[id],category:vehicleCategory[id],drivetrain,mounts,torqueCurve:diesel(id)?[.80,1,.91,.63]:isEV(id)?[1,.99,.78,.46]:[.55,.84,1,.73],
  gearRatios:isEV(id)||id===23?[1]:work?[.24,.43,.64,.82,1]:heavy?[.20,.36,.55,.77,1]:[.27,.44,.63,.82,1],
  cg:Math.max(.42,Math.min(1.48,.42+spec.clear+(heavy?.42:0))),spring:heavy?45:work?42:35,damper:heavy?4.7:work?4.15:3.7,
  length:spec.base+([3,13,34,33].includes(id)?2.1:1.18),sound:isEV(id)?'electric':isBike(id)?'bike':isAuto(id)?'auto':diesel(id)?'diesel':'petrol',
  tireType:work?'work':vehicleCategory[id]==='Off-Road'?'all-terrain':'road',dash:isBike(id)?'motorcycle':heavy?'heavy':'standard',cameraHeight:Math.max(.8,Math.min(2.7,.75+spec.clear+(heavy?1.0:0)))}
})
export const vehicles=vehicleRegistry
