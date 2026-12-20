import {Flight,liftCapacity,tank,wingDuration} from '../flight.js'
import {defaults} from '../tuning.js'
import {Vector3,Group} from 'three'
import {citadel} from '../city.js'
import {structures} from '../structures.js'
import {canyonGrid} from './canyon-route.js'
export const maps=Object.freeze({alpine:'Frostfang Pass',canyon:'Gilded Canyon',city:'Floating City',gothic:'City After Dark'})
export const mapId=id=>Object.hasOwn(maps,id)?id:'alpine'
export const cityOffset=1340

// Pin workshop defaults for every peer, independent of local campaign saves.
const settings={flight:defaults('flight'),terrain:defaults('terrain'),duel:defaults('duel')}
export const VERSION=3,DT=1/120,R=800
export const rules={lift:25,rocketSpeed:68,rocketDamage:8,move:42,gravity:12,respawn:3}
export const balance=Object.freeze({
 version:1,
 twin:{speed:148,damage:3,reload:.15,range:444},
 scatter:{speed:148,damage:2,reload:.6,range:405},
 lance:{speed:260,damage:9,reload:1,charge:.55,range:780},
 rocket:{speed:68,damage:8,reload:.7,lock:.7,range:680},
 dodge:{duration:.32,cooldown:1},
 bombing:{recharge:45,initial:20,lead:3,radius:32,damage:10}
})
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export function arena(seed,supplied,map='alpine'){
 map=mapId(map)
 const city=map==='city'||map==='gothic',canyon=map==='canyon'
 const town=city?citadel(new Group(),seed||1,map==='gothic','collision'):null
 const frigates=canyon?[-1,1].flatMap(side=>[-305,305].map(z=>({x:side*85,y:92,z}))):[]
 const solids=town?[...town.facades,...town.blocks]:[]
 for(const b of solids)b.z+=cityOffset

 const peaks=[[0,0,253,545],[77,-43,153,392],[-100,28,132,325]]
 for(let i=0;i<12;i++){const a=i*2.399+seed;const r=310+i%3*100;peaks.push([Math.cos(a)*r,Math.sin(a)*r,108+i%4*20,145+i%5*46])}
 for(let i=0;i<32;i++){const a=i*Math.PI/16,r=840+22*Math.sin(seed+3*i);peaks.push([Math.cos(a)*r,Math.sin(a)*r,180+22*Math.cos(7*i),540+105*Math.sin(i*1.71+seed)])}
 // Keep the valley floor separate from rock faces for crash and grind checks.
 const base=city||canyon?0:1250
 function valley(x,z){
  if(city)return town.height(x,z-cityOffset)
  if(canyon)return 0
  const bend=z+44*Math.sin(x*.013+seed)
  return base+68+32*Math.sin(x*.012+seed)*Math.cos(bend*.016)+22*Math.sin(bend*.021+x*.008)+10*Math.cos(x*.039-z*.026)
 }
 function raw(x,z){
  if(city)return valley(x,z)
  if(canyon){
   const river=Math.abs(x-68*Math.sin(z*.009+seed))
   const branch=Math.abs(z+63*Math.sin(x*.014+seed))
   const cut=Math.min(river,branch,Math.abs(river-465)*1.6)
   const mesa=clamp((cut-102)/45,0,1)
   const rim=clamp((Math.hypot(x,z)-675)/99,0,1)
   // Open two lake basins around the frigate pairs so neither hull can
   // intersect a mesa, even on the widest bends.
   const lake=clamp((Math.hypot(x,(Math.abs(z)-305)*1.22)-176)/46,0,1)
   return Math.max(rim*330,lake*mesa*(158+25*Math.sin(z*.019+seed)+23*Math.cos(x*.023)))
  }
  let h=0
  for(const [a,b,r,y] of peaks){let d=Math.hypot(x-a,z-b)/r;h=Math.max(h,y*Math.max(0,1-d)**1.2)}
  const ridge=Math.abs(Math.sin(x*.031+Math.sin(z*.017)*2)*Math.cos(z*.027-x*.009))
  return valley(x,z)+h+Math.min(h*.22,55)*(ridge-.5)
 }
 const step=10,N=205,grid=new Int16Array(N*N)
 if(supplied?.length===N*N)grid.set(supplied)
 else if(canyon)grid.set(canyonGrid(seed,N,step))
 else for(let j=0;j<N;j++)for(let i=0;i<N;i++)grid[j*N+i]=Math.round(raw((i-102)*step,(j-102)*step))
 // Place grind platforms above the actual seeded canyon surface.
 if(canyon)for(const f of frigates){
  let floor=0
  for(let dz=-65;dz<=65;dz+=5)for(const dx of [-14,0,14]){
   const u=clamp((f.x+dx)/step+102,0,N-1),v=clamp((f.z+dz)/step+102,0,N-1)
   floor=Math.max(floor,grid[Math.round(v)*N+Math.round(u)])
  }
  f.y=Math.max(92,floor+38)
 }
 const cover=town?structures(town.facades,town.blocks):canyon?structures(frigates.map(({x,y,z})=>({x,z,w:11.7,d:59,lo:y-15,y:y+11}))):null
 function height(x,z){let u=clamp(x/step+102,0,N-1.001),v=clamp(z/step+102,0,N-1.001),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=j*N+i,h=grid[k],r=grid[k+1],s=grid[k+N],t=grid[k+N+1];return a+b<=1?h+(r-h)*a+(s-h)*b:t+(s-t)*(1-a)+(r-t)*(1-b)}
 let checksum=2166136261
 for(const h of grid){checksum^=h&65535;checksum=Math.imul(checksum,16777619)>>>0}
 function wind(x,y,z){
  const r=Math.hypot(x,z)||1,rim=clamp((r-680)/140,0,1),center=clamp(1-Math.abs(r-250)/180,0,1)
  return {x:Math.sin(z*.012+seed)*4-x/r*rim*24,y:center*5-rim*22,z:Math.cos(x*.011+seed)*4-z/r*rim*24}
 }
 function normal(x,z){
  return new Vector3(height(x-2,z)-height(x+2,z),4,height(x,z-2)-height(x,z+2)).normalize()
 }
 // Pick open columns over this seed's actual terrain. Keep the full
 // collection volume and the boost path clear of balconies and bridges.
 const open=(x,y,z,span)=>!cover||[-12,0,12].every(dx=>[-12,0,12].every(dz=>{
  for(let dy=-32;dy<span;dy+=3)if(cover.solid({x:x+dx,y:y+dy,z:z+dz}))return false
  return true
 }))
 const drafts=[]
 for(let i=0;i<16;i++){
  const outer=i<8,kind=!outer&&i%2===0?'wings':'normal'
  for(let j=0;j<55;j++){
   const a=i*Math.PI/4+(outer?0:.32)+Math.sin(j*2.4)*.29,r=(outer?462:254)+Math.sin(j*3.6)*64
   const x=Math.round(Math.cos(a)*r),z=Math.round(Math.sin(a)*r)
   const floor=Math.max(height(x,z),height(x+16,z),height(x-16,z),height(x,z+16),height(x,z-16))
   const y=Math.ceil(floor)+(kind==='wings'?116:outer?84:57)+Math.floor(j/8)*46
   if(!open(x,y,z,97)||drafts.some(d=>Math.hypot(x-d.x,z-d.z)<75))continue
   drafts.push({x,y,z,kind});break
  }
 }
 for(const d of drafts)for(const v of [d.x,d.y,d.z])checksum=Math.imul(checksum^v,16777619)>>>0
 return {height,grid,N,step,seed,checksum,wind,normal,base,valley,map,city,frigates,drafts,structures:cover,open}
}
export function spawn(i,world){let a=i*Math.PI/4,x=Math.cos(a)*620,z=Math.sin(a)*620
 let y=world.height(x,z)+135
 if(world.city){
  // Choose an approach with a clear view down the first 180 metres.
  // Search each player's own sector, then move above the skyline if needed.
  search:for(let tier=0;tier<=10;tier++)for(let j=0;j<15;j++){
   const angle=a+.31*Math.sin(j*2.4),radius=620-24*(j%4)
   const u=Math.cos(angle)*radius,v=Math.sin(angle)*radius
   const h=world.height(u,v)+170+tier*41
   let clear=true
   for(let d=0;d<=180&&clear;d+=6){
    const f=1-d/radius
    for(const side of [-14,0,14]){
     if(world.structures.solid({x:u*f+side*Math.sin(angle),y:h,z:v*f-side*Math.cos(angle)})){clear=false;break}
    }
   }
   if(clear&&world.open(u,h,v,34)){x=u;z=v;a=angle;y=h;break search}
  }
 }
 while(world.open&&!world.open(x,y,z,34))y+=26
 return {x,y,z,wings:0,wingCD:0,draftCD:0,rescue:0,launchSpeed:0,vx:-26*Math.cos(a),vy:0,vz:-26*Math.sin(a),yaw:a-Math.PI/2,pitch:0,lift:25,boost:50,grind:false,stall:false,dodge:0,cd:0,bomb:20,lock:0}}
// Only serialize values that influence subsequent campaign flight steps.
const fields=['wings','rescue','launchSpeed','yaw','pitch','bank','grip','chain','cool','limit','recovery','recoverySpeed','down','shotDown','rising','grindLaunch','goldReady','goldElapsed','goldSpent','liftG']
export function restoreFlight(s,w,air=new Flight(w,settings)){
 for(const key of fields)if(s[key]!==undefined)air[key]=s[key]
 air.v.set(s.vx,s.vy,s.vz)
 air.face=s.face?new Vector3().fromArray(s.face):null
 air.aim.set(Math.sin(s.yaw)*Math.cos(s.pitch),Math.sin(s.pitch),-Math.cos(s.yaw)*Math.cos(s.pitch))
 air.weather.flow.copy(w.wind(s.x,s.y,s.z))
 return air
}
export function step(s,input,w,dt=DT){
 const air=restoreFlight(s,w),p=new Vector3(s.x,s.y,s.z)
 air.yaw=Number.isFinite(input.yaw)?input.yaw:s.yaw
 air.pitch=clamp(input.pitch??s.pitch,-1.23,1.23)
 const f=clamp(input.forward||0,-1,1),side=clamp(input.side||0,-1,1)
 const k={w:Math.max(0,f),s:Math.max(0,-f),a:Math.max(0,-side),d:Math.max(0,side),shift:!!input.boost,' ':!!input.lift,c:!!input.dive,track:!!input.lock}
 s.cd=Math.max(0,s.cd-dt);s.bomb=Math.max(0,s.bomb-dt)
 s.dodge=Math.max(0,s.dodge-dt)
 if(input.dodge&&!s.heldDodge&&!s.cd){s.dodge=.4;s.cd=balance.dodge.cooldown;s.rollDir=Math.sign(input.dodge)}
 s.heldDodge=!!input.dodge
 if(!s.lift&&!air.down){air.down=true;air.shotDown=true;air.grip=air.cool=air.recovery=0;air.v.y=Math.min(-6,air.v.y-14)}
 s.wingCD=Math.max(0,(s.wingCD||0)-dt)
 s.draftCD=Math.max(0,(s.draftCD||0)-dt)
 for(const d of w.drafts||[]){
  const angel=d.kind==='wings'
  if(air.wings>0||(angel?s.wingCD:s.draftCD)>0||Math.abs(p.y-d.y)>(angel?35:42)||Math.hypot(p.x-d.x,p.z-d.z)>17)continue
  air.autoRecover(.78)
  air.shotDown=false
  s.lift=Math.min(liftCapacity,s.lift+liftCapacity*(angel?.47:.234))
  if(angel){air.wings=wingDuration;s.wingCD=24}
  else s.draftCD=5
  break
 }
 const result=air.step(p,k,dt,s.boost,s.lift,s.dodge?s.rollDir:0)
 s.boost=clamp(s.boost+dt*((air.grip?32:0)-result.rates.boostCost),0,tank)
 if(result.bounce)s.boost*=1-settings.terrain.bounce/100
 if(result.kick&&result.timed)s.lift+=liftCapacity*settings.terrain.refund/100
 else if(result.rates.liftCost){
  s.lift=Math.max(0,s.lift-result.rates.liftCost*dt)
  if(!s.lift){air.down=true;air.shotDown=false}
 }else if(!air.down)s.lift+=dt*liftCapacity*.012
 if(air.grip)s.lift+=dt*3
 s.lift=Math.min(liftCapacity,s.lift)
 for(const key of fields)s[key]=air[key]
 s.face=air.face?.toArray()??null
 Object.assign(s,{x:p.x,y:p.y,z:p.z,vx:air.v.x,vy:air.v.y,vz:air.v.z,grind:!!air.grip,stall:air.down||result.stall})
 return result.bottom?'crash':null
}
export function sweep(a,b,p,r){let dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy+(p.z-a.z)*dz)/(dx*dx+dy*dy+dz*dz||1),0,1);return Math.hypot(a.x+t*dx-p.x,a.y+t*dy-p.y,a.z+t*dz-p.z)<=r}
// Sample at intervals smaller than a terrain cell, including both endpoints.
export function terrainHit(a,b,w,clearance=0){
 const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)/(w.structures?1.4:w.step/2)))
 for(let i=0;i<=n;i++){
  const t=i/n,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=a.z+(b.z-a.z)*t
  if(y<=w.height(x,z)+clearance||w.structures?.solid({x,y,z}))return t
 }
 return null
}
export function contactTime(a,b,p,r){
 const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,ox=a.x-p.x,oy=a.y-p.y,oz=a.z-p.z
 const A=x*x+y*y+z*z,B=2*(ox*x+oy*y+oz*z),C=ox*ox+oy*oy+oz*oz-r*r
 if(C<=0)return 0
 const d=B*B-4*A*C
 if(!A||d<0)return null
 const t=(-B-Math.sqrt(d))/(2*A)
 return t>=0&&t<=1?t:null
}
export function bombPoint(s,w){
 const cp=Math.cos(s.pitch),dx=Math.sin(s.yaw)*cp,dy=Math.sin(s.pitch),dz=-Math.cos(s.yaw)*cp
 let distance=120
 for(let d=10;d<=180;d+=5){
  const x=s.x+dx*d,z=s.z+dz*d
  if(s.y+dy*d<=w.height(x,z)){distance=d;break}
 }
 const x=s.x+dx*distance,z=s.z+dz*distance
 return {x,z,y:w.height(x,z)}
}
