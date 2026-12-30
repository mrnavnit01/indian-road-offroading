import {maps} from '../game/Maps'
import type {Props} from './StartScreen'
export function MapSwitcher({s,e}:Props){return <section className="backdrop workshop flex items-center justify-center" onClick={()=>e.closeSelector()}><div className="dialog glass" role="dialog" aria-label="Map switcher" onClick={ev=>ev.stopPropagation()}>
<div className="flex items-center justify-between"><h2>Choose world</h2><button onClick={()=>e.closeSelector()}>Close ×</button></div>
<p>Changing maps reloads the world. Your wallet and upgrades are saved; current jobs and room connection reset.</p>
<div className="fleetList">{maps.map((m,i)=><button key={m.name} className={s.map===i?'selected':''} onClick={()=>e.switchMap(i)}><strong>{m.name}{s.map===i?' ✓':''}</strong><small>{m.desc}</small></button>)}</div></div></section>}
