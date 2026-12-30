import {useEffect,useRef,useState} from 'react'
import {ArrowDown,ArrowUp,ChevronLeft,ChevronRight,Lightbulb,Menu,Radio,Volume2,Wrench} from 'lucide-react'
import type {Props} from './StartScreen'

// True Android/Mobile-Native Interactive Steering Wheel ("Car ka Handle"),
// Multi-Mode Controls (Wheel / Buttons / Tilt), Pedals, Handbrake & Slide-Out Tools Drawer.
export function MobileControls({s,e}:Props){
 const p=e.profileData
 const [toolsOpen,setTools]=useState(false)
 const [wheelDeg,setWheelDeg]=useState(0)
 const wheelRef=useRef<HTMLDivElement>(null)
 const dragPid=useRef<number|null>(null)
 const baseAngle=useRef(0)
 const curDeg=useRef(0)
 const tiltBase=useRef(0)
 const scale=Math.max(.78,Math.min(1.25,p.hudScale||1))
 const opacity=Math.max(.4,Math.min(1,p.hudOpacity||.92))
 const mode=p.steerMode||'wheel'
 const swapped=!!p.swapLayout

 const tap=(code:string)=>()=>{e.haptic(10);e.press(code);e.release(code)}
 const hold=(code:string)=>({
  onPointerDown:(ev:React.PointerEvent<HTMLButtonElement>)=>{ev.currentTarget.setPointerCapture(ev.pointerId);e.haptic(8);e.press(code)},
  onLostPointerCapture:()=>e.release(code),
  onPointerUp:()=>e.release(code),
  onPointerCancel:()=>e.release(code)
 })

 // Tilt / Gyroscope steering with safe fallback
 useEffect(()=>{
  if(mode!=='tilt'||s.foot)return
  const onOrient=(ev:DeviceOrientationEvent)=>{
   const gamma=ev.gamma??0
   const raw=(gamma-tiltBase.current)/28
   const dead=Math.abs(raw)<0.06?0:raw
   const steer=Math.max(-1,Math.min(1,dead*(p.steerSens||1)))
   e.setAnalogSteer(steer)
   setWheelDeg(steer*90)
  }
  window.addEventListener('deviceorientation',onOrient)
  return ()=>{window.removeEventListener('deviceorientation',onOrient);e.setAnalogSteer(null)}
 },[mode,s.foot,e,p.steerSens])

 // Interactive Rotating Steering Wheel pointer handlers
 const onWheelDown=(ev:React.PointerEvent<HTMLDivElement>)=>{
  if(!wheelRef.current)return
  ev.currentTarget.setPointerCapture(ev.pointerId)
  dragPid.current=ev.pointerId
  const rect=wheelRef.current.getBoundingClientRect()
  const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2
  baseAngle.current=Math.atan2(ev.clientY-cy,ev.clientX-cx)*57.2958-curDeg.current
 }
 const onWheelMove=(ev:React.PointerEvent<HTMLDivElement>)=>{
  if(dragPid.current!==ev.pointerId||!wheelRef.current)return
  const rect=wheelRef.current.getBoundingClientRect()
  const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2
  let deg=Math.atan2(ev.clientY-cy,ev.clientX-cx)*57.2958-baseAngle.current
  while(deg>180)deg-=360
  while(deg<-180)deg+=360
  deg=Math.max(-145,Math.min(145,deg))
  curDeg.current=deg
  setWheelDeg(deg)
  e.setAnalogSteer(Math.max(-1,Math.min(1,(deg/135)*(p.steerSens||1))))
 }
 const onWheelUp=(ev:React.PointerEvent<HTMLDivElement>)=>{
  if(dragPid.current!==ev.pointerId)return
  dragPid.current=null
  curDeg.current=0
  setWheelDeg(0)
  e.setAnalogSteer(null)
 }

 // On-foot touch controls
 if(s.foot){
  return <div className={'mobileHud '+(swapped?'swapped':'')} style={{opacity}}>
   <div className="touchSteer" style={{transform:`scale(${scale})`}}>
    <div className="footPad">
     <button aria-label="Forward" {...hold('KeyW')}><ArrowUp/></button>
     <div className="footRow">
      <button aria-label="Left" {...hold('KeyA')}><ChevronLeft/></button>
      <button aria-label="Back" {...hold('KeyS')}><ArrowDown/></button>
      <button aria-label="Right" {...hold('KeyD')}><ChevronRight/></button>
     </div>
    </div>
   </div>
   <div className="touchPedals" style={{transform:`scale(${scale})`}}>
    <button className="pedalBtn" {...hold('ShiftLeft')}>RUN</button>
    <button className="pedalBtn gas" onClick={tap('Space')}>JUMP</button>
    <button className="pedalBtn" onClick={tap('KeyE')}>ENTER</button>
   </div>
  </div>
 }

 return <div className={'mobileHud '+(swapped?'swapped':'')} style={{opacity}}>
  {/* LEFT: Interactive Steering Wheel ("Car ka Handle") OR Arrows OR Tilt badge */}
  <div className="touchSteer" style={{transform:`scale(${scale})`}}>
   {mode==='wheel'?<div
    ref={wheelRef}
    className="steerWheel"
    role="slider"
    aria-label="Steering wheel"
    aria-valuenow={Math.round(wheelDeg)}
    onPointerDown={onWheelDown}
    onPointerMove={onWheelMove}
    onPointerUp={onWheelUp}
    onPointerCancel={onWheelUp}
    onLostPointerCapture={onWheelUp}
    style={{transform:`rotate(${wheelDeg}deg)`}}
   >
    <div className="wheelTopStripe"/>
    <div className="wheelSpoke spokeL"/>
    <div className="wheelSpoke spokeR"/>
    <div className="wheelSpoke spokeB"/>
    <div className="wheelHub"><span>4×4</span></div>
   </div>:mode==='buttons'?<div className="arrowPad">
    <button className="arrowBtn" aria-label="Steer left" {...hold('KeyA')}><ChevronLeft size={34}/></button>
    <button className="arrowBtn" aria-label="Steer right" {...hold('KeyD')}><ChevronRight size={34}/></button>
   </div>:<button className="tiltBadge" onClick={()=>{tiltBase.current=0;e.haptic(12);e.notice('Tilt centered')}}>
    📱 TILT STEER<small>Tap to recenter</small>
   </button>}
  </div>

  {/* BOTTOM-CENTER: Sleek Direct Horn/Race, Exit & Tools Trigger */}
  <div className="touchCenter">
   <button className="miniChip" onClick={tap('KeyG')}><Volume2 size={15}/> Horn</button>
   <button className="miniChip" onClick={tap('KeyE')}>Exit</button>
   <button className={'miniChip '+(toolsOpen?'on':'')} onClick={()=>{e.haptic(10);setTools(!toolsOpen)}}><Menu size={15}/> Tools</button>
  </div>

  {/* RIGHT: Handbrake + Brake/Reverse + Tall Gas Pedal */}
  <div className="touchPedals" style={{transform:`scale(${scale})`}}>
   <button className="handbrakeBtn" aria-label="Handbrake" {...hold('Space')}>P</button>
   <button className="pedalBtn brake" aria-label="Brake or Reverse" {...hold('KeyS')}><ArrowDown size={22}/><span>BRK</span></button>
   <button className="pedalBtn gas" aria-label="Accelerator" {...hold('KeyW')}><ArrowUp size={26}/><span>GAS</span></button>
  </div>

  {/* SLIDE-OUT MULTI-FUNCTION CAR CONTROL DRAWER */}
  {toolsOpen&&<div className="toolsDrawer glass">
   <div className="toolsGrid">
    <button className={s.indicator===1||s.indicator===3?'on':''} onClick={tap('BracketLeft')}>◀ Left</button>
    <button className={s.indicator===3?'on':''} onClick={tap('Backslash')}>⚠ Hazard</button>
    <button className={s.indicator===2||s.indicator===3?'on':''} onClick={tap('BracketRight')}>Right ▶</button>
    <button className={s.lights?'on':''} onClick={tap('KeyH')}><Lightbulb size={14}/> Lights</button>
    <button className={s.wipers?'on':''} onClick={tap('KeyY')}>Wipers</button>
    <button onClick={tap('KeyT')}>Doors</button>
    <button className={s.awd?'on':''} onClick={tap('KeyF')}>{s.awd?'4WD':'2WD'}</button>
    <button className={s.lock?'on':''} onClick={tap('KeyL')}>Diff</button>
    <button className={s.lowRange?'on':''} onClick={tap('ShiftLeft')}>LO</button>
    <button onClick={tap('KeyV')}>Winch</button>
    <button {...hold('KeyZ')}>Reel</button>
    <button className={s.radio?'on':''} onClick={tap('KeyM')}><Radio size={14}/> Radio</button>
    <button onClick={tap('KeyN')}><Wrench size={14}/> Service</button>
    <button onClick={tap('KeyB')}>{s.manual?'Manual':'Auto'}</button>
    {s.manual&&<><button onClick={tap('KeyQ')}>− Gear</button><button onClick={tap('KeyX')}>+ Gear</button></>}
    {(s.car===14||s.car===35)&&<button onClick={tap('KeyI')}>Siren</button>}
    {(s.car===3||s.car===30||s.car===32)&&<>
     <button {...hold('KeyI')}>Lift ↑</button><button {...hold('KeyK')}>Lower ↓</button>
     <button {...hold('KeyU')}>Boom ↑</button><button {...hold('KeyJ')}>Boom ↓</button>
     <button {...hold('KeyO')}>Swing L</button><button {...hold('Semicolon')}>Swing R</button>
    </>}
   </div>
   <button className="closeTools" onClick={()=>setTools(false)}>Close ×</button>
  </div>}
 </div>
}
