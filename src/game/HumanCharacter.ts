import * as T from 'three'
export const animationNames=['Idle','Walk','Run','Jump','SitIdle','DriveSteering','EnterCar','ExitCar','DodgeHorn','StumbleRecover'] as const
export type HumanState=typeof animationNames[number]
export class HumanCharacter{
 mixer:T.AnimationMixer;actions=new Map<HumanState,T.AnimationAction>();current?:T.AnimationAction
 constructor(root:T.Object3D,clips:T.AnimationClip[]){this.mixer=new T.AnimationMixer(root);for(const name of animationNames){const clip=clips.find(c=>c.name.toLowerCase().replace(/[^a-z]/g,'').endsWith(name.toLowerCase()));if(clip)this.actions.set(name,this.mixer.clipAction(clip))}}
 update(state:HumanState,dt:number){const action=this.actions.get(state)??this.actions.get('Idle')??this.actions.get('Walk');if(action&&action!==this.current){this.current?.fadeOut(.15);action.reset().fadeIn(.15).play();this.current=action}this.mixer.update(dt)}
 dispose(){this.mixer.stopAllAction();this.mixer.uncacheRoot(this.mixer.getRoot())}
}
