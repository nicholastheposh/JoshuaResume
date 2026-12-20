
import {chromium} from 'playwright'
import {createServer} from 'vite'
const server=await createServer({server:{host:'127.0.0.1'}})
await server.listen()
let b
try{
 b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
 let page=await b.newPage({viewport:{width:1440,height:810}})
 const errors=[]
 await page.addInitScript(()=>{let seed=31591;Math.random=()=>((seed=seed*16807%2147483647)/2147483647)})
 page.on('pageerror',err=>errors.push(err.message))
 page.on('console',msg=>{if(msg.type()==='error'&&/shader|webgl/i.test(msg.text()))errors.push(msg.text())})
 await page.route('**/game.js',async route=>{
 let r=await route.fetch({headers:{accept:'application/javascript','sec-fetch-dest':'script'}})
 await route.fulfill({response:r,body:(await server.transformRequest("/game.js")).code.replace('renderer.setAnimationLoop(now=>','window.tick=(now=>')+`

 window.night=async()=>{
 const {loopMusic}=await import('/sound-studio.js')
 const buf=new AudioBuffer({length:64000,numberOfChannels:2,sampleRate:16000})
 const data=buf.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=i/64000
 const src={}
 loopMusic(src,buf)
 if(!src.loop||src.loopStart!==1||Math.abs(data.at(-1)-data[16000])>.00002)throw Error('loop seam')
 reset();gear[0]=1
 citySave={primary,level,xp,power,side,vert,kills,stats:{...stats},gear:[...gear]}
 nightCity=true;beginCity();update(.01);render(.016)
 if(!city.night||watch.lights.length!==4)throw Error('night')
 for(const [z,offset] of [[-365,147],[-1050,189],[-1730,64],[-2300,171]]){
  const top=city.rise(z)+offset
  if(!city.solid(p.clone().set(0,top-4,z)))throw Error('missing arch '+z)
  for(let x=-45;x<=45;x+=5)for(let dz=-14;dz<=14;dz+=2){
   const q=p.clone().set(x,top-67,z+dz)
   if(city.solid(q)||city.separate(q,air.v.clone()))throw Error('blocked arch '+q.toArray())
  }
 }
 for(const u of cityGuard.units)if(u.wave===cityGuard.active)cityGuard.defeat(u)
 update(.016)
 if(!cityRaid.active||cityRaid.units.some(u=>!u.model.visible))throw Error('wave response')
 }
 window.probe=()=>{
 const l=watch.lights[0]
 for(let i=0;i<100;i++){
 const at=l.origin.clone().lerp(l.spot.target.position,.92)
 watch.tick(at,.1,()=>{})
 if(i===89&&l.sent!==20)throw Error('exposure '+l.sent)
 }
 if(!l.off||l.sent!==100||l.cone.visible||watch.units.length!==100)throw Error('blackout')
 for(const t of watch.units)earnDefeat(t,6)
 if(pending!==3)throw Error('swarm should yield 3 upgrades, got '+pending)
 refit();pick(0);reveal=null
 if(refitAfter-run<17.99||xpFloor(3)-xpFloor(2)!==560)throw Error('city pacing')
 pending=3;level=1
 for(let i=0;i<3;i++){refit();pick(0);reveal=null}
 update(.01)
 if(offer?.choices.length!==2)throw Error('free choice')
 pick(0);reveal=null
 const target=watch.units[0]
 target.position.copy(p);target.position.z-=66
 rack.marks=[target];rack.fire();combat(.01)
 if(shots.filter(b=>b.child).length!==6)throw Error('splitter')
 for(let i=0;i<10;i++)combat(.01)
 rocket=0;stats.specials=['fast'];rack.marks=[target];rack.fire();combat(.01)
 if(!shots.some(b=>b.fast))throw Error('blaster')
 nightCity=false;beginCity();update(.01);render(.016)
 if(city.night||watch)throw Error('day')
 }
 render(0)`})
 })
 await page.goto(server.resolvedUrls.local[0])
 await page.evaluate(()=>window.night())
 await page.screenshot({path:'gothic-flight.jpg'})
 await page.evaluate(()=>window.probe())
 if(errors.length)throw Error(errors.join(';'))
 console.log('Night patrol, warheads and daylight reset passed')
}finally{await b?.close();await server.close()}
