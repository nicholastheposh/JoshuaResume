import {Body,collide} from './duel.js'
import {Vector3} from 'three'
import assert from 'node:assert/strict'
function hit(x,y,bx,by){
 const a=new Body(),b=new Body(),p=new Vector3(0,4,0),r=new Vector3(1,4,0)
 a.v.set(x,y,0);b.v.set(bx,by,0);a.active=.2
 const result=collide(a,b,p,r)
 assert.ok(Math.abs(a.v.x+b.v.x-x-bx)<1e-6)
 assert.ok(Math.abs(a.v.y+b.v.y-y-by)<1e-6)
 assert.ok(a.v.lengthSq()+b.v.lengthSq()<=x*x+y*y+bx*bx+by*by+.0001)
 assert.ok(!collide(a,b,p,r))
 return {a,b,result}
}
const direct=hit(24,0,-6,0),graze=hit(7,23,0,0)
assert.ok(direct.result.force>graze.result.force*3)
assert.ok(graze.a.v.y>20)
assert.ok(direct.a.v.x<0&&direct.b.v.x>20)
const pos=new Vector3(0,4,0)
for(let i=0;i<23;i++)direct.b.step(pos,-1,0,1/120,false)
assert.ok(direct.b.brace>3&&pos.x>1)
console.log('Momentum, energy, separation, tangential carry and braking passed')
