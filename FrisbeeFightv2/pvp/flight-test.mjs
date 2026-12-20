import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {Flight} from '../flight.js'
import {arena,spawn,step,DT,restoreFlight} from './shared.js'
const world=arena(117)
const s=spawn(0,world),air=new Flight(world),p=new Vector3(s.x,s.y,s.z)
air.v.set(s.vx,s.vy,s.vz)
for(let i=0;i<480;i++){
 const f=i<300?1:-1,d=i>35&&i<100,boost=i<90,lift=i>115&&i<175,dive=i>230&&i<260
 const yaw=-1.57+i*.001,pitch=Math.sin(i*.015)*.42
 air.yaw=yaw;air.pitch=pitch
 air.step(p,{w:f>0,s:f<0,d,shift:boost,' ':lift,c:dive},DT,s.boost,s.lift,0)
 step(s,{yaw,pitch,forward:f,side:+d,boost,lift,dive},world)
 assert.ok(p.distanceTo(s)<1e-8,'position diverged on step '+i)
 assert.ok(air.v.distanceTo(restoreFlight(s,world).v)<1e-8,'velocity diverged on step '+i)
}
const hill={height:x=>100+x,normal:()=>new Vector3(-1,1,0).normalize(),wind:()=>new Vector3()}
const rider={...spawn(0,world),x:0,y:101,z:0,vx:0,vy:0,vz:-65,lift:10}
step(rider,{forward:1,yaw:0},hill)
assert.ok(rider.grip&&rider.goldReady)
step(rider,{forward:1,yaw:0,lift:true},hill)
assert.ok(!rider.grip&&rider.lift>=14.5&&rider.vy>20)
console.log('480 campaign and PvP flight steps matched, golden wall launch passed')
