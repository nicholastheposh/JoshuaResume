import {tune,species} from './tuning.js'
import assert from 'node:assert/strict'
import {Group,Vector3 as V} from 'three'
import {buildRange,summits,elevation,valleyFloor} from './range.js'
import {landYeti,makeYeti,perch,reach,inWedge,animateYeti,pounceAim,turnToward} from './yeti.js'
import {Flight} from './flight.js'
import {setAlpine,bed,center} from './canyon.js'
const dt=1/120
const zone=new Group(),a=makeYeti(zone,2)
const peak={x:120,d:300,s:1,r:100}
perch(a,peak)
const origin=a.model.position.clone()
const at=(distance,deg)=>origin.clone().add(new V(-distance,18,distance*Math.tan(deg*Math.PI/180)))
for(const side of [-1,1]){
 assert.ok(inWedge(a,at(100,side*14.99)))
 assert.ok(!inWedge(a,at(100,side*15.01)))
}
assert.ok(!inWedge(a,at(-5,0)))
assert.ok(!inWedge(a,at(reach(a)+1,0)))
const ordinary=reach(a)
perch(a,peak,true)
assert.ok(inWedge(a,at(ordinary+100,0)))
assert.ok(reach({...a,guard:true})>reach(a))
turnToward(a.model,at(100,0),dt)
assert.ok(Math.abs(a.model.rotation.y)<=dt*2.3)
let high=0,forward=0
for(let i=0;i<100;i++){
 const aim=pounceAim(new V(),new V(0,0,-35),1,i,()=>i/100)
 if(aim.y>0)high++
 if(aim.z< -35)forward++
}
assert.ok(high>=48&&high<=51&&forward>70&&forward<80)
perch(a,peak)
const air={v:new V(0,0,-28),pitch:0},p=at(120,12)
let thrown=0,grabbed=0
for(let i=0;i<550;i++){
 animateYeti(a,p,air,dt,i*dt,(_,snow,guard,brown)=>{
 assert.ok(snow&&brown&&!guard&&a.leap.v.y<2*a.leap.gravity*a.leap.time)
 thrown++
 },()=>{},()=>grabbed++)
 if(i===45)p.x+=150
}
assert.equal(thrown,1);assert.equal(grabbed,0)
const f=new Flight()
assert.deepEqual([100,272,444].map(d=>f.weather.power(d)).sort(),[.2,.25,.3])
setAlpine(true)
assert.equal(f.weather.power(100),1)
setAlpine(false)
const q=new V(center(100),bed(100)+2,-100),start=q.y
f.autoRecover()
for(let i=0;i<312;i++)f.step(q,{},dt,0,0,0)
assert.ok(Math.abs(q.y-start-130*2/3)<1)
buildRange(zone,457)
const hill=summits[2]
perch(a,hill)
a.model.position.z-=12
landYeti(a)
assert.ok(a.hp&&a.rest===1&&a.route.every(q=>q.z===a.model.position.z))
const target=a.model.position.clone()
target.x-=a.s*180;target.y+=180
for(let i=0;i<119;i++)animateYeti(a,target,air,dt,i*dt,()=>{},()=>{},()=>{})
assert.ok(!a.leap)
animateYeti(a,target,air,dt,1,()=>{},()=>{},()=>{})
assert.ok(a.leap)
assert.ok(valleyFloor(0,6210))
a.model.position.set(0,elevation(0,6210),-6210)
landYeti(a)
assert.ok(a.fell&&!a.hp&&!a.model.visible)
console.log('Wedge, reach, aim spread, turn limit, falling throw and lift strengths passed')
