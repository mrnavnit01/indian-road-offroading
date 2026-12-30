import {isEV,isBike,isAuto} from './VehicleRegistry'
import {asset} from './Assets'
import {diesel as dieselClass} from './types'
import type {VehiclePhysics} from './VehiclePhysics'
const dieselCut=(car:number)=>dieselClass(car)?660:980
const harmonics=[1,2.02,.489,5.26],filters={water:2240,mud:280,gravel:1017,asphalt:520,rock:804,wood:460,snow:390,sand:680}
export class AudioEngine{
 disposed=false;media?:MediaElementAudioSourceNode
 ctx?:AudioContext;master?:GainNode;motor?:GainNode;road?:GainNode;filter?:BiquadFilterNode
 tones:OscillatorNode[]=[]
 turbo?:GainNode
 samples=new Map<string,AudioBuffer>();muted=false
 masterLevel=.55;engineLevel=.8;worldLevel=.7;lastDSP=-1;motorFilter?:BiquadFilterNode;ambience:GainNode[]=[];ambienceFilters:BiquadFilterNode[]=[];lastRunning=false;lastShift=0;lastHit=0;lastWater=false
 unlock(){
  if(this.disposed)return
  if(this.ctx){if(this.ctx.state==='suspended')void this.ctx.resume();return}
  if(!window.AudioContext)return
  const c=this.ctx=new AudioContext()
  const gain=(level:number,out:AudioNode)=>{const g=c.createGain();g.gain.value=level;g.connect(out);return g}
  const limiter=c.createDynamicsCompressor();limiter.connect(c.destination)
  this.master=gain(this.muted?0:this.masterLevel,limiter)
  const filter=this.motorFilter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=460;filter.connect(this.master)
  this.motor=gain(.0,filter);this.turbo=gain(0,this.master)
  for(let i=0;i<4;i++){
   const osc=c.createOscillator();osc.type=(['triangle','sawtooth','square','sine'] as const)[i]
   osc.connect(gain([.87,.29,.083,1][i],i===3?this.turbo:this.motor));osc.start()
   this.tones.push(osc)
  }
  const src=c.createBufferSource(),buf=c.createBuffer(1,c.sampleRate*2,c.sampleRate),a=buf.getChannelData(0)
  for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  src.buffer=buf;src.loop=true
  this.filter=c.createBiquadFilter();this.filter.type='bandpass';this.road=gain(0,this.master)
  src.connect(this.filter);this.filter.connect(this.road)
  for(const [hz,type] of [[1400,'highpass'],[600,'lowpass'],[95,'bandpass'],[2400,'bandpass']] as const){
   const f=c.createBiquadFilter();f.type=type;f.frequency.value=hz;const g=gain(0,this.master);src.connect(f);f.connect(g);this.ambience.push(g);this.ambienceFilters.push(f)
  }
  src.start()
  for(const name of ['impact','door','horn','splash','siren','thunder']){
   const url=['ogg','wav','mp3'].map(ext=>asset('audio/'+name+'.'+ext)).find(Boolean)
   if(url)void fetch(url).then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()}).then(b=>{if(b.byteLength>2_000_000)throw Error();return c.decodeAudioData(b)}).then(b=>{if(c.state!=='closed'&&b.duration<10)this.samples.set(name,b)}).catch(()=>{})
  }
 }
 sample(name:string,volume=.35){const buffer=this.samples.get(name),c=this.ctx;if(!buffer||!c||!this.master||c.state!=='running')return false;const s=c.createBufferSource(),g=c.createGain();s.buffer=buffer;g.gain.value=volume;s.connect(g);g.connect(this.master);s.start();s.onended=()=>{s.disconnect();g.disconnect()};return true}

 mute(v:boolean){
  this.muted=v
  if(this.master&&this.ctx)this.master.gain.setTargetAtTime(v?0:this.masterLevel,this.ctx.currentTime,.025)
 }
 tone(freq:number,finish:number,duration:number,vol:number,wave:OscillatorType='sine'){
  const c=this.ctx;if(!c||c.state!=='running'||!this.master)return
  const o=c.createOscillator(),g=c.createGain(),now=c.currentTime
  o.type=wave;o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(finish,now+duration)
  g.gain.value=vol;g.gain.exponentialRampToValueAtTime(.0001,now+duration)
  o.connect(g);g.connect(this.master);o.start();o.stop(now+duration)
 }
 click(){this.tone(813,589,.077,.105)}
 radio=false;beat=0;timer=0;local?:HTMLAudioElement;src=''
 switchRadio(on:boolean){
  if(on)this.unlock();if(this.disposed)return;this.radio=on;window.clearInterval(this.timer)
  if(!on){this.local?.pause();return}
  if(this.local){void this.local.play().catch(()=>{this.file();this.switchRadio(true)});return}
  this.timer=window.setInterval(()=>{
   const i=this.beat++%16
   if(i===0||i===3||i===6||i===10||i===12)this.tone(155,51,.24,.43)
   if(i===2||i===5||i===7||i===11||i===14||i===15)this.tone(383,171,.104,.144,'triangle')
  },144)
 }
 file(file?:File){
  this.switchRadio(false);this.media?.disconnect();this.media=undefined;if(this.src)URL.revokeObjectURL(this.src);this.src='';this.local=undefined
  if(file)this.unlock();if(file&&this.ctx&&this.master){
   this.src=URL.createObjectURL(file);this.local=new Audio(this.src);this.local.loop=true;this.local.volume=.48
   this.media=this.ctx.createMediaElementSource(this.local);this.media.connect(this.master)
  }
 }
 volumes(master:number,engine:number,world:number){this.masterLevel=Math.max(0,Math.min(1,master));this.engineLevel=Math.max(0,Math.min(1,engine));this.worldLevel=Math.max(0,Math.min(1,world));this.mute(this.muted)}
 door(){if(this.sample('door'))return;this.tone(119,45,.17,.22,'triangle');this.tone(280,82,.09,.11,'square')}
 moo(){this.tone(115,76,.68,.09,'triangle')}
 thunder(delay=0){window.setTimeout(()=>{if(this.ctx?.state!=='running'||this.sample('thunder'))return;this.tone(92,26,2.6,.62,'triangle');this.tone(64,39,1.97,.38,'sawtooth')},delay)}
 horn(kind=0){
  if(kind===0&&this.sample("horn"))return
  if(kind===1){this.tone(170,145,1,.42,'sawtooth');this.tone(217,197,1,.39,'square');return}
  if(kind===2){this.tone(412,531,.37,.26,'square');window.setTimeout(()=>{if(this.ctx?.state==='running')this.tone(647,601,.361,.23,'triangle')},153);return}
  this.tone(384,376,.702,.269,'sawtooth');this.tone(485,473,.674,.23,'square')}
 update(p:VehiclePhysics,running:boolean,cabin=false,raining=false,riverDistance=200,night=false,winch=false,hydraulics=false,playing=running){
  if(!this.ctx)return
  const t=this.ctx.currentTime;if(t-this.lastDSP<.045&&running===this.lastRunning)return;this.lastDSP=t
  this.motorFilter!.frequency.setTargetAtTime(cabin?320:dieselCut(p.car),t,.18)
  const world=this.worldLevel*(cabin?.48:1)*(playing?1:0)
  this.ambience[0].gain.setTargetAtTime(world*(raining?.10:.009+Math.abs(p.v)*.001),t,.22)
  this.ambience[1].gain.setTargetAtTime(world*Math.max(0,1-riverDistance/28)*.12,t,.2)
  this.ambience[2].gain.setTargetAtTime(world*(winch?.09:hydraulics?.065:0),t,.12)
  this.ambience[3].gain.setTargetAtTime(world*(night?.011:.004)*(1+.6*Math.sin(t*4)),t,.18)
  if(running!==this.lastRunning)this.tone(running?68:129,running?178:35,.25,.12,'triangle')
  this.lastRunning=running
  const diesel=dieselClass(p.car),f=p.rpm/60*(isEV(p.car)?3.5:isAuto(p.car)?2.9:isBike(p.car)?1.15:diesel?1.43:2.26)
  for(let i=0;i<this.tones.length;i++)this.tones[i].frequency.setTargetAtTime(f*harmonics[i]+(i===3?612:0),t,.063)
  this.motor!.gain.setTargetAtTime(running?this.engineLevel*(.116+p.throttle*.22)*(diesel?1+.28*Math.sin(t*34):1):0,t,.041)
  this.turbo!.gain.setTargetAtTime(running?this.engineLevel*p.throttle*.009:0,t,.082)
  this.filter!.frequency.setTargetAtTime(filters[p.surface],t,.096)
  this.road!.gain.setTargetAtTime(running?world*Math.min(.343,Math.abs(p.v)*.021)*(p.surface==='asphalt'?.23:p.surface==='mud'?.91+.54*Math.sin(t*19):1):0,t,.057)
  if(running){
   if(p.shift>this.lastShift)this.tone(179,78,.153,.189)
   if(p.impact>this.lastHit&&!this.sample('impact'))this.tone(151,32,.316,.843,'triangle')
   if(!this.lastWater&&p.surface==='water'){this.sample('splash');this.road!.gain.setValueAtTime(.88,t)}
  }
  this.lastWater=p.surface==='water';this.lastShift=p.shift;this.lastHit=p.impact
 }
 dispose(){this.file();this.disposed=true;this.samples.clear();if(this.ctx?.state!=='closed')void this.ctx?.close()}
}
