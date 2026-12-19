import * as T from 'three'
import {plume} from './plume.js'
import {terrainHit} from './contact.js'
import {alpine,bed} from './canyon.js'
import {elevation} from './range.js'

export function crashes(root,ships,boom){
 const cloud=plume(root,1050),falling=[],particles=[],waves=[]
 const ring=new T.TorusGeometry(1,.024,5,52)
 const shards=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffbf54}),300)
 shards.frustumCulled=false;shards.count=0;root.add(shards)
 const tmp=new T.Object3D()
 function smoke(p,size,life,hot=false){
 particles.push({p:p.clone(),size,life,hot,age:0,spin:Math.random()*6,
 v:new T.Vector3(Math.random()-.5,1+Math.random(),Math.random()-.5).multiplyScalar(size*1.6)})
 }
 function blast(p,r,ground=false){
 const wave=new T.Mesh(ring,new T.MeshBasicMaterial({color:ground?0xffda82:0xff8928,transparent:true,depthWrite:false}))
 wave.position.copy(p);wave.rotation.x=ground?Math.PI/2:Math.PI*.2
 wave.scale.setScalar(.01);root.add(wave);waves.push({wave,r,t:0})
 for(let i=0;i<27;i++){
 const d=new T.Vector3(Math.cos(i*2.4),Math.sin(i*9.7),Math.sin(i*2.4)).normalize()
 if(ground)d.y=Math.abs(d.y)
 smoke(p,r*(.17+.28*Math.random()),.5+.53*Math.random(),true)
 particles.at(-1).v.copy(d).multiplyScalar(r*(.54+Math.random()))
 particles.push({p:p.clone(),v:d.multiplyScalar(1.3*r+Math.random()*r*2),life:.46+Math.random()*.61,age:0,shard:true,size:.026*r})
 }
 boom(p,r)
 }
 function disc(model,direction,size=1){
 const body=model.clone()
 body.visible=true;root.add(body)
 const v=direction.clone().normalize().multiplyScalar(size>2?27:38)
 v.y+=9
 if(v.length()<1)v.z=-20
 falling.push({body,v,size,t:0,next:0,roll:v.x<0?-1:1})
 blast(body.position,4.5*size)
 }
 function ship(r,direction){
 r.kit.visible=false;r.group.children[0].visible=false
 r.shield.reset()
 r.drift=direction.clone().normalize().multiplyScalar(11)
 r.speed=-3;r.trailTime=0
 blast(r.position,11*r.group.scale.x)
 }
 function tick(dt){
 for(const r of ships.raiders)if(!r.hp&&!r.crashed&&r.drift){
 r.trailTime-=dt
 if(r.trailTime<=0){
 r.trailTime+=.048
 const hull=r.group.children[1]
 for(const side of [-1,1]){
 const p=new T.Vector3(side*1.6,1,side*8).applyQuaternion(hull.quaternion).add(hull.position).multiplyScalar(r.group.scale.x).applyQuaternion(r.group.quaternion).add(r.position)
 smoke(p,2.65,2.2);smoke(p,1.75,.48,true)
 }
 }
 }
 for(let i=falling.length-1;i>=0;i--){
 const f=falling[i],p=f.body.position
 f.t+=dt;f.v.y-=29*dt;f.v.x*=Math.exp(-.34*dt);f.v.z*=Math.exp(-.34*dt)
 const next=p.clone().addScaledVector(f.v,dt)
 const hit=terrainHit(p,next)
 if(hit){
 const ground=alpine?elevation(hit.x,-hit.z):bed(-hit.z)
 if(hit.y>ground+.3&&f.t<10){
 // Skid down a cliff rather than disappearing through the rock.
 f.v.x*=-.4;f.v.z*=-.45;f.v.y=Math.min(-8,f.v.y)
 p.y=next.y
 }else{
 blast(hit,12*f.size,true);root.remove(f.body);falling.splice(i,1);continue
 }
 }else p.copy(next)
 f.body.rotation.set(Math.atan2(f.v.y,Math.hypot(f.v.x,f.v.z)),Math.atan2(-f.v.x,-f.v.z),f.roll*f.t*11,'YXZ')
 f.next-=dt
 if(f.next<=0){
 f.next+=.024
 const trail=p.clone().add(new T.Vector3(.48*f.size,0,0).applyQuaternion(f.body.quaternion))
 smoke(trail,1.05*f.size,1.95);smoke(trail,.85*f.size,.42,true)
 }
 }
 for(let i=waves.length-1;i>=0;i--){
 const w=waves[i];w.t+=dt*2.3
 w.wave.material.opacity=Math.max(0,1-w.t)**2
 w.wave.scale.setScalar(w.r*Math.sqrt(w.t))
 if(w.t>=1){root.remove(w.wave);w.wave.material.dispose();waves.splice(i,1)}
 }
 cloud.begin();shards.count=0
 let active=0
 for(const f of particles){
 const u=(f.age+=dt)/f.life
 if(u>=1)continue
 particles[active++]=f
 f.p.addScaledVector(f.v,dt)
 if(f.shard){
 f.v.y-=dt*26
 if(shards.count>=300)continue
 tmp.position.copy(f.p);tmp.rotation.set(u*8,f.size*47,u*4);tmp.scale.set(1,3,1).multiplyScalar(f.size*(1-u))
 tmp.updateMatrix();shards.setMatrixAt(shards.count++,tmp.matrix)
 }else{
 f.v.multiplyScalar(Math.exp(-dt*1.55));f.v.y+=dt*2.3
 const color=f.hot&&u<.54?u<.14?0xfff3ad:u<.3?0xffab24:0xef4712:u<.72?0x312e32:0x645a55
 cloud.add(f.p.x,f.p.y,f.p.z,f.size*(.66+1.75*u),f.spin+u*2,color,(f.hot?1:.72)*(1-u*u))
 }
 }
 particles.length=active
 shards.instanceMatrix.needsUpdate=true;cloud.end()
 }
 function reset(){
 for(const f of falling)root.remove(f.body)
 for(const w of waves){root.remove(w.wave);w.wave.material.dispose()}
 for(const r of ships.raiders)r.drift=null
 waves.length=falling.length=particles.length=shards.count=0;cloud.begin()
 }
 return {tick,disc,ship,blast,reset,falling,waves}
}
