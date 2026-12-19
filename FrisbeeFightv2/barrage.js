import {Vector3 as V} from 'three'

export function scatterIncoming(shots,p,flight,radius=90){
 let count=0
 for(const b of shots){
 if(!b.bad||!b.homing||b.ttl<=0)continue
 const away=b.m.position.clone().sub(p)
 const range=flight?radius:12,d=away.length()
 if(d>=range)continue
 const t=Math.max(0,(d/range-.22)/.78)
 const strength=1-t*t*(3-2*t)
 const heading=b.v.clone()
 const a=2.4*(count++)+Math.random()*.6
 if(!away.lengthSq())away.set(1,0,0)
 away.normalize()
 if(flight){
 const tangent=away.clone().cross(Math.abs(away.y)>.95?new V(1,0,0):new V(0,1,0)).normalize()
 tangent.applyAxisAngle(away,a)
 b.v.copy(away).addScaledVector(tangent,1.45).normalize()
 }else b.v.copy(away).applyAxisAngle(new V(0,0,1),Math.sin(a)*1.1)
 b.v.lerpVectors(heading,b.v,strength).normalize()
 b.scatterTime=.5*strength
 b.disoriented=strength>.58
 b.ttl=Math.max(b.ttl,b.life+b.scatterTime+.01)
 b.scatterSpeed=flight?Math.max(48,b.rate):12
 }
 return count
}

export function catchesRocket(rider){
 rider.catches=((rider.catches||0)+1)%4
 return rider.catches!==0
}

// Both daughters inherit their parent's age so each stage fires once.
export function forkShell(b){
 if(!b.shell||b.split>=2||b.life<b.splitAt)return null
 const up=new V(0,1,0),right=b.v.clone().cross(up)
 if(right.lengthSq()<.001)right.set(1,0,0)
 right.normalize()
 const axis=b.split?right:right.clone().cross(b.v).normalize()
 const spread=b.split?.125:.095
 const second=b.v.clone().addScaledVector(axis,-spread).normalize()
 b.v.addScaledVector(axis,spread).normalize()
 b.split++;b.splitAt*=2
 b.m.scale.multiplyScalar(.79)
 return {...b,m:b.m.clone(),v:second,history:[]}
}

// A point-defense burst gets one attempt per inbound rocket. More time
// in the open gives the battery a better firing solution.
export function interception(range,lockRange,rate,baseRate,percent){
 const exposure=Math.max(0,Math.min(1,(range-36)/Math.max(1,lockRange-36)))
 return Math.min(.95,percent/100*exposure**1.18*baseRate/Math.max(1,rate))
}
