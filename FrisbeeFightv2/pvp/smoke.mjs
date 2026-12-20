import {spawn} from 'node:child_process'
import {WebSocket} from 'ws'
import assert from 'node:assert/strict'
import {arena,spawn as place,step,DT,sweep,VERSION} from './shared.js'
const world=arena(42),other=arena(43)
assert.notDeepEqual(world.grid,other.grid)
let s=place(0,world);for(let i=0;i<120;i++)step(s,{forward:1,lift:true,yaw:0},world,DT)
assert.ok(s.z!==0)
assert.ok(sweep({x:0,y:0,z:0},{x:20,y:0,z:0},{x:10,y:0,z:0},1))
const server=spawn(process.execPath,['pvp/server.js'],{env:{...process.env,PORT:'18934'},stdio:['ignore','pipe','inherit']})
const sockets=[]
try{
 await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);server.once('exit',reject)})
 function client(){let ws=new WebSocket('ws://127.0.0.1:18934/pvp'),messages=[];sockets.push(ws);ws.on('message',b=>messages.push(JSON.parse(b)));return {ws,messages}}
 async function wait(c,type){for(let i=0;i<200;i++){let m=c.messages.find(m=>m.type===type);if(m)return m;await new Promise(r=>setTimeout(r,20))}throw Error('Timeout '+type)}
 const a=client(),b=client(),c=client()
 for(const q of [a,b,c])await new Promise(r=>q.ws.once('open',r))
 const send=(q,m)=>q.ws.send(JSON.stringify({...m,version:VERSION}))
 send(a,{type:'create',name:'A',map:'city'});let first=await wait(a,'joined')
 send(b,{type:'join',code:first.code,name:'B'});await wait(b,'joined')
 send(c,{type:'create',mode:'elimination'});let second=await wait(c,'joined');assert.notEqual(first.code,second.code)
 send(a,{type:'ready',ready:true});send(b,{type:'ready',ready:true})
 await new Promise(r=>setTimeout(r,80));send(a,{type:'start'})
 assert.equal((await wait(a,'start')).map,'city');assert.equal((await wait(b,'start')).map,'city');await wait(a,'snapshot')
 assert.ok(!c.messages.some(m=>m.type==='start'))
 console.log('Arena, sweep, isolated rooms and two-client match passed')
}finally{for(const ws of sockets)ws.close();server.kill()}
