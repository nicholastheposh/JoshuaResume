import assert from 'node:assert/strict'
import * as T from 'three'
import {bomber} from './bomber.js'
import {setAlpine,lakes} from './canyon.js'
import {elevation} from './range.js'
const raid=bomber(new T.Group()),air={v:new T.Vector3(0,0,-30)}
const random=Math.random
try{
 for(const mountain of [false,true])for(const napalm of [false,true]){
  setAlpine(mountain);raid.reset();raid.setPracticeVariant(napalm)
  Math.random=()=>.99
  const d=mountain?1340:lakes[0]+607
  const p=new T.Vector3(0,mountain?elevation(0,d)+100:120,-d)
  for(let i=0;i<42;i++)raid.tick(p,air,.1,()=>{},()=>{})
  const count=[raid.target,...raid.wingmen].filter(u=>u.hp>0).length
  assert.equal(count,mountain?6:2)
  if(napalm)assert.equal(raid.burningDrops,count)
  else assert.ok(raid.bombs.filter(b=>b.shell.visible).length>=count)
 }
}finally{Math.random=random;setAlpine(false)}
console.log('Canyon and mountain bombing formations passed')
