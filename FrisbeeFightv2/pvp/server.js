import {tick} from './simulation.js'
import {WebSocketServer} from 'ws'
import {createServer} from 'node:http'
import {randomBytes} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {mapId,arena,spawn,step,terrainHit,contactTime,bombPoint,DT,VERSION,balance} from './shared.js'
const rooms=new Map(),token=()=>randomBytes(24).toString('hex')
const metrics={ticks:0,totalMs:0,maxMs:0,overruns:0}
const send=(c,m)=>{if(c?.readyState===1&&c.bufferedAmount<1000000)c.send(JSON.stringify(m))}
const broadcast=(r,m)=>{for(const p of r.players.values()){
 const ws=p.ws
 if(m.type==='snapshot'&&p.id===r.owner){
  const fastest=Math.min(...[...r.players.values()].filter(q=>q!==p&&q.ws&&q.rtt!==undefined).map(q=>q.rtt))
  const delay=Number.isFinite(fastest)?Math.max(0,Math.min(150,(fastest-(p.rtt||0))/2)):0
  if(delay){setTimeout(()=>send(ws,m),delay);continue}
 }
 send(ws,m)
}}
function lobby(r){broadcast(r,{type:'lobby',map:r.map,code:r.code,owner:r.owner,mode:r.mode,phase:r.phase,balance,players:[...r.players.values()].map(({id,name,ready,ws,score})=>({id,name,ready,online:!!ws,score}))})}
function code(){let c;do{c=randomBytes(4).toString('hex').slice(0,6).toUpperCase()}while(rooms.has(c));return c}
function join(r,ws,name){const id=token(),secret=token(),p={id,secret,ws,name:String(name||'Pilot').replace(/[\x00-\x1f\x7f]/g,'').trim().slice(0,24)||'Pilot',ready:false,score:0,rounds:0};r.players.set(id,p);if(!r.owner)r.owner=id;send(ws,{type:'joined',id,secret,code:r.code,publicUrl:process.env.DISC_RAIDER_PUBLIC_URL||null});lobby(r);return p}
 function start(r){r.world=arena(r.seed=(Math.random()*1e7)|0,null,r.map);r.phase='match';r.time=0;r.tick=0;r.sudden=false;r.shots=[];r.runs=[];r.events=[];r.poses=[];r.pairs=new Map();r.baselines=new Map();r.round=(r.round||0)+1
 let i=0;for(const p of r.players.values()){p.score=0;p.rounds=0;p.forfeit=false;p.spectator=false;p.charge=0;p.locks=[];p.life=(p.life||0)+1;p.state=spawn(i++,r.world);p.state.shield=2;p.input={};p.dead=false;p.seq=p.receivedSeq=-1;p.queue=[];p.last=-1;p.respawn=0}
 broadcast(r,{type:'start',map:r.map,seed:r.seed,checksum:r.world.checksum,version:VERSION,round:r.round,mode:r.mode});lobby(r)}
const http=createServer(async(req,res)=>{try{let path=new URL(req.url,'http://localhost').pathname;if(path==='/health'){res.end('ok');return}if(path==='/metrics'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({...metrics,rooms:rooms.size,meanMs:metrics.totalMs/(metrics.ticks||1)}));return}if(path!=='/'&&path!=='/Play.html'){res.writeHead(404).end();return}res.setHeader('Content-Type','text/html');res.end(await readFile(new URL('../Play.html',import.meta.url)))}catch{res.writeHead(500).end()}})
const origins=(process.env.DISC_RAIDER_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean)
const wss=new WebSocketServer({server:http,path:'/pvp',maxPayload:4096,verifyClient:({origin,req})=>{
 if(!origin||origin==='null')return process.env.DISC_RAIDER_ALLOW_FILE!=='0'
 try{return new URL(origin).host===req.headers.host||origins.includes(origin)}catch{return false}
}})
wss.on('connection',ws=>{let r,p,count=0,window=Date.now()
 ws.on('pong',()=>{if(p&&ws.pingAt){let ms=Date.now()-ws.pingAt;p.rtt=p.rtt===undefined?ms:p.rtt*.8+ms*.2}})
 ws.on('message',raw=>{try{
 if(Date.now()-window>1000){window=Date.now();count=0}if(++count>150)return ws.close(1008)
 const m=JSON.parse(raw)
 if(['create','join','resume'].includes(m.type)&&m.version!==VERSION){send(ws,{type:'error',message:'Game version mismatch. Refresh the game.'});return}
 if(m.type==='create'&&!p){r={map:mapId(m.map),code:code(),players:new Map(),phase:'lobby',mode:m.mode==='elimination'?'elimination':'deathmatch'};rooms.set(r.code,r);p=join(r,ws,m.name)}
 else if(m.type==='join'&&!p){
  r=rooms.get(String(m.code).toUpperCase())
  if(!r||r.players.size>=8||r.phase==='result'){send(ws,{type:'error',message:'Room unavailable'});r=null;return}
  p=join(r,ws,m.name)
  if(r.phase==='match'){
   p.life=1;p.state=spawn(r.players.size-1,r.world);p.dead=true;p.forfeit=true;p.spectator=true;p.seq=-1;p.queue=[]
   send(ws,{type:'start',map:r.map,seed:r.seed,checksum:r.world.checksum,version:VERSION,round:r.round,mode:r.mode,spectator:true})
  }
 }
 else if(m.type==='resume'&&!p){r=rooms.get(m.code);p=r&&[...r.players.values()].find(x=>x.secret===m.secret&&!x.ws&&x.until>Date.now());if(!p){r=null;send(ws,{type:'error',message:'Reconnect expired'});return}p.ws=ws;send(ws,{type:'joined',id:p.id,secret:p.secret,code:r.code});if(r.phase==='match')send(ws,{type:'start',map:r.map,seed:r.seed,checksum:r.world.checksum,version:VERSION,round:r.round,mode:r.mode});lobby(r)}
 else if(p&&m.type==='leave'){
  p.ws=null;p.forfeit=true;p.dead=true;p.until=0;p.left=true
  if(r.phase!=='match')r.players.delete(p.id)
  if(r.owner===p.id)r.owner=[...r.players.values()].find(q=>q.ws)?.id
  lobby(r);p=null
 }
 else if(p&&m.type==='terrain'&&r.phase==='match'){send(ws,{type:'terrain',map:r.map,seed:r.seed,grid:Array.from(r.world.grid)})}
 else if(p&&m.type==='ready'&&r.phase==='lobby'){p.ready=!!m.ready;lobby(r)}
 else if(p&&m.type==='start'&&p.id===r.owner&&r.phase!=='match'&&r.players.size>=2&&[...r.players.values()].every(q=>q.ws&&q.ready)){start(r)}
 else if(p&&m.type==='input'&&r.phase==='match'&&m.life===p.life&&Number.isSafeInteger(m.seq)&&m.seq>(p.receivedSeq??-1)){
 const f=m.input||{};if(!Number.isFinite(f.yaw)||!Number.isFinite(f.pitch))return
 const input={yaw:f.yaw,pitch:f.pitch,lock:!!f.lock,fire:!!f.fire,weapon:[0,1,2].includes(f.weapon)?f.weapon:0,forward:Math.max(-1,Math.min(1,Number(f.forward)||0)),side:Math.max(-1,Math.min(1,Number(f.side)||0)),boost:!!f.boost,lift:!!f.lift,dive:!!f.dive,dodge:Math.sign(Number(f.dodge)||0)}
 p.receivedSeq=m.seq;p.queue??=[]
 if(m.ack===-1)p.ack=null
 else if(Number.isSafeInteger(m.ack)&&r.baselines?.has(m.ack))p.ack=m.ack
 const fastest=Math.min(...[...r.players.values()].filter(q=>q!==p&&q.ws&&q.rtt!==undefined).map(q=>q.rtt))
 const delay=p.id===r.owner&&Number.isFinite(fastest)?Math.max(0,Math.min(150,(fastest-(p.rtt||0))/2)):0
 if(p.queue.length<30)p.queue.push({at:Date.now()+delay,life:p.life,seq:m.seq,input,fire:!!f.fire,bomb:!!f.bomb,cancel:!!f.cancel})
 }else if(p&&m.type==='lobby'&&p.id===r.owner&&r.phase==='result'){r.phase='lobby';for(const q of r.players.values())q.ready=false;lobby(r)}
 }catch{send(ws,{type:'error',message:'Invalid message'})}})
 ws.on('close',()=>{if(p){p.ws=null;p.until=Date.now()+15000;lobby(r)}})
})
let last=performance.now(),acc=0
setInterval(()=>{for(const ws of wss.clients)if(ws.readyState===1){ws.pingAt=Date.now();ws.ping()}},2000)
setInterval(()=>{let now=performance.now();acc+=Math.min(.1,(now-last)/1000);last=now;while(acc>=1/60){acc-=1/60;for(const [code,r] of rooms){
 for(const [id,p] of r.players)if(!p.ws&&p.until<Date.now()){if(r.phase!=='match'||p.left)r.players.delete(id);else p.forfeit=true}
 const live=[...r.players.values()].filter(p=>p.ws)
 if(!live.length){if(!r.empty)r.empty=Date.now();if(Date.now()-r.empty>15000)rooms.delete(code);continue}r.empty=0
 if(!r.players.get(r.owner)?.ws){r.owner=live[0].id;lobby(r)}
 if(r.phase==='match'){const t=performance.now();tick(r,{send,broadcast});const elapsed=performance.now()-t;metrics.ticks++;metrics.totalMs+=elapsed;metrics.maxMs=Math.max(metrics.maxMs,elapsed);if(elapsed>1000/60)metrics.overruns++}
 }}},8)
http.listen(Number(process.env.PORT)||8080,process.env.HOST||'127.0.0.1',()=>console.log('Disc Raider multiplayer on port '+(process.env.PORT||8080)))
