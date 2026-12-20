import {arena,spawn,step,terrainHit,contactTime,bombPoint,DT,VERSION,balance} from './shared.js'
export function tick(r,{send,broadcast}){r.tick++;r.time+=1/60
 const players=[...r.players.values()]
 r.poses??=[]
 r.poses.push({time:r.time,players:new Map(players.filter(p=>p.state&&!p.dead).map(p=>[p.id,{x:p.state.x,y:p.state.y,z:p.state.z,life:p.life,shield:p.state.shield,dodge:p.state.dodge}]))})
 while(r.poses.length&&r.time-r.poses[0].time>.25)r.poses.shift()
 for(const p of players)if(p.state)p.previous={x:p.state.x,y:p.state.y,z:p.state.z}
 for(const p of players){
  if(!p.ws&&Date.now()>p.until){p.dead=true;p.forfeit=true}
  if(p.dead){if(r.mode==='deathmatch'&&!p.forfeit&&(p.respawn-=1/60)<=0){p.life++;p.receivedSeq=p.seq=-1;p.queue=[];p.state=spawn((players.indexOf(p)+r.tick)%8,r.world);p.state.shield=2;p.dead=false;p.input={};p.out=0;p.crash=false;p.fire=false;p.wasLock=false;p.locks=[];p.lockProgress=0;p.charging=false;p.charge=0;p.bombHeld=false}continue}
  while(p.queue?.length&&p.queue[0].at<=Date.now()){let q=p.queue.shift();if(q.life===p.life){p.input=q.input;p.seq=q.seq;p.fire=q.fire;if(!q.bomb&&p.bombHeld&&!q.cancel)p.call=true;p.bombHeld=q.bomb;if(q.cancel)p.bombHeld=false;p.received=Date.now()}}
  const input=p.ws&&Date.now()-p.received<250?p.input:{}
  p.activeInput=input
  if(!p.ws||Date.now()-p.received>=250){p.wasLock=false;p.locks=[];p.lockProgress=0;p.bombHeld=false;p.charging=false;p.charge=0;p.call=false}
  if(p.call){p.call=false;if(p.state.bomb<=0){
   p.state.bomb=45;p.state.shield=0
   const s=p.state
   const {x,z}=bombPoint(s,r.world)
   r.runs??=[];r.runs.push({owner:p.id,x,z,yaw:s.yaw,start:r.time+3,next:0})
   broadcast(r,{type:'bombing',x,z,yaw:s.yaw,lead:3})

  }}
  for(let j=0;j<2;j++)if(step(p.state,input,r.world,DT)==='crash'){p.crash=true;break}
  p.state.shield=Math.max(0,(p.state.shield||0)-1/60)
  const d=Math.hypot(p.state.x,p.state.z);p.out=d>850?(p.out||0)+1/60:0
  if(p.out>5)p.crash=true
  if(r.mode==='elimination'&&r.time>150){const radius=Math.max(85,800-(r.time-150)*4);if(d>radius){p.storm=(p.storm||0)+1/60;if(p.storm>5)p.crash=true}else p.storm=0}
  p.state.rocketCd=Math.max(0,(p.state.rocketCd||0)-1/60)
  if(input.lock&&!p.state.rocketCd){
   const s=p.state,cp=Math.cos(s.pitch),dx=Math.sin(s.yaw)*cp,dy=Math.sin(s.pitch),dz=-Math.cos(s.yaw)*cp
   // Estimate the remote view time once, bounded to the retained history.
   const viewed=r.time-Math.min(.15,(p.rtt||0)/2000+.075)
   const pose=r.poses.reduce((best,q)=>Math.abs(q.time-viewed)<Math.abs(best.time-viewed)?q:best,r.poses[0])
   const candidates=players.filter(q=>q!==p&&!q.dead).map(q=>{
    const old=pose.players.get(q.id),target=old?.life===q.life?old:q.state
    const x=target.x-s.x,y=target.y-s.y,z=target.z-s.z,d=Math.hypot(x,y,z)||1
    return {q,target,d,alignment:(x*dx+y*dy+z*dz)/d}
   }).filter(t=>t.d<balance.rocket.range&&t.alignment>.97&&!terrainHit(s,t.target,r.world)&&!terrainHit(s,t.q.state,r.world)).sort((a,b)=>b.alignment-a.alignment)
   const target=(candidates.find(c=>!p.locks?.includes(c.q.id))||candidates[0])?.q
   p.locks??=[]
   if(target&&p.locks.length<2){
    p.lockProgress=Math.min(1,(p.lockProgress||0)+1/(balance.rocket.lock*60))
    if(p.lockProgress>=1){p.locks.push(target.id);p.lockProgress=0}
   }
   s.lock=p.locks.length+(p.lockProgress||0)
  }else{
   if(p.wasLock&&!p.state.rocketCd&&!input.cancel){
    const s=p.state,cp=Math.cos(s.pitch)
    for(const [index,target] of (p.locks||[]).entries())if(!r.players.get(target)?.dead&&r.players.has(target)){
     r.shots.push({owner:p.id,target,life:p.life,x:s.x+Math.sin(s.yaw)*1.4,y:s.y-.35,z:s.z-Math.cos(s.yaw)*1.4,vx:Math.sin(s.yaw+(index?-.25:.25))*cp*balance.rocket.speed,vy:Math.sin(s.pitch)*balance.rocket.speed,vz:-Math.cos(s.yaw+(index?-.25:.25))*cp*balance.rocket.speed,ttl:balance.rocket.range/balance.rocket.speed,rocket:true})
     s.shield=0;s.rocketCd=balance.rocket.reload
    }
   }
   p.locks=[];p.lockProgress=0;p.state.lock=0
  }
  p.wasLock=!!input.lock
  const firing=!!input.fire
  if(input.weapon===2&&firing)p.charge=Math.min(balance.lance.charge,(p.charge||0)+1/60)
  const lanceRelease=input.weapon===2&&!firing&&p.charging&&p.charge>=balance.lance.charge
  p.charging=input.weapon===2&&firing
  if((input.weapon===2?lanceRelease:firing)&&!p.state.cdFire){const s=p.state,cp=Math.cos(s.pitch),profile=[balance.twin,balance.scatter,balance.lance][input.weapon],speed=profile.speed
   const count=input.weapon===1?12:input.weapon===2?1:2
   for(let i=0;i<count;i++){
    const angle=i*2.39996+r.tick*.31
    const radius=input.weapon===1?.052*Math.pow(i/Math.max(1,count-1),.9):input.weapon===0?.022*(i?1:-1):0
    const yaw=s.yaw+radius*Math.cos(angle)/Math.max(.2,cp)
    const pitch=s.pitch+radius*Math.sin(angle)
    const side=(p.barrel=(p.barrel||0)+1)%2?.45:-.45
    r.shots.push({owner:p.id,life:p.life,x:s.x+Math.cos(s.yaw)*side+Math.sin(yaw)*1.4,
     y:s.y+Math.sin(pitch)*1.4,z:s.z+Math.sin(s.yaw)*side-Math.cos(yaw)*1.4,
     vx:Math.sin(yaw)*Math.cos(pitch)*speed,vy:Math.sin(pitch)*speed,vz:-Math.cos(yaw)*Math.cos(pitch)*speed,
     ttl:profile.range/speed,damage:profile.damage,scatter:input.weapon===1})
   }
   s.shield=0;s.cdFire=profile.reload;p.charge=0
  }
  if(input.weapon!==2||(!firing&&!lanceRelease))p.charge=0
  p.state.cdFire=Math.max(0,(p.state.cdFire||0)-1/60);p.fire=false
 }
 for(const run of r.runs||[]){
  const age=r.time-run.start
  while(run.next<9&&age>=run.next*.35){
   const n=run.next++,lane=(n%3-1)*22,along=(Math.floor(n/3)-1)*18
   const dx=Math.sin(run.yaw),dz=-Math.cos(run.yaw),x=run.x+Math.cos(run.yaw)*lane+dx*along,z=run.z+Math.sin(run.yaw)*lane+dz*along
   r.shots.push({owner:run.owner,x,y:r.world.height(x,z)+110,z,vx:dx*14,vy:-8,vz:dz*14,ttl:12,bomb:true})
  }
 }
 r.runs=(r.runs||[]).filter(q=>q.next<9)
 for(let i=0;i<players.length;i++)for(let j=i+1;j<players.length;j++){
  const a=players[i],b=players[j];if(a.dead||b.dead||a.state.shield||b.state.shield)continue
  const from={x:b.previous.x-a.previous.x,y:b.previous.y-a.previous.y,z:b.previous.z-a.previous.z}
  const to={x:b.state.x-a.state.x,y:b.state.y-a.state.y,z:b.state.z-a.state.z}
  if(contactTime(from,to,{x:0,y:0,z:0},5)===null)continue
  r.pairs??=new Map()
  const pair=[a.id,b.id].sort().join(':')
  if((r.pairs.get(pair)||0)>r.time)continue
  let x=to.x,y=to.y,z=to.z,d=Math.hypot(x,y,z)
  if(d<.001){x=from.x;y=from.y;z=from.z;d=Math.hypot(x,y,z)||1}
  x/=d;y/=d;z/=d
  let speed=(a.state.vx-b.state.vx)*x+(a.state.vy-b.state.vy)*y+(a.state.vz-b.state.vz)*z
  if(speed<3||a.state.dodge||b.state.dodge)continue
  const energy=Math.min(16,2+speed*speed*.004)
  const aimed=(p,x,y,z)=>Math.sin(p.state.yaw)*Math.cos(p.state.pitch)*x+Math.sin(p.state.pitch)*y-Math.cos(p.state.yaw)*Math.cos(p.state.pitch)*z>-.15
  const attackA=!!(a.activeInput?.fire||a.activeInput?.lock&&a.activeInput?.boost)&&aimed(a,x,y,z)
  const attackB=!!(b.activeInput?.fire||b.activeInput?.lock&&b.activeInput?.boost)&&aimed(b,-x,-y,-z)
  const damageA=energy*(attackB?1.25:.65),damageB=energy*(attackA?1.25:.65)
  a.state.lift=Math.max(0,a.state.lift-damageA);b.state.lift=Math.max(0,b.state.lift-damageB)
  a.state.vx-=x*speed*.7;a.state.vy-=y*speed*.7;a.state.vz-=z*speed*.7
  b.state.vx+=x*speed*.7;b.state.vy+=y*speed*.7;b.state.vz+=z*speed*.7
  a.attacker=b.id;b.attacker=a.id;a.hit=b.hit=r.time
  r.pairs.set(pair,r.time+.5)
  broadcast(r,{type:'impact',a:a.id,b:b.id,x:(a.state.x+b.state.x)/2,y:(a.state.y+b.state.y)/2,z:(a.state.z+b.state.z)/2,energy})
 }
 for(const b of r.shots){let a=b.prev={x:b.x,y:b.y,z:b.z}
 if(b.rocket){const t=r.players.get(b.target);if(t&&!t.dead){let dx=t.state.x-b.x,dy=t.state.y-b.y,dz=t.state.z-b.z,l=Math.hypot(dx,dy,dz)||1;let k=1-Math.exp(-4/60);b.vx+=(dx/l*balance.rocket.speed-b.vx)*k;b.vy+=(dy/l*balance.rocket.speed-b.vy)*k;b.vz+=(dz/l*balance.rocket.speed-b.vz)*k}}
 b.x+=b.vx/60;b.y+=b.vy/60;b.z+=b.vz/60;b.ttl-=1/60
 b.vy-=b.bomb?18/60:0
 let ground=terrainHit(a,b,r.world),first=ground??Infinity,victim=null
 if(!b.bomb)for(const p of players)if(!p.dead&&p.id!==b.owner&&!p.state.shield&&!p.state.dodge){
   const old=p.previous||p.state
   const from={x:a.x-old.x,y:a.y-old.y,z:a.z-old.z},to={x:b.x-p.state.x,y:b.y-p.state.y,z:b.z-p.state.z}
   const t=contactTime(from,to,{x:0,y:0,z:0},3)
  if(t!==null&&t<first){first=t;victim=p}
 }
 if(first!==Infinity){
  b.ttl=0
  b.x=a.x+(b.x-a.x)*first;b.y=a.y+(b.y-a.y)*first;b.z=a.z+(b.z-a.z)*first
   if(victim){victim.state.lift=Math.max(0,victim.state.lift-(b.damage||(b.rocket?balance.rocket.damage:3)));victim.state.vx+=b.vx*.08;victim.state.vy+=3;victim.attacker=b.owner;victim.hit=r.time}
  if(b.bomb)for(const p of players)if(!p.dead&&!p.state.shield){
   const d=Math.hypot(p.state.x-b.x,p.state.y-b.y,p.state.z-b.z)
   if(d<32&&!terrainHit({x:b.x,y:b.y+1,z:b.z},p.state,r.world)){p.state.lift=Math.max(0,p.state.lift-10*(1-d/32));p.state.vy+=16*(1-d/32);if(p.id!==b.owner){p.attacker=b.owner;p.hit=r.time}}
  }
 }
 }
 // Broad phase around each rocket, followed by a relative swept contact.
 const cells=new Map(),cell=12,key=(x,y,z)=>[x,y,z].join(',')
 for(const b of r.shots)if(b.ttl>0&&!b.rocket&&!b.bomb&&b.prev){
  const k=key(Math.floor(b.x/cell),Math.floor(b.y/cell),Math.floor(b.z/cell))
  if(!cells.has(k))cells.set(k,[]);cells.get(k).push(b)
 }
 for(const a of r.shots)if(a.rocket&&a.ttl>0&&a.prev){
  const x=Math.floor(a.x/cell),y=Math.floor(a.y/cell),z=Math.floor(a.z/cell)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)for(const b of cells.get(key(x+i,y+j,z+k))||[]){
   if(a.owner===b.owner||b.ttl<=0||a.ttl<=0)continue
   const from={x:b.prev.x-a.prev.x,y:b.prev.y-a.prev.y,z:b.prev.z-a.prev.z},to={x:b.x-a.x,y:b.y-a.y,z:b.z-a.z}
   if(contactTime(from,to,{x:0,y:0,z:0},1.8)!==null){
    a.hp=(a.hp??3)-(b.scatter?.5:b.damage||3);b.ttl=0
    if(a.hp<=0)a.ttl=0
   }
  }
 }
 r.shots=r.shots.filter(b=>b.ttl>0)
 for(const p of players)if(!p.dead&&p.crash){p.dead=true;p.crash=false;p.respawn=3;const killer=r.players.get(p.attacker);p.spectate=killer&&r.time-p.hit<8?killer.id:null;if(p.spectate)killer.score++;broadcast(r,{type:'death',id:p.id})}
 let alive=players.filter(p=>!p.dead)
 if(r.mode==='elimination'&&alive.length<=1){
  if(alive[0])alive[0].rounds++
  if(alive[0]?.rounds>=3){r.phase='result';broadcast(r,{type:'result',winner:alive[0].id});return}
  broadcast(r,{type:'roundResult',winner:alive[0]?.id})
  r.world=arena(r.seed,null,r.map);r.tick=0;r.time=0;r.shots=[];r.runs=[];r.poses=[];r.pairs=new Map();r.baselines=new Map();r.round++
  players.forEach((p,i)=>{p.life++;p.state=spawn(i,r.world);p.state.shield=2;p.dead=!!p.spectator;p.input={};p.seq=p.receivedSeq=-1;p.queue=[];p.out=0;p.storm=0;p.charge=0;p.locks=[];p.ack=null})
  broadcast(r,{type:'start',map:r.map,seed:r.seed,checksum:r.world.checksum,version:VERSION,round:r.round,mode:r.mode});return
 }
 if(r.mode==='deathmatch'&&(r.sudden||players.some(p=>p.score>=10)||r.time>=480)){
  const best=Math.max(...players.map(p=>p.score)),leaders=players.filter(p=>p.score===best&&!p.forfeit)
  if(leaders.length===1){r.phase='result';broadcast(r,{type:'result',winner:leaders[0].id});return}
  if(!r.sudden){r.sudden=true;broadcast(r,{type:'suddenDeath'})}
 }

 if(r.tick%3===0){
  const shots=r.shots.map(b=>{
   b.id??=(r.shotId=(r.shotId||0)+1)
   return [b.id,Math.round(b.x*10),Math.round(b.y*10),Math.round(b.z*10),b.bomb?2:b.rocket?1:b.scatter?3:b.damage===balance.lance.damage?4:0,b.vx,b.vy,b.vz,players.findIndex(p=>p.id===b.owner)]
  })
  const snapshot={type:'snapshot',round:r.round,tick:r.tick,time:r.time,runs:r.runs.map(q=>({...q})),players:players.map(p=>({id:p.id,life:p.life,seq:p.seq,dead:p.dead,spectate:p.dead?p.spectate:null,score:p.score,state:{...p.state},out:p.out})),shots}
  r.baselines??=new Map();r.baselines.set(r.tick,snapshot)
  if(r.baselines.size>64)r.baselines.delete(r.baselines.keys().next().value)
  for(const p of players)if(p.ws){
   const base=r.baselines.get(p.ack),ws=p.ws
   let packet=snapshot
   if(base&&base.tick!==snapshot.tick&&r.tick%60!==0){
    const oldPlayers=new Map(base.players.map(v=>[v.id,JSON.stringify(v)])),oldShots=new Map(base.shots.map(v=>[v[0],JSON.stringify(v)]))
    const ids=new Set(shots.map(v=>v[0]))
    packet={type:'snapshotDelta',round:r.round,base:base.tick,tick:r.tick,time:r.time,runs:r.runs,
     players:snapshot.players.filter(v=>oldPlayers.get(v.id)!==JSON.stringify(v)),
     removedPlayers:base.players.filter(v=>!r.players.has(v.id)).map(v=>v.id),
     shots:shots.filter(v=>oldShots.get(v[0])!==JSON.stringify(v)),
     removedShots:base.shots.filter(v=>!ids.has(v[0])).map(v=>v[0])}
   }
   if(p.id===r.owner){
    const fastest=Math.min(...players.filter(q=>q!==p&&q.ws&&q.rtt!==undefined).map(q=>q.rtt))
    const delay=Number.isFinite(fastest)?Math.max(0,Math.min(150,(fastest-(p.rtt||0))/2)):0
    if(delay){setTimeout(()=>send(ws,packet),delay);continue}
   }
   send(ws,packet)
  }
 }
}
