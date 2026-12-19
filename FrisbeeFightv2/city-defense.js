import {fleetInstances} from './fleet-instances.js'
import * as T from 'three'
import {outrider} from './outrider.js'
import {disk} from './world.js'
import {tune} from './tuning.js'
const V=T.Vector3
export function cityDefense(root,city){
 const units=[],template=disk(true)
 template.removeFromParent()
 let next=0,active=-1,warning=0,arrival=0
 const carrier=new T.Group();root.add(carrier);carrier.visible=false
 const dark=new T.MeshStandardMaterial({color:0x293844,metalness:.55,roughness:.5})
 const brass=new T.MeshStandardMaterial({color:0xc9984b,metalness:.7,roughness:.35})
 function hull(geo,mat,x,y,z){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);carrier.add(m);return m}
 hull(new T.BoxGeometry(46,16,74),dark,0,0,0)
 hull(new T.BoxGeometry(50,3,78),brass,0,9,0)
 for(const x of [-19,19])for(const z of [-27,27]){
 hull(new T.CylinderGeometry(6,7,22,8),dark,x,18,z)
 hull(new T.ConeGeometry(8,11,8),brass,x,34,z)
 }
 hull(new T.BoxGeometry(18,19,26),dark,0,19,0)
 for(const x of [-19,19])for(const z of [-27,27])hull(new T.BoxGeometry(4,5,4),brass,x,30,z)
 const bay=new T.MeshBasicMaterial({color:0xffba54,toneMapped:false})
 const engines=new T.MeshBasicMaterial({color:0x75edff,toneMapped:false})
 for(const side of [-1,1]){
 hull(new T.BoxGeometry(3,9,57),brass,side*23,-1,0)
 for(const z of [-22,0,22]){
 hull(new T.CylinderGeometry(5.6,4.5,6,10),dark,side*18,-9,z)
 hull(new T.CylinderGeometry(3.7,3,1,10),engines,side*18,-12,z)
 hull(new T.BoxGeometry(2,1.6,9),bay,side*24,3,z)
 }
 }
 hull(new T.BoxGeometry(25,2,39),bay,0,-8,0)
 const arrivalPoint=new V()

 // Squadrons enter the avenue from cross streets, at different elevations.
 for(let i=0;i<10;i++){
 const sector=235+i*225
 for(let j=0;j<7;j++){
 const kind=j<2?'fighter':j<5?'escort':'bike'
 const rider=kind==='bike'?outrider(root,0):null
 const model=rider?rider.target.model:template.clone()
 if(rider)root.add(model)
 if(kind==='escort')model.scale.setScalar(.7)
 if(kind==='fighter')model.scale.setScalar(1.5)
 const unit={model,rider,position:model.position,cityUnit:true,kind,bike:kind==='bike',hp:0,max:0,sector,wave:i,side:(i+j)%2?1:-1,slot:j,velocity:new V(),used:false,dead:false}
 units.push(unit);model.visible=false
 }
 }
 const draw=fleetInstances(root,template,units.filter(u=>!u.bike),1)
 function reset(){
 next=warning=arrival=0;active=-1;carrier.visible=false
 for(const u of units){u.hp=0;u.used=u.dead=false;u.route=[];u.replan=0;u.entry=null;u.model.visible=false}
 }
 function clearPath(a,b){
 const d=a.distanceTo(b),n=Math.ceil(d/5)
 for(let i=1;i<n;i++){
 const q=a.clone().lerp(b,i/n)
 if(city.solid(q)||q.y<city.height(q.x,q.z)+2)return false
 }
 return true
 }
 // Bounded best-first search lets a pursuer temporarily move away from
 // its goal to clear a corner. Only one blocked unit replans per tick.
 function detour(from,to){
 const open=[{q:from,cost:0,priority:0}],seen=new Set()
 let best=open[0]
 for(let i=0;open.length&&i<96;i++){
  open.sort((a,b)=>b.priority-a.priority)
  const node=open.pop()
  if(node.q.distanceToSquared(to)<best.q.distanceToSquared(to))best=node
  if(i&&clearPath(node.q,to)){best=node;break}
  for(const axis of ['x','z','y'])for(const sign of [-1,1]){
   const q=node.q.clone();q[axis]+=sign*25
   const key=q.toArray().map(n=>Math.round(n/25)).join('/')
   if(seen.has(key)||q.y<city.height(q.x,q.z)+5||city.solid(q)||!clearPath(node.q,q))continue
   seen.add(key)
   const cost=node.cost+25
   open.push({q,cost,parent:node,priority:cost+1.4*q.distanceTo(to)})
  }
 }
 const points=[]
 while(best.parent){points.unshift(best.q);best=best.parent}
 return points
 }
 function tick(p,velocity,dt,fire,pressure=false){
 let planned=false
 const distance=next<10?235+next*225+p.z:Infinity
 warning=active<0&&distance<=440&&distance>195?distance:0
 if(active<0&&distance<=340){
 active=next;next++;warning=0;arrival=0
 arrivalPoint.set(0,Math.max(p.y+370,city.rise(p.z-360)+380),p.z-360)
 carrier.position.copy(arrivalPoint);carrier.visible=true
 }
 if(active>=0&&carrier.visible){
 arrival+=dt
 const climb=Math.max(0,arrival-4.5)
 const dest=new V(0,Math.max(p.y+85,city.rise(p.z-220)+105)+climb*185,p.z-220-90*climb)
 // Keep the launch bays above bridge spans and ascend after the last drop.
 for(const dz of [-34,0,34])for(let h=0;h<=360;h+=12){
 const probe=new V(0,dest.y+h,dest.z+dz)
 if(city.solid(probe))dest.y=probe.y+38
 }
 carrier.position.lerp(dest,1-Math.exp(-dt*.45))
 carrier.rotation.z=.06*Math.sin(arrival)
 if(arrival>8)carrier.visible=false
 }
 for(const u of units){
 if(u.wave!==active||u.dead)continue
 if(!u.hp){
 if(u.used||arrival<1.6+u.slot*.38)continue
 const z=Math.min(p.z-35,-u.sector-44)-u.slot*14
 const lane=city.rise(z)
 // A high-side approach gives bikes a clear entry even where the lower street ends.
 u.position.copy(carrier.position).add(new V((u.slot-3)*5,-15,0))
 u.entry=new V(p.x+u.side*(20+u.slot*3),Math.max(lane+74,p.y+24),z)
 if(city.solid(u.position))u.position.y+=45
 if(city.solid(u.position))continue
 u.route=[];u.replan=0;u.catches=0;u.hp=u.max=u.kind==='fighter'?tune.fighter.hp:u.bike?tune.bike.hp:tune.drone.hp
 u.model.visible=true;u.used=true;u.velocity.set(-u.side*9,0,0);u.cool=.5+u.slot*.23;u.age=0
 }
 const q=u.position,distance=q.distanceTo(p)
 if(distance>1200){
 // Regroup out of sight, then fly back into range.
 u.position.set(0,city.rise(p.z-330)+300,p.z-330)
 u.route=[];u.replan=0;u.entry=null;continue
 }
 u.age+=dt;u.cool-=dt*(pressure?1.15:1)
 const ahead=p.clone().addScaledVector(velocity,u.kind==='fighter'?.28:0)
 const delta=q.clone().sub(ahead),dir=delta.clone().setY(0).normalize()
 const targetRange=u.bike?125:u.kind==='fighter'?48:87
 let desired=dir.multiplyScalar(T.MathUtils.clamp((targetRange-distance)*.9,-26,24))
 const lateral=new V(-dir.z,0,dir.x).normalize()
 desired.addScaledVector(lateral,Math.sin(u.age*.9+u.slot)*17)
 desired.y=T.MathUtils.clamp((Math.max(city.height(q.x,q.z)+16,p.y+(u.kind==='fighter'?20:5)+12*Math.sin(u.age+u.slot))-q.y)*1.9,-25,28)
 if(u.entry){
 if(q.distanceTo(u.entry)<8||u.age>3||city.solid(u.entry))u.entry=null
 else desired.copy(u.entry).sub(q).clampLength(0,52)
 }
 u.replan-=dt
 const direct=clearPath(q,p)
 if(!direct){
  u.entry=null
  while(u.route.length&&q.distanceTo(u.route[0])<8)u.route.shift()
  if(!planned&&u.replan<=0){
   u.route=detour(q,p);planned=true;u.replan=.7+u.slot*.05
  }
  if(u.route.length)desired.copy(u.route[0]).sub(q).setLength(43)
  else desired.set(0,21,0)
 }else{
  u.route.length=0
  if(!clearPath(q,q.clone().addScaledVector(desired,.65)))desired.copy(p).sub(q).clampLength(0,24)
 }
 const speed=u.bike?tune.bike.speed:u.kind==='fighter'?tune.fighter.speed+12:35
 u.velocity.lerp(desired.clampLength(0,speed),1-Math.exp(-dt*3))
 q.addScaledVector(u.velocity,dt*(u.pace||1));city.separate(q,u.velocity,2)
 q.y=Math.max(q.y,city.height(q.x,q.z)+5)
 if(u.bike){u.model.rotation.y=Math.atan2(p.x-q.x,p.z-q.z);u.rider.animate(dt,p)}
 else{u.model.rotation.y+=dt*9;u.model.rotation.z=-u.velocity.x*.016}
 if(u.cool<=0&&distance<(pressure?255:225)&&direct){
 u.cool=u.bike?.8:u.kind==='fighter'?1.25:1.65
 fire(u)
 }
 }
 if(active>=0&&units.filter(u=>u.wave===active).every(u=>u.dead)){
  const cleared=active+1;active=-1;return cleared
 }
 }
 function defeat(u){if(u.wave!==undefined){u.dead=true;u.hp=0;u.model.visible=false}}
 return {setCity:nextCity=>city=nextCity,units,draw,reset,tick,clearPath,defeat,get warning(){return warning},get active(){return active}}
}
