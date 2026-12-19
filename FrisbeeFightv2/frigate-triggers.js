import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three'
import {projectile} from './ordnance.js'
import {deckMuzzles} from './hull.js'
export function frigateTriggers(root,ships){
 const pads=[],muzzles=deckMuzzles()
 const previous=new T.Vector3(),closest=new T.Vector3()
 const parts=[7,5.8].map(r=>new T.TorusGeometry(r,r===7?.24:.08,8,48).toNonIndexed())
 for(let i=0;i<8;i++){
 const a=i*Math.PI/4
 parts.push(new T.OctahedronGeometry(.45).translate(Math.cos(a)*7,Math.sin(a)*7,0))
 }
 const geometry=mergeGeometries(parts)
 let havePrevious=false
 for(const h of ships.hulls){
  if(h.carrier)continue
  const group=new T.Group(),mat=new T.MeshBasicMaterial({color:0xffcf69,transparent:true,opacity:.9,depthWrite:false,toneMapped:false})
  group.add(new T.Mesh(geometry,mat))
  root.add(group);pads.push({h,group,cool:0,inside:false,mat})
 }
 function reset(){havePrevious=false;for(const d of pads){d.cool=0;d.inside=false;d.queue=[];d.group.visible=true}}
 function tick(p,dt,time,fire,notify,recharge,enemies=[]){
  const valid=t=>t&&t.hp>0&&t.visible!==false&&t.model?.visible!==false
  for(const d of pads){
   d.queue??=[]
   d.cool=Math.max(0,d.cool-dt)
   d.group.position.copy(d.h);d.group.position.y+=22
   const dist=p.distanceTo(d.group.position)
   const inside=Math.abs(p.z-d.group.position.z)<1.5&&Math.hypot(p.x-d.group.position.x,p.y-d.group.position.y)<7
   d.group.visible=dist<650
   d.mat.color.setHex(d.cool>0?0x7998ae:0xffcf69)
   let crossed=inside
   if(havePrevious&&(previous.z-d.group.position.z)*(p.z-d.group.position.z)<=0&&Math.abs(p.z-previous.z)>1e-6){
    const t=(d.group.position.z-previous.z)/(p.z-previous.z)
    closest.lerpVectors(previous,p,t)
    crossed ||= Math.hypot(closest.x-d.group.position.x,closest.y-d.group.position.y)<7
   }
   if(crossed&&!d.inside&&!d.cool){
    const nearby=enemies.filter(t=>valid(t)&&t.position.distanceTo(d.h)<550)
    nearby.sort((a,b)=>a.position.distanceToSquared(d.h)-b.position.distanceToSquared(d.h))
    if(nearby.length){
     d.cool=recharge;notify(true)
     for(let gun=0;gun<muzzles.length;gun++)for(let round=0;round<3;round++){
      d.queue.push({gun,round,delay:gun*.035+round*.13,target:nearby[gun%nearby.length]})
     }
    }else{d.cool=2;notify(false)}
   }
   for(let i=d.queue.length-1;i>=0;i--){
    const shot=d.queue[i];shot.delay-=dt
    if(shot.delay>0)continue
    d.queue.splice(i,1)
    const target=valid(shot.target)?shot.target:enemies.filter(valid).sort((a,b)=>a.position.distanceToSquared(d.h)-b.position.distanceToSquared(d.h))[0]
    if(!target||target.position.distanceTo(d.h)>550)continue
    const origin=d.h.clone().add(new T.Vector3(...muzzles[shot.gun]))
    const m=projectile('missile',origin);m.scale.setScalar(1.8)
    const arc=new T.Vector3((shot.round-1)*.23,.7+shot.round*.12,-.2)
    const v=target.position.clone().sub(origin).normalize().add(arc).normalize()
    fire(m,v,target,arc)
   }
   d.inside=inside
  }
  previous.copy(p);havePrevious=true
 }
 return {tick,reset,pads}
}
