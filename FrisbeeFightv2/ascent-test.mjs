import {Group,Vector3} from 'three'
import {setAlpine} from './canyon.js'
import {snowfall} from './weather.js'
import {Flight} from './flight.js'
import {grade,buildRange,pathX,elevation} from './range.js'
import assert from 'node:assert/strict'
setAlpine(true)
for(const seed of [457,11372]){
buildRange(new Group(),seed)
for(const bearing of [0,1.57,3.14,4.71]){
 const a=new Flight(),p=new Vector3(0,105,0)
 a.v.z=-35;a.weather.directions.fill(bearing)
 let landed=false,min=10000
 for(let j=0;j<120*500&&-p.z<6450;j++){
 const d=-p.z,dx=pathX(d+33)-p.x
 a.yaw=Math.atan2(dx,33)
 a.pitch=Math.max(-.36,Math.min(1.12,Math.atan2(grade(d+52)+116-p.y,39)))
 a.snow=snowfall(p.y,d,j/120,a.weather.storm)
 const state=a.step(p,{w:true},1/120,0,25,0)
 min=Math.min(min,p.y-elevation(p.x,-p.z))
 if(state.bottom){landed=true;break}
 }
 assert.ok(!landed&&-p.z>=6450&&p.y>grade(6450))
 console.log(seed,bearing,'distance',Math.floor(-p.z),'alt',Math.floor(p.y),'minimum clearance',Math.floor(min),'fatal',landed)
}
const p=new Vector3(0,elevation(0,6650)+.58,-6650)
const a=new Flight()
a.v.set(0,-40,0)
assert.ok(a.step(p,{},1/120,0,25,0).bottom)
}
