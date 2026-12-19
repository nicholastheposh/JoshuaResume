import {tune} from './tuning.js'
import * as T from 'three'
import {firefall} from './firefall.js'
import {bed,wall,center,alpine,lakes} from './canyon.js'
import {elevation,pathX} from './range.js'
const V=T.Vector3
export function bomber(root){
 const rig=new T.Group(),disc=new T.Group(),rotor=new T.Group()
 root.add(rig);rig.add(disc);disc.add(rotor)
 const steel=new T.MeshStandardMaterial({color:0x24384b,metalness:.58,roughness:.38})
 const rust=new T.MeshStandardMaterial({color:0xbc4226,metalness:.35})
 const trim=new T.MeshStandardMaterial({color:0xd7a047,metalness:.4})
 const hot=new T.MeshBasicMaterial({color:0xff5524,toneMapped:false})
 function add(parent,shape,mat,x,y,z){
 const o=new T.Mesh(shape,mat);o.position.set(x,y,z);parent.add(o);return o
 }
 for(const [y,top,base,h,m] of [[0,7.9,10,1.8,rust],[-1,10,9,.6,trim],[-1.55,9,6,.6,steel],[1.3,3,7.8,1.1,steel],[2,2.4,3,.45,hot],[-2,3,2,.7,hot]]){
 add(disc,new T.CylinderGeometry(top,base,h,48),m,0,y,0)
 }
 const body=disc.children[1]
 for(let i=0;i<18;i++){
 const a=i*Math.PI/9
 add(rotor,new T.BoxGeometry(.86,.42,2.1),i%3?steel:hot,9*Math.sin(a),.14,9*Math.cos(a)).rotation.y=a
 add(rotor,new T.CylinderGeometry(.52,.49,1.8,8),trim,5.7*Math.sin(a),-2,5.7*Math.cos(a))
 }
 // Incendiary discs carry a ring of copper pressure tanks. The blue
 // bomber carries paired racks, with a wide wing on each side.
 const tanks=new T.Group(),racks=new T.Group()
 disc.add(tanks,racks)
 const enamel=new T.MeshStandardMaterial({color:0x3a6992,metalness:.4})
 const white=new T.MeshBasicMaterial({color:0xAFF6FF})
 for(let i=0;i<8;i++){
 const a=i*Math.PI/4
 const tank=new T.Group();tanks.add(tank);tank.rotation.y=a
 add(tank,new T.CapsuleGeometry(.96,3.3,4,10),rust,0,-2,6).rotation.x=Math.PI/2
 for(const z of [4.6,7.4])add(tank,new T.TorusGeometry(.99,.14,6,14),hot,0,-2,z)
 add(tank,new T.ConeGeometry(.86,2.6,6),trim,0,1.6,7)
 }
 for(const s of [-1,1]){
 add(racks,new T.BoxGeometry(8,1.15,4.6),enamel,s*8,0,0).rotation.z=s*.14
 add(racks,new T.BoxGeometry(.65,2,5.4),white,s*11.6,.64,0)
 for(let i=-2;i<=2;i++){
 add(racks,new T.CapsuleGeometry(.78,1.9,4,10),steel,s*5,-2.2,i*2)
 add(racks,new T.CylinderGeometry(.84,.84,.46,10),trim,s*5,-2.8,i*2)
 }
 }
 function configure(napalm){
 target.napalm=tanks.visible=napalm;racks.visible=!napalm
 body.material=napalm?rust:enamel
 for(const part of [...rotor.children,...disc.children]){
 if(part.material===hot||part.material===white)part.material=napalm?hot:white
 }
 }
 const bombs=[]
 for(let i=0;i<12;i++){
 const shell=new T.Group();rig.add(shell)
 add(shell,new T.SphereGeometry(.85,12,8).scale(1,1.65,1),steel,0,0,0)
 add(shell,new T.CylinderGeometry(.91,.91,.33,12),hot,0,0,0)
 for(let s of [0,1])add(shell,new T.BoxGeometry(2,.8,.12),rust,0,1.1,0).rotation.y=s*Math.PI/2
 const ring=add(rig,new T.RingGeometry(.8,1,40).rotateX(-Math.PI/2),hot,0,0,0)
 bombs.push({shell,ring})
 }
 const target={position:disc.position,hp:0,max:80,model:disc,bomber:true}
 configure(true)
 const wingmen=[-1,1,-2,2,-3].map((side,i)=>{
 const model=disc.clone(true);rig.add(model)
 return {position:model.position,model,hp:0,max:80,bomber:true,side,slot:i}
 })
 const formation=[target,...wingmen]
 let flying=false,runSpeed
 const shock=bombs.map(()=>{
 const m=add(rig,new T.RingGeometry(.94,1,72).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xff9a37,side:T.DoubleSide,transparent:true,depthWrite:false}),0,0,0)
 return m
 })
 const guide=new T.Group();rig.add(guide)
 const signal=new T.MeshBasicMaterial({color:0xffae39,transparent:true,depthWrite:false})
 for(let i=-10;i<=10;i++)add(guide,new T.BoxGeometry(2.5,.48,.48),signal,i*4,0,0)
 const strikes=formation.map(()=>({effect:null,time:0,anchor:new V(),lineY:0}))
 let pass,clock,anchor,dir,lineY,release=0,practiceNapalm=null,count=0
 const floor=(x,z)=>alpine?elevation(x,-z):bed(-z)
 function reset(){
 for(const s of strikes){s.time=0;s.effect?.clear()}
 guide.visible=false;for(const m of shock)m.visible=false
 flying=false;pass=0;clock=0;disc.visible=false;target.hp=0;configure(true)
 for(const w of wingmen){w.model.visible=false;w.hp=0}
 for(const b of bombs)b.shell.visible=b.ring.visible=false
 }
 reset()
 function tick(p,air,dt,damage,burst,lift=()=>{},gust=()=>{}){
 const runs=alpine?[1340,3660,5750]:[lakes[0]+607,lakes[1]+605,lakes[2]-272]
 while(!flying&&-p.z>runs[pass]+250)pass++
 if(!flying&&-p.z>=runs[pass]){
 configure(practiceNapalm??pass%2===0)
 count=alpine?3+Math.floor(Math.random()*4):1+Math.floor(Math.random()*2)
 dir=pass%2?1:-1;pass++;clock=0
 flying=true
 release=Math.max(1.2,tune.bomber.warning)
 runSpeed=Math.max(10,tune.bomber.speed)
 // Commit to a lane at spawn. Steering after the warning can evade the pass.
 anchor=p.clone()
 anchor.z-=T.MathUtils.clamp(-air.v.z,0,95)*(release+1.05)
 const lane=alpine?pathX(-anchor.z):center(-anchor.z)
 anchor.x=T.MathUtils.clamp(p.x+air.v.x*.8,lane-(alpine?48:32),lane+(alpine?48:32))
 lineY=Math.max(p.y+T.MathUtils.clamp(air.v.y*.65,-10,18),floor(anchor.x,anchor.z)+8)
 anchor.y=lineY+34
 for(const [i,unit] of formation.entries()){
 unit.hp=unit.max=i<count?tune.bomber.hp:0;unit.model.visible=i<count;unit.napalm=target.napalm
 }
 // Clones use the same loadout and running lights as the lead.
 for(const w of wingmen){
 w.model.children.forEach((part,i)=>{
 const original=disc.children[i]
 part.visible=original.visible
 if(part.isMesh)part.material=original.material
 })
 w.model.children[0].children.forEach((part,i)=>part.material=rotor.children[i].material)
 }
 }
 guide.visible=false
 if(flying){
 clock+=dt*Math.min(1,...formation.filter(u=>u.hp>0).map(u=>u.pace||1))
 const remaining=release-clock
 const active=formation.some(u=>u.hp>0)
 guide.visible=remaining>0&&active
 guide.position.set(anchor.x,lineY-2,anchor.z)
 guide.rotation.z=target.napalm?dir*Math.PI/6:0
 signal.color.setHex(target.napalm?0xffae39:0x92ebff)
 signal.opacity=.58+.37*Math.cos(clock*16)
 for(const unit of formation)if(unit.hp>0){
 const side=unit.side||0,lag=side?24+unit.slot*15:0
 const q=unit.position
 q.z=anchor.z-remaining*runSpeed-lag
 const d=-q.z,h=anchor.y-bed(d)
 // Follow the bends into the attack lane and keep flying past the player.
 const lane=alpine?pathX(d):center(d)
 const blend=T.MathUtils.smoothstep(Math.abs(q.z-anchor.z),18,210)
 q.x=T.MathUtils.lerp(anchor.x,lane,blend*.72)+side*23
 if(!alpine)q.x=T.MathUtils.clamp(q.x,wall(d,h,-1)+13,wall(d,h,1)-13)
 q.y=Math.max(anchor.y+side*7+Math.max(0,remaining)*6,floor(q.x,q.z)+19)
 if(unit.drift)q.add(unit.drift.multiplyScalar(Math.exp(-dt*2)))
 unit.model.children[0].rotation.y+=dt*6
 unit.model.rotation.z=side*.09+.04*Math.sin(clock*2)
 const wake=release+lag/runSpeed
 if(clock>=wake&&clock-dt<wake)gust(q.clone(),88,38)
 }
 for(const [i,unit] of formation.entries()){
 const s=strikes[i],wake=release+(unit.side?24+unit.slot*15:0)/runSpeed
 if(unit.hp>0&&target.napalm&&clock>=wake&&clock-dt<wake){
 s.time=tune.bomber.duration;s.effect??=firefall(rig);s.effect.clear()
 s.anchor.copy(unit.position);s.lineY=unit.position.y-34
 }
 }
 for(const [i,b] of bombs.entries()){
 const slot=i%count,carrier=formation[slot]
 const t=release+(carrier.side?24+carrier.slot*15:0)/runSpeed+Math.floor(i/count)*.15
 if(i<count*2&&carrier.hp>0&&!target.napalm&&clock>=t&&clock-dt<t){
 b.shell.visible=b.ring.visible=true;b.age=0
 b.shell.position.copy(carrier.position);b.shell.position.y-=3
 b.velocity=new V(-(carrier.side||0)*5,5,runSpeed*.28)
 // Walk the same parabola forward to place the warning on sloped terrain.
 for(let j=1;j<=360;j++){
 const t=j/60,q=b.ring.position.copy(b.shell.position).addScaledVector(b.velocity,t)
 q.y-=21*t*t
 const ground=floor(q.x,q.z)+.55
 if(q.y<=ground){q.y=ground;break}
 }
 }
 }
 if(clock>release+Math.max(3.8,95/runSpeed)){flying=false;disc.visible=false;target.hp=0;for(const w of wingmen){w.model.visible=false;w.hp=0}}
 }
 for(const s of strikes)if(s.time>0){
 s.time=Math.max(0,s.time-dt)
 if(s.time)s.effect.draw(p,s.anchor,s.lineY,dir,s.time,floor,()=>damage(tune.bomber.fire),lift)
 else s.effect.clear()
 }
 for(const m of shock)if(m.visible){
 const r=m.scale.x+dt*184
 m.scale.setScalar(r);m.material.opacity=Math.max(0,1-r/tune.bomber.radius)
 m.visible=r<tune.bomber.radius
 const dx=Math.hypot(m.position.x-p.x,m.position.z-p.z)
 if(Math.abs(dx-r)<10&&Math.abs(m.position.y-p.y)<30)gust(m.position.clone(),tune.bomber.radius,dt*80)
 if(Math.abs(dx-r)<6&&Math.abs(m.position.y-p.y)<25)damage(tune.bomber.bomb)
 }
 for(const [i,b] of bombs.entries())if(b.shell.visible){
 b.age+=dt
 const v=b.shell.position
 v.addScaledVector(b.velocity,dt);v.y-=21*dt*dt;b.velocity.y-=42*dt
 b.shell.quaternion.setFromUnitVectors(new V(0,-1,0),b.velocity.clone().normalize())
 b.ring.scale.setScalar(8+Math.sin(b.age*18))
 if(v.y<=floor(v.x,v.z)+.55||v.distanceTo(p)<6){
 if(p.distanceTo(v)<11)damage(tune.bomber.bomb)
 const m=shock[i];m.position.copy(v);m.visible=true;m.scale.setScalar(1);m.material.opacity=1
 burst(v,16);b.shell.visible=b.ring.visible=false
 }
 }
 }
 return {reset,tick,target,wingmen,bombs,shock,setPracticeVariant(value){practiceNapalm=value},get burningDrops(){return strikes.filter(s=>s.time>0).length},get lifted(){return strikes.some(s=>s.effect?.used)},get warning(){return guide.visible?release-clock:0},get duration(){return release},get direction(){return dir},get fire(){return Math.max(0,...strikes.map(s=>s.time))}}
}
