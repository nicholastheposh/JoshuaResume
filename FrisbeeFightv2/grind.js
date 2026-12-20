import {tune} from './tuning.js'
import {Vector3,MathUtils} from 'three'
const {clamp,damp}=MathUtils
const up=new Vector3(0,1,0)
export function grindLaunchPower(air){
 const v=air.v,speed=v.length()
 const angle=clamp(Math.asin(clamp(v.y/Math.max(speed,.1),-1,1)),0,Math.PI/6)
 return (air.settings??tune).terrain.jump*(22+angle*39+Math.min(speed,70)*.13+Math.min(air.chain,2.2)*8)
}
export const goldenGrindReady=air=>!!air.goldReady&&air.goldElapsed<=(air.settings??tune).terrain.goldWindow
export function wallContact(air,n,gap,k,dt,canRide=true){
 const v=air.v,speed=v.length(),into=-v.dot(n),last=air.grip
 const corner=last&&air.face&&air.face.dot(n)<.88
 const steering=air.right.dot(n)*(Number(k.d||0)-Number(k.a||0))
 const kick=!!last&&k[' ']
 const outward=steering>.2||k.w&&air.aim.dot(n)>.52
 const result={enter:false,exit:false,bounce:false,kick:false}
 function release(){
 air.grip=air.chain=0;air.face=null;air.goldReady=false;air.goldElapsed=0;air.goldSpent=false;result.exit=!!last
 }
 if(kick){
 const power=grindLaunchPower(air)
 result.golden=result.timed=goldenGrindReady(air)
 release();air.cool=.48;result.kick=true
 v.addScaledVector(n,Math.max(0,into+14))
 v.y=Math.max(v.y,power)
 air.recovery=.45;air.recoverySpeed=power/.45
 return result
 }
 if(last&&(corner||outward||into< -8||gap>1.46)){
 release();air.cool=.22
 if(!corner&&outward)v.addScaledVector(n,Math.max(0,into+9))
 }
 const reach=air.grip?1.46:air.down?1.45:.9
 if(gap>reach){release();return result}
 // Hard contacts shed only the normal component. No resources other
 // than boost are touched, and the short separation permits a re-entry.
 if(into>Math.max(4,speed*.78)&&air.cool<=0&&!air.grip){
 v.addScaledVector(n,into+clamp(into*.19,3,9))
 release();air.cool=.17;air.down=false;result.bounce=true
 return result
 }
 if(!canRide||air.cool>0||into< -2&&!air.grip&&!air.down||k[' ']&&!air.down){
 if(into>0)v.addScaledVector(n,into)
 release();return result
 }
 const flat=new Vector3().crossVectors(up,n)
 if(flat.lengthSq()<.002){release();return result}
 flat.normalize()
 if(flat.dot(v)<0)flat.negate()
 const climb=up.clone().addScaledVector(n,-n.y).normalize()
 const targeting=k.track&&!k.w
 const pitch=k.w?air.pitch:Math.max(0,targeting?0:air.pitch)
 const requested=clamp(pitch,-1.15,1.16)
 const excess=Math.max(0,requested-Math.PI/6)
 const along=Math.max(1,flat.dot(v))
 const inclination=Math.atan2(v.dot(climb),along)
 const target=damp(inclination,requested+(pitch>=0?Math.max(0,.09-pitch):0),7,dt)
 const angle=k.w&&pitch<-.05?target:Math.max(0,target)
 const turnSpeed=Math.hypot(along,v.dot(climb))
 const rate=excess>0?-Math.min(32,excess*60):(air.settings??tune).terrain.accel
 let next=clamp(Math.max(turnSpeed,.84*speed)+rate*dt,air.down?16:8,Math.max((air.settings??tune).terrain.max,turnSpeed))
 if(!last){air.goldReady=false;air.goldElapsed=0;air.goldSpent=false}
 if(!air.goldSpent&&next>=(air.settings??tune).terrain.goldSpeed){
 if(!air.goldReady){air.goldReady=true;air.goldElapsed=0;result.gold=true}
 else air.goldElapsed+=dt
 if(air.goldElapsed>(air.settings??tune).terrain.goldWindow){air.goldReady=false;air.goldSpent=true}
 }
 if(air.goldSpent){
 air.goldElapsed+=dt
 next=Math.max(8,Math.min(next,turnSpeed-(air.settings??tune).terrain.goldDrag*dt))
 }
 v.copy(flat).multiplyScalar(Math.cos(angle)*next).addScaledVector(climb,Math.sin(angle)*next)
 air.face=n.clone();air.grip=n.x<0?1:-1
 air.chain+=dt;air.down=false;air.limit=Math.min(51,air.limit+dt*15)
 result.enter=!last
 return result
}
