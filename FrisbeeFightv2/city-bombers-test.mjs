import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {cityBombers} from './city-bombers.js'
const raid=cityBombers(new Group(),{height:()=>0,solid:()=>false},new Group())
const p=new Vector3(0,70,0),velocity=new Vector3(0,0,-30)
let explosions=0
raid.trigger();raid.trigger()
for(let i=0;i<410;i++){
 raid.tick(p,velocity,.1,80,()=>explosions++)
 if(i===120){assert.equal(raid.pass,2);assert.ok(raid.units[0].velocity.z<0)}
 if(i===1)assert.equal(raid.units.filter(u=>u.hp>0).length,10)
}
assert.equal(explosions,40)
assert.equal(raid.active,false)
raid.reset();assert.equal(raid.units.filter(u=>u.hp>0).length,0)
console.log('Queued ten-bomber city raids passed')

// Continue flying during the turn. Survivors must close on the new position.
raid.trigger()
let closest=Infinity
for(let i=0;i<1100;i++){
 p.addScaledVector(velocity,1/60)
 raid.tick(p,velocity,1/60,80,()=>{})
 if(i===220)raid.units[1].hp=0
 if(raid.pass===2){
  assert.equal(raid.units[1].hp,0)
  closest=Math.min(closest,Math.abs(p.z-raid.units[0].position.z))
 }
}
assert.ok(closest<5,'reverse pass missed the moving player')
