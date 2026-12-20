import {mapId,arena,spawn,step,VERSION} from './shared.js'
import {tick} from './simulation.js'

// Direct, ordered WebRTC transport. SDP is exchanged manually over a trusted channel.
const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
const cleanName=s=>String(s||'Pilot').replace(/[\x00-\x1f\x7f]/g,'').trim().slice(0,24)||'Pilot'
function channelWire(channel,onMessage,onClose){
 let serial=0;const chunks=new Map()
 channel.onmessage=e=>{
  try{
   const part=JSON.parse(e.data)
   if(!Number.isInteger(part.n)||part.n<1||part.n>180||!Number.isInteger(part.i)||part.i<0||part.i>=part.n||typeof part.s!=='string')return
   let item=chunks.get(part.id)
   if(!item){if(chunks.size>=8)chunks.clear();item={parts:Array(part.n),count:0};chunks.set(part.id,item)}
   if(item.parts.length!==part.n||item.parts[part.i]!==undefined)return
   item.parts[part.i]=part.s;item.count++
   if(item.count===part.n){chunks.delete(part.id);onMessage(JSON.parse(item.parts.join('')))}
  }catch{}
 }
 channel.onclose=onClose
 return m=>{
  if(channel.readyState!=='open'||channel.bufferedAmount>1000000)return
  const json=JSON.stringify(m),n=Math.ceil(json.length/12000)||1
  if(n>180)return
  const id=++serial
  for(let i=0;i<n;i++)channel.send(JSON.stringify({id,n,i,s:json.slice(i*12000,(i+1)*12000)}))
 }
}
async function gathered(pc){
 if(pc.iceGatheringState==='complete')return
 await new Promise(resolve=>{
  const timer=setTimeout(done,10000)
  function done(){clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',changed);resolve()}
  function changed(){if(pc.iceGatheringState==='complete')done()}
  pc.addEventListener('icegatheringstatechange',changed)
 })
}
export class PeerSession{
 constructor(name,mode,deliver,map){
  this.map=mapId(map)
  this.name=cleanName(name);this.mode=mode;this.deliver=deliver;this.id=uid();this.peers=new Map()
  this.host=false;this.room=null;this.last=0;this.acc=0;this.closed=false;this.code='P2P'
 }
 initHost(){
  this.host=true
  this.room={map:this.map,code:'P2P',owner:this.id,mode:this.mode,phase:'lobby',players:new Map()}
  this.room.players.set(this.id,{id:this.id,name:this.name,ws:{local:true},ready:false,score:0,rounds:0})
  this.deliver({type:'joined',id:this.id,code:'P2P'})
  this.lobby()
 }
 lobby(){
  if(!this.room)return
  this.broadcast({type:'lobby',map:this.map,code:'P2P',owner:this.id,mode:this.mode,phase:this.room.phase,
   players:[...this.room.players.values()].map(p=>({id:p.id,name:p.name,ready:p.ready,online:true,score:p.score}))})
 }
 broadcast(m){this.deliver(m);for(const p of this.peers.values())p.send?.(m)}
 async offer(){
  if(!this.host||this.room.phase!=='lobby'||this.room.players.size>=8)throw Error('Lobby is full or already started.')
  const pc=new RTCPeerConnection({iceServers:[]}),key=uid(),entry={pc,key}
  this.peers.set(key,entry)
  pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'||pc.connectionState==='closed')this.drop(entry)}
  const ch=pc.createDataChannel('disc-raider',{ordered:true})
  this.attachHost(entry,ch)
  await pc.setLocalDescription(await pc.createOffer());await gathered(pc)
  return {key,signal:JSON.stringify(pc.localDescription)}
 }
 attachHost(entry,ch){
  const send=channelWire(ch,m=>this.hostMessage(entry,m),()=>this.drop(entry))
  entry.send=send
  ch.onopen=()=>{
   if(this.closed||this.room.phase!=='lobby'||this.room.players.size>=8){ch.close();return}
   entry.id=uid()
   this.room.players.set(entry.id,{id:entry.id,name:'Pilot',ws:entry,ready:false,score:0,rounds:0})
   send({type:'joined',id:entry.id,code:'P2P'});this.lobby()
  }
 }
 async answer(signal){
  this.guestPc?.close()
  const pc=new RTCPeerConnection({iceServers:[]});this.guestPc=pc
  pc.ondatachannel=e=>{
   this.guestSend=channelWire(e.channel,m=>this.deliver(m),()=>{if(!this.closed)this.deliver({type:'peerLost'})})
   e.channel.onopen=()=>this.guestSend({type:'hello',name:this.name})
  }
  pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'&&!this.closed)this.deliver({type:'peerLost'})}
  await pc.setRemoteDescription(JSON.parse(signal))
  await pc.setLocalDescription(await pc.createAnswer());await gathered(pc)
  return JSON.stringify(pc.localDescription)
 }
 async accept(key,signal){
  const entry=this.peers.get(key)
  if(!entry)throw Error('This offer has expired.')
  await entry.pc.setRemoteDescription(JSON.parse(signal))
 }
 hostMessage(entry,m){
  const p=this.room?.players.get(entry.id)
  if(!p||!m||typeof m.type!=='string')return
  if(m.type==='hello'&&this.room.phase==='lobby'){p.name=cleanName(m.name);this.lobby();return}
  this.process(p,m)
 }
 process(p,m){
  const r=this.room
  if(!r)return
  if(m.type==='ready'&&r.phase==='lobby'){p.ready=!!m.ready;this.lobby()}
  else if(m.type==='start'&&p.id===this.id&&r.phase==='lobby'&&r.players.size>=2&&[...r.players.values()].every(q=>q.ready))this.start()
  else if(m.type==='lobby'&&p.id===this.id&&r.phase==='result'){r.phase='lobby';for(const q of r.players.values())q.ready=false;this.lobby()}
  else if(m.type==='terrain'&&r.world)p.ws.send?.({type:'terrain',map:r.map,seed:r.seed,grid:Array.from(r.world.grid)})
  else if(m.type==='input'&&r.phase==='match'&&m.life===p.life&&Number.isSafeInteger(m.seq)&&m.seq>(p.receivedSeq??-1)){
   const f=m.input||{}
   if(!Number.isFinite(f.yaw)||!Number.isFinite(f.pitch))return
   const clamp=x=>Math.max(-1,Math.min(1,Number(x)||0))
   const input={yaw:f.yaw,pitch:f.pitch,forward:clamp(f.forward),side:clamp(f.side),boost:!!f.boost,lift:!!f.lift,dive:!!f.dive,
    fire:!!f.fire,lock:!!f.lock,bomb:!!f.bomb,cancel:!!f.cancel,dodge:Math.sign(clamp(f.dodge)),weapon:[0,1,2].includes(f.weapon)?f.weapon:0}
   p.receivedSeq=m.seq;p.queue??=[]
   if(Number.isSafeInteger(m.ack)&&r.baselines.has(m.ack))p.ack=m.ack
   if(m.ack===-1)p.ack=null
   if(p.queue.length<30)p.queue.push({at:Date.now(),life:p.life,seq:m.seq,input,fire:input.fire,bomb:input.bomb,cancel:input.cancel})
  }
 }
 start(){
  const r=this.room;r.seed=(Math.random()*1e7)|0;r.world=arena(r.seed,null,r.map);r.phase='match';r.time=0;r.tick=0;r.sudden=false
  r.shots=[];r.runs=[];r.poses=[];r.pairs=new Map();r.baselines=new Map();r.round=(r.round||0)+1
  let i=0
  for(const p of r.players.values()){
   p.score=0;p.rounds=0;p.forfeit=false;p.life=(p.life||0)+1;p.state=spawn(i++,r.world);p.state.shield=2
   p.input={};p.dead=false;p.seq=p.receivedSeq=-1;p.queue=[];p.respawn=0;p.received=Date.now();p.ack=null
  }
  this.acc=0;this.last=0
  this.broadcast({type:'start',map:r.map,seed:r.seed,checksum:r.world.checksum,version:VERSION,round:r.round,mode:r.mode})
 }
 send(m){
  if(this.closed)return
  if(this.host){const p=this.room?.players.get(this.id);if(p)this.process(p,m)}
  else this.guestSend?.(m)
 }
 advance(now){
  if(!this.host||this.room?.phase!=='match')return
  if(!this.last)this.last=now
  this.acc+=Math.min(.05,(now-this.last)/1000);this.last=now
  while(this.acc>=1/60&&this.room.phase==='match'){
   this.acc-=1/60
   tick(this.room,{send:(ws,m)=>{if(ws.local)this.deliver(m);else ws.send?.(m)},broadcast:(_r,m)=>this.broadcast(m)})
  }
 }
 drop(entry){
  if(this.closed||!this.peers.has(entry.key))return
  this.peers.delete(entry.key)
  entry.pc.close()
  if(entry.id&&this.room){this.room.players.delete(entry.id)
   if(this.room.phase==='lobby')this.lobby()
   else if(this.room.phase==='match'){
    if(this.room.players.size<2){this.room.phase='result';this.broadcast({type:'result',winner:this.id})}
    else this.broadcast({type:'peerNotice',message:'A peer left the match.'})
   }}
 }
 close(){
  this.closed=true
  this.guestPc?.close()
  for(const p of this.peers.values())p.pc.close()
  this.peers.clear()
 }
}
