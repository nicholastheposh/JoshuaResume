import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const a=await browser.newPage(),b=await browser.newPage(),errors=[]
 for(const p of [a,b])p.on('pageerror',e=>errors.push(e.message))
 for(const p of [a,b]){
  await p.goto(pathToFileURL(resolve('Play.html')).href)
  await p.getByRole('button',{name:'Multiplayer',exact:true}).click()
 }
 await a.getByLabel('Arena',{exact:true}).selectOption('canyon')
 await a.getByRole('button',{name:'Host Wi-Fi / P2P'}).click()
 await a.getByRole('button',{name:'Add Wi-Fi peer'}).click()
 const offer=await a.getByPlaceholder('Offer',{exact:true}).inputValue({timeout:20000})
 await b.getByRole('button',{name:'Join Wi-Fi / P2P'}).click()
 await b.getByPlaceholder('Host offer').fill(offer)
 await b.getByRole('button',{name:'Create answer'}).click()
 const answer=await b.getByPlaceholder('Your answer').inputValue({timeout:20000})
 await a.getByPlaceholder('Paste their answer').fill(answer)
 await a.getByRole('button',{name:'Connect',exact:true}).click()
 for(const p of [a,b])await p.getByRole('heading',{name:/Lobby P2P/}).waitFor({timeout:30000})
 for(const p of [a,b])await p.getByRole('button',{name:'Ready',exact:true}).click()
 await a.getByRole('button',{name:'Start match'}).click()
 for(const p of [a,b])await p.locator('#pvp-hud').waitFor({timeout:20000})
 await b.waitForTimeout(1000)
 assert.match(await b.locator('#pvp-hud').innerText(),/Gilded Canyon.*Lift/)
 assert.deepEqual(errors,[])
 console.log('Direct WebRTC host and guest entered a match from standalone files')
}finally{await browser.close()}

