import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {Flight,liftCapacity} from './flight.js'
import {wallContact} from './grind.js'
import {center,bed} from './canyon.js'
const air=new Flight(),p=new Vector3(center(100),bed(100)+45,-100),dt=1/120
air.grip=1;air.chain=3;air.face=new Vector3(-1,0,0)
air.v.set(1,4,-35)
let state=air.step(p,{' ':true},dt,0,liftCapacity,0)
assert.ok(state.kick)
assert.equal(state.rates.liftCost,0)
for(let i=0;i<12;i++){
 state=air.step(p,{' ':true},dt,0,liftCapacity,0)
 assert.equal(state.rates.liftCost,0)
}
air.step(p,{},dt,0,liftCapacity,0)
state=air.step(p,{' ':true},dt,0,liftCapacity,0)
assert.ok(state.rates.liftCost>0)
console.log('Grind launch is free until space is released and pressed again.')
for(const [speed,elapsed,expected] of [[40,0,false],[61,.1,true],[68,.8,true],[68,1,false]]){
 const rider=new Flight()
 rider.grip=1;rider.chain=2;rider.goldReady=speed>=61&&elapsed<.85;rider.goldElapsed=elapsed;rider.v.set(-1,5,-speed)
 assert.equal(wallContact(rider,new Vector3(1,0,0),.7,{' ':true},dt).timed,expected)
}
console.log('Golden grind velocity window passed.')
