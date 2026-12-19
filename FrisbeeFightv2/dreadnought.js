import {tune} from './tuning.js'
import * as T from 'three'
import {bed,center} from './canyon.js'
const V=T.Vector3
export const approach=7000
const depth=7280
export function dreadnought(root){
 const ship=new T.Group(),guns=[],rotors=[]
 root.add(ship)
 const base=new V(center(depth),bed(depth)+64,-depth)
 const navy=0x183442,gold=0xdba955,scarlet=0xa03726,steel=0x486071
 function mesh(group,geo,c,x,y,z,lit=false){
 const m=new T.Mesh(geo,lit?new T.MeshBasicMaterial({color:c,toneMapped:false}):new T.MeshStandardMaterial({color:c,metalness:.42,roughness:.56}))
 group.add(m);m.position.set(x,y,z);return m
 }
 const box=(x,y,z,w,h,d,c,lit)=>mesh(ship,new T.BoxGeometry(w,h,d),c,x,y,z,lit)
 // Armoured keel, ribbed gas cells and a tiered signal bridge.
 // Layered prow shields, enamel pennants and brass suspension cables.
 for(const side of [-1,1]){
 for(const sign of [-1,1]){
 const fin=box(sign*88,30,side*28,7,49,3,navy)
 fin.rotation.z=-sign*.55
 box(sign*76,12,side*26,7,51,3,gold).rotation.z=sign*.4
 for(let i=0;i<3;i++){
 box(sign*(48+i*7),34,side*37,2.8,33,1,gold).rotation.z=sign*.38
 box(sign*(30+i*14),-20,side*19,9,11+i*4,3,navy).rotation.z=sign*.22
 }
 }
 const z=side*40
 box(0,32,z,21,21,2,navy).rotation.z=Math.PI/4
 for(let i=0;i<2;i++)mesh(ship,new T.TorusGeometry(9-i*3,.9,6,32),gold,0,32,z+side*1.5)
 mesh(ship,new T.OctahedronGeometry(5),0x77fff9,0,32,z+side*2,true)
 for(let i=-3;i<=3;i++){
 box(i*20,-16,side*23,17,2,2,scarlet)
 box(i*20,-19,side*22,10,.7,1,0xffce70,true)
 }
 }
 box(0,0,0,166,29,46,navy)
 box(0,-17,0,144,10,34,steel)
 box(0,-23,0,115,4,22,gold)
 for(const s of [-1,1]){
 mesh(ship,new T.SphereGeometry(1,36,16).scale(110,25,20),scarlet,0,33,s*19)
 for(let i=-4;i<=4;i++){
 const size=Math.sqrt(1-(i*21/110)**2)
 mesh(ship,new T.TorusGeometry(1,.045,6,36).scale(20*size,25*size,19).rotateY(Math.PI/2),gold,i*21,33,s*19)
 }
 for(let y of [-13,11,15])box(0,y,s*23,169,1.6,2,gold)
 for(let i=-8;i<=8;i++)box(i*9,8,s*23.4,5,1.45,1,0xffdb84,true)
 for(let i of [-1,1]){
 const x=i*93
 box(x,-1,s*14,26,20,19,steel)
 const prop=new T.Group();prop.position.set(x,-15,s*18);ship.add(prop);rotors.push(prop)
 for(let j=0;j<3;j++)mesh(prop,new T.BoxGeometry(29,1,2.2),gold,0,0,0).rotation.y=j*Math.PI/3
 mesh(ship,new T.TorusGeometry(16,1.4,8,32).rotateX(Math.PI/2),navy,x,-15,s*18)
 }
 for(let i=0;i<(s===1?20:4);i++){
 const final=i>=4
 const x=final?((i-4)%8-3.5)*21:(i-1.5)*43
 if(!final)box(x,-2,s*23,25,23,7,steel)
 const mount=new T.Group();mount.position.set(x,final?(i<12?17:-11):-2,final?42:s*29);ship.add(mount)
 if(final){mount.scale.setScalar(.79);mesh(mount,new T.BoxGeometry(22,21,25),steel,0,0,-13)}
 const pivot=new T.Group();mount.add(pivot)
 mesh(mount,new T.SphereGeometry(10,16,10),navy,0,0,0)
 mesh(mount,new T.TorusGeometry(10,.87,8,28),gold,0,0,s*3)
 const core=mesh(pivot,new T.SphereGeometry(7,14,10),0xff5630,0,0,5,true)
 for(let a of [-1,0,1]){
 mesh(pivot,new T.CylinderGeometry(2,2.7,16,12).rotateX(Math.PI/2),steel,a*4.6,a?0:5,12)
 mesh(pivot,new T.CylinderGeometry(2.6,2.6,4,12).rotateX(Math.PI/2),gold,a*4.6,a?0:5,18)
 }
 const position=new V()
 guns.push({phase:final?3:s===1?1:2,mount,pivot,core,position,origin:position,side:s,hp:60,gun:true})
 }
 }
 for(let i=0;i<4;i++){
 box(-26,55+i*7,0,39-i*7,8,29-i*5,navy)
 box(-26,58+i*7,0,40-i*7,1.5,30-i*5,gold)
 }
 box(-26,88,0,1,30,1,gold);box(-16,99,0,20,7,.7,scarlet)
 const armor=new T.Box3(),up=new V(0,1,0)
 const wave=new T.Group()
 root.add(wave)
 const foam=new T.MeshBasicMaterial({color:0x9ffaff,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 for(const tilt of [-.28,0,.28]){
 const ring=new T.Mesh(new T.TorusGeometry(1,.012,6,96),foam)
 ring.rotation.x=Math.PI/2+tilt;wave.add(ring)
 }
 const normal=new V()

 // Bright ribbons of spray around the battle show when the lake is supporting the disc.
 const mist=new T.InstancedMesh(new T.ConeGeometry(.54,9,5),new T.MeshBasicMaterial({color:0x83fffc,transparent:true,opacity:.52,depthWrite:false}),180)
 const drop=new T.Object3D()
 mist.frustumCulled=false;root.add(mist)
 const boss={gust:new V(),guns,ship,base,active:false,remaining:8,breach:0,
 reset(){
 this.gust.set(0,0,0);base.set(center(depth),bed(depth)+64,-depth)
 this.turn=0;this.turnStart=0;this.phase=1;this.enraged=false;ship.rotation.y=0
 this.cooldown=this.warning=this.waveTime=0;wave.visible=false
 this.active=false;this.remaining=4;this.breach=0;mist.visible=false
 ship.position.copy(base);ship.visible=true
 guns.forEach((g,i)=>{g.max=tune.crown.hp;g.hp=g.phase===1?tune.crown.hp:0;g.mount.visible=g.phase!==3;g.pivot.visible=true;g.cool=2+i%4*.92;g.pivot.rotation.set(0,g.side<0?Math.PI:0,0);g.position.copy(g.mount.position).add(base)})
 },
 visible(g,p){
 normal.set(0,0,g.side).applyQuaternion(ship.quaternion)
 return !this.turn&&g.phase===this.phase&&g.hp>0&&normal.dot(p)-normal.dot(ship.position)>22
 },
 tick(p,air,dt,t,fire){
 this.breach=Math.max(0,this.breach-dt)
 mist.visible=!this.breach
 if(mist.visible){
 for(let i=0;i<180;i++){
 const u=(i*.618+t*.39)%1,a=i*2.4+u*.1,r=80+i%37*4
 drop.position.set(base.x+r*Math.cos(a),base.y-64+u*57,base.z+r*Math.sin(a))
 drop.scale.setScalar(Math.sin(Math.PI*u));drop.updateMatrix()
 mist.setMatrixAt(i,drop.matrix)
 }
 mist.instanceMatrix.needsUpdate=true
 }
 ship.position.copy(base)
 ship.position.y=base.y+6*Math.sin(.55*t)
 ship.position.x=base.x+22*Math.sin(.24*t)
 ship.position.add(this.gust.multiplyScalar(Math.exp(-dt*1.6)))
 for(const prop of rotors)prop.rotation.y+=dt*7
 const q=ship.position
 if(this.turn>0){
 this.turn=Math.max(0,this.turn-dt)
 ship.rotation.y=this.turnStart+Math.PI*T.MathUtils.smootherstep(1-this.turn/2.4,0,1)
 if(!this.turn){
 guns.forEach((g,i)=>{
 if(g.phase!==this.phase)return
 g.hp=tune.crown.hp;g.mount.visible=g.pivot.visible=true
 g.cool=this.phase===3?1.2+i%16*.19:1+i%4*.55
 })
 }
 }else{
 // Present the currently active broadside to the player, including after a flyby.
 const active=guns.find(g=>g.phase===this.phase&&g.hp>0)
 if(active){
 const dx=p.x-q.x,dz=p.z-q.z
 if(Math.hypot(dx,dz)>8){
 const desired=Math.atan2(dx*active.side,dz*active.side)
 const angle=Math.atan2(Math.sin(desired-ship.rotation.y),Math.cos(desired-ship.rotation.y))
 ship.rotation.y+=T.MathUtils.clamp(angle,-.36*dt,.36*dt)
 }
 }
 }
 this.cooldown=Math.max(0,this.cooldown-dt)
 const distance=p.distanceTo(q)
 if(distance<tune.crown.radius&&!this.warning&&!this.cooldown)this.warning=.7
 if(this.warning){
 this.warning=Math.max(0,this.warning-dt)
 if(!this.warning){
 this.cooldown=tune.crown.cool;this.waveTime=1.1;this.pushed=false
 wave.position.copy(q);wave.visible=true
 }
 }
 if(this.waveTime>0){
 this.waveTime=Math.max(0,this.waveTime-dt)
 const radius=12+(1.1-this.waveTime)*212
 wave.scale.setScalar(radius);foam.opacity=this.waveTime
 wave.visible=this.waveTime>0
 const away=p.clone().sub(wave.position)
 if(!this.pushed&&away.length()<=radius&&away.length()<212){
 this.pushed=true
 away.y*=.35
 if(!away.lengthSq())away.z=1
 away.normalize()
 air.v.addScaledVector(away,Math.max(0,tune.crown.force-air.v.dot(away)))
 air.v.y+=7;air.grip=0;air.cool=.6
 }
 }
 // Resolve contacts in the ship's rotating frame.
 const yaw=ship.rotation.y
 p.sub(q).applyAxisAngle(up,-yaw).add(q)
 air.v.applyAxisAngle(up,-yaw)
 armor.min.set(q.x-85,q.y-23,q.z-24)
 armor.max.set(q.x+85,q.y+15,q.z+24)
 // Push out along the nearest face, preserving slide velocity.
 if(armor.containsPoint(p)){
 const local=p.clone().sub(q)
 const axis=85-Math.abs(local.x)<24-Math.abs(local.z)?'x':'z'
 const side=Math.sign(local[axis])||1
 p[axis]=q[axis]+side*(axis==='x'?85.1:24.1)
 if(air.v[axis]*side<0)air.v[axis]*=-.35
 }
 for(const s of [-1,1]){
 const local=p.clone().sub(q);local.y-=33;local.z-=s*19
 const reach=1-(local.x/110)**2-(local.z/20)**2
 if(reach>0&&Math.abs(local.y)<25*Math.sqrt(reach)){
 const side=local.y<0?-1:1
 p.y=q.y+33+side*25*Math.sqrt(reach)
 if(air.v.y*side<0)air.v.y*=-.35
 }
 }
 p.sub(q).applyAxisAngle(up,yaw).add(q)
 air.v.applyAxisAngle(up,yaw)
 for(const [i,g] of guns.entries()){
 g.position.copy(g.mount.position).applyQuaternion(ship.quaternion).add(q)
 if(!g.hp)continue
 const visible=this.visible(g,p)
 if(!visible){g.cool=Math.max(g.cool,1+i%4*.8);continue}
 g.cool=Math.max(.15,g.cool-dt)
 g.pivot.lookAt(p)
 g.core.material.color.setHex(g.cool<.95?0xfff5ac:0xff4728)
 if(g.cool<=.15&&p.distanceTo(g.position)<360){
 for(const spread of [-1,0,1])fire(g.position,spread)
 g.cool=tune.crown.reload*(this.enraged?.515:1)
 }
 }
 },
 hit(g,amount){
 if(!g.hp||this.turn||g.phase!==this.phase)return
 g.hp=Math.max(0,g.hp-amount)
 if(!g.hp){
 g.pivot.visible=false;this.remaining--
 if(!this.remaining&&this.phase<3){
 this.phase++;this.remaining=this.phase===3?16:4
 this.enraged=true;this.turnStart=ship.rotation.y;this.turn=2.4
 if(!this.cooldown)this.warning=.35
 if(this.phase===3)for(const other of guns)other.mount.visible=false
 }
 }
 }
 }
 boss.reset()
 return boss
}
