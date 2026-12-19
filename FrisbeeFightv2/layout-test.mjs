import assert from 'node:assert/strict'
import {generateRoute,wall,bed,center,lakes,falls} from './canyon.js'
import {platforms,placePlatforms} from './weather.js'
import {berth} from './fleet.js'
const routes=new Set()
for(let i=1;i<=200;i++){
 generateRoute(158597*i);placePlatforms()
 routes.add([center(880),center(2900),...lakes].join(','))
 for(const lake of lakes)assert.ok(!falls.some(d=>d>=lake&&d<=lake+480))
 for(const p of platforms){
 for(let d=-p.z-22;d<=-p.z+22;d+=4)for(const s of [-1,1]){
 assert.ok((wall(d,p.y-bed(d),s)-p.x)*s>8,'fan clearance')
 }
 }
 const [a,b]=lakes
 for(const [n,d] of [185,a-217,a+820,2730,b-190,4400,5350,6830].entries()){
 const p=berth(d,n%2?16:9)
 for(let l=-p.z-60;l<=-p.z+76;l+=4)for(const s of [-1,1])for(const dy of [-13,0,13]){
 assert.ok((wall(l,p.y+dy-bed(l),s)-p.x)*s>14,'ship clearance '+i+' at '+d)
 }
 }
}
assert.equal(routes.size,200)
console.log('200 distinct routes with clear grind platforms, hulls and lake basins')
