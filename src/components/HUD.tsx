import {phrases} from '../game/Profile'
import {isMobileTouch} from '../game/Platform'
import {useState} from 'react'
import {ArrowDown,ArrowUp,Camera,ChevronLeft,ChevronRight,Fuel,HeartPulse,Keyboard,Lightbulb,Pause,RotateCcw,Trophy} from 'lucide-react'
import {vehicles,routes,clock,type Snapshot} from '../game/types'
import {IconButton,Sound,type Props} from './StartScreen'
import {MiniMap} from './MiniMap'
import {MobileControls} from './MobileControls'
function Dials({s}:{s:Snapshot}){
 const fraction=s.rpm/vehicles[s.car].red
 return <div className="dial">
  <svg viewBox="0 0 200 200" className="arc" fill="none">
   <circle cx="100" cy="100" r="88" stroke="#fff3" strokeWidth="8" strokeDasharray="415 553" transform="rotate(135 100 100)"/>
   <circle cx="100" cy="100" r="88" stroke="#ff691c" strokeWidth="8" strokeDasharray={415*fraction+' 553'} transform="rotate(135 100 100)"/>
   {Array.from({length:31},(_,i)=><path key={i} d={'M 100 23 v '+(i%5?4:8)} transform={'rotate('+(i*9-135)+' 100 100)'} stroke={i>25?'#ff682a':'#ffffff90'} strokeWidth="1.8"/>)}
  </svg>
  <span>{Math.round(s.rpm)} RPM</span><strong>{s.speed}</strong><span>KM/H</span><b>{s.manual?'M':'A'} &nbsp;{s.gear}{s.lowRange?' · LO':''}</b>
 </div>
}
export function HUD({s,e}:Props){
 const [more,setMore]=useState(false)
 const tap=(code:string)=>()=>{e.press(code);e.release(code)}
 const hold=(code:string)=>({onPointerDown:(event:React.PointerEvent<HTMLButtonElement>)=>{event.currentTarget.setPointerCapture(event.pointerId);e.press(code)},onLostPointerCapture:()=>e.release(code),onPointerUp:()=>e.release(code),onPointerCancel:()=>e.release(code)})
 const route=routes[s.route],target=route.points[s.next]
 const bearing=target?Math.atan2(target[0]-s.x,s.z-target[1])+s.yaw:0
 if(s.photo)return <main className="hud"><div className="photoTools glass">
 <button onClick={tap('KeyP')}>Exit photo</button><button onClick={()=>e.capture()}>Save PNG</button>
 {['KeyW','KeyS','KeyA','KeyD','Space','ShiftLeft'].map((key,i)=><button key={key} {...hold(key)}>{['Forward','Back','Left','Right','Rise','Lower'][i]}</button>)}
 </div></main>
 return <main className={'hud '+(s.foot?'walking':'')}>
  {/* Cinematic & Lens Post-FX Overlays (zero GPU cost) */}
  {s.speedFx>0.02&&<div className="speedFx" style={{opacity:s.speedFx}}/>}
  {s.mudSplatter>0.04&&<div className="mudSplatter" style={{opacity:s.mudSplatter*.85}}/>}
  {s.rainScreen>0.05&&<div className="rainScreen" style={{opacity:s.rainScreen*.7}}/>}
  {s.cinemaTimer>0&&<div className="cinemaBars"><span className="cinemaTag">{s.cinemaReason||'SLOW-MO'} · 0.35×</span></div>}

  <div className="districtTag">{s.district} {s.stars>0&&" · "+"★".repeat(s.stars)}</div>
  <div className="wallet">₹{s.cash} {s.room&&' · '+s.room} {s.cable&&' · Winch Z'} {s.radio&&' · Radio'}</div>
  <div className="landscape">Rotate for a wider view</div>
  {s.raceState==='offer'&&<button className="prompt racePrompt glass" onClick={tap('KeyG')}>🏁 {s.raceRival} challenges you! Press <b>G</b> to accept race</button>}
  {s.raceState==='active'&&<div className="prompt raceActive glass">🏁 VS {s.raceRival} · {s.raceDist} m · {clock(s.raceTime)}</div>}
  {s.raceState==='won'&&<div className="prompt raceWon glass">🏆 YOU BEAT {s.raceRival}! +₹1,000</div>}
  {s.raceState==='lost'&&<div className="prompt raceLost glass">RIVAL {s.raceRival} WON!</div>}
  {!s.raceState&&s.baaratActive&&<div className="prompt baaratBanner glass">🎺 BAARAT AHEAD · Horn (G) or divert!</div>}
  {s.cityReady?<button className="prompt glass" onClick={tap('KeyF')}>F · Accept delivery</button>:s.foot&&s.near?<button onClick={tap('KeyE')} className="prompt glass">E · {s.near.startsWith("Take ")?"":"Drive "}{s.near}</button>:(s.warning||s.job)&&<div className="prompt glass">{s.warning||s.job}</div>}
  <section className="topLeft">
   <div className="flex gap-2 items-center"><IconButton name="Pause / Garage" action={()=>e.pause()}><Pause fill="white"/></IconButton>
    <div className="status glass"><strong>{s.foot?'On foot':vehicles[s.car].name}</strong><span>{s.surface} · {s.fps} FPS</span></div></div>
   <div className="meters glass">{[s.fuel,s.hull].map((n,i)=><div key={i} className="flex items-center gap-2">{i?<HeartPulse/>:<Fuel/>}<i><b style={{width:n+'%'}}/></i><strong>{Math.round(n)}%</strong></div>)}</div>
  </section>
  <section className="topRight flex gap-2">
   <Sound s={s} e={e}/>{!isMobileTouch&&<IconButton name="Controls" action={()=>e.pause(true)}><Keyboard/></IconButton>}
   {!s.foot&&<><IconButton name="Camera" action={tap('KeyC')}><Camera/></IconButton>
   <IconButton name="Recover" action={tap('KeyR')}><RotateCcw/></IconButton></>}
  </section>
  {s.done?<button className="goal glass" onClick={()=>e.pause()}><Trophy/> Route complete · {clock(s.elapsed)}</button>:target?<div className="goal glass"><ArrowUp style={{transform:'rotate('+bearing+'rad)'}}/><div>{route.name}<small>Gate {s.next+1}/{route.points.length} · {Math.round(s.distance)} m · {clock(s.elapsed)}</small></div></div>:null}
  {s.cityTask&&<div className="cityMission"><b>DELIVERY</b> {s.cityTask}</div>}
  {(s.toast||!s.fuel||!s.hull)&&<div className="toast glass">{(!s.fuel||!s.hull)?'Press R to return to the dhaba':s.toast}</div>}
  <MiniMap s={s}/>
  {!s.foot&&<><section className="driveInfo">
   <div className="angles glass"><div>Pitch <b>{s.pitch.toFixed(1)}°</b></div><div>Roll <b>{s.roll.toFixed(1)}°</b></div></div>
   <div className="switches"><button onClick={tap('KeyF')} className={s.awd?'on':''}>{s.awd?'4WD':'2WD'}</button><button onClick={tap('KeyL')} className={s.lock?'on':''}>DIFF LOCK</button><button title={'Lights: '+['Off','Low','High','Roof'][s.lightMode]} className={s.lights?'on':''} onClick={tap('KeyH')}><Lightbulb size={16}/></button></div>
  </section>
  <Dials s={s}/></>}
  {!isMobileTouch&&<div className="shortcuts glass"><button onClick={tap('KeyE')}>E · {s.foot?'Drive':'Exit'}</button>{!s.foot&&<><button onClick={tap('KeyC')}>C · Cam</button><button onClick={tap('KeyG')}>G · Horn</button></>}<button onClick={()=>e.pause(true)}>F1 · Keys</button><button onClick={tap("F2")}>F2 · Maps</button><button onClick={tap("F3")}>F3 · Fleet</button></div>}
  {isMobileTouch?<MobileControls s={s} e={e}/>:<div className="touch">
   <div className="steering"><button aria-label="Steer left" {...hold('KeyA')}><ChevronLeft/></button><button aria-label="Steer right" {...hold('KeyD')}><ChevronRight/></button></div>
   <div className="pedals"><button aria-label={s.foot?"Back":"Brake"} {...hold('KeyS')}><ArrowDown/>{!s.foot&&'Brake'}</button><button aria-label={s.foot?"Forward":"Gas"} {...hold('KeyW')}><ArrowUp/>{!s.foot&&'Gas'}</button></div>
   <div className="touchAux"><button {...hold(s.foot?'ShiftLeft':'Space')}>{s.foot?'Run':'Park'}</button>{!s.foot&&<button onClick={tap('KeyG')}>Horn</button>}<button onClick={tap('KeyE')}>{s.foot?'Drive':'Exit'}</button><button onClick={()=>setMore(!more)}>{more?'Close':'More'}</button></div>
   {more&&<div className="more glass">
   {!s.foot&&[['G','Horn'],['V','Winch'],['Z','Reel'],['T','Hitch'],['B','Mode'],['Q','− Gear'],['X','+ Gear'],...(s.car===3?[['I','Lift'],['K','Lower'],['U','Boom ↑'],['J','Boom ↓'],['O','Swing L'],['Semicolon','Swing R']]:[])].map(([k,title])=><button key={k} {...hold(k==='Semicolon'?k:'Key'+k)}>{title}</button>)}
   {!s.foot&&<><button onClick={tap('ShiftLeft')}>{s.lowRange?'LO ✓':'LO range'}</button><button onClick={tap('KeyN')}>Service</button><button onClick={tap('KeyH')}>Lights</button><button onClick={tap('KeyY')}>{s.wipers?'Wipers ✓':'Wipers'}</button><button onClick={tap('KeyC')}>Camera</button><button onClick={tap('KeyF')}>4WD</button><button onClick={tap('KeyL')}>Diff lock</button></>}{s.foot&&<button onClick={tap('Space')}>Jump</button>}
   <button onClick={tap("F2")}>Maps</button><button onClick={tap("F3")}>Fleet</button><button onClick={tap('KeyM')}>Radio</button><button onClick={tap('KeyP')}>Photo</button>
   {s.room&&phrases.map((ph,i)=><button key={ph} onClick={tap('Digit'+(5+i))}>{ph}</button>)}
   </div>}
  </div>}
 </main>
}
