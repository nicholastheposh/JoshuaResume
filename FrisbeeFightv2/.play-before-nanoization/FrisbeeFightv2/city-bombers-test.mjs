import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {cityBombers} from './city-bombers.js'
const raid=cityBombers(new Group(),{height:()=>0,solid:()=>false},new Group())
const p=new Vector3(0,70,0),velocity=new Vector3(0,0,-30)
let explosions=0
raid.trigger();raid.trigger()
for(let i=0;i<320;i++){
 raid.tick(p,velocity,.1,80,()=>explosions++)
 if(i===1)assert.equal(raid.units.filter(u=>u.hp>0).length,10)
}
assert.equal(explosions,20)
assert.equal(raid.active,false)
raid.reset();assert.equal(raid.units.filter(u=>u.hp>0).length,0)
console.log('Queued ten-bomber city raids passed')
