import assert from 'node:assert/strict'
import {structures} from '../structures.js'
import {arena,spawn,step} from './shared.js'
import {Vector3} from 'three'
// Elliptical tower contact must agree with its collision footprint.
const tower=structures([{x:0,z:0,r:10,rz:24,lo:0,y:80}])
const p=new Vector3(0,40,24.8),face=tower.surface(p)
assert.ok(Math.abs(face.gap-.8)<1e-6)
assert.ok(face.normal.distanceTo(new Vector3(0,0,1))<1e-6)
for(const map of ['city','gothic']){
 const w=arena(48,null,map),town=(await import('../city.js')).citadel(new (await import('three')).Group(),48,map==='gothic','collision')
 let tested=0
 for(const b of [...town.facades,...town.blocks]){
  if(tested>=12)break
  const x=b.x+(b.w??b.r)+.8,z=b.z+1340,y=(b.lo+b.y)/2
  if(y<w.height(x,z)+3||w.structures.solid({x,y,z}))continue
  const normal=w.structures.surface(new Vector3(x,y,z)).normal
  if(w.structures.surface(new Vector3(x,y,z)).gap>1)continue
  const s={...spawn(0,w),x,y,z,vx:-normal.x*3,vz:-55-normal.z*3,vy:0,lift:20,yaw:0}
  for(let j=0;j<8&&!s.grip;j++)step(s,{forward:1,yaw:0},w)
  assert.ok(s.grip,map+' exposed wall must grind')
  step(s,{forward:1,yaw:0,lift:true},w)
  assert.ok(!s.grip&&s.vy>0,map+' grind jump')
  tested++
 }
 assert.equal(tested,12)
 console.log(map,'building grinds and launches passed')
}
