import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
globalThis.document={createElement:()=>({getContext:()=>({
 createRadialGradient:()=>({addColorStop(){}}),fillRect(){}
})})}
const {frigateTriggers}=await import('./frigate-triggers.js')
const {deckMuzzles}=await import('./hull.js')
const hull=new Vector3(0,0,0),root=new Group()
const pads=frigateTriggers(root,{hulls:[hull]})
const enemy={hp:100,position:new Vector3(100,25,-80)}
const fired=[],fire=(m,v,t)=>fired.push({origin:m.position.clone(),target:t})
pads.tick(new Vector3(0,22,4),.01,0,fire,()=>{},25,[enemy])
pads.tick(new Vector3(0,22,-4),.01,0,fire,()=>{},25,[enemy])
for(let i=0;i<100;i++)pads.tick(new Vector3(0,22,-4),.02,i*.02,fire,()=>{},25,[enemy])
assert.equal(fired.length,30)
for(const muzzle of deckMuzzles()){
 const count=fired.filter(s=>s.origin.distanceTo(new Vector3(...muzzle))<.001&&s.target===enemy).length
 assert.equal(count,3)
}
console.log('Ten deck guns fire three missiles each at enemies')
