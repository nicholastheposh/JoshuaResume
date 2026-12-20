import {spawn} from 'node:child_process'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const server=spawn(process.execPath,['pvp/server.js'],{env:{...process.env,PORT:'18935'},stdio:['ignore','pipe','inherit']})
let browser
try{
 await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject)})
 browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
 const a=await browser.newPage(),b=await browser.newPage(),errors=[]
 for(const p of [a,b])p.on('pageerror',e=>errors.push(e.message))
 await a.goto('http://127.0.0.1:18935/Play.html')
 await a.getByRole('button',{name:'Multiplayer',exact:true}).click({timeout:15000})
 await a.getByText('Optional Node server connection').click()
 await a.getByRole('button',{name:'Host lobby'}).click()
 await a.getByRole('heading',{name:/Lobby /}).waitFor()
 const code=(await a.getByRole('heading',{name:/Lobby /}).innerText()).split(' ').at(-1)
 await b.goto('http://127.0.0.1:18935/Play.html?room='+code)
 await b.getByRole('button',{name:'Join lobby'}).click({timeout:15000})
 await b.getByRole('heading',{name:/Lobby /}).waitFor()
 await a.getByRole('button',{name:'Ready',exact:true}).click()
 await b.getByRole('button',{name:'Ready',exact:true}).click()
 await a.getByRole('button',{name:'Start match'}).click()
 for(const p of [a,b])await p.locator('#pvp-hud').waitFor()
 await a.keyboard.down('KeyW');await a.waitForTimeout(300);await a.keyboard.up('KeyW')
 const offline=await browser.newContext({offline:true})
 const solo=await offline.newPage()
 solo.on('pageerror',e=>errors.push(e.message))
 await solo.goto(pathToFileURL(resolve('Play.html')).href)
 await solo.getByRole('button',{name:'Multiplayer',exact:true}).click()
 await solo.getByRole('button',{name:/Primary/}).click()
 await solo.getByRole('button',{name:'Solo test (offline)'}).click()
 await solo.locator('#pvp-hud').waitFor()
 await solo.waitForTimeout(500)
 const hud=solo.locator('#pvp-hud')
 assert.match(await hud.innerText(),/Scatter/)
 await solo.evaluate(()=>{
  const pad={axes:[0,0,.5,0],buttons:Array.from({length:17},()=>({pressed:false}))}
  Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
 })
 await solo.waitForFunction(()=>document.querySelector('#pvp-hud').innerText.includes('Y swap'))
 await solo.mouse.move(333,234)
 await solo.waitForTimeout(120)
 assert.match(await hud.innerText(),/Y swap/)
 await solo.keyboard.press('f')
 await solo.waitForFunction(()=>document.querySelector('#pvp-hud').innerText.includes('F swap'))
 assert.match(await hud.innerText(),/Twin/)
 // Read the forward compass as drawn by the real frame loop.
 await solo.evaluate(()=>{
  const ctx=document.querySelector('#pvp-hud').parentElement.querySelectorAll('canvas')[1].getContext('2d')
  const draw=ctx.fillText.bind(ctx)
  let ticks=[]
  ctx.fillText=(text,x,y,...rest)=>{
   if(y===21&&String(text).endsWith('°'))ticks.push([text,Math.round(x)])
   if(text==='FWD')window.heading=JSON.stringify(ticks)
   if(text==='FWD'||text==='REAR')ticks=[]
   return draw(text,x,y,...rest)
  }
  Element.prototype.requestPointerLock=()=>Promise.reject(new Error('capture denied'))
 })
 await solo.waitForFunction(()=>window.heading)
 const checkMouse=async()=>{
  const before=await solo.evaluate(()=>window.heading)
  await solo.mouse.move(640,360)
  await solo.mouse.move(820,310)
  await solo.waitForFunction(last=>window.heading!==last,before,{timeout:4000})
 }
 await checkMouse()
 await solo.getByRole('button',{name:'Settings',exact:true}).click()
 await solo.getByRole('button',{name:'Resume'}).click()
 await solo.mouse.click(333,234)
 await checkMouse()
 await solo.keyboard.down('w')
 await solo.screenshot({path:'multiplayer-alpine.png'})
 await solo.getByRole('button',{name:'Leave match'}).click()
 await solo.getByRole('button',{name:/Board train/}).click()
 assert.equal(await solo.locator('section').isHidden(),true)
 await offline.close()
 const standalone=await browser.newPage()
 await standalone.goto(pathToFileURL(resolve('Play.html')).href)
 await standalone.getByRole('button',{name:'Multiplayer',exact:true}).click()
 await standalone.getByText('Optional Node server connection').click()
 await standalone.getByPlaceholder('Server URL').fill('ws://127.0.0.1:18935/pvp')
 await standalone.getByRole('button',{name:'Host lobby'}).click()
 await standalone.getByRole('heading',{name:/Lobby /}).waitFor()
 assert.deepEqual(errors,[])
 console.log('Two independent browser contexts entered a match; offline campaign launched')
}finally{await browser?.close();server.kill()}
