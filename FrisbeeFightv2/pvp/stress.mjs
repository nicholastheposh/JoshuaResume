import {spawn} from 'node:child_process'
import {WebSocket} from 'ws'
import assert from 'node:assert/strict'
import {VERSION} from './shared.js'
const server=spawn(process.execPath,['pvp/server.js'],{env:{...process.env,PORT:'18936'},stdio:['ignore','pipe','inherit']})
const clients=[],timers=new Set(),sleep=ms=>new Promise(r=>setTimeout(r,ms))
function later(fn,ms){let t=setTimeout(()=>{timers.delete(t);fn()},ms);timers.add(t)}
async function until(fn){for(let i=0;i<400;i++){if(fn())return;await sleep(10)}throw Error('Timeout')}
try{
 await new Promise((r,j)=>{server.stdout.once('data',r);server.once('error',j);server.once('exit',j)})
 let code
 for(let i=0;i<8;i++){
  const ws=new WebSocket('ws://127.0.0.1:18936/pvp'),c={ws,bytes:0,seq:0,life:0,started:false,errors:[],snapshots:0}
  clients.push(c)
  const send=m=>{if(ws.readyState===1)ws.send(JSON.stringify({...m,version:VERSION}))}
  c.send=send
  ws.on('message',raw=>{c.bytes+=raw.length;let m=JSON.parse(raw)
   if(m.type==='joined'){c.id=m.id;code=m.code}
   if(m.type==='start')c.started=true
   if(m.type==='error')c.errors.push(m.message)
   if(m.type==='snapshot'||m.type==='snapshotDelta'){
    c.snapshots++;c.ack=m.tick;c.life=m.players.find(p=>p.id===c.id)?.life||c.life
    if(m.type==='snapshotDelta')c.deltas=(c.deltas||0)+1
   }
  })
  await new Promise((r,j)=>{ws.once('open',r);ws.once('error',j)})
  send(i?{type:'join',code,name:'Pilot '+i}:{type:'create',mode:'elimination'})
  await until(()=>c.id)
 }
 for(const c of clients)c.send({type:'ready',ready:true})
 await sleep(100);clients[0].send({type:'start'})
 await until(()=>clients.every(c=>c.started&&c.life))
 const started=Date.now(),rtts=[0,50,100,180]
 for(let n=0;n<120;n++){
  for(const [i,c] of clients.entries()){
   const seq=c.seq++,life=c.life,delay=rtts[i%4]/2
   const ack=c.ack
   later(()=>c.send({type:'input',life,seq,ack,input:{yaw:i*Math.PI/4,pitch:0,forward:1,boost:n%60<20,fire:n%3===0}}),Math.max(0,delay+(n%3-1)*4))
  }
  await sleep(16)
 }
 await sleep(200)
 assert.ok(clients.every(c=>c.snapshots>0&&!c.errors.length))
 const metrics=await (await fetch('http://127.0.0.1:18936/metrics')).json()
 assert.ok(clients.every(c=>c.deltas>0))
 console.log(JSON.stringify({elapsedMs:Date.now()-started,clients:8,bytesPerClient:clients.map(c=>c.bytes),snapshots:clients.map(c=>c.snapshots),deltas:clients.map(c=>c.deltas),metrics},null,2))
}finally{for(const t of timers)clearTimeout(t);for(const c of clients)c.ws.close();server.kill()}
