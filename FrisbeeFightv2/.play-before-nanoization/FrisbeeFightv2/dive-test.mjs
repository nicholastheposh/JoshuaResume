import {Pursuit} from './pursuit.js'
import {Flight} from './flight.js'
import {Vector3} from 'three'
import assert from 'node:assert/strict'
function trial(correct){
 const air=new Flight(),chase=new Pursuit()
 let p=new Vector3(0,67,0),r=new Vector3(10,22,-86),dt=1/120
 let k={track:true,shift:true},closest=Infinity,hit=false
 for(let i=0;i<700;i++){
 if(!hit){
 chase.fly(r,p,dt)
 if(correct&&chase.committed){
 k.d=chase.escape.dot(air.right)>0;k.a=!k.d
 }
 chase.guide(air,p,r,k,dt,true)
 }
 chase.rise(air,p,dt)
 air.step(p,k,dt,100,100,0,true,!!chase.rebound)
 closest=Math.min(closest,p.distanceTo(r))
 if(chase.strike(air,p,r)){hit=true;k={}}
 if(chase.miss||hit&&!chase.rebound)break
 }
 console.log({correct,closest,hit,altitude:p.y,velocity:air.v.y})
 return {hit,altitude:p.y,vertical:air.v.y}
}
const miss=trial(false),strike=trial(true)
assert.ok(!miss.hit&&miss.vertical<0)
assert.ok(strike.hit&&strike.altitude>67)
