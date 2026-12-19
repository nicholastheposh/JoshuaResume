import {tune,species} from './tuning.js'
import assert from 'node:assert/strict'
import {Group,Vector3 as V} from 'three'
import {Flight} from './flight.js'
import {Rack,interceptShots,scatterDamage} from './arsenal.js'
import {wallContact} from './grind.js'
import {autoShield} from './shield.js'
import {center,bed} from './canyon.js'
const dt=1/120,n=new V(1,0,0)
const direct=new Flight();direct.v.set(-48,0,1)
assert.ok(wallContact(direct,n,.61,{},dt).bounce)
assert.ok(!direct.grip&&direct.v.x>0&&direct.v.x<10)
function grind(seconds,pitch=0){
 const a=new Flight();a.v.set(-1,-4,-18);a.pitch=pitch
 for(let i=0;i<seconds*120;i++)wallContact(a,n,.75,{w:true},dt)
 assert.ok(a.grip)
 return a
}
const gold=grind(2.55,.49),short=grind(.5),steep=grind(5.1,1)
assert.ok(short.v.y>=0&&steep.v.length()<gold.v.length())
assert.ok(gold.goldReady&&wallContact(gold,n,.7,{' ':true},dt).golden)
const peak=grind(3.5),late=grind(4.5)
assert.ok(late.goldSpent&&late.v.length()<peak.v.length()-3)
wallContact(short,n,.7,{' ':true},dt)
assert.ok(gold.v.y>short.v.y+18)
assert.ok(wallContact(steep,new V(0,0,1),.65,{},dt).exit&&!steep.grip)
const a=new Flight(),p=new V(center(100),bed(100)+7,-100)
assert.equal(a.weather.consume(p),false,'No opening canyon updraft')
p.set(center(272),bed(272)+7,-272)
a.v.set(0,-79,0);a.down=true
const strength=a.weather.consume(p)
assert.ok(strength>=.2&&strength<=.3&&!a.weather.consume(p))
a.autoRecover(strength)
for(let i=0;i<312;i++)a.step(p,{},dt,0,0,0)
assert.ok(!a.down&&Math.abs(p.y-bed(272)-7-130*strength)<2)
const one={hp:10},two={hp:10},rack=new Rack()
for(let i=0;i<83;i++)rack.track(one,dt,3)
assert.equal(rack.marks.length,0)
rack.track(one,dt,3)
for(let i=0;i<120;i++)rack.track(two,dt,3)
assert.deepEqual(rack.marks,[one,two,two])
assert.ok(rack.fire())
assert.equal(rack.step(dt).target,one)
assert.equal(rack.step(.09),undefined)
assert.equal(rack.step(.016).target,two)
const balloon={position:new V(),group:new Group(),hp:56},shield=autoShield(balloon)
const front=new V(0,0,50),side=new V(50,0,0)
assert.ok(!shield.blocks(front))
shield.tick(12)
assert.ok(!shield.blocks(side,40)&&shield.blocks(front,34)&&shield.hp===56)
assert.ok(shield.blocks(front,56)&&!shield.active)
shield.tick(4.2);shield.blocks(side)
assert.ok(shield.blocks(side,1,true)&&!shield.active)
assert.ok(scatterDamage(0)*12<56&&scatterDamage(170)<scatterDamage(0)*.2)
const round=(bad,homing,x)=>({bad,bullet:!homing,homing,m:{position:new V(x,0,bad?-1:1)},rate:148,ttl:3,v:new V(0,0,bad?1:-1)})
for(const missile of [false,true]){
 const shots=[round(true,missile,0),round(false,missile,0)]
 interceptShots(shots,dt,false,()=>{})
 assert.ok(shots.every(b=>!b.ttl))
}
const lance={...round(false,false,0),rate:540,railPower:.3}
const volley=[lance,round(true,true,4),round(true,false,0),round(true,false,8)]
interceptShots(volley,dt,false,()=>{})
assert.deepEqual(volley.map(s=>s.ttl),[3,0,0,3])
console.log('Bounce, release, gold kick, updraft, lock timing, shield, falloff and interception passed')

