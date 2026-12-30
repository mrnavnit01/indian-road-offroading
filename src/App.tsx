import {MapSwitcher} from './components/MapSwitcher'
import {VehicleSpawner} from './components/VehicleSpawner'
import {Component,useEffect,useRef,useState,type ReactNode} from 'react'
import {Engine} from './game/Engine'
import {initial} from './game/types'
import {StartScreen,Controls,Logo} from './components/StartScreen'
import {HUD} from './components/HUD'
function Message({error}:{error?:string}){
 return <div className="splash flex flex-col items-center justify-center gap-4"><Logo/><h2>INDIAN ROAD OFF-ROADING</h2>
 {error?<><p role="alert">{error}</p><button className="pill" onClick={()=>location.reload()}>Reload game</button></>:<><div className="loading"/><span>Building Rampur Ghat…</span></>}</div>
}
export class ErrorBoundary extends Component<{children:ReactNode},{error:string}>{
 state={error:''}
 static getDerivedStateFromError(e:Error){return {error:e.message}}
 render(){return this.state.error?<Message error={this.state.error}/>:this.props.children}
}
export default function App(){
 const canvas=useRef<HTMLCanvasElement>(null),engine=useRef<Engine|null>(null)
 const [s,set]=useState(initial),[error,fail]=useState('')
 useEffect(()=>{
  let ended=false
  async function load(){
   try{
    await Promise.all([document.fonts.load('700 24px "Noto Sans Devanagari"','रामपुर'),document.fonts.load('700 28px Barlow'),document.fonts.load('400 56px Anton')])
    await new Promise(requestAnimationFrame)
    if(!ended&&canvas.current)engine.current=new Engine(canvas.current,set,fail)
   }catch(err){fail(String(err));console.error(err)}
  }
  void load()
  return ()=>{ended=true;engine.current?.dispose()}
 },[])
 const e=engine.current
 return <><canvas id="world" ref={canvas} className={s.mode==='menu'||s.cam===4?'grab':''} aria-label="3D off-road driving game"/>
 {error||!e||!s.ready?<Message error={error}/>:<>
 {s.mode==='drive'?<HUD s={s} e={e}/>:<StartScreen s={s} e={e}/>}
 {s.help&&<Controls s={s} e={e}/>}
 {s.selector==="map"&&<MapSwitcher s={s} e={e}/>}
 {s.selector==="vehicle"&&<VehicleSpawner s={s} e={e}/>}</>}</>
}
