import assert from 'node:assert/strict'
import {Vector3,Group} from 'three'
import {dreadnought} from './dreadnought.js'
import {motion,obstructed} from './duel-controls.js'
import {center,shelf} from './canyon.js'
const boss=dreadnought(new Group()),p=boss.base.clone(),air={v:new Vector3(0,0,-30)}
let count=0,time=0
function tick(n){
 for(let i=0;i<n;i++)boss.tick(p,air,1/120,time+=1/120,()=>count++)
}
p.z+=140
tick(185)
assert.ok(air.v.z>60)
p.copy(boss.base);p.z+=180
boss.reset()
const active=boss.guns.filter(g=>boss.visible(g,p))
assert.equal(active.length,4)
const startYaw=boss.ship.rotation.y
for(const g of active)boss.hit(g,60)
assert.ok(boss.enraged)
tick(300)
assert.ok(Math.abs(boss.ship.rotation.y-(startYaw+Math.PI))<.04)
for(const g of boss.guns)if(g.hp){
 assert.ok(boss.visible(g,p))
 assert.ok(g.position.z>boss.ship.position.z)
}
count=0;tick(1200)
assert.equal(count,48)
const v=new Vector3(-3,4,0)
assert.ok(motion(v,1,0,new Vector3()).distanceTo(v.clone().normalize())<.001)
const a=new Vector3(2,4,-400),b=new Vector3(-2,4,-400),body={v:new Vector3()}
const hull=new Vector3(center(410),shelf(410)+28,-470)
assert.ok(!obstructed(a,b,body,body,20,[],[]))
assert.ok(obstructed(a,b,body,body,20,[hull],[]))
console.log('Boss blast, turn, doubled cadence, momentum direction and obstacle breakoff passed')
