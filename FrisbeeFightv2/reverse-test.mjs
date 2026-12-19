import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {bed} from './canyon.js'
import {Flight} from './flight.js'
for(const facingBack of [false,true]){
 const air=new Flight(),p=new Vector3(0,32,0)
 air.yaw=facingBack?Math.PI:0
 let slowest=Infinity
 for(let i=0;i<240;i++){
 air.step(p,{s:true},1/120,100,100,0)
 slowest=Math.min(slowest,Math.hypot(air.v.x,air.v.z))
 if(i===59)assert.ok(air.v.z<0,'instant reversal')
 }
 if(facingBack){
 const forward=new Flight(),q=new Vector3(0,32,0)
 for(let i=0;i<240;i++)forward.step(q,{w:true},1/120,100,100,0)
 assert.ok(p.distanceTo(q)<1e-7&&air.v.distanceTo(forward.v)<1e-7,'reverse thrust diverged from forward thrust')
 assert.ok(air.v.z< -35&&p.y-bed(-p.z)>31&&slowest>25,'accelerating away from pursuer')
 }else{
 assert.ok(air.v.z>24&&p.y<26&&slowest<1,'reversal must lose lift')
 }
 console.log({facingBack,slowest,y:p.y,vz:air.v.z})
}
