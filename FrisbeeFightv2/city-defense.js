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
 for(const u of units){u.hp=0;u.used=u.dead=false;u.entry=null;u.model.visible=false}
 }
 function clearPath(a,b){
 const d=a.distanceTo(b),n=Math.ceil(d/9)
 for(let i=1;i<n;i++){
 const q=a.clone().lerp(b,i/n)
 if(city.solid(q)||q.y<city.height(q.x,q.z)+2)return false
 }
 return true
 }
 function tick(p,velocity,dt,fire,pressure=false){
 const distance=next<10?235+next*225+p.z:Infinity
 warning=active<0&&distance<=440&&distance>195?distance:0
 if(active<0&&distance<=340){
 active=next;next++;warning=0;arrival=0
 arrivalPoint.set(p.x,Math.max(p.y+260,city.height(p.x,p.z-330)+290),p.z-360)
 carrier.position.copy(arrivalPoint);carrier.visible=true
 }
 if(active>=0){
 arrival+=dt
 const dest=new V(p.x,Math.max(p.y+135,city.height(p.x,p.z-200)+170),p.z-220)
 carrier.position.lerp(dest,1-Math.exp(-dt*.45))
 carrier.rotation.z=.06*Math.sin(arrival)
 if(arrival>7)carrier.visible=false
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
 u.catches=0;u.hp=u.max=u.kind==='fighter'?tune.fighter.hp:u.bike?tune.bike.hp:tune.drone.hp
 u.model.visible=true;u.used=true;u.velocity.set(-u.side*9,0,0);u.cool=.5+u.slot*.23;u.age=0
 }
 const q=u.position,distance=q.distanceTo(p)
 if(distance>1200){u.hp=0;u.used=false;u.entry=null;u.model.visible=false;continue}
 u.age+=dt;u.cool-=dt*(pressure?1.15:1)
 const ahead=p.clone().addScaledVector(velocity,u.kind==='fighter'?.28:0)
 const delta=q.clone().sub(ahead),dir=delta.clone().setY(0).normalize()
 const targetRange=u.bike?125:u.kind==='fighter'?48:87
 let desired=dir.multiplyScalar(T.MathUtils.clamp((targetRange-distance)*.9,-26,24))
 const lateral=new V(-dir.z,0,dir.x).normalize()
 desired.addScaledVector(lateral,Math.sin(u.age*.9+u.slot)*17)
 desired.y=T.MathUtils.clamp((Math.max(city.height(q.x,q.z)+16,p.y+(u.kind==='fighter'?20:5)+12*Math.sin(u.age+u.slot))-q.y)*1.9,-25,28)
 // Steer toward the avenue if a building blocks the preferred path.
 if(u.entry){
 if(q.distanceTo(u.entry)<5)u.entry=null
 else desired.copy(u.entry).sub(q).clampLength(0,tune.bike.speed)
 }
 const probe=q.clone().addScaledVector(desired,.8)
 if(city.solid(probe)||!clearPath(q,p)){
 const candidates=[new V(1,0,0),new V(-1,0,0),new V(0,1,0),new V(0,0,1),new V(0,0,-1)]
 let best=-Infinity
 for(const dir of candidates){
 const waypoint=q.clone().addScaledVector(dir,32)
 if(city.solid(waypoint)||!clearPath(q,waypoint))continue
 const score=-waypoint.distanceTo(p)+(clearPath(waypoint,p)?100:0)
 if(score>best){best=score;desired.copy(dir).multiplyScalar(32)}
 }
 }
 const speed=u.bike?tune.bike.speed:u.kind==='fighter'?tune.fighter.speed+12:35
 u.velocity.lerp(desired.clampLength(0,speed),1-Math.exp(-dt*3))
 q.addScaledVector(u.velocity,dt);city.separate(q,u.velocity,2)
 q.y=Math.max(q.y,city.height(q.x,q.z)+5)
 if(u.bike){u.model.rotation.y=Math.atan2(p.x-q.x,p.z-q.z);u.rider.animate(dt,p)}
 else{u.model.rotation.y+=dt*9;u.model.rotation.z=-u.velocity.x*.016}
 if(u.cool<=0&&distance<(pressure?255:225)&&clearPath(q,p)){
 u.cool=u.bike?.8:u.kind==='fighter'?1.25:1.65
 fire(u)
 }
 }
 if(active>=0&&units.filter(u=>u.wave===active).every(u=>u.dead)){
  const cleared=active+1;active=-1;return cleared
 }
 }
 function defeat(u){if(u.wave!==undefined){u.dead=true;u.hp=0;u.model.visible=false}}
 return {units,draw,reset,tick,clearPath,defeat,get warning(){return warning},get active(){return active}}
}
