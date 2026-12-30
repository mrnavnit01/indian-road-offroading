import {mapId} from './Maps'
import * as T from 'three'
import {cloudNoise} from './Textures'
import {reflection} from './Assets'
import {rng} from './types'
const vshader=`
varying vec3 ray;
void main(){
 ray=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fshader=`
varying vec3 ray;
uniform vec3 horizon,zenith,sunDir,sunColor;
uniform float daylight,time,cloudCover;
uniform sampler2D noiseMap;
void main(){
 vec3 d=normalize(ray);
 float y=max(.0,d.y);
 vec3 col=mix(horizon,zenith,1.-exp(-y*3.4));
 float rad=distance(sunDir,d);
 vec2 uv=(d.xz/(y+.075))*.104+vec2(time*.00075,.04);
 float clouds=texture2D(noiseMap,uv).r*.79+texture2D(noiseMap,uv*3.17).r*.21;
 float bands=smoothstep(.40,.59,clouds+cloudCover)*smoothstep(0.,.105,y);
 vec3 cloud=mix(horizon,vec3(1.0,.974,.908),.54);
 cloud=mix(cloud,zenith*.71,smoothstep(.5,.77,clouds));
 col=mix(col,cloud*(.22+daylight*.82),bands*.79);
 float shine=exp(-rad*4.4)*.83+exp(-rad*17.)*.52+exp(-rad*77.)*.76;
 col+=sunColor*shine;
 col=mix(col,vec3(1.,.986,.89),1.-smoothstep(.030,.032,rad));
 float stars=fract(sin(dot(floor(d.xy*811.),vec2(54.4,23.9)))*4222.);
 if(daylight<.1&&stars>.997&&y>.13)col+=.7;
 gl_FragColor=vec4(pow(max(col,vec3(0.)),vec3(2.2)),1.);
 #include <colorspace_fragment>
}`
export class Atmosphere{
 sky:T.Mesh<T.SphereGeometry,T.ShaderMaterial>
 sun=new T.DirectionalLight()
 hemi=new T.HemisphereLight()
 fog=new T.FogExp2(0xffd295,.0065)
 env?:T.WebGLRenderTarget
 hdr?:T.WebGLRenderTarget
 dead=false
 dispose(){this.dead=true;this.env?.dispose();this.hdr?.dispose()}
 layers:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>[]=[]
 rays:T.Mesh[]=[]
 sunOffset=new T.Vector3()
 weather=0
 envWeather=-1;envSize=0
 constructor(public scene:T.Scene, public renderer:T.WebGLRenderer){
  const mat=new T.ShaderMaterial({uniforms:{noiseMap:{value:cloudNoise()},sunDir:{value:new T.Vector3()},horizon:{value:new T.Vector3()},sunColor:{value:new T.Vector3()},zenith:{value:new T.Vector3()},daylight:{value:1},cloudCover:{value:0},time:{value:0}},vertexShader:vshader,fragmentShader:fshader,depthWrite:false,side:T.BackSide})
  this.sky=new T.Mesh(new T.SphereGeometry(1850,40,24),mat)
  this.sky.frustumCulled=false;this.sky.renderOrder=-100
  scene.add(this.sky,this.sun,this.sun.target,this.hemi)
  scene.fog=this.fog
  const cam=this.sun.shadow.camera
  Object.assign(cam,{left:-19,right:19,top:19,bottom:-19,near:.8,far:135});cam.updateProjectionMatrix()
  this.sun.castShadow=true;this.sun.shadow.normalBias=.021;this.sun.shadow.bias=-.00027;this.sun.shadow.radius=2.3
  this.ridges()
  this.godRays()
  this.configure(0,0)
  void reflection(renderer,()=>this.dead).then(map=>{
   if(!map)return
   if(this.dead){map.dispose();return}
   this.hdr=map;this.scene.environment=map.texture;this.env?.dispose();this.env=undefined
  }).catch(()=>console.warn('Using procedural sky reflections'))
 }
 ridges(){
  const rand=rng(162),N=280
  for(let j=0;j<4;j++){
   const positions=[],colors=[],idx=[],r=1100-j*150
   for(let i=0;i<=N;i++){
    const a=i/N*Math.PI*2
    const relief=.15-j*.028+Math.sin(a*5+1.4*j)*.032+Math.cos(a*9+j)*.016+.008*Math.sin(a*18+j*.7)
    const top=r*relief
    for(let k=0;k<=6;k++){
     const x=(r-13*k)*Math.sin(a),z=(r-13*k)*Math.cos(a)
     positions.push(x,top-k*(top+86)/6,z)
     const shade=.94+.1*Math.sin(a*29+j)+rand()*.047+.057*k
     colors.push(shade,shade,shade)
     if(i<N&&k<6){const n=i*7+k;idx.push(n,n+7,n+1,n+1,n+7,n+8)}
    }
   }
   const geo=new T.BufferGeometry();geo.setIndex(idx)
   geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,fog:false,toneMapped:false,side:T.DoubleSide}))
   mesh.renderOrder=-90+j;this.scene.add(mesh);this.layers.push(mesh)
  }
 }
 configure(w:number,q:number){
  this.weather=w;const dawn=w===4;if(dawn)w=0;this.sunOffset.set(.45,[.58,1.14,1.96,.71][w],.76).normalize().multiplyScalar(64)
  const u=this.sky.material.uniforms
  const [h,z,c]=[[0xe8b07a,0x1e4c7a,0xffa65c],[0x8fa1a8,0x35474f,0x55646b],[0xb8d4e8,0x2768a8,0xfff2d2],[0x1f3554,0x050e24,0x243052]][w]
  const vec=(n:number)=>new T.Vector3((n>>16)/255,(n>>8&255)/255,(n&255)/255)
  u.horizon.value=vec(h);u.zenith.value=vec(z);u.sunColor.value=vec(c)
  u.sunDir.value.set(-.372,[.30,.72,1.35,.51][w],.876).normalize()
  u.daylight.value=[1,.74,1,0][w];u.cloudCover.value=[-.01,.22,-.03,-.12][w]
  this.fog.color.setHex([0xcbb092,0x8a9c9f,0xc2d4e0,0x162233][w]);this.fog.density=[.0024,.0048,.002,.0042][w]*[1.1,1,.8,.6][q]
  const ridge=[[0xc8a484,0xa38771,0x7d6d60,0x58534b],[0x8b9ea6,0x6f838f,0x4d606c,0x344650],[0x9fb8c7,0x819db0,0x627f91,0x4a6470],[0x1c2f4d,0x172640,0x121e33,0x0d1626]][w]
  this.layers.forEach((a,i)=>a.material.color.setHex(ridge[i]))
  this.sun.color.setHex([0xffd8a6,0xdce8eb,0xfff6e3,0x9fb6d4][w]);this.sun.intensity=[3.35,1.65,3.05,.45][w]
  this.hemi.color.setHex([0xd8eeff,0xe0f2ff,0xd2ecff,0x8fbaff][w]);this.hemi.groundColor.setHex([0xb8a17e,0x6e7d78,0xb6ad93,0x454944][w]);this.hemi.intensity=[1.38,1.52,1.42,.52][w]
  const res=Math.min(this.renderer.capabilities.maxTextureSize,[1024,2048,2048,4096][q])
  const extent=[11,18,24,38][q],cam=this.sun.shadow.camera
  Object.assign(cam,{left:-extent,right:extent,top:extent,bottom:-extent});cam.updateProjectionMatrix()
  this.sun.shadow.radius=1.32;this.sun.shadow.normalBias=.014
  if(this.sun.shadow.mapSize.x!==res||this.sun.shadow.mapSize.y!==res){
   this.sun.shadow.mapSize.set(res,res);this.sun.shadow.map?.dispose();this.sun.shadow.map=null
  }
  this.renderer.toneMappingExposure=[.99,.96,.98,.94][w]
  this.scene.environmentIntensity=w===3?.32:w===1?.68:.88
  if(dawn){u.horizon.value=vec(0xc6a4a1);u.zenith.value=vec(0x597187);u.sunColor.value=vec(0xd29474);u.sunDir.value.set(-.7,.15,.7).normalize();this.sun.intensity=1.9;this.sun.color.setHex(0xffc3a6);this.sunOffset.set(-36,18,53);this.fog.color.setHex(0xb6a5a5)}
  if(mapId===2){this.fog.color.setHex(0xc4d3d9);this.fog.density*=1.2}else if(mapId===3){this.fog.color.setHex(0xc7a67b)}
  if(this.hdr)return
  const envSize=q===3?512:q===2?256:128
  if(this.env&&this.envWeather===this.weather&&this.envSize===envSize)return
  this.envWeather=this.weather;this.envSize=envSize
  const temp=new T.Scene(),sky=this.sky.clone()
  sky.position.set(0,0,0);temp.add(sky)
  const pmrem=new T.PMREMGenerator(this.renderer)
  this.env?.dispose()
  this.env=pmrem.fromScene(temp,q>=2?0:.03,.1,1000,{size:envSize})
  this.scene.environment=this.env.texture

  pmrem.dispose()
 }
 godRays(){
  const geo=new T.PlaneGeometry(55,220)
  const mat=new T.MeshBasicMaterial({color:0xffe4b3,transparent:true,opacity:.045,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})
  for(let i=0;i<3;i++){
   const ray=new T.Mesh(geo,mat)
   ray.rotation.set(0.18,0.4+i*0.55,-0.28)
   ray.renderOrder=-50
   this.scene.add(ray)
   this.rays.push(ray)
  }
 }
 update(t:number,pos:T.Vector3,cam:T.Camera){
  this.sky.material.uniforms.time.value=t;this.sky.position.copy(cam.position)
  for(const layer of this.layers)layer.position.copy(cam.position).setY(cam.position.y*.27)
  const showRays=this.weather===0||this.weather===2||this.weather===4
  for(let i=0;i<this.rays.length;i++){
   const ray=this.rays[i];ray.visible=showRays
   if(showRays){ray.position.set(cam.position.x-120+i*125,cam.position.y+95,cam.position.z+190+i*40)}
  }
  this.sun.target.position.copy(pos)
  this.sun.position.copy(pos).add(this.sunOffset)
 }
}
