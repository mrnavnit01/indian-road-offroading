import {useState} from 'react'
import {vehicles,vehicleCategory} from '../game/types'
import type {Props} from './StartScreen'
export function VehicleSpawner({s,e}:Props){
 const [cat,setCat]=useState('All'),[pick,setPick]=useState(s.car),[query,setQuery]=useState(''),[sort,setSort]=useState('name'),[favorites,setFavorites]=useState(e.profileData.favorites.split(',').filter(Boolean).map(Number));const v=vehicles[pick]
 const toggle=()=>{const next=favorites.includes(pick)?favorites.filter(i=>i!==pick):[...favorites,pick];setFavorites(next);e.profileData.favorites=next.join(',');e.profileData.save()}
 const rows=vehicles.filter(a=>(cat==='All'||cat==='★ Favorites'&&favorites.includes(a.id)||vehicleCategory[a.id]===cat)&&(a.name+' '+a.type+' '+a.drivetrain).toLowerCase().includes(query.toLowerCase())).sort((a,b)=>sort==='power'?b.power-a.power:sort==='speed'?b.max-a.max:sort==='clearance'?b.clear-a.clear:a.name.localeCompare(b.name))
 return <section className="backdrop workshop flex items-center justify-center" onClick={()=>e.closeSelector()}><div className="dialog glass" role="dialog" aria-label="Vehicle spawner" onClick={ev=>ev.stopPropagation()}>
 <div className="flex items-center justify-between"><h2>Fleet garage · 36 vehicles</h2><button onClick={()=>e.closeSelector()}>Close ×</button></div>
 <nav>{['All','Off-Road','City','Bikes/Auto','Commercial','Agri/JCB','Trucks/Bus','Emergency','★ Favorites'].map(k=><button key={k} aria-pressed={cat===k} onClick={()=>setCat(k)}>{k}</button>)}</nav>
 <div className="flex gap-2"><input aria-label="Search vehicles" placeholder="Search vehicle or drivetrain" value={query} onChange={ev=>setQuery(ev.target.value)}/><select aria-label="Sort vehicles" value={sort} onChange={ev=>setSort(ev.target.value)}><option value="name">Name</option><option value="power">Power</option><option value="speed">Top speed</option><option value="clearance">Clearance</option></select></div>
 <div className="fleetList">{rows.map(a=><button key={a.id} className={pick===a.id?'selected':''} onClick={()=>setPick(a.id)}><div className="flex items-center gap-2">{s.thumbnails[a.id]&&<img src={s.thumbnails[a.id]} alt="" style={{width:56,height:34,objectFit:'contain',flexShrink:0}}/>}<div><strong>{favorites.includes(a.id)?'★ ':''}{a.name}</strong><small style={{display:'block'}}>{a.type} · {a.drivetrain} · {a.power} hp · {Math.round(a.max*3.6)} km/h</small></div></div></button>)}{!rows.length&&<p>No matching vehicles.</p>}</div>
 <div className="flex items-center justify-between"><h3>{v.name} · {v.drivetrain}</h3><button onClick={toggle}>{favorites.includes(pick)?'★ Favorite':'☆ Favorite'}</button></div>
 {([['Power',v.power,350,'hp'],['Torque',v.torque,1500,'Nm'],['Grip',Math.round(v.grip*80),105,'%'],['Top speed',Math.round(v.max*3.6),200,'km/h'],['Clearance',Math.round(v.clear*100),60,'cm'],['Weight',v.mass,17000,'kg']] as const).map(([k,n,max,unit])=><div className="stat" key={k}><span>{k}</span><i><b style={{width:Math.min(100,n/max*100)+'%'}}/></i><strong>{n} {unit}</strong></div>)}
 <button className="solid" onClick={()=>e.spawnVehicle(pick)}>Drive {v.name}</button>
 {s.foot&&<button onClick={()=>e.parkBeside(pick)}>Park beside me</button>}
 {s.toast&&<p role="status">{s.toast} · ₹{s.cash}</p>}<button onClick={()=>e.garageRepair()}>Repair current vehicle · ₹100</button>
 </div></section>
}
