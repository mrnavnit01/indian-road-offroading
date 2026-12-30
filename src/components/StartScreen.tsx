import {Workshop} from './Workshop'
import {isMobileTouch} from '../game/Platform'
import {useState,useRef,useEffect,type ReactNode} from 'react'
import {ChartNoAxesColumn,Check,ChevronDown,ChevronLeft,ChevronRight,ChevronsRight,CloudRain,Flag,Fullscreen,Keyboard,Maximize,Minimize,Monitor,Moon,Rotate3D,Sun,Sunset,Volume2,VolumeX,X} from 'lucide-react'
import {keys,quality,routes,vehicles,weather,type Snapshot} from '../game/types'
import type {Engine} from '../game/Engine'
export type Props={s:Snapshot,e:Engine}
export function IconButton({name,action,children}:{name:string,action:()=>void,children:ReactNode}){
 return <button className="icon flex items-center justify-center" aria-label={name} title={name} onClick={action}>{children}</button>
}
export function Controls({s,e}:Props){
 return <section className="backdrop controls flex items-center justify-center" onClick={()=>e.press('F1')}><div className="dialog glass" role="dialog" aria-label="Driving controls" onClick={a=>a.stopPropagation()}>
  <div className="flex items-center justify-between"><h2>Driving controls</h2><IconButton name="Close" action={()=>e.press('F1')}><X/></IconButton></div>
  {Object.entries(keys).map(([title,row])=><section key={title}><h3>{title}</h3><div className="keygrid">{row.map(([k,desc])=><div key={k} className="flex items-center justify-between gap-2"><kbd>{k}</kbd><span>{desc}</span></div>)}</div></section>)}
  <p>Hold brake at a stop to reverse. Drive through the green ring at the dhaba for fuel and repairs.{s.car===3?' Swing the rear boom with O and ;.':''}</p>
 </div></section>
}
export function Sound({s,e}:Props){
 return <IconButton name={s.muted?'Enable sound':'Mute sound'} action={()=>e.toggleMute()}>{s.muted?<VolumeX/>:<Volume2/>}</IconButton>
}
function ScreenSize(){
 const [wide,set]=useState(!!document.fullscreenElement)
 if(!document.fullscreenEnabled)return null
 return <IconButton name={wide?'Exit fullscreen':'Fullscreen'} action={async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();set(!!document.fullscreenElement)}catch{set(!!document.fullscreenElement)}
 }}>{wide?<Minimize/>:document.fullscreenEnabled?<Maximize/>:<Fullscreen/>}</IconButton>
}
export function Logo(){
 return <svg className="logo" viewBox="0 0 96 64" fill="none" aria-hidden="true">
  <rect x="2" y="2" width="92" height="60" rx="14" fill="#13191f" stroke="#d98a3c" strokeWidth="2.5"/>
  <circle cx="48" cy="24" r="16" fill="#ff6d1f" fillOpacity=".35"/>
  <path d="M12 46 32 16l10 12 12-16 20 26 10 8H12z" fill="#3a444e"/>
  <rect x="22" y="26" width="52" height="22" rx="4" fill="#ff6d1f"/>
  <rect x="28" y="18" width="40" height="12" rx="3" fill="#181d22"/>
  <rect x="33" y="20" width="30" height="7" rx="1" fill="#fff2d6"/>
  <rect x="36" y="30" width="24" height="14" rx="2" fill="#181d22"/>
  <circle cx="29" cy="37" r="4.5" fill="#ffb732"/><circle cx="29" cy="37" r="2.6" fill="#fff2d6"/>
  <circle cx="67" cy="37" r="4.5" fill="#ffb732"/><circle cx="67" cy="37" r="2.6" fill="#fff2d6"/>
  <rect x="18" y="47" width="60" height="6" rx="2" fill="#181d22"/>
 </svg>
}
export function Stats({s}:{s:Snapshot}){
 const v=vehicles[s.car]
 return <div className="stats glass">
  <div className="eyebrow">{v.name} · Specifications</div>
  {([['Power',v.power,220,'hp'],['Torque',v.torque,540,'Nm'],['Grip',Math.round(v.grip*80),100,'%'],['Clearance',Math.round(v.clear*1000),520,'mm'],['Weight',v.mass,7500,'kg']] as const).map(([k,val,total,unit])=><div className="stat" key={k}><span>{k}</span><i><b style={{width:Math.min(100,val/total*100)+'%'}}/></i><strong>{val} {unit}</strong></div>)}
 </div>
}
export function StartScreen({s,e}:Props){
 const [panel,open]=useState('')
 const [sheet,show]=useState('')
 const rail=useRef<HTMLDivElement>(null)
 const slide=(dir:number)=>{rail.current?.scrollBy({left:dir*320,behavior:'smooth'})}
 useEffect(()=>{
  // Lazily generate real 3D thumbnails for remaining vehicles without freezing startup
  let i=4,timer=0
  const tick=()=>{
   if(i>=vehicles.length)return
   e.ensureThumbnail(i++)
   timer=window.setTimeout(tick,95)
  }
  timer=window.setTimeout(tick,180)
  return ()=>window.clearTimeout(timer)
 },[e])
 const pause=s.mode==='pause'
 function choose(id:string,label:string,icon:ReactNode,options:string[],cur:number,action:(i:number)=>void){
  return <div className={'choice '+id}>
   <button className="pill" aria-expanded={panel===id} aria-label={id+' · '+label} onClick={()=>open(panel===id?'':id)}>
    {icon}<span>{label}</span><ChevronDown className="chev"/>
   </button>
   {panel===id&&<div className="options glass">{options.map((value,i)=><button className={i===cur?'selected':''} key={value} onClick={()=>{action(i);open('')}}>{value}{i===cur&&<Check size={15}/>}</button>)}</div>}
  </div>
 }
 const Weather=[Sunset,CloudRain,Sun,Moon,Sunset][s.weather]
 return <main className={'menu '+(pause?'paused':'')}>
  {panel&&<button aria-label="Dismiss" className="dismiss" onClick={()=>open('')}/>}
  {sheet&&<Workshop s={s} e={e} section={sheet} close={()=>show('')}/>}
  <header className="flex items-center justify-between">
   <div className="brand flex items-center"><Logo/><i/><div><strong>RAMPUR OPEN WORLD</strong><small>INDIA <span className="tricolor"/></small></div></div>
   <div className="flex gap-2.5 tools"><Sound s={s} e={e}/>{!isMobileTouch&&<><IconButton name="Controls" action={()=>e.pause(true)}><Keyboard/></IconButton><ScreenSize/></>}</div>
  </header>
  <nav className="garageTools"><button onClick={()=>e.press("F2")}>{isMobileTouch?'Maps':'F2 · Maps'}</button><button onClick={()=>e.press("F3")}>{isMobileTouch?'Vehicles':'F3 · Fleet'}</button>{['Multiplayer','Workshop','Settings'].map(k=><button key={k} onClick={()=>{open('');show(k)}}>{k==='Multiplayer'&&s.room?'Room '+s.room:k}</button>)}</nav>
  <section className="identity">
   {pause?<><div className="eyebrow"><em/>Game paused</div><h1>GARAGE</h1></>:<>
    <h1 aria-label="Rampur Open Roads">RAMPUR<br/><span>OPEN ROADS</span></h1>
    <div className="devanagari" lang="hi"><em/>इंडियन रोड ऑफ-रोडिंग</div></>}
   <div className="settings flex items-center">
    {choose('weather',weather[s.weather],<Weather/>,weather,s.weather,i=>e.configure(i,s.quality))}
    {choose('graphics',quality[s.quality],<Monitor/>,quality,s.quality,i=>e.configure(s.weather,i))}
    {pause&&<button className="quit pill" onClick={()=>e.home()}>Exit to menu</button>}
   </div>
  </section>
  {!pause&&<div className="orbit"><Rotate3D/> Drag to rotate</div>}
  <section className="footer">
   <div className="garage">
    <div className="selector flex items-center justify-between"><div className="eyebrow"><em/>Select vehicle ({s.car+1}/36) · <button onClick={()=>e.press('F3')}>Grid</button></div><div className="flex items-center gap-2"><button aria-label="Scroll left" className="railBtn" onClick={()=>slide(-1)}><ChevronLeft size={16}/></button><button aria-label="Scroll right" className="railBtn" onClick={()=>slide(1)}><ChevronRight size={16}/></button><button aria-label="Vehicle stats" className="spec" onClick={()=>open(panel==='stats'?'':'stats')}><ChartNoAxesColumn/> Specs</button></div></div>
    {panel==='stats'&&<Stats s={s}/>}
    <div className="cardsRail" ref={rail}>
     {vehicles.map((v,i)=><button key={v.id} className={'card '+(s.car===i?'active':'')} aria-pressed={s.car===i} onClick={()=>{e.select(i);open('')}}>
      {s.car===i&&<span className="selectedMark"><Check size={12} strokeWidth={4}/></span>}
      {s.thumbnails[i]?<img src={s.thumbnails[i]} alt="" draggable={false}/>:<div className="vBadge" style={{background:'#'+v.color.toString(16).padStart(6,'0')}}><span>{v.type.toUpperCase()}</span><small>{v.drivetrain}</small></div>}
      <b>{v.name}</b>
     </button>)}
    </div>
   </div>
   <div className="launch">
    {choose('route',routes[s.route].name,<Flag/>,routes.map(r=>r.name),s.route,i=>e.route(i))}
    <button className="drive flex items-center justify-center" onClick={()=>e.drive()}>{pause?'RESUME':'EXPLORE'}<ChevronsRight strokeWidth={3.4}/></button>
   </div>
  </section>
 </main>
}
