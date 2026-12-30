import {useEffect,useState} from 'react'
import {colors,horns,cargo,upgrades,prices,payouts} from '../game/Profile'
import type {Props} from './StartScreen'
export function Workshop({s,e,section,close}:Props&{section:string,close:()=>void}){
 const a=e.profileData
 const [name,setName]=useState('Driver'),[code,setCode]=useState(''),[url,setURL]=useState((location.protocol==='https:'?'wss://':'ws://')+(location.hostname||'localhost')+':3001')
 const [copy,setCopy]=useState('Copy room code'),[tab,setTab]=useState(section)
 useEffect(()=>{
  e.panel=true
  const key=(event:KeyboardEvent)=>{if(event.code==='Escape'){event.stopImmediatePropagation();close()}}
  window.addEventListener('keydown',key,true)
  return ()=>{e.panel=false;window.removeEventListener('keydown',key,true)}
 },[e,close])
 const save=()=>{a.save();e.applyProfile();e.sync()}
 return <section className="backdrop workshop flex items-center justify-center" onClick={close}>
 <div className="dialog glass" role="dialog" aria-label={tab} onClick={ev=>ev.stopPropagation()}>
 <div className="flex justify-between items-center"><h2>{tab}</h2><button onClick={close}>Close ×</button></div>
 <nav>{['Multiplayer','Workshop','Settings'].map(k=><button key={k} aria-pressed={tab===k} onClick={()=>setTab(k)}>{k}</button>)}</nav>
 {tab==='Multiplayer'?<>
 <label>Player name<input maxLength={16} value={name} onChange={ev=>setName(ev.target.value)}/></label>
 <label>Server URL<input value={url} onChange={ev=>setURL(ev.target.value)}/></label>
 <label>Room code<input maxLength={4} value={code} placeholder="ABCD" onChange={ev=>setCode(ev.target.value.toUpperCase().replace(/[^A-Z0-9]/g,''))}/></label>
 <nav><button onClick={()=>e.rooms.connect(url,name,'',true)}>Create Room</button><button disabled={code.length!==4} onClick={()=>e.rooms.connect(url,name,code,false)}>Join Room</button></nav>
 <p aria-live="polite">{s.network} {s.room&&<strong>{s.room}</strong>}</p>
 {s.room&&<nav><button onClick={async()=>{try{await navigator.clipboard.writeText(s.room);setCopy('Copied')}catch{window.prompt('Copy room code',s.room)}}}>{copy}</button><button onClick={()=>{close();e.drive()}}>Drive together</button></nav>}
 <button className="solid" onClick={()=>{e.rooms.offline();close();e.drive()}}>Play Offline Solo</button>
 </>:tab==='Workshop'?<>
 <h3>Fleet upgrades · ₹{a.cash}</h3>
 <div className="buys">{upgrades.map((label,i)=><button key={label} disabled={a.has(i)||a.cash<prices[i]} onClick={()=>{a.buy(i);save()}}>{label} <b>{a.has(i)?'Installed':'₹'+prices[i]}</b></button>)}</div>
 <h3>Body paint</h3>
 <nav>{colors.map(c=><button key={c} aria-label={'Paint '+c} className="swatch" style={{background:c}} aria-pressed={a.paint===c} onClick={()=>{a.paint=c;save()}}/>)}<button onClick={()=>{a.paint='';save()}}>Stock</button></nav>
 <label>Number plate<input maxLength={16} value={a.plate} onChange={ev=>{a.plate=ev.target.value.toUpperCase().replace(/[^ A-Z0-9-]/g,'');save()}}/></label>
 <label>Rear slogan<input maxLength={28} value={a.slogan} onChange={ev=>{a.slogan=ev.target.value;save()}}/></label>
 <nav><button onClick={()=>{a.led=!a.led;save()}}>LED bar · {a.led?'On':'Off'}</button>
 {horns.map((h,i)=><button key={h} aria-pressed={a.horn===i} onClick={()=>{a.horn=i;save();e.audio.horn(i)}}>{h}</button>)}</nav>
 </>:<>
 <nav><button onClick={()=>{a.life=!a.life;save()}}>Road Life · {a.life?'On':'Off'}</button><button onClick={()=>{a.cycle=!a.cycle;save()}}>Day / night cycle · {a.cycle?'On':'Off'}</button></nav>
 <nav><button onClick={()=>{a.police=!a.police;save()}}>City alert · {a.police?"On":"Off"}</button></nav>
 <h3>Mobile Steering & Controls</h3>
 <nav>{([['wheel','Wheel (Handle)'],['buttons','Arrows'],['tilt','Tilt Gyro']] as const).map(([id,label])=><button key={id} aria-pressed={a.steerMode===id} onClick={()=>{a.steerMode=id;save()}}>{label}</button>)}</nav>
 <nav><button onClick={()=>{a.haptics=!a.haptics;save()}}>Haptics · {a.haptics?'On':'Off'}</button><button onClick={()=>{a.swapLayout=!a.swapLayout;save()}}>Swap L/R · {a.swapLayout?'Yes':'No'}</button><button onClick={()=>{a.autoGraphics=!a.autoGraphics;save()}}>Auto FPS · {a.autoGraphics?'On':'Off'}</button></nav>
 <label>Control Size · {Math.round((a.hudScale||1)*100)}%<input type="range" min={0.8} max={1.25} step={0.05} value={a.hudScale||1} onChange={ev=>{a.hudScale=Number(ev.target.value);save()}}/></label>
 <label>HUD Opacity · {Math.round((a.hudOpacity||.92)*100)}%<input type="range" min={0.45} max={1} step={0.05} value={a.hudOpacity||.92} onChange={ev=>{a.hudOpacity=Number(ev.target.value);save()}}/></label>
 <h3>Diagnostics & Auto-Recovery</h3>
 <p>FPS: {s.fps} · Resolution: {Math.round(e.resolution*100)}% · Auto-fixes: {e.guardian.autoFixes}</p>
 <nav><button onClick={()=>e.copyBugReport()}>Copy Bug Report</button><button onClick={()=>{a.steerMode='wheel';a.hudScale=1;a.hudOpacity=.92;a.steerSens=1;a.swapLayout=false;save()}}>Reset Controls</button></nav>
 <h3>Audio</h3>
 {(['volume','engineVolume','worldVolume'] as const).map((key,i)=><label key={key}>{['Master','Engine','Environment'][i]} · {Math.round(a[key]*100)}%<input type="range" min={0} max={1} step={.05} value={a[key]} onChange={ev=>{a[key]=Number(ev.target.value);save()}}/></label>)}
 <h3>Cargo · trolley east of the Dhaba</h3>
 <nav>{cargo.map((item,i)=><button key={item} aria-pressed={i===a.load} disabled={e.play.jobs.attached} onClick={()=>{a.load=i;save()}}>{item} · ₹{payouts[i]}</button>)}</nav>
 <p>Stop in the green ring and press N for fuel, repair and wash. Stop near the trolley and press T. Slow down inside the orange delivery ring. Clear the Ghat shortcut by pushing debris into the red-orange ring with the backhoe bucket lowered.</p>
 <h3>Desi radio</h3>
 <label>Local MP3<input type="file" accept="audio/mpeg,.mp3" onChange={ev=>{const f=ev.target.files?.[0];if(f){e.audio.unlock();e.audio.file(f);e.audio.switchRadio(true);e.sync()}}}/></label>
 <nav><button onClick={()=>{e.audio.file();e.audio.switchRadio(true);e.sync()}}>Dhol loop</button>
 <button onClick={()=>{e.audio.switchRadio(!e.audio.radio);e.sync()}}>{s.radio?'Radio off':'Radio on'}</button></nav>
 </>}
 </div></section>
}
