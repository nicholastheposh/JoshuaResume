import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {levelRules,retryHistory} from './level-settings.js'
import {avenues} from './avenues.js'
import {capacity,elements,perks} from './elements.js'
import {interception,scatterIncoming} from './barrage.js'
import {snowBanks,snowfall} from './weather.js'
import {generateRoute,width} from './canyon.js'

const history=retryHistory()
history.record(1,-1280)
assert.equal(history.benefit(1,-1280),0)
history.record(1,-1280)
assert.equal(history.benefit(1,-1280),.05)
for(let i=0;i<10;i++)history.record(1,-1280)
assert.equal(history.benefit(1,-1280),.25)
assert.equal(history.benefit(1,-2800),0)
assert.equal(history.benefit(2,-1280),0)
history.clear()
assert.equal(history.benefit(1,-1280),0)
generateRoute(444)
const original=width(660)
levelRules[1].width=1.3
generateRoute(444)
assert.ok(width(660)>original)
for(let i=1;i<=120;i++){
 const settings={curves:.35+(i%20)*.05,districts:2+i%4}
 const layout=avenues(i*16787,settings,z=>-z*.1)
 assert.equal(layout.bridges.length,2*(settings.districts-1))
 assert.ok(layout.parcels.length>=90)
 for(const parcel of layout.parcels){
  assert.ok(parcel.w>=15&&parcel.depth>=60&&Math.abs(parcel.x)-parcel.w>51)
 }
}
const stats={rack:0,jet:1}
for(const [, ,apply] of perks(stats,()=>{}).slice(0,2))apply()
assert.deepEqual([1,2,3].map(i=>capacity(i,stats)),[3,7,15])
assert.equal(stats.jet,1.2)
const p=new Vector3(),magic=elements(new Group())
const targets=[false,true].map(guard=>({position:new Vector3(10,0,0),guard,hp:50}))
const shifts=[]
magic.fire(p,()=>targets,()=>true)
for(const t of targets)magic.hit(t,new Vector3(1,0,0),{cold:true},[],()=>true)
magic.tick(.1,(t,v)=>shifts.push(v.x))
assert.ok(Math.abs(shifts[0]-shifts[1]*3)<1e-6)
assert.equal(targets[0].pace,.64)
assert.equal(targets[1].pace,.88)
magic.tick(2,()=>{})
assert.ok(targets.every(t=>t.pace===1))
assert.equal(interception(680,680,104,104,67),.67)
assert.equal(interception(30,680,104,104,67),0)
assert.ok(interception(680,680,125,104,67)<.6)
const missiles=[12,51,86,180].map(x=>({m:{position:new Vector3(x,0,0)},bad:true,homing:true,life:0,ttl:2,rate:60,v:new Vector3(-1,0,0)}))
scatterIncoming(missiles,p,true)
assert.ok(missiles[0].scatterTime>missiles[1].scatterTime&&missiles[1].scatterTime>missiles[2].scatterTime)
assert.ok(missiles[2].v.x<-.98&&missiles[3].v.x===-1)
const sample=t=>{const data=[];snowBanks(t,(x,y,d)=>data.push([x,y,d]));return data}
assert.equal(sample(1).length,9)
assert.notDeepEqual(sample(1),sample(6))
const [x,y,d]=sample(3).at(-1)
assert.ok(snowfall(y,d,3,0,x)>.96&&snowfall(y,d,3,0,x+360)<.05)
levelRules[2].drifts=0
assert.equal(sample(1).length,0)
console.log('Retry aid, 120 skylines, missile scaling, elements, dodge falloff and moving snow banks passed')
