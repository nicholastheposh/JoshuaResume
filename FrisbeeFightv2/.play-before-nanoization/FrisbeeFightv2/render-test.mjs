import {chromium} from 'playwright'
import {createServer} from 'vite'
const server=await createServer({server:{host:'127.0.0.1'}})
await server.listen()
let browser
try{
 browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:960,height:540}})
 await page.route('**/game.js',async route=>{
  const response=await route.fetch({headers:{accept:'application/javascript','sec-fetch-dest':'script'}})
  const source=(await server.transformRequest('/game.js')).code.replace('renderer.setAnimationLoop(now=>','window.tick=(now=>')
  await route.fulfill({response,body:source+`
window.measure=()=>{
 reset();menu.hidden=true
 renderer.info.autoReset=false
 const data={}
 function sample(name){
 renderer.info.reset()
 render(.016)
 const {calls,triangles}=renderer.info.render
 data[name]={calls,triangles}
 }
 sample('canyon')
 for(let i=0;i<120;i++){
 const m=projectile(i%3?'orb':'hostile',p)
 m.position.add(new T.Vector3(i%10-5,0,-20-i))
 scene.add(m);shots.push({m,life:0,ttl:6,bad:true,homing:i%3===0,v:new T.Vector3(0,0,1)})
 }
 sample('barrage')
 if(data.barrage.calls-data.canyon.calls>10||data.barrage.triangles<=data.canyon.triangles)throw Error('Unbatched or missing shots')
 clear();sample('cleared')
 if(data.cleared.triangles!==data.canyon.triangles)throw Error('Stale shot instances')
 ascent();sample('alpine')
 citySave={primary,level,xp,power,side,vert,kills,stats:{...stats},gear:[...gear]}
 beginCity();sample('city')
 return data
}
  `})
 })
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'&&/webgl|shader|THREE/i.test(m.text()))errors.push(m.text())})
 await page.addInitScript(()=>{let s=12345;Math.random=()=>((s=s*16807%2147483647)/2147483647)})
 await page.goto(server.resolvedUrls.local[0])
 await page.waitForFunction(()=>typeof window.measure==='function')
 console.table(await page.evaluate(()=>window.measure()))
 if(errors.length)throw Error(errors.join('\n'))
}finally{await browser?.close();await server.close()}
