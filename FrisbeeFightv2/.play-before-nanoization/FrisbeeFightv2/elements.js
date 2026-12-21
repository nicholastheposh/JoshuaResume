import {tune} from './tuning.js'
import * as T from 'three'
export const isBoss=t=>!!(t?.gun||t?.guard||t?.castle)
export const potency=t=>isBoss(t)?1/3:1
export const capacity=(stage,stats,bonus=false)=>[0,2,6,14][stage]+(stats.rack||0)+Number(bonus)
export function perks(stats,reload){
 const r=tune.rewards
 return [
 ['Extra rocket','+1 missile per salvo',()=>{stats.rack++;reload()}],
 ['Ramjet','+'+r.jet+'% missile speed',()=>stats.jet+=r.jet/100],
 ['Overdrive','+'+r.slug+'% bullets / +6% lift cost',()=>{stats.slug+=r.slug/100;stats.lift*=1.06}],
 ['Heavy rounds','+'+r.heavy+'% gun damage / -10% speed',()=>{stats.heavy*=1+r.heavy/100;stats.slug*=.9}],
 ...(!stats.cold?[['Frost','Slow '+r.frost+'% / -5% gun damage',()=>{stats.cold=true;stats.heavy*=.95}]]:[]),
 ...(!stats.arc?[['Arc bolt','Chain to 2 / +8% gun delay',()=>{stats.arc=true;stats.rate*=1.08;stats.scatter*=1.08}]]:[]),
 ...(!stats.wind?[['Gale','Knockback / pulse every '+r.pulse+'s',()=>stats.wind=true]]:[])
 ]
}
export function elements(scene){
 const active=new Map(),effects=[]
 let gust=0,arc=0
 function line(a,b,defense=false){
  const points=[a.clone()]
  if(!defense)for(let i=1;i<9;i++)points.push(a.clone().lerp(b,i/9).add(new T.Vector3().randomDirection().multiplyScalar(1.7)))
  points.push(b.clone())
  const node=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:defense?0xff7040:0x94edff,toneMapped:false,transparent:true}))
  scene.add(node);effects.push({node,life:.16})
 }
 function bump(t,dir,strength,cold=false){
  if(!active.has(t))active.set(t,{impulse:new T.Vector3(),cold:0})
  const a=active.get(t)
  a.impulse.addScaledVector(dir,strength*potency(t)).clampLength(0,46*potency(t))
  if(cold)a.cold=tune.rewards.thaw
 }
 function fire(p,targets,clear){
  if(gust>0)return
  gust=tune.rewards.pulse
  for(const t of targets()){
   const dir=t.position.clone().sub(p),d=dir.length()
   if(d<tune.rewards.radius&&clear(p,t.position))bump(t,dir.normalize(),2.75*tune.rewards.gust*(1-d/tune.rewards.radius))
  }
  const node=new T.Mesh(new T.SphereGeometry(1,24,14),new T.MeshBasicMaterial({color:0xbcffe7,wireframe:true,transparent:true,depthWrite:false}))
  node.position.copy(p);scene.add(node);effects.push({node,life:.34,wave:true})
 }
 function hit(t,dir,stats,targets,clear,bolt){
  if(stats.cold||stats.wind)bump(t,dir,stats.wind?tune.rewards.gust:0,stats.cold)
  if(!stats.arc||arc>0)return
  const nearby=targets.filter(o=>o!==t&&o.position.distanceTo(t.position)<tune.rewards.reach&&clear(t.position,o.position))
  nearby.sort((a,b)=>a.position.distanceToSquared(t.position)-b.position.distanceToSquared(t.position))
  for(const other of nearby.slice(0,2)){
   arc=tune.rewards.chain;line(t.position,other.position)
   bolt(other,tune.rewards.arc*potency(other),t.position)
  }
 }
 function tick(dt,move){
  gust-=dt;arc-=dt
  for(const [t,a] of active){
   a.cold-=dt
   t.pace=a.cold>0?1-tune.rewards.frost/100*potency(t):1
   if(t.hp>0&&a.impulse.lengthSq()>.04)move(t,a.impulse.clone().multiplyScalar(dt))
   a.impulse.multiplyScalar(Math.exp(-dt*4))
   if(t.hp<=0||a.cold<=0&&a.impulse.lengthSq()<=.04){t.pace=1;active.delete(t)}
  }
  for(let i=effects.length-1;i>=0;i--){
   const f=effects[i],m=f.node
   f.life-=dt
   if(f.life<=0){
    m.removeFromParent();m.geometry.dispose();m.material.dispose();effects.splice(i,1);continue
   }
   if(f.wave)m.scale.setScalar((.34-f.life)*tune.rewards.radius/.34)
   m.material.opacity=f.wave?f.life*.45:f.life*6
  }
 }
 function reset(){
  for(const t of active.keys())t.pace=1
  active.clear();tick(1);gust=arc=0
 }
 return {reset,fire,hit,tick,line}
}
