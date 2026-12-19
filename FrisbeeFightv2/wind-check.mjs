import assert from 'node:assert/strict'
import {platforms} from './weather.js'
import {Flight,tank,liftCapacity,thrustRates,climbEfficiency} from './flight.js'
import {lakes,center,shelf,bed,rim,wall} from './canyon.js'
import {Vector3} from 'three'
const dt=1/120
assert.equal(tank,50)
const slow=thrustRates(12,true,false),fast=thrustRates(72,true,false)
assert.ok(slow.acceleration>fast.acceleration&&slow.boostCost<fast.boostCost)
const both=thrustRates(72,true,true)
assert.ok(both.boostCost>fast.boostCost&&both.liftCost>thrustRates(72,false,true).liftCost)
assert.ok(climbEfficiency(-10)===1&&climbEfficiency(65)===.5&&climbEfficiency(130)<.5)
for(const l of lakes)for(const side of [-1,1])for(const prior of [false,true]){
 const d=l+220,air=new Flight()
 const p=new Vector3(wall(d,53,side)-side*.5,bed(d)+53,-d)
 air.grip=prior?side:0
 air.v.set(side*6,0,-30)
 const state=air.step(p,{w:true,shift:true},dt,100,100,0)
 assert.ok(!air.grip&&state.downdraft>.9&&air.v.y<-.4,'lake cliff must shed the disc')
}
for(const style of ['high','grind','boost']){
 let fail=0,ranges=[]
 for(const l of lakes)for(let i=0;i<16;i++){
 const a=new Flight()
 a.weather.directions.fill(i*Math.PI/8)
 const o=new Vector3(center(l+240),bed(l+240)+46,-l-240)
 o.carrier=true
 a.hulls=[o]
 const p=new Vector3(o.x+(style==='grind'?15:45),bed(l)+(style==='high'?115:54),-l)
 a.v.z=style==='high'?-76:-50
 let reserve=true,boost=style==='boost'?tank:0,lift=liftCapacity,contact=false
 for(let j=0;j<3000&&-p.z<l+480;j++){
 const k={w:true,shift:style==='boost'||contact&&!a.grip}
 if(!contact&&style==='grind')a.yaw=Math.atan((o.x+13-p.x)/19)
 if(lift<=0&&!a.down){a.down=true;a.recovery=0;a.grip=0;a.cool=0}
 const state=a.step(p,k,dt,boost,lift,0)
 if(a.grip)contact=true
 boost=Math.min(tank,boost+dt*((a.grip?32:0)-state.rates.boostCost))
 if(state.bottom&&!reserve)break
 if(state.water&&reserve){reserve=false;a.autoRecover()}
 }
 ranges.push(-p.z-l)
 if((-p.z>=l+480)!==(style!=='high'))fail++
 }
 console.log(style,fail,Math.min(...ranges),Math.max(...ranges))
 assert.equal(fail,0,style)
}
for(let speed of [28,75]){
 let a=new Flight(),p=new Vector3(0,80,0)
 a.v.z=-speed;a.pitch=.42
 let cleared=false
 for(let i=0;i<490;i++){
 a.step(p,{w:true,shift:speed>45,' ':true},dt,100,100,0)
 if(a.above)cleared=true
 }
 assert.equal(cleared,speed===75)
 console.log({speed,cleared,alt:p.y-shelf(-p.z),max:rim(-p.z,1)-shelf(-p.z)})
}

for(const o of platforms){
 for(let d=-o.z-20;d<=-o.z+20;d++)for(const s of [-1,1])for(let y=-12;y<=10;y++){
 assert.ok((wall(d,o.y+y-bed(d),s)-o.x)*s>7,'fan clearance')
 }
}
const a=new Flight()
const strength=a.weather.step(10,dt).length()
assert.ok(a.weather.step(lakes[0]+200,dt).length()>strength*3)
function cruise(wind){
 const air=new Flight(),p=new Vector3(0,50,0)
 air.weather.step=()=>air.weather.flow.set(0,0,-wind)
 for(let j=0;j<180;j++)air.step(p,{w:true},dt,100,100,0)
 assert.ok(Math.abs(air.groundSpeed-air.airspeed-wind)<.001)
 return {height:p.y,lift:air.liftG,ground:air.groundSpeed,air:air.airspeed}
}
const head=cruise(-8),calm=cruise(0),tail=cruise(8)
console.table({head,calm,tail})
assert.ok(head.height>50&&head.height>calm.height&&calm.height>tail.height)
assert.ok(head.lift>calm.lift&&calm.lift>tail.lift)
assert.ok(head.ground<calm.ground&&calm.ground<tail.ground)
