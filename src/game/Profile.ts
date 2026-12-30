import {mapId} from './Maps'
export const upgrades=['Engine / turbo','Mud-terrain tyres','Suspension lift','Waterproof snorkel','Larger fuel tank','Reinforced bumper']
export const prices=[900,600,550,700,400,800]
export const horns=['Standard dual','Heavy air','Musical']
export const colors=['#92503a','#375d6d','#af8b48','#495a43','#c5c1b3','#27292b']
export const cargo=['Bricks','Wheat sacks','River sand','Timber logs']
export const payouts=[800,650,1050,1200]
export const phrases=['Namaste!','Follow me','Need a rescue!','Nice drive!','Meet at Dhaba']
export class Profile{
 favorites=""
 cash=1400;owned=0;paint='';plate='UP 62 XX 4821';slogan='HORN OK PLEASE';led=true;horn=0
 life=true;police=false;cycle=false;load=0;graphics=0;graphicsVersion=7;autoGraphics=true;steerMode='wheel';hudScale=1;hudOpacity=.92;steerSens=1;haptics=true;swapLayout=false;cityDeliveries=0;volume=.55;engineVolume=.8;worldVolume=.7
 constructor(){
  try{
   const data=JSON.parse(localStorage.getItem('rampur.save.2')||'{}')
   for(const k of Object.keys(this) as (keyof Profile)[])if(typeof data[k]===typeof this[k])Object.assign(this,{[k]:data[k]})
   if(data.graphicsVersion!==7){this.graphics=0;this.life=true;this.autoGraphics=true;this.graphicsVersion=7}
  }catch{}
  if(!Number.isInteger(this.load)||this.load<0||this.load>3)this.load=0
  if(!Number.isInteger(this.horn)||this.horn<0||this.horn>2)this.horn=0
  if(!Number.isFinite(this.cash)||this.cash<0)this.cash=1400
  if(!Number.isInteger(this.cityDeliveries)||this.cityDeliveries<0)this.cityDeliveries=0
  if(!Number.isInteger(this.graphics)||this.graphics<0||this.graphics>3)this.graphics=0
 }
 save(){try{localStorage.setItem('rampur.save.2',JSON.stringify(this))}catch{}}
 has(i:number){return !!(this.owned&(1<<i))}
 buy(i:number){if(this.cash>=prices[i]&&!this.has(i)){this.cash-=prices[i];this.owned|=1<<i;this.save()}}
}
