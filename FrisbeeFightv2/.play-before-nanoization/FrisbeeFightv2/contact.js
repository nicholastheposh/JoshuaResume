import * as T from 'three'
import {alpine,bed,wall,rim,plateau} from './canyon.js'
import {elevation} from './range.js'
import {profiles} from './hull.js'

// Height is linear inside each rendered triangle. Split a swept shot at
// grid boundaries and at the diagonal of each cell, even for the lance.
export function terrainHit(a,b){
 const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z
 function gap(t){
 const x=a.x+dx*t,d=-a.z-dz*t,y=a.y+dy*t
 if(alpine)return y-elevation(x,d)
 for(const side of [-1,1]){
 const lip=wall(d,rim(d,side)-bed(d),side)
 if((x-lip)*side>0&&y<plateau(x,d,side))return -1
 }
 const h=y-bed(d)
 return Math.min(h,...[-1,1].map(s=>Math.max(y-rim(d,s),s*(wall(d,h,s)-x))))
 }
 let h=gap(0)
 if(h<=0)return a.clone()
 const times=[1]
 if(alpine){
 for(const [v,w] of [[a.x,dx],[-a.z,-dz],[a.x-a.z,dx-dz]]){
 for(let j=Math.floor(Math.min(v,v+w)/10)+1;j*10<Math.max(v,v+w);j++)times.push((j*10-v)/w)
 }
 times.sort((a,b)=>a-b)
 }else{
 const steps=Math.ceil(Math.hypot(dx,dy,dz)/1.5)
 if(steps>1){times.length=0;for(let i=1;i<=steps;i++)times.push(i/steps)}
 }
 let last=0
 for(const t of times){
 const next=gap(t)
 if(next<=0)return a.clone().lerp(b,last+(t-last)*h/(h-next))
 h=next;last=t
 }
 return null
}

export function hullSection(o,z){
 const profile=profiles[+!!o.carrier],L=profile.length
 const u=T.MathUtils.clamp((-z/L-1)/.27,0,1)**2
 return {width:profile.width(z)*(1-.94*u),height:profile.height*(1-.28*u),offset:profile.height*.12*u,L}
}

// Resolve in ship space so banked balloons and falling gondolas keep contact.
const q=new T.Vector3(),local=new T.Vector3(),normal=new T.Vector3(),inverse=new T.Quaternion()
export function separate(p,v,ships,pad=.64){
 let touched=false
 function push(depth){
 touched=true
 p.addScaledVector(normal,depth+.001)
 const inward=v?.dot(normal)
 if(inward<0)v.addScaledVector(normal,-1.12*inward)
 }
 function box(x,y,z,w,h,l,rot){
 local.set(p.x-x,p.y-y,p.z-z)
 if(rot)local.applyQuaternion(inverse.copy(rot).invert())
 const a=w+pad-Math.abs(local.x),b=h+pad-Math.abs(local.y),c=l+pad-Math.abs(local.z)
 if(Math.min(a,b,c)<=0)return
 const axis=a<=b&&a<=c?'x':b<=c?'y':'z'
 normal.set(0,0,0);normal[axis]=Math.sign(local[axis])||1
 if(rot)normal.applyQuaternion(rot)
 push(Math.min(a,b,c))
 return axis
 }
 const boss=ships.boss
 if(boss?.active&&boss.ship.position.distanceToSquared(p)<180**2){
 const {position,quaternion}=boss.ship
 function armor(x,y,z,w,h,l){
 q.set(x,y,z).applyQuaternion(quaternion).add(position)
 box(q.x,q.y,q.z,w,h,l,quaternion)
 }
 armor(0,-3,0,85,20,24)
 armor(-26,66,0,20,14,15)
 for(const side of [-1,1]){
 armor(side*93,-1,0,13,10,24)
 for(const z of [-18,18])armor(side*93,-15,z,16,1.65,16)
 // The paired gas cells meet over the central deck.
 const localPoint=p.clone().sub(position).applyQuaternion(inverse.copy(quaternion).invert())
 const x=localPoint.x/111,y=(localPoint.y-33)/26
 const reach=21*Math.sqrt(Math.max(0,1-x*x-y*y))
 if(reach>0&&Math.abs(localPoint.z-19*side)<reach+pad){
 normal.set(0,0,side).applyQuaternion(quaternion)
 push(19+reach+pad-side*localPoint.z)
 }
 }
 for(const gun of boss.guns){
 if(!gun.mount.visible)continue
 const m=gun.mount.position
 armor(m.x,m.y,m.z,10.7,10.7,10.7)
 }
 }
 for(const o of ships.hulls){
 const z=p.z-o.z
 if(Math.abs(z)>130||Math.abs(p.x-o.x)>18)continue
 const {L,width,height,offset}=hullSection(o,z),H=profiles[+!!o.carrier].height
 const deck=o.y+offset+height
 if(z>=-1.27*L-pad&&z<L+1+pad){
 const w=width+.14
 box(o.x,o.y+offset-.15*height,o.z-.135*L+.5,w,1.15*height,1.135*L+.5)
 }
 // Skim the top plate. A normal impulse clears the next turret instead
 // of trapping a stalled disc between the vertical face and the deck.
 if(v&&Math.abs(p.x-o.x)<width+.85&&z<L+2&&z>-1.27*L&&p.y>=deck&&p.y<deck+pad+.15){
 v.y=Math.max(v.y,18)
 const side=Math.sign(p.x-o.x)||Math.sign(v.x)||1
 v.x=side*Math.max(14,v.x*side)
 if(Math.abs(v.z)<12)v.z=v.z>2?12:-12
 }
 for(const station of [-.27,.42])box(o.x,o.y+2.31*H,o.z+station*L,.62,1.31*H,.62)
 box(o.x,o.y+H*1.47,o.z+L*.33,o.carrier?6.5:5.4,H*.49,L*.16)
 for(const sign of [-1,1])for(let j=-2;j<=2;j++){
 const turret=box(o.x+sign*(o.carrier?8:6.6),o.y+H+2,o.z+j*L*.37,3.4,3.4,3.4)
 if(v&&turret==='z'){
 v.x=sign*Math.max(18,sign*v.x)
 v.y=Math.max(v.y,12)
 }
 box(o.x+sign*(o.carrier?6:5),o.y-H*1.5,o.z+j*L*.37,3,H*.29,3)
 }
 }
 for(const r of ships.raiders){
 if(Math.abs(p.z-r.position.z)>55||Math.abs(p.x-r.position.x)>55)continue
 const scale=r.group.scale.x
 if(r.hp){
 const a=(r.kit.visible?8.24:7.65)*scale+pad,b=19.4*scale+pad
 local.copy(p).sub(r.position).applyQuaternion(r.group.quaternion.clone().invert())
 const k=Math.hypot(local.x/a,local.y/a,local.z/b)
 if(k<1){
 if(k<1e-6){normal.set(1,0,0);push(a)}
 else{
 normal.set(local.x/(a*a),local.y/(a*a),local.z/(b*b))
 const depth=(1-k)*k/normal.length()
 normal.normalize().applyQuaternion(r.group.quaternion);push(depth)
 }
 }
 }
 const hull=r.group.children[1]
 q.copy(hull.position).multiplyScalar(scale).applyQuaternion(r.group.quaternion).add(r.position)
 const rot=r.group.quaternion.clone().multiply(hull.quaternion)
 box(q.x,q.y,q.z,3.56*scale,2.1*scale,12*scale,rot)
 local.set(0,2.1*scale,6*scale).applyQuaternion(rot).add(q)
 box(local.x,local.y,local.z,2.9*scale,1.55*scale,4.6*scale,rot)
 }
 return touched
}
