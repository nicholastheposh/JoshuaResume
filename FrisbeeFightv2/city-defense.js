import {fleetInstances} from './fleet-instances.js'
import * as T from 'three'
import {outrider} from './outrider.js'
import {disk} from './world.js'
import {tune} from './tuning.js'
const V=T.Vector3
export function cityDefense(root,city){
 const units=[],template=disk(true)
 template.removeFromParent()
 let next=0,active=-1,warning=0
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
 next=warning=0;active=-1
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
 if(active<0&&distance<=195){active=next;next++;warning=0}
 for(const u of units){
 if(u.wave!==active||u.dead)continue
 if(!u.hp){
 if(u.used)continue
 const z=Math.min(p.z-35,-u.sector-44)-u.slot*14
 const lane=city.rise(z)
 // A high-side approach gives bikes a clear entry even where the lower street ends.
 u.position.set(u.side*(40+u.slot*2),Math.max(lane+74,p.y+18+u.slot*7),z)
 if(city.solid(u.position)){u.position.x=u.side*26;u.position.y=Math.max(p.y+30,lane+88)}
 if(u.bike){
 // Search nearby side streets for a clear crossing into the main avenue.
 for(let offset=0;offset<=160&&!u.entry;offset+=8){
 for(const sign of [-1,1]){
 const entranceZ=z+offset*sign
 const y=Math.max(p.y+12,city.height(0,entranceZ)+45)
 const side=new V(u.side*143,y,entranceZ),mouth=new V(u.side*19,y,entranceZ)
 if(!city.solid(side)&&!city.solid(mouth)&&clearPath(side,mouth)){
 u.position.copy(side);u.entry=mouth;break
 }
 }
 }
 if(!u.entry)u.entry=new V(u.side*12,u.position.y,u.position.z)
 }
 if(city.solid(u.position))continue
 u.catches=0;u.hp=u.max=u.kind==='fighter'?tune.fighter.hp:u.bike?tune.bike.hp:tune.drone.hp
 u.model.visible=true;u.used=true;u.velocity.set(-u.side*9,0,0);u.cool=.5+u.slot*.23;u.age=0
 }
 const q=u.position,distance=q.distanceTo(p)
 if(distance>950){u.hp=0;u.used=false;u.entry=null;u.model.visible=false;continue}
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
 const probe=q.clone().addScaledVector(desired,.5)
 if(city.solid(probe)){
 desired.x=T.MathUtils.clamp(-q.x*1.6,-25,25)
 desired.z*=.35
 desired.y=Math.max(desired.y,10)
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
