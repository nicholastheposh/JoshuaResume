import assert from 'node:assert/strict'
import * as T from 'three'
import {Rack} from './arsenal.js'
import {scatterIncoming,catchesRocket,forkShell} from './barrage.js'
import {citadel} from './city.js'
import {skillHUD,upgradeHUD} from './hud-design.js'
const rack=new Rack()
rack.track({hp:2},.22,5)
const lock=rack.progress
rack.track(null,.1,5)
rack.track({hp:2},0,5)
assert.equal(rack.progress,lock)
const rider={}
assert.deepEqual(Array.from({length:8},()=>catchesRocket(rider)),[true,true,true,false,true,true,true,false])
const origin=new T.Vector3()
const missiles=Array.from({length:10},()=>({m:new T.Group(),v:new T.Vector3(0,0,1),rate:64,life:1,ttl:1.05,bad:true,homing:true}))
for(const m of missiles)m.m.position.z=-12
assert.equal(scatterIncoming(missiles,origin,true),10)
for(const m of missiles){
 assert.equal(m.scatterTime,.5)
 assert(m.v.dot(m.m.position)>0&&m.life+.5<m.ttl)
}
const shells=[{m:new T.Group(),v:new T.Vector3(0,0,-1),life:0,splitAt:.2,split:0,shell:true}]
for(const time of [.21,.41,.61]){
 for(const b of [...shells]){
 b.life=time
 const child=forkShell(b)
 if(child)shells.push(child)
 }
 if(time===.21)assert(shells.length===2&&shells[0].v.y*shells[1].v.y<0)
}
assert.equal(shells.length,4)
assert.equal(new Set(shells.map(b=>[Math.sign(b.v.x),Math.sign(b.v.y)].join())).size,4)
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const city=citadel(new T.Scene())
for(const s of [-1,1])for(let i=0;i<4;i++)for(let j=0;j<3;j++){
 const q=new T.Vector3(s*(178+95*j-12-3*j-.9),390,-2560-154*i-39*j)
 assert(Math.abs(city.surface(q).gap-.9)<.001)
 assert(!city.solid(q))
 q.x+=2*s
 assert(city.solid(q))
}
for(let z=-2460;z>-3150;z-=3)assert(!city.solid(new T.Vector3(0,440,z)))
const choices=[['Twin','Rapid'],['Armor','Less damage'],['Lift','Savings']]
for(const age of [0,.3,1.2])upgradeHUD(ctx,960,540,'Deco',choices,0,1,{index:1,age})
skillHUD(ctx,960,540,{gear:[1,1,1],stats:{rate:.9,scatter:.9,engine:1,armor:.85,focus:1,lift:1,reload:.95,strike:1.2},power:1.2,side:1,vert:1,dualTime:6,reward:'recovery'})
console.log('Lock transfer, dodge, returns, four-way flak, 24 grind walls and HUD drawing passed')
