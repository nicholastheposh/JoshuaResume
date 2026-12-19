import {terrainHit} from './contact.js'
import {responseTime} from './aim.js'
import * as T from 'three'
export const pirateRange=245

// Ship guns hit armour. Balloon kills and XP remain the pilot's.
export function crossfire(root,ships){
 const group=new T.Group()
 root.add(group)
 const sphere=new T.SphereGeometry(1,10,8),streak=new T.ConeGeometry(.44,10,8).rotateX(-Math.PI/2)
 const colors=[0xff6025,0x62f8ff].map(color=>new T.MeshBasicMaterial({color,toneMapped:false}))
 const pool=[],up=new T.Vector3(0,1,0)
 function fire(r,h,friendly){
 let b=pool.find(b=>!b.node.visible)
 if(!b){
 const node=new T.Group(),head=new T.Mesh(sphere,colors[0]),tail=new T.Mesh(streak,colors[0])
 tail.position.z=-5;node.add(head,tail);group.add(node)
 b={node,head,tail};pool.push(b)
 }
 const a=h.clone(),z=r.position.clone()
 const dir=Math.sign(z.z-a.z)||1
 a.z+=dir*40;a.y+=17
 z.y-=10
 b.target=r;b.friendly=friendly;b.from=friendly?a:z;b.to=friendly?z:a
 b.duration=b.from.distanceTo(b.to)/132
 b.node.position.copy(b.from);b.age=0;b.node.visible=true;b.tail.visible=true
 b.head.material=b.tail.material=colors[+friendly]
 b.head.scale.setScalar(.85)
 }
 function reset(){
 for(const b of pool)b.node.visible=false
 ships.raiders.forEach((r,i)=>{
 r.opened=false;r.close=false;r.alert=0;r.provoked=0;r.gunTime=.3+i*.1;r.returnTime=1+i*.15
 })
 }
 function step(p,dt,shots=[]){
 for(const r of ships.raiders){
 if(!r.hp)continue
 const distance=p.distanceTo(r.position)
 r.provoked=Math.max(0,r.provoked-dt)
 const inRange=distance<=(r.close?pirateRange+25:pirateRange)||r.provoked>0
 r.alert=inRange?Math.min(responseTime,r.alert+dt):0
 const close=r.alert>=responseTime-1e-8
 if(close!==r.close){
 r.delay=close?0:.65
 r.volley=0;r.close=close
 }
 if(distance>850)continue
 const h=ships.hulls.reduce((a,b)=>a.distanceToSquared(r.position)<b.distanceToSquared(r.position)?a:b)
 if(!close&&(r.gunTime-=dt)<=0){
 fire(r,h,false);r.gunTime=1.95
 }
 if((r.returnTime-=dt)<=0){
 fire(r,h,true);r.returnTime=2.3
 }
 }
 for(const b of pool)if(b.node.visible){
 b.age+=dt
 let u=Math.min(1,b.age/b.duration)
 const pos=b.node.position
 if(b.tail.visible){
 const next=b.from.clone().lerp(b.to,u).addScaledVector(up,80*u*(1-u))
 let hit=terrainHit(pos,next)
 if(!hit){
 const segment=new T.Line3(pos,next)
 for(const round of shots){
 if(round.bad!==b.friendly||!round.ttl||(!round.bullet&&!round.railPower&&!round.shell))continue
 const point=segment.closestPointToPoint(round.m.position,true,new T.Vector3())
 if(point.distanceTo(round.m.position)>(round.railPower?5:1.5))continue
 if(!round.railPower)round.ttl=0
 hit=point;break
 }
 }
 if(!hit&&u>=1&&b.friendly&&b.target.hp>0){
 const r=b.target
 if(r.shield.active)r.shield.blocks(b.from,7)
 else if(r.opened)r.hp=Math.max(1,r.hp-1)
 }
 pos.copy(hit||next)
 if(hit){u=1;b.duration=b.age}
 }
 if(u<1){
 const tangent=b.to.clone().sub(b.from).addScaledVector(up,80-160*u)
 b.node.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),tangent.normalize())
 }else{
 b.tail.visible=false
 const age=(b.age-b.duration)/.32
 b.head.scale.setScalar(6*Math.sin(Math.PI*age))
 b.node.visible=age<1
 }
 }
 }
 return {reset,step}
}
