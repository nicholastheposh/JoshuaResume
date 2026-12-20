import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {maps} from './shared.js'
const b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:960,height:540}}),errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,450))}})
 await p.goto(pathToFileURL(resolve('Play.html')).href)
 for(const map of ['gothic','city','canyon','alpine']){
  await p.locator('#pvp-entry').click()
  await p.getByLabel('Arena',{exact:true}).selectOption(map)
  await p.getByRole('button',{name:'Solo test (offline)'}).click()
  await p.waitForFunction(name=>document.querySelector('#pvp-hud')?.innerText.includes(name),maps[map],{timeout:18000})
  await p.keyboard.down('w')
  await p.waitForTimeout(500)
  await p.screenshot({path:'arena-'+map+'.jpg'})
  await p.keyboard.up('w')
  await p.getByRole('button',{name:'Leave match'}).click()
  assert.deepEqual(errors,[])
  console.log(map,'passed')
 }
}finally{await b.close()}
