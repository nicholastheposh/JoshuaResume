import {tune} from './tuning.js'
import {alpine} from './canyon.js'
import {elevation} from './range.js'
import {Vector3,MathUtils} from 'three'
import {center,bed,shelf,wall} from './canyon.js'
const {clamp,damp}=MathUtils
const up=new Vector3(0,1,0)
export class Pursuit{
 constructor(){
 this.velocity=new Vector3(0,0,-20)
 this.age=this.evade=this.miss=this.rebound=0
 this.committed=this.diving=false
 this.startY=0
 }
 fly(r,p,dt,rushVelocity=null){
 this.age+=dt
 this.grinding=false
 const d=-r.z,t=this.age
 // Weave across the pilot's route, turn back, then make a close pass.
 const lead=clamp(174-12*t,0,166)
 const dest=-p.z+lead+23*Math.sin(t*.74)
 const target=new Vector3((alpine?p.x:center(dest))+Math.sin(t*1.14)*Math.min(31,lead*.24+6),
 (alpine?p.y:shelf(dest)+24)+12*Math.sin(t*.84),-dest)
 if(!this.diving)target.y=MathUtils.lerp(target.y,p.y+4*Math.cos(t),MathUtils.smoothstep(t,6,12))
  const closing=MathUtils.smoothstep(t,7,13)
 if(!this.diving){
 target.x=MathUtils.lerp(target.x,p.x+Math.sin(t*1.7)*6,closing)
 target.z=MathUtils.lerp(target.z,p.z-6,closing)
 }
 const rush=rushVelocity&&!this.diving
 if(rush){
 const lead=Math.min(1,p.distanceTo(r)/tune.rammer.speed)*tune.rammer.lead
 target.copy(p).addScaledVector(rushVelocity,lead)
 }
 if(!this.diving&&(!rush||r.y<p.y-16)){
 if(this.cover?.hp>0&&this.hideUntil>t&&p.distanceTo(r)>55){
 const away=this.cover.position.clone().sub(p).normalize()
 const tangent=away.clone().cross(up).normalize()
 target.copy(this.cover.position).addScaledVector(away,30)
 .addScaledVector(tangent,Math.sin(t*1.7)*24)
 target.y+=Math.sin(t*1.3)*8
 }else if(r.y<p.y-9||this.climbing&&r.y<p.y+6){
 this.climbing=true
 const side=r.x<center(d)?-1:1
 let edge=wall(d,r.y-bed(d),side)-side*3
 if(alpine){
 edge=r.x
 for(const s of [-1,1]){
 let x=r.x
 for(let i=1;i<=60;i++){
 x+=s*5
 if(elevation(x,d)>r.y-9){if(edge===r.x||Math.abs(x-r.x)<Math.abs(edge-r.x))edge=x;break}
 }
 }
 if(edge===r.x)edge=p.x
 }
 const grinding=Math.abs(edge-r.x)<6&&(!alpine||elevation(r.x,d)>=r.y-12)
 this.grinding=grinding
 target.set(edge,r.y+(grinding?32:0),r.z-12)
 }else{this.climbing=false;target.y=Math.max(target.y,p.y+3)}
 }
 let desired=target.sub(r).multiplyScalar(rush?5:1.6+closing*2).clampLength(0,rush?tune.rammer.speed:tune.fighter.speed+closing*54)
 if(this.diving)desired.multiplyScalar(.52)
 if(!this.committed)this.velocity.lerp(desired,1-Math.exp(-dt*tune.fighter.turn))
 if(this.evade>0){
 this.evade-=dt
 this.velocity.addScaledVector(this.escape,dt*64)
 }
 r.addScaledVector(this.velocity,dt)
 const l=-r.z,h=r.y-bed(l)
 r.x=clamp(r.x,wall(l,h,-1)+3,wall(l,h,1)-3)
 r.y=alpine?Math.max(r.y,elevation(r.x,l)+7):clamp(r.y,bed(l)+7,shelf(l)+262)
 }
 guide(air,p,r,k,dt,locked){
 const delta=r.clone().sub(p),range=delta.length()
 this.miss=Math.max(0,this.miss-dt)
 if(!locked||!k.shift){this.diving=false;this.committed=false;this.spent=false}
 if(!locked||!k.shift||this.spent||this.miss>0)return
 const direction=delta.normalize()
 let bearing=Math.atan2(direction.x,-direction.z)
 const error=bearing-air.yaw
 air.yaw+=Math.atan2(Math.sin(error),Math.cos(error))*(1-Math.exp(-dt*8))
 air.pitch=damp(air.pitch,Math.asin(direction.y),8,dt)
 if(!k.shift||this.rebound>0)return
 air.grip=0;air.cool=.4
 if(!this.diving&&p.y-r.y>=tune.duel.height){
 this.cue=0;this.diving=true;this.startY=p.y
 }
 const strafe=Number(k.d||0)-Number(k.a||0)
 if(!this.committed){
 let predicted=delta.clone().multiplyScalar(range).addScaledVector(this.velocity,Math.min(.7,range/84)).normalize()
 air.v.lerp(predicted.multiplyScalar(this.diving?tune.duel.dive:tune.duel.pursue),1-Math.exp(-dt*5))
  if(this.diving&&range<73&&!this.cue){
 this.cue=r.x>center(-r.z)?-1:1
 }
 if(this.diving&&range<39){
 this.committed=true
 this.escape=new Vector3().crossVectors(direction,up)
 if(this.escape.lengthSq()<.05)this.escape.copy(air.right)
 this.escape.normalize().multiplyScalar(this.cue)
 this.evade=.18
 air.v.copy(direction).multiplyScalar(tune.duel.dive*81/88).add(this.velocity)
 this.initialVy=air.v.y
 this.axis=direction.clone()
 this.duration=1.12
 }
 }
 if(this.committed){
 this.duration-=dt
 air.v.y=this.initialVy
 if(strafe===this.cue){
 const lead=r.clone().sub(p).addScaledVector(this.velocity,p.distanceTo(r)/80)
 air.v.lerp(lead.normalize().multiplyScalar(tune.duel.dive*84/88),1-Math.exp(-dt*13))
 this.initialVy=air.v.y
 }else air.v.addScaledVector(air.right,strafe*dt*12)
 if(this.duration<=0||delta.dot(this.axis)<-.08){
 this.miss=1.35;this.spent=true;this.diving=this.committed=false
 air.pitch=Math.atan2(air.v.y,Math.hypot(air.v.x,air.v.z))
 air.yaw=Math.atan2(air.v.x,-air.v.z)
 return 'miss'
 }
 }
 }
 strike(air,p,r){
 if(!this.diving||p.distanceTo(r)>4.6||air.v.y>=-4)return false
 this.diving=this.committed=false;this.spent=true
 this.rebound=1
 this.apex=this.startY+12
 air.v.set(0,51,-30);air.pitch=.36;air.cool=.65
 return true
 }
 rise(air,p,dt){
 if(!this.rebound)return
 const remaining=this.apex-p.y
 if(remaining<.6){this.rebound=0;return}
 air.v.y=clamp(Math.sqrt(2*30*remaining),8,66)
 air.pitch=damp(air.pitch,.23,4,dt)
 }
}






