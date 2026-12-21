import {tune} from './tuning.js'
import * as T from 'three'
import {grade,elevation} from './range.js'
import {makeYeti,perch,animateYeti,reach} from './yeti.js'

export function summit(zone){
 const gate=new T.Group()
 zone.add(gate)
 gate.position.set(0,grade(7000),-7000)
 const ice=new T.MeshStandardMaterial({color:0x90dcef,flatShading:true,metalness:.25,roughness:.19})
 const stone=new T.MeshStandardMaterial({color:0x253d58,flatShading:true})
 const glow=new T.MeshBasicMaterial({color:0xff9d3a,toneMapped:false})
 const veil=new T.Mesh(new T.PlaneGeometry(400,700,1,1),new T.ShaderMaterial({
 transparent:true,side:T.DoubleSide,depthWrite:false,uniforms:{time:{value:0}},
 vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 st;uniform float time;
 void main(){float s=st.x*25.+sin(13.*st.y+time)+sin(25.*st.y-time*.7)*.6;
 float v=pow(.5+.5*cos(s*3.+time*2.),8.);
 gl_FragColor=vec4(.36,.79,1.,(.14+.43*v)*(1.-smoothstep(.24,1.,st.y)));}`
 }))
 veil.position.y=350;gate.add(veil)
 for(const side of [-1,1]){
 for(let j=0;j<8;j++){
 const h=95+j*31+26*Math.sin(j*8)
 const spire=new T.Mesh(new T.ConeGeometry(25+j,h,6),j%2?ice:stone)
 spire.position.set(side*(159+15*j),h*.43,-j*10)
 spire.rotation.z=side*(.16+.13*Math.cos(j))
 gate.add(spire)
 }
 for(let j=0;j<9;j++){
 const marker=new T.Mesh(new T.OctahedronGeometry(4),glow)
 marker.scale.y=2.4;marker.position.set(side*(147-j*3),23+j*19,3);gate.add(marker)
 }
 }
 const brass=new T.MeshStandardMaterial({color:0xc78539,metalness:.48,roughness:.38})
 // The city gate repeats the metalwork of the airships. Each seal
 // corresponds to one guard, in the same order as the HUD.
 const seals=[]
 for(const side of [-1,1]){
 for(const [y,r,h,m] of [[40,25,84,stone],[91,29,13,brass],[143,19,102,stone],[193,22,9,brass],[217,15,40,stone]]){
 const pier=new T.Mesh(new T.CylinderGeometry(r*.84,r,h,8),m)
 pier.position.set(side*169,y,7);gate.add(pier)
 }
 const lamp=new T.Mesh(new T.OctahedronGeometry(14),glow)
 lamp.position.set(side*169,251,7);lamp.scale.y=1.78;gate.add(lamp)
 }
 for(let i=-1;i<=1;i++){
 const seal=new T.Group();gate.add(seal);seals.push(seal)
 seal.position.set(i*82,158-28*Math.abs(i),12)
 for(const [r,thick,mat] of [[32,3,stone],[29,1.6,brass],[22,1,glow]]){
 seal.add(new T.Mesh(new T.TorusGeometry(r,thick,8,40),mat))
 }
 const rune=new T.Mesh(new T.OctahedronGeometry(12),glow)
 rune.scale.y=1.52;seal.add(rune)
 for(let n=0;n<8;n++){
 const a=n*Math.PI/4
 const tooth=new T.Mesh(new T.BoxGeometry(6,12,6),brass)
 tooth.position.set(Math.sin(a)*32,Math.cos(a)*32,0);tooth.rotation.z=-a;seal.add(tooth)
 }
 }
 const shadows=[]
 const guards=[-1,0,1].map((s,i)=>{
 const a=makeYeti(zone,i+20)
 const shadow=new T.Mesh(new T.PlaneGeometry(36,36).rotateX(-Math.PI/2),new T.ShaderMaterial({
 transparent:true,depthWrite:false,uniforms:{darkness:{value:.35}},
 vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 st;uniform float darkness;void main(){gl_FragColor=vec4(.05,.11,.21,darkness*(1.-smoothstep(.09,.5,length(st-.5))));}`
 }))
 zone.add(shadow);shadows.push(shadow)
 a.guard=true;a.model.scale.setScalar(2.8)
 const snow=a.ball.clone();a.arms[0].hand.add(snow);a.other=snow
 for(let j=-2;j<=2;j++){
 const spike=new T.Mesh(new T.ConeGeometry(.54,2.6-Math.abs(j)*.41,5),ice)
 spike.position.set(j*.75,2.37,1.02);spike.rotation.z=-j*.25;a.head.add(spike)
 }
 for(const {elbow} of a.arms){
 const cuff=new T.Mesh(new T.CylinderGeometry(1.55,1.45,.82,10),stone)
 cuff.position.y=-1.98;elbow.add(cuff)
 const band=new T.Mesh(new T.TorusGeometry(1.53,.106,6,12),glow)
 band.rotation.x=Math.PI/2;band.position.y=-2;elbow.add(band)
 }
 return a
 })
 let active=false,age=0,turn=0,leapIn=0
 function reset(){
 active=false;age=turn=0;leapIn=2.6
 veil.visible=true;glow.color.setHex(0xff9d3a)
 for(const shade of shadows)shade.visible=false
 for(const seal of seals)seal.visible=true
 for(const a of guards){a.model.visible=false;a.hp=0}
 }
 reset()
 function begin(){
 active=true
 guards.forEach((a,i)=>{
 const x=(i-1)*113,d=i===1?6820:6700+i*25
 perch(a,{x,d,r:0,s:i?1:-1})
 a.hp=a.max=tune.guard.hp;a.cool=.08+i*.17;a.position.y+=7
 a.bearing=0;a.spawn=i*.26;a.base=elevation(x,d);a.cast=0
 })
 }
 const remaining=()=>active?guards.filter(a=>a.hp>0).length:3
 function tick(p,air,dt,t,shoot,hit,grab){
 gate.visible=-p.z>4850
 veil.material.uniforms.time.value=t
 for(const [i,seal] of seals.entries()){
 const guard=guards[i],shade=shadows[i]
 shade.visible=active&&guard.hp>0&&guard.model.visible
 if(shade.visible){
 const pos=guard.model.position
 const h=elevation(pos.x,-pos.z)
 shade.position.set(pos.x,h+.39,pos.z)
 shade.material.uniforms.darkness.value=.48/(1+Math.max(0,pos.y-h)*.026)
 }
 seal.visible=!active||guard.hp>0
 seal.rotation.z=t*(i===1?-.16:.16)
 seal.position.y=158-28*Math.abs(i-1)+5*Math.sin(i*2+t)
 }
 if(!active&&-p.z>=6440)begin()
 if(!active)return
 age+=dt
 if(!remaining()){veil.visible=false;glow.color.setHex(0x64ffe7);return}
 if(-p.z<6030)return
 leapIn-=dt
 if(leapIn<0){
 for(let i=0;i<3;i++){
 const a=guards[turn++%3]
 if(!a.hp||a.leap||a.land||a.rest>0||a.bearing>.56||a.model.position.distanceTo(p)>reach(a))continue
 a.leap={time:-.52,from:a.model.position.clone()};a.cast=0
 leapIn=tune.guard.leap;break
 }
 }
 for(const a of guards){
 if(!a.hp||age<a.spawn)continue
 const rise=T.MathUtils.smootherstep(age-a.spawn,0,.65)
 if(rise<1){
 a.model.visible=true;a.model.position.y=a.base-30*(1-rise)
 a.position.copy(a.model.position);a.position.y+=13
 a.land=.13;a.ball.visible=a.other.visible=false
 }
 // Flank on the surface between attacks. Limit actual distance along
 // the slope so a cliff cannot turn a short step into a vertical snap.
 if(rise===1&&!a.leap&&!a.land){
 const q=a.model.position
 const x=T.MathUtils.clamp(p.x+(a.index-21)*74,-335,335)
 const z=T.MathUtils.clamp(p.z-65,-6920,-6340)
 const step=new T.Vector3(x-q.x,0,z-q.z).clampLength(0,dt*(a.pace||1)*tune.guard.climb)
 const next=q.clone().add(step)
 next.y=elevation(next.x,-next.z)
 const length=next.distanceTo(q)
 if(length>dt*(a.pace||1)*tune.guard.climb*1.24){
 next.lerpVectors(q,next,dt*(a.pace||1)*tune.guard.climb*1.24/length)
 next.y=elevation(next.x,-next.z)
 }
 if(next.distanceTo(q)<=dt*(a.pace||1)*tune.guard.climb*1.27)q.copy(next)
 a.bound=length>.01?.6*Math.abs(Math.sin(age*7+a.index)):0
 }else a.bound=0
 animateYeti(a,p,air,dt,t,shoot,hit,grab)
 }
 }
 function barrier(p,air){
 if(!active)return false
 const open=!remaining()
 const aligned=Math.abs(p.x)<134&&p.y>=grade(7000)+10
 if(open&&aligned&&-p.z>=7000)return true
 if(-p.z>6900&&(!open||!aligned)){
 const pressure=T.MathUtils.smoothstep(-p.z,6900,6995)
 air.v.z=Math.max(air.v.z,-85+115*pressure)
 if(-p.z>=6995){p.z=-6995;air.v.z=26}
 }
 return false
 }
 return {guards,reset,tick,barrier,remaining,get active(){return active}}
}
