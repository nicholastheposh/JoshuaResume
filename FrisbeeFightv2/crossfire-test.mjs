import {provoke,intercept} from './aim.js'
import {crossfire,pirateRange} from './crossfire.js'
import {Group,Vector3} from 'three'
import assert from 'node:assert/strict'
const root=new Group(),r={position:new Vector3(0,50,0),hp:56}
const fire=crossfire(root,{raiders:[r],hulls:[new Vector3(0,50,-350)]})
const p=new Vector3(0,50,300)
function tick(n){for(let i=0;i<n;i++)fire.step(p,1/120)}
fire.reset();tick(240)
assert.equal(root.children[0].children.filter(b=>b.visible).length,2)
assert.equal(r.alert,0)
p.z=pirateRange;tick(95);assert.ok(!r.close)
tick(1);assert.ok(r.close&&r.delay===0)
p.z=350;tick(1);assert.ok(!r.close)
provoke(r);tick(16);assert.ok(!r.close)
tick(1);assert.ok(r.close)
for(const v of [new Vector3(53,14,-26),new Vector3(-12,0,72)]){
 const {direction,seconds}=intercept(r.position,p,v,92)
 assert.ok(direction.multiplyScalar(seconds*92).add(r.position).distanceTo(p.clone().addScaledVector(v,seconds))<.001)
}
console.log('Proximity, rapid retaliation and interception passed')
