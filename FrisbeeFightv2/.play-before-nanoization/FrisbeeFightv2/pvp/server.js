import {WebSocketServer} from 'ws'
import {createServer} from 'node:http'
import {randomBytes} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {arena,spawn,step,sweep,DT,VERSION} from './shared.js'
const rooms=new Map(),token=()=>randomBytes(24).toString('hex')
const send=(c,m)=>{if(c?.readyState===1&&c.bufferedAmount<1000000)c.send(JSON.stringify(m))}
const broadcast=(r,m)=>{for(const p of r.players.values())send(p.ws,m)}
function lobby(r){broadcast(r,{type:'lobby',code:r.code,owner:r.owner,mode:r.mode,phase:r.phase,players:[...r.players.values()].map(({id,name,ready,ws,score})=>({id,name,ready,online:!!ws,score}))})}
function code(){let c;do{c=randomBytes(4).toString('hex').slice(0,6).toUpperCase()}while(rooms.has(c));return c}
function join(r,ws,name){const id=token(),secret=token(),p={id,secret,ws,name:String(name||'Pilot').slice(0,24),ready:false,score:0,rounds:0};r.players.set(id,p);if(!r.owner)r.owner=id;send(ws,{type:'joined',id,secret,code:r.code});lobby(r);return p}
function start(r){r.world=arena(r.seed=(Math.random()*1e7)|0);r.phase='match';r.time=0;r.tick=0;r.shots=[];r.events=[];r.round=(r.round||0)+1
 let i=0;for(const p of r.players.values()){p.score??=0;p.rounds??=0;p.life=(p.life||0)+1;p.state=spawn(i++,r.world);p.state.shield=2;p.input={};p.dead=false;p.seq=-1;p.last=-1;p.respawn=0}
 broadcast(r,{type:'start',seed:r.seed,version:VERSION,round:r.round,mode:r.mode});lobby(r)}
function tick(r){r.tick++;r.time+=1/60
 const players=[...r.players.values()]
 for(const p of players){
  if(!p.ws&&Date.now()>p.until){p.dead=true;p.forfeit=true}
  if(p.dead){if(r.mode==='deathmatch'&&!p.forfeit&&(p.respawn-=1/60)<=0){p.life++;p.state=spawn((players.indexOf(p)+r.tick)%8,r.world);p.state.shield=2;p.dead=false;p.input={}}continue}
  const input=p.ws&&Date.now()-p.received<250?p.input:{}
  if(p.call){p.call=false;if(p.state.bomb<=0){
   p.state.bomb=45;p.state.shield=0
   const s=p.state
   for(let n=-2;n<=2;n++){
    const x=s.x+Math.sin(s.yaw)*65+Math.cos(s.yaw)*n*9,z=s.z-Math.cos(s.yaw)*65+Math.sin(s.yaw)*n*9
    r.shots.push({owner:p.id,life:p.life,x,y:r.world.height(x,z)+100,z,vx:Math.sin(s.yaw)*5,vy:-12,vz:-Math.cos(s.yaw)*5,ttl:6,bomb:true})
   }
   broadcast(r,{type:'bombing',x:s.x+Math.sin(s.yaw)*65,z:s.z-Math.cos(s.yaw)*65})
  }}
  for(let j=0;j<2;j++)if(step(p.state,input,r.world,DT)==='crash'){p.crash=true;break}
  p.state.shield=Math.max(0,(p.state.shield||0)-1/60)
  const d=Math.hypot(p.state.x,p.state.z);p.out=d>850?(p.out||0)+1/60:0
  if(p.out>5)p.crash=true
  if(input.lock){p.state.lock=Math.min(1,(p.state.lock||0)+1/42)}
  else if(p.wasLock&&p.state.lock>=1&&!p.state.cdFire){
   const s=p.state,dir=q=>((q.state.x-s.x)*Math.sin(s.yaw)-(q.state.z-s.z)*Math.cos(s.yaw))
   const target=players.filter(q=>q!==p&&!q.dead&&dir(q)>0&&dir(q)<680).sort((a,b)=>dir(a)-dir(b))[0]
   if(target){const cp=Math.cos(s.pitch);r.shots.push({owner:p.id,target:target.id,life:p.life,x:s.x,y:s.y,z:s.z,vx:Math.sin(s.yaw)*cp*88,vy:Math.sin(s.pitch)*88,vz:-Math.cos(s.yaw)*cp*88,ttl:6,rocket:true});s.shield=0;s.cdFire=.7}
   s.lock=0
  }else if(!input.lock)p.state.lock=0
  p.wasLock=!!input.lock
  if(p.fire&&!p.state.cdFire){const s=p.state,cp=Math.cos(s.pitch),speed=[148,148,220][input.weapon]||148
   const count=input.weapon===1?9:input.weapon===2?1:2
   for(let i=0;i<count;i++){let yaw=s.yaw+(i-(count-1)/2)*.012
   r.shots.push({owner:p.id,life:p.life,x:s.x,y:s.y,z:s.z,vx:Math.sin(yaw)*cp*speed,vy:Math.sin(s.pitch)*speed,vz:-Math.cos(yaw)*cp*speed,ttl:3})}
   s.shield=0;s.cdFire=[.15,.6,1][input.weapon]||.15
  }
  p.state.cdFire=Math.max(0,(p.state.cdFire||0)-1/60);p.fire=false
 }
 for(const b of r.shots){let a={x:b.x,y:b.y,z:b.z}
 if(b.rocket){const t=r.players.get(b.target);if(t&&!t.dead){let dx=t.state.x-b.x,dy=t.state.y-b.y,dz=t.state.z-b.z,l=Math.hypot(dx,dy,dz)||1;let k=1-Math.exp(-4/60);b.vx+=(dx/l*88-b.vx)*k;b.vy+=(dy/l*88-b.vy)*k;b.vz+=(dz/l*88-b.vz)*k}}
 b.x+=b.vx/60;b.y+=b.vy/60;b.z+=b.vz/60;b.ttl-=1/60
 b.vy-=b.bomb?18/60:0
 if(b.y<r.world.height(b.x,b.z)){
  b.ttl=0
  if(b.bomb)for(const p of players)if(!p.dead&&!p.state.shield){
   const d=Math.hypot(p.state.x-b.x,p.state.y-b.y,p.state.z-b.z)
   if(d<32){p.state.lift=Math.max(0,p.state.lift-10*(1-d/32));p.state.vy+=16*(1-d/32);if(p.id!==b.owner){p.attacker=b.owner;p.hit=r.time}}
  }
 }
 for(const p of players)if(!p.dead&&p.id!==b.owner&&!p.state.shield&&sweep(a,b,p.state,3)){
 if(b.bomb)continue
 if(p.state.dodge>0)continue
 p.state.lift=Math.max(0,p.state.lift-(b.rocket?8:3));p.state.vx+=b.vx*.08;p.state.vy+=3;p.attacker=b.owner;p.hit=r.time;b.ttl=0;break}
 }
 r.shots=r.shots.filter(b=>b.ttl>0)
 for(const p of players)if(!p.dead&&p.crash){p.dead=true;p.crash=false;p.respawn=3;const killer=r.players.get(p.attacker);if(killer&&r.time-p.hit<8)killer.score++;broadcast(r,{type:'death',id:p.id})}
 let alive=players.filter(p=>!p.dead)
 if(r.mode==='elimination'&&alive.length<=1){
  if(alive[0])alive[0].rounds++
  if(alive[0]?.rounds>=3){r.phase='result';broadcast(r,{type:'result',winner:alive[0].id});return}
  broadcast(r,{type:'roundResult',winner:alive[0]?.id})
  r.world=arena(r.seed);r.tick=0;r.time=0;r.shots=[];r.round++
  players.forEach((p,i)=>{p.life++;p.state=spawn(i,r.world);p.state.shield=2;p.dead=false;p.input={};p.seq=-1;p.out=0})
  broadcast(r,{type:'start',seed:r.seed,version:VERSION,round:r.round,mode:r.mode});return
 }
 if(r.mode==='deathmatch'&&(players.some(p=>p.score>=10)||r.time>=480)){r.phase='result';broadcast(r,{type:'result',winner:players.slice().sort((a,b)=>b.score-a.score)[0]?.id});return}
 if(r.tick%3===0)broadcast(r,{type:'snapshot',tick:r.tick,players:players.map(p=>({id:p.id,life:p.life,seq:p.seq,dead:p.dead,score:p.score,state:p.state,out:p.out})),shots:r.shots})
}
const http=createServer(async(req,res)=>{try{let path=new URL(req.url,'http://localhost').pathname;if(path==='/health'){res.end('ok');return}if(path!=='/'&&path!=='/Play.html'){res.writeHead(404).end();return}res.setHeader('Content-Type','text/html');res.end(await readFile(new URL('../Play.html',import.meta.url)))}catch{res.writeHead(500).end()}})
const wss=new WebSocketServer({server:http,path:'/pvp',maxPayload:4096})
wss.on('connection',ws=>{let r,p,count=0,window=Date.now()
 ws.on('message',raw=>{try{
 if(Date.now()-window>1000){window=Date.now();count=0}if(++count>150)return ws.close(1008)
 const m=JSON.parse(raw)
 if(m.type==='create'&&!p){r={code:code(),players:new Map(),phase:'lobby',mode:m.mode==='elimination'?'elimination':'deathmatch'};rooms.set(r.code,r);p=join(r,ws,m.name)}
 else if(m.type==='join'&&!p){r=rooms.get(String(m.code).toUpperCase());if(!r||r.players.size>=8||r.phase!=='lobby'){send(ws,{type:'error',message:'Room unavailable'});r=null;return}p=join(r,ws,m.name)}
 else if(m.type==='resume'&&!p){r=rooms.get(m.code);p=r&&[...r.players.values()].find(x=>x.secret===m.secret&&!x.ws&&x.until>Date.now());if(!p){r=null;send(ws,{type:'error',message:'Reconnect expired'});return}p.ws=ws;send(ws,{type:'joined',id:p.id,secret:p.secret,code:r.code});if(r.phase==='match')send(ws,{type:'start',seed:r.seed,version:VERSION,round:r.round,mode:r.mode});lobby(r)}
 else if(p&&m.type==='ready'&&r.phase==='lobby'){p.ready=!!m.ready;lobby(r)}
 else if(p&&m.type==='start'&&p.id===r.owner&&r.phase!=='match'&&r.players.size>=2&&[...r.players.values()].every(q=>q.ws&&q.ready)){start(r)}
 else if(p&&m.type==='input'&&r.phase==='match'&&m.life===p.life&&Number.isSafeInteger(m.seq)&&m.seq>p.seq){
 const f=m.input||{};if(!Number.isFinite(f.yaw)||!Number.isFinite(f.pitch))return
 p.seq=m.seq;p.input={yaw:f.yaw,pitch:f.pitch,lock:!!f.lock,weapon:[0,1,2].includes(f.weapon)?f.weapon:0,forward:Math.max(-1,Math.min(1,Number(f.forward)||0)),side:Math.max(-1,Math.min(1,Number(f.side)||0)),boost:!!f.boost,lift:!!f.lift,dodge:Math.sign(Number(f.dodge)||0)}
 p.fire=!!f.fire;if(f.bomb&&!p.bombHeld)p.call=true;p.bombHeld=!!f.bomb;p.received=Date.now()
 }else if(p&&m.type==='lobby'&&p.id===r.owner&&r.phase==='result'){r.phase='lobby';for(const q of r.players.values())q.ready=false;lobby(r)}
 }catch{send(ws,{type:'error',message:'Invalid message'})}})
 ws.on('close',()=>{if(p){p.ws=null;p.until=Date.now()+15000;lobby(r)}})
})
let last=performance.now(),acc=0
setInterval(()=>{let now=performance.now();acc+=Math.min(.1,(now-last)/1000);last=now;while(acc>=1/60){acc-=1/60;for(const [code,r] of rooms){
 for(const [id,p] of r.players)if(!p.ws&&p.until<Date.now()){if(r.phase!=='match')r.players.delete(id);else p.forfeit=true}
 const live=[...r.players.values()].filter(p=>p.ws)
 if(!live.length){if(!r.empty)r.empty=Date.now();if(Date.now()-r.empty>15000)rooms.delete(code);continue}r.empty=0
 if(!r.players.get(r.owner)?.ws){r.owner=live[0].id;lobby(r)}
 if(r.phase==='match')tick(r)
 }}},8)
http.listen(Number(process.env.PORT)||8080,'0.0.0.0',()=>console.log('Disc Raider multiplayer on port '+(process.env.PORT||8080)))
