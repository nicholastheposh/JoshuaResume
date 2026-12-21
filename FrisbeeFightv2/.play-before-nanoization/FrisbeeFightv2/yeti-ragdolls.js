import * as T from 'three'
import {elevation} from './range.js'
export function yetiRagdolls(root){
 const bodies=[]
 function drop(a,impact){
  if(!a?.model)return
  const model=a.model.clone(true),j=a.leap
  model.visible=true
  const velocity=j?.v?j.v.clone():new T.Vector3()
  if(j?.v)velocity.y-=2*(j.gravity||48)*Math.max(0,j.time)
  if(impact)velocity.addScaledVector(impact,13)
  velocity.y=Math.min(velocity.y,12)
  root.add(model)
  bodies.push({model,velocity,spin:new T.Vector3(2+Math.random()*3,1,2+Math.random()*3),age:0})
 }
 function tick(dt){
  for(let i=bodies.length-1;i>=0;i--){
   const b=bodies[i];b.age+=dt;b.velocity.y-=48*dt
   b.model.position.addScaledVector(b.velocity,dt)
   b.model.rotation.x+=b.spin.x*dt;b.model.rotation.y+=b.spin.y*dt;b.model.rotation.z+=b.spin.z*dt
   const floor=elevation(b.model.position.x,-b.model.position.z)+2
   if(b.model.position.y<floor){
    b.model.position.y=floor
    b.velocity.y=Math.abs(b.velocity.y)*.18;b.velocity.x*=Math.exp(-5*dt);b.velocity.z*=Math.exp(-5*dt)
    b.spin.multiplyScalar(Math.exp(-5*dt))
    if(b.spin.length()<.12){b.model.rotation.z=Math.PI/2;b.model.rotation.x=0}
   }
   if(b.age>7){root.remove(b.model);bodies.splice(i,1)}
  }
 }
 function reset(){for(const b of bodies)root.remove(b.model);bodies.length=0}
 return {drop,tick,reset}
}
