import {tune} from './tuning.js'
import {Vector3, MathUtils} from 'three'
const {clamp}=MathUtils
// Velocities relative to the forward-moving combat plane.
export class Body{
 constructor(){
 this.v=new Vector3()
 this.swing=0;this.carry=this.active=this.brace=this.drop=this.stun=this.spin=0
 }
 impulse(x,y){
 this.v.set(x,y,0)
 this.carry=1
 }
 launch(x,y,reach,counter=false,drop=0,distance=reach){
 const axis=new Vector3(x,y,0).normalize()
 this.drop=Math.max(0,drop)
 const forward=this.v.dot(axis)
 // A strike keeps lateral drift. Reversing before braking costs reach.
 this.v.addScaledVector(axis,-forward).multiplyScalar(counter?.32:.82)
 const speed=clamp(29+this.drop*1.65+this.brace+forward*(forward<0?.68:.46),12,43)*tune.duel.speed
 this.v.addScaledVector(axis,speed)
 this.carry=1
 this.brace=0
 this.active=(reach+.6)/Math.max(speed,22)
 this.counter=counter
 // Sweep across the chord, preserving lateral drift and the incoming spin.
 const hand=Math.abs(axis.x)>.35?Math.sign(axis.x):Math.sign(-axis.y)
 const halfArc=(counter?.23:.56)*hand*tune.duel.swing
 this.sweepTime=clamp(distance,2.2,reach)/speed
 this.swing=-2*halfArc/this.sweepTime
 this.v.applyAxisAngle(new Vector3(0,0,1),halfArc)
 }
 step(pos,x,y,dt,wide,force=1){
 this.carry=Math.max(0,this.carry-dt/tune.duel.carry)
 this.active=Math.max(0,this.active-dt)
 this.stun=Math.max(0,this.stun-dt)
 this.spin*=Math.exp(-dt*5)
 const input=new Vector3(x,y,0).clampLength(0,1)
 if(this.active>0){
 if(this.sweepTime>0){
 const advance=Math.min(dt,this.sweepTime)
 this.v.applyAxisAngle(new Vector3(0,0,1),this.swing*advance*(1-.85*Math.abs(input.x*this.v.y-input.y*this.v.x)/Math.max(1,this.v.length())))
 this.sweepTime-=advance
 }
 this.v.addScaledVector(input,dt*(this.sweepTime>0?20:45))
 }else{
 const brake=Math.max(0,-input.dot(this.v))
 const power=1-.72*clamp(this.stun/.14,0,1)
 this.brace=Math.min(8,this.brace+dt*brake*3)
 // Drag and steering authority build continuously as the disc settles.
 const drift=MathUtils.smoothstep(this.carry,0,.88)
 this.v.multiplyScalar(Math.exp(-dt*((wide?4.4:3.25)-(wide?3.25:2.12)*drift)/tune.duel.carry))
 this.v.addScaledVector(input,dt*force*power*((wide?49:37)-13*drift+Math.min(25,brake*1.5)))
 if(!wide)this.v.y-=dt*(1.8+drift*2)
 }
 this.brace=Math.max(0,this.brace-dt*4)
 // A damped spring pulls both discs toward the shared centre.
 // Holding a direction still overcomes the restoring force at the edge.
 if(!wide){
 const pullingAway=pos.x*x>3||(pos.y-4.5)*y>2
 const spring=(this.active>0?.5:pullingAway?2:5.1)*tune.duel.spring
 this.v.x-=pos.x*dt*spring
 this.v.y-=(pos.y-4.5)*dt*spring
 }
 pos.addScaledVector(this.v,dt)
 for(const [axis,low,high] of [['x',wide?-8.5:-6.4,wide?8.5:6.4],['y',.65,8.35]]){
 const side=pos[axis]<low?-1:pos[axis]>high?1:0
 if(!side)continue
 const over=side*(pos[axis]-(side<0?low:high))
 // A magnetic restoring force cushions the edge instead of stopping instantly.
 this.v[axis]-=side*dt*(over*320+Math.max(0,side*this.v[axis])*14)
 this.active=0
 if(over>.82){
 pos[axis]=(side<0?low:high)+side*.82
 if(this.v[axis]*side>0)this.v[axis]*=-.38
 }
 }
 }
 chase(pos,target,dt){
 const accel=target.clone().sub(pos).multiplyScalar(9).addScaledVector(this.v,-4.5).clampLength(0,39*tune.fighter.step)
 this.v.addScaledVector(accel,dt)
 pos.addScaledVector(this.v,dt)
 }
}

// Equal-mass impulse along the line of centres. Tangential motion survives
// contact and a small friction impulse converts slip into a visible roll.
export function collide(a,b,p,r){
 const n=r.clone().sub(p)
 const distance=n.length()
 if(distance>=1.03)return null
 if(distance<.0001)n.set(1,0,0)
 else n.divideScalar(distance)
 const separation=(1.03-distance)*.5
 p.addScaledVector(n,-separation);r.addScaledVector(n,separation)
 const va=a.v.dot(n),vb=-b.v.dot(n),closing=va+vb
 if(closing<=0)return null
 const attackA=a.active>0&&va>0,attackB=b.active>0&&vb>0
 const strike=attackA||attackB
 const equal=attackA&&attackB&&Math.abs(va-vb)<3
 const own=attackA&&(!attackB||va>vb)
 const tangent=new Vector3(-n.y,n.x,0)
 const slip=a.v.clone().sub(b.v).dot(tangent)
 const impulse=closing*(strike?.88:.73)*tune.duel.impact
 const friction=clamp(slip*.08,-impulse*.15,impulse*.15)
 a.v.addScaledVector(n,-impulse).addScaledVector(tangent,-friction)
 b.v.addScaledVector(n,impulse).addScaledVector(tangent,friction)
 if(strike||closing>7){
 a.carry=b.carry=1
 a.spin=clamp((slip*.04+n.x*.48),-1,1);b.spin=-a.spin
 a.stun=own?.04:.16;b.stun=own?.16:.04
 }
 if(strike)a.active=b.active=0
 return {own,equal,mutual:attackA&&attackB,strike,closing,force:clamp(impulse*.8,3,30)}
}



