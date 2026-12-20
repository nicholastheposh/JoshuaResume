import assert from 'node:assert/strict'
import {arena,spawn,maps,step,terrainHit,DT} from './shared.js'
import {wingDuration} from '../flight.js'
for(const map of Object.keys(maps)){
 const w=arena(48,null,map),replica=arena(48,w.grid,map)
 assert.equal(w.checksum,replica.checksum)
 assert.deepEqual(w.drafts,replica.drafts)
 assert.equal(w.drafts.length,16)
 for(let i=0;i<8;i++){
  const s=spawn(i,w)
  assert.deepEqual(s,spawn(i,replica))
  assert.ok(!w.structures?.solid(s))
  if(w.city)assert.equal(terrainHit(s,{...s,x:s.x+s.vx*6,z:s.z+s.vz*6},w),null)
 }
 for(const kind of ['normal','wings']){
  const {x,y,z}=w.drafts.find(d=>d.kind===kind)
  const s={...spawn(0,w),x,y,z,lift:0,down:true,vy:-30}
  const copy=structuredClone(s)
  const input={forward:1,yaw:0,pitch:.4}
  step(s,input,w);step(copy,input,replica)
  assert.deepEqual(s,copy)
  assert.ok(s.lift>0&&!s.down&&s.vy>0)
  if(kind==='normal')assert.ok(s.rescue>2&&s.draftCD>4)
  else{
   assert.ok(Math.abs(s.wings+DT-wingDuration)<1e-6)
   for(let i=1;i<432;i++)step(s,input,w)
   assert.ok(s.wings<1e-6&&s.wingCD>20)
  }
 }
 if(w.frigates.length){
  const {x,y,z}=w.frigates[0]
  for(const f of w.frigates)for(const dz of [-60,0,60])assert.ok(w.height(f.x,f.z+dz)<f.y-15)
  assert.ok(terrainHit({x:x-30,y,z},{x:x+30,y,z},w)!==null)
  const s={...spawn(1,w),x:x+12.5,y,z,vx:0,vy:0,vz:50}
  step(s,{yaw:Math.PI,forward:1},w)
  assert.ok(s.grip)
 }
 console.log(map,'matched, spawns and draft recovery passed')
}
