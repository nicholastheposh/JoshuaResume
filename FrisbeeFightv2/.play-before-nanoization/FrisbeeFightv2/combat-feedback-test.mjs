import assert from 'node:assert/strict'
import {KillChain} from './combat-feedback.js'
import {upgradeLayout,upgradeHit} from './hud-design.js'
const chain=new KillChain()
assert.equal(chain.award(50),50)
chain.tick(3.99)
assert.equal(chain.award(50),75)
chain.tick(1)
assert.equal(chain.award(20),40)
assert.equal(chain.total,165)
for(let i=0;i<8;i++)chain.award(50)
assert.equal(chain.multiplier,3)
chain.tick(4)
assert.equal(chain.remaining,0)
assert.equal(chain.award(50),50)
assert.equal(chain.count,1)
for(const count of [2,3])for(const [w,h] of [[960,540],[640,360],[1920,1080]]){
 const cards=upgradeLayout(w,h,count)
 for(const [i,c] of cards.entries()){
  assert.equal(upgradeHit(w,h,count,c.x+c.w/2,c.y+c.h/2),i)
 }
 assert.equal(upgradeHit(w,h,count,0,0),-1)
}
console.log('Four-second XP chain, multiplier cap, reset and responsive card hitboxes passed')
