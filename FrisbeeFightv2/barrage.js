import {Vector3 as V} from 'three'

export function scatterIncoming(shots,p,flight){
 let count=0
 for(const b of shots){
 if(!b.bad||!b.homing||b.ttl<=0)continue
 const away=b.m.position.clone().sub(p)
 if(away.length()>(flight?90:12))continue
 const a=2.4*(count++)+Math.random()*.6
 if(!away.lengthSq())away.set(1,0,0)
 away.normalize()
 if(flight){
 const tangent=away.clone().cross(Math.abs(away.y)>.95?new V(1,0,0):new V(0,1,0)).normalize()
 tangent.applyAxisAngle(away,a)
 b.v.copy(away).addScaledVector(tangent,1.45).normalize()
 }else b.v.copy(away).applyAxisAngle(new V(0,0,1),Math.sin(a)*1.1)
 b.scatterTime=.5
 b.ttl=Math.max(b.ttl,b.life+.51)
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
