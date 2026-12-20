import {tune} from './tuning.js'
import * as T from 'three'
export class Rack{
 constructor(){this.reset()}
 reset(){this.firing=false;this.marks=[];this.queue=[];this.focus=null;this.progress=this.delay=0}
 track(target,dt,capacity){
 if(this.queue.length){this.focus=null;return false}
 this.marks=this.marks.filter(t=>t.hp>0&&t.visible!==false)
 this.focus=target
 if(!target)return false
 if(this.marks.length>=capacity){this.progress=0;return false}
 const n=this.marks.length
 const interval=n?Math.min(tune.missile.next,tune.missile.lock*.9)/(1+.32*(n-1)):tune.missile.lock
 this.progress+=dt/Math.max(.001,interval)
 if(this.progress<1-1e-6)return false
 this.marks.push(target);this.progress=0;return true
 }
 fire(){
 if(!this.marks.length||this.queue.length)return false
 const n=this.marks.length
 this.queue=this.marks.map((target,i)=>({target,slot:i,fan:n===1?0:2*i/(n-1)-1}))
 this.delay=this.progress=0;this.marks=[]
 return true
 }
 step(dt){
 if(!this.queue.length)return
 this.delay-=dt
 if(this.delay>1e-6)return
 this.delay+=tune.missile.delay
 return this.queue.shift()
 }
}
export function scatterDamage(distance){
 return tune.scatter.damage*(1-.84*T.MathUtils.smoothstep(distance,8,tune.scatter.fall))
}
// Time of closest approach of two projectiles over one simulation step.
const relative=new T.Vector3(),travel=new T.Vector3(),end=new T.Vector3()
export function interceptShots(shots,dt,duel,flash){
 for(let i=0;i<shots.length;i++){
 const a=shots[i]
 if(a.ttl===0)continue
 for(let j=i+1;j<shots.length;j++){
 const b=shots[j]
 if(b.ttl===0||a.bad===b.bad)continue
 const rail=a.railPower||b.railPower
 const missile=a.homing||b.homing
 if(!rail&&!missile&&!(a.bullet&&(b.bullet||b.shell||b.snow)||b.bullet&&(a.bullet||a.shell||a.snow)))continue
 relative.subVectors(a.m.position,b.m.position)
 travel.copy(a.v).multiplyScalar(a.rate).addScaledVector(b.v,-b.rate)
 const t=T.MathUtils.clamp(-relative.dot(travel)/(travel.lengthSq()||1),0,dt)
 const radius=(rail?5:missile?2.3:1.14)*(duel?.26:1)
 if(relative.addScaledVector(travel,t).lengthSq()>radius*radius)continue
 const point=end.copy(a.m.position).addScaledVector(a.v,a.rate*t).clone()
 if(missile&&!(a.homing&&b.homing)){
 const rocket=a.homing?a:b,round=a.homing?b:a
 // Scatter pellets lose most of their energy against rocket bodies.
 const damage=round.railPower?100:round.type==='scatter'?2:Math.max(8,round.damage||12)
 rocket.rocketHP=(rocket.rocketHP??12)-damage
 if(!round.railPower)round.ttl=0
 if(rocket.rocketHP<=0)rocket.ttl=0
 }else{
 if(!a.railPower)a.ttl=0
 if(!b.railPower)b.ttl=0
 }
 flash(point,!!rail)
 if(a.ttl===0)break
 }
 }
}
export function rails(root){
 const pool=[],geo=new T.CylinderGeometry(1,1,1,8).rotateX(Math.PI/2)
 function reset(){for(const r of pool)r.node.visible=false}
 function add(b){
 let r=pool.find(r=>!r.node.visible)
 if(!r){
 const node=new T.Group()
 for(const [size,color] of [[.29,0x0862ff],[.095,0x30caff],[.032,0xc6faff]]){
 const beam=new T.Mesh(geo,new T.MeshBasicMaterial({color,toneMapped:false,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 beam.scale.set(size,size,1);node.add(beam)
 }
 r={node};pool.push(r);root.add(node)
 }
 r.node.visible=true;r.start=b.m.position.clone();r.life=1;r.shot=b
 b.rail=r
 }
 function update(b){
 const r=b.rail
 if(!r||r.shot!==b)return
 r.life=1
 r.node.position.lerpVectors(r.start,b.m.position,.5)
 r.node.lookAt(b.m.position)
 r.node.scale.z=Math.max(.01,b.m.position.distanceTo(r.start))
 }
 function step(dt){
 for(const r of pool)if(r.node.visible){
 r.life-=dt
 if(r.life<=0){r.node.visible=false;continue}
 r.node.children.forEach((m,i)=>m.material.opacity=(i?.92:.25)*r.life**2)
 }
 }
 return {reset,step,add,update}
}
