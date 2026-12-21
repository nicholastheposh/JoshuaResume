import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {motionPips} from './motion-pips.js'
const pips=motionPips(),target={hp:10,position:new Vector3(0,0,-100)}
const origin=new Vector3()
pips.sample([target],.05)
assert.deepEqual(pips.predict(target,origin,100).toArray(),target.position.toArray())
for(let i=0;i<30;i++){
 target.position.x+=.5
 pips.sample([target],.05)
}
assert.ok(pips.predict(target,origin,100).x>target.position.x)
target.position.set(500,0,-100);pips.sample([target],.05)
assert.deepEqual(pips.predict(target,origin,100).toArray(),target.position.toArray())
target.hp=0;pips.sample([target],.05)
console.log('Motion prediction and teleport reset passed')
