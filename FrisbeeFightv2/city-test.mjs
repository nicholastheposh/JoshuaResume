import {tune,species} from './tuning.js'
import {chromium} from 'playwright'
import {createServer} from 'vite'
const server=await createServer({server:{host:'127.0.0.1'}})
await server.listen()
let b
try{
 b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
 let page=await b.newPage({viewport:{width:960,height:540}})
 const errors=[]
 await page.addInitScript(()=>{let seed=31591;Math.random=()=>((seed=seed*16807%2147483647)/2147483647)})
 page.on('pageerror',err=>errors.push(err.message))
 page.on('console',msg=>{if(msg.type()==='error'&&/shader|webgl/i.test(msg.text()))errors.push(msg.text())})
 await page.route('**/game.js',async route=>{
 let r=await route.fetch({headers:{accept:'application/javascript','sec-fetch-dest':'script'}})
 await route.fulfill({response:r,body:(await server.transformRequest("/game.js")).code.replace('renderer.setAnimationLoop(now=>','window.tick=(now=>')+`

 window.regenerationCheck=()=>{
 const check=(ok,why)=>{if(!ok)throw Error(why)}
 const seed=routeSeed
 restartLevel()
 check(routeSeed!==seed,'reuse of canyon')
 reset();gear[0]=1
 for(let n=1;n<=3;n++){
 levelSettings(start,n)
 const labels=menu.innerText.toLowerCase()
 for(const [i,title] of ['canyon width','mountain height','tower clusters'].entries())
 check(labels.includes(title)===(n===i+1),'settings section '+n+' '+title)
 }
 menu.hidden=true
 const benefits=perks(stats,()=>salvo++)
 for(const [name,,apply] of benefits)if(['Extra rocket','Ramjet','Frost','Arc bolt','Gale'].includes(name))apply()
 check(salvo===3&&shotSpeed('missile')>tune.missile.speed,'new perks')
 p.set(center(300),bed(300)+65,-300)
 const a=foes[0],b=foes[1];e=a;ambushMate=b
 for(const [i,t] of [a,b].entries()){
 t.position.copy(p);t.position.z-=11;t.position.x+=9*i;t.visible=true;t.hp=80
 }
 air.aim.set(0,0,-1);shoot(false,false,0,4)
 for(let i=0;i<18;i++)combat(1/120,false)
 magic.tick(.01,()=>{})
 check(a.hp<80&&b.hp<80&&a.pace<1,'elemental strike '+[a.hp,b.hp,a.pace])
 ascent()
 const mountain=routeSeed
 restartLevel()
 check(stage===2&&mountain!==routeSeed&&salvo===7&&stats.arc,'mountain retry')
 citySave={primary,level,xp,power,side,vert,kills,stats:{...stats},gear:[...gear]}
 beginCity()
 const skyline=city.seed
 restartLevel()
 check(city.seed!==skyline&&salvo===15&&stats.cold,'city retry')
 start()
 }
 window.raidCheck=()=>{
 if(!alpine){reset();menu.hidden=true}
 // Force the rare spawn on both maps so this test can exercise the pickup.
 const random=Math.random
 try{Math.random=()=>0;powers.reset(alpine?2:1,city)}finally{Math.random=random}
 const multi=powers.drafts.filter(d=>d.kind==='multi'&&d.group.visible)
 if(multi.length!==1)throw Error('special pickups should be rare')
 for(const d of multi){
 const q=d.position
 if(q.y-(alpine?elevation(q.x,-q.z):bed(-q.z))<110)throw Error('low multi-gun')
 }
 p.copy(multi[0].position);dualTime=0
 powers.tick(p,air,0,activatePower);powers.tick(p,air,0,activatePower)
 if(dualTime!==Math.round(15*multi[0].bonus)||multi[0].group.visible)throw Error('multi-gun pickup')
 primary=0;gear[0]=1;keys.trigger=true;combat(1/120,false);keys.trigger=false
 if(!shots.some(b=>b.type==='twin')||!shots.some(b=>b.type==='scatter'))throw Error('multi fire')
 clear();dualTime=note=0
 const d=alpine?1340:lakes[0]+607,x=alpine?pathX(d):center(d)
 p.set(x,(alpine?elevation(x,d):bed(d))+90,-d)
 air.v.set(0,0,-35)
 raid.reset()
 const tick=()=>raid.tick(p,air,1/120,()=>{},()=>{})
 tick()
 const formation=[raid.target,...raid.wingmen].filter(u=>u.hp>0),start=formation.map(u=>u.position.z)
 if(formation.length<(alpine?3:1)||formation.length>(alpine?6:2))throw Error('formation size')
 if(formation.some(u=>!u.hp||u.position.z>p.z-150))throw Error('formation start')
 for(let i=0;i<125;i++){p.z-=35/120;tick()}
 if(!raid.warning||formation.some((u,i)=>u.position.z<start[i]+50||u.position.z>=p.z))throw Error('head-on run')
 render(.016)
 }
 window.finishRaid=()=>{
 raid.target.hp=0;raid.target.model.visible=false
 for(let i=0;i<650;i++)raid.tick(p,air,1/120,()=>{},()=>{})
 if(raid.wingmen.some(w=>w.hp||w.model.visible))throw Error('orphan wingmen')
 if(alpine)beginPass()
 }
 window.approachView=()=>{
 reset();menu.hidden=true
 p.set(center(360)+10,shelf(360)+82,-360)
 air.v.set(0,0,-30)
 e=foes[0];e.visible=true;e.hp=e.max=200;chase.age=15
 e.position.copy(p).add(new T.Vector3(2,1,-14));chase.velocity.copy(air.v)
 for(let i=0;i<40;i++)update(1/120)
 if(!chase.warning||mode!=='flight')throw Error('no advance warning '+[mode,chase.warning,p.distanceTo(e.position)])
 render(.016)
 }
 window.approachEnd=()=>{
 for(let i=0;i<140&&mode==='flight';i++)update(1/120)
 if(mode!=='intro')throw Error('no close pass '+[mode,p.distanceTo(e.position),chase.warning])
 for(let i=0;i<110;i++)update(1/120)
 render(.8)
 }
 window.duelEntryCheck=()=>{
 const dt=1/120
 for(const velocity of [[18,7,-37],[-24,-6,21],[35,0,0]]){
 reset();menu.hidden=true
 p.set(center(360)+12,shelf(360)+105,-360)
 air.v.set(...velocity);air.yaw=Math.atan2(air.v.x,-air.v.z)
 e=foes[0];e.hp=999;e.visible=true;chase.velocity.copy(air.v);chase.age=15
 e.position.copy(p);e.position.z-=31
 for(let i=0;i<100;i++)if(approaching(dt,31))throw Error('distant duel')
 e.position.z=p.z-8
 keys.r=true
 for(let i=0;i<90;i++)if(approaching(dt,8))throw Error('ignored disengage')
 keys.r=false
 for(let i=0;i<58;i++)if(approaching(dt,8))throw Error('unannounced duel')
 if(!approaching(.03,8))throw Error('missing approach')
 render(.016)
 const before=p.clone(),eye=cam.position.clone(),heading=air.yaw
 change('intro');render(0)
 if(p.clone().sub(valley.position).distanceTo(before)>.001||cam.position.clone().sub(valley.position).distanceTo(eye)>.001)throw Error('duel entry snap')
 let prev=before
 for(let i=0;i<150;i++){
 update(dt)
 const world=p.clone().add(new T.Vector3(duelX,planeY(),0))
 if(world.distanceTo(prev)>.55||world.y<before.y-1)throw Error('clash jump '+[i,world.distanceTo(prev),world.y-before.y,mode])
 prev=world
 }
 if(mode!=='close'||prev.clone().sub(before).normalize().dot(air.v.clone().normalize())<.9)throw Error('lost approach '+mode)
 change('flight')
 if(p.distanceTo(prev)>.001||air.yaw!==heading)throw Error('exit snap')
 const hp=e.hp
 change('intro');keys.r=true;update(dt);keys.r=false
 if(mode!=='flight'||e.hp!==hp||p.distanceTo(prev)>1)throw Error('late breakaway')
 }
 start()
 }
 window.balance=()=>{
 let climb=[]
 for(const [choice,tanks,damage] of [[0,3,5],[2,1,10],[1,2,8]]){
 settings(start);menu.querySelectorAll('button')[4].click();menu.querySelectorAll('button')[choice].click()
 reset();menu.hidden=true
 hurt(10)
 if(reserve!==tanks||lift!==liftCapacity-damage)throw Error('difficulty '+[reserve,lift])
 p.set(center(80),bed(80)+75,-80);air.v.set(0,20,-28)
 for(let i=0;i<36;i++)update(1/120)
 climb.push(air.v.y)
 }
 if(climb[0]<=climb[1])throw Error('climb '+climb)
 reset();const ship=ships.raiders[0];p.copy(ship.position);p.z+=90
 ship.close=true;ship.alert=.8;ship.delay=0;ship.provoked=4
 for(let i=0;i<50;i++)pirateFire(1/120)
 const early=shots.filter(b=>b.jink).length
 if(!early)throw Error('held fire while turning')
 for(let i=0;i<110;i++)pirateFire(1/120)
 if(shots.filter(b=>b.jink).length<=early||Math.abs(Math.abs(ship.group.rotation.y)-8*Math.PI/180*160/120)>.001)throw Error('moving broadside')
 // Verify the entire salvo against the moving model, including an
 // oversized custom salvo and both layouts of the suspended gondola.
 for(const heavy of [false,true])for(const side of [-1,1]){
  reset();mountainside.setup(heavy);setAlpine(heavy)
  const r=ships.raiders[0],cfg=pirateStats(),old=cfg.salvo
  try{
   cfg.salvo=heavy?25:12
   r.close=true;r.alert=2;r.provoked=6;r.delay=0
   r.group.rotation.y=.41
   let n=0,high=-1,low=1
   for(let k=0;k<550&&n<cfg.salvo;k++){
    ships.tick(1/120,()=>{})
    p.set(side*150,13,-46).applyQuaternion(r.group.quaternion).add(r.position)
    const prev=shots.length
    pirateFire(1/120)
    const shot=shots.slice(prev).find(b=>b.source===r)
    if(!shot)continue
    const q=r.hull.worldToLocal(shot.m.position.clone())
    if(q.distanceTo(new T.Vector3(side*4.04,-12.85,-6+2*(n%4)))>.0001)throw Error('missed cannon '+[heavy,side,n,q.toArray()])
    if(shot.history[0].distanceTo(shot.m.position)>.0001)throw Error('trail origin')
    const dir=shot.v.clone().applyQuaternion(r.group.quaternion.clone().invert())
    if(dir.x*side<=0)throw Error('inward launch')
    high=Math.max(high,dir.y);low=Math.min(low,dir.y);n++
   }
   if(n!==cfg.salvo||r.volley!==0||high-low<1.28)throw Error('incomplete fan '+[n,high,low])
  }finally{cfg.salvo=old;setAlpine(false);mountainside.setup(false)}
 }
 start()
 }
 window.checkSkip=()=>{
 if(stage!==3||!gear.some(Boolean)||level!==7||salvo!==14+stats.rack)throw Error('skip')
 start();menu.hidden=true;drill=drills[1];practice()
 drill='';p.z=e.position.z=-355;duelX=center(355);duelY=shelf(355)+65;inv=30;enemyFire=30
 for(let i=0;i<230;i++)update(1/120)
 if(mode!=='range'||!rangeGuard||dist(p,e.position)<7)throw Error('repel '+[mode,rangeGuard,dist(p,e.position)])
 for(let i=0;i<14;i++)update(1/120)
 if(rangeGuard>0)throw Error('guard timer')
 start();menu.hidden=true
 }
 window.salvoCheck=()=>{
 restartLevel();menu.hidden=true
 p.set(0,city.rise(-300)+65,-300)
 for(let i=0;i<110;i++)cityGuard.tick(p,air.v,.02,cityFire)
 const target=cityGuard.units.find(u=>u.hp>0)
 target.position.copy(p);target.position.z-=145
 const intervals=[]
 for(let i=0;i<14;i++){
 let t=0
 while(!rack.track(target,1/120,14))if(++t>150)throw Error('lock timeout')
 if(i&&t>=intervals[i-1])throw Error('lock acceleration '+intervals)
 intervals.push(t)
 }
 rack.reset()
 for(let i=0;i<12;i++)shoot(false,true,0,20,2*i/11-1,0,0,target)
 for(let i=0;i<70;i++){
 target.position.x+=.14
 contrails.advance(1/120);combat(1/120,false)
 }
 if(new Set(shots.map(b=>b.path)).size<3)throw Error('missing flight paths')
 render(.016)
 }
 window.chaseCheck=()=>{
 keys.v=true;render(.016)
 if(cam.position.distanceTo(p)<15)throw Error('missile camera')
 }
 window.pilotCheck=()=>{
 keys.v=false;render(.016)
 if(cam.position.distanceTo(p)>14)throw Error('pilot camera')
 }
 window.newFeatures=()=>{
 restartLevel()
 const check=(ok,msg)=>{if(!ok)throw Error(msg)}
 p.set(0,city.rise(-300)+65,-300)
 for(let i=0;i<200;i++)cityGuard.tick(p,air.v,.02,cityFire)
 check(cityGuard.units.filter(u=>u.hp>0).length>=5,'defense spawn')
 clear();inv=roll=0;air.v.set(0,0,0)
 const shooter=cityGuard.units.find(u=>u.kind==='fighter'&&u.hp)
 shooter.position.copy(p);shooter.position.z-=20
 for(let attempt=0;attempt<15&&!air.down;attempt++){
 inv=0;cityFire(shooter)
 for(let i=0;i<100&&shots.length;i++)combat(1/120,false)
 }
 check(air.down&&lift===0,'city fire must cause stall')
 restartLevel();p.set(0,city.rise(-300)+65,-300);for(let i=0;i<110;i++)cityGuard.tick(p,air.v,.02,cityFire)
 const target=cityGuard.units.find(u=>u.hp>0)
 const count=cityGuard.units.filter(u=>u.hp>0&&u.position.distanceTo(p)<=tune.missile.range).length
 activatePower('salvo');check(stormQueue.length===count*32,'storm salvo count')
 stormQueue=[]
 activatePower('wings');let y=p.y;air.pitch=.7
 for(let i=0;i<120;i++)air.step(p,{},1/120,0,0,0)
 check(Math.abs(air.wings-2.6)<.001&&p.y>y+40&&!air.down,'wing flight')
 restartLevel();p.set(52,50,-195);air.v.set(60,0,0)
 for(let i=0;i<6;i++)air.step(p,{},1/120,0,25,0)
 check(!city.solid(p)&&air.v.x<=0,'city bounce '+p.toArray())
 restartLevel()
 }
 window.hudOptions=()=>hudSettings(()=>{})
 window.street=()=>{
 restartLevel()
 for(let z=0;z>=-2590;z-=2){
 p.set(0,city.rise(z)+65,z)
 if(city.solid(p))throw Error('blocked climb '+z)
 }
 p.set(0,city.rise(-1310)+57,-1310);air.pitch=.13;air.aim.set(0,.13,-1).normalize();render(.016)
 }
 window.paintCheck=()=>{
 boardTrain();menu.hidden=true
 p.set(0,3,-60);update(.001)
 for(const gate of rail.paintGates){
 p.copy(gate.position);update(.001)
 if(trainState.paint!==gate.userData.index||trainState.paintPart!==gate.userData.part)throw Error('paint selection')
 }
 p.set(0,3,-87);render(.016)
 }
 window.checkGame=function*(){
 const check=(ok,text)=>{if(!ok)throw Error(text)}
 reset();menu.hidden=true;gear[0]=1
 check(salvo===2,'start')
 const tick=n=>{for(let i=0;i<n;i++)update(1/120)}
 p.set(center(2550),bed(2550)+55,-2550);tick(1);render(.016);yield
 const rider=bike.target
 check(rider.hp>0,'spawn')
 shoot(false,true,0,20,0,0,0,rider)
 shots[0].m.position.copy(rider.position)
 combat(1/120,false)
 check(shots.some(b=>b.bad&&b.homing),'return')
 clear();reset();gear[0]=1;menu.hidden=true
 earnXP(135);refit();tick(730)
 check(!offer&&run<2,'offer')
 for(let i=0;i<9;i++)killCredit()
 check(dualTime===30,'combo')
 boss.active=true;clearLevel();check(offer&&salvo===6+stats.rack,'boss reward')
 onkeydown({key:'2'});check(stage===2&&salvo===6+stats.rack&&reserve===3,'reward carry');render(.016);yield
 clearLevel();menu.querySelector('button').click()
 check(stage===3&&salvo===14+stats.rack,'city')
 tick(120);render(.016)
 restartLevel();check(stage===3&&salvo===14+stats.rack,'restart')
 p.set(51.45,50,-195);air.v.set(4,0,-34);tick(4)
 check(air.grip,'city grind')
 restartLevel()
 p.set(0,428,-2570);inv=90;tick(328);render(.016)
 check(city.chainWarning,'chain warning')
 check(city.active&&city.target.hp>0,'boss')
 }
 window.finish=()=>{
 const stationary=new T.Vector3(0,435,-2590),zero=new T.Vector3()
 function strikes(dodge){
 city.reset();let hits=0
 for(let i=0;i<510;i++){
 const q=stationary.clone()
 if(dodge&&i>300)q.x+=90
 city.tick(q,zero,1/120,chain=>{if(chain)hits++},()=>{})
 }
 return hits
 }
 if(!strikes(false)||strikes(true))throw Error('chain tracking')
 
 if(city.parts.length!==4||city.arrowCount!==420)throw Error('missing parapets')
 for(const t of city.parts.slice(0,1)){
 t.hp=1;shoot(false,true,0,20,0,0,0,t)
 shots.at(-1).m.position.copy(t.position);combat(.001,false)
 if(t.hp||t.model.visible)throw Error('parapet missed')
 }
 for(let i=0;i<220;i++)city.tick(stationary,zero,1/60,()=>{},()=>{})
 if(city.arrowCount!==315)throw Error('destroyed parapet fired')
 city.damage(5000,city.target)
 if(city.target.hp!==city.target.max)throw Error('unshielded core')
 city.damage(5000,city.parts[0])
 if(!city.target.hp)throw Error('early kill')
 for(let i=0;i<600;i++)city.tick(stationary,zero,1/30,()=>{},()=>{})
 if(!city.returning||city.vulnerable)throw Error('chase required')
 for(let i=0;i<4000&&!city.vulnerable;i++){
 p.set(0,84+city.rise(city.target.position.z-115),city.target.position.z-115)
 city.tick(p,zero,1/30,()=>{},()=>{})
 }
 if(!city.vulnerable||p.z< -880)throw Error('no chase finish')
 for(const t of city.parts)city.damage(5000,t)
 if(city.turretRound!==2||city.parts.length!==4)throw Error('reinforced parapets')
 for(const t of city.parts)city.damage(5000,t)
 city.tick(p,zero,1/30,()=>{},()=>{})
 if(!city.exposed)throw Error('shield stuck')
 city.target.hp=1
 shoot(false,true,0,20,0,0,0,city.target)
 shots.at(-1).m.position.copy(city.target.position)
 combat(.01,false)
 if(!menu.hidden||!city.unleashed||city.parts.length!==6)throw Error('dragon reveal')
 p.set(0,95,-180);air.v.set(0,0,-20);inv=99
 const cues=new Set()
 for(let i=0;i<390;i++){
 city.tick(p,zero,1/60,()=>{},()=>{})
 cues.add(city.dragon.warning)
 }
 if(!cues.has('NAPALM')||!cues.has('FIREBALLS'))throw Error('dragon attacks')
 render(.016)
 }
 window.endWyrm=()=>{
 for(const w of city.parts){
 if(city.dragon.done)throw Error('early victory')
 w.hp=1;shoot(false,true,0,20,0,0,0,w)
 shots.at(-1).m.position.copy(w.position)
 combat(.001,false)
 if(w.hp)throw Error('wing missed '+w.position.toArray())
 }
 for(let i=0;i<230&&menu.hidden;i++)update(1/120)
 if(menu.hidden||!menu.innerText.includes('WYRM'))throw Error('victory')
 }
 render(0)`})
 })
 await page.goto(server.resolvedUrls.local[0])
 await page.evaluate(()=>window.regenerationCheck())
 await page.evaluate(()=>window.raidCheck())
 await page.screenshot({path:'bomber-canyon.jpg'})
 await page.evaluate(()=>window.finishRaid())
 await page.evaluate(()=>window.approachView())
 await page.screenshot({path:'approach-check.jpg'})
 await page.evaluate(()=>window.approachEnd())
 await page.screenshot({path:'clash-check.jpg'})
 await page.evaluate(()=>window.duelEntryCheck())
 await page.evaluate(()=>window.balance())
 for(const name of [/Settings/i,/Level select/i,/Floating City/i,/Pick for me/i,/Recovery tank/i]){
 await page.getByRole('button',{name}).first().click({timeout:8000})
 }
 await page.evaluate(()=>window.checkSkip())
 await page.evaluate(()=>window.paintCheck())
 await page.screenshot({path:'train-colors.jpg'})
 await page.evaluate(()=>{window.stages=window.checkGame();window.stages.next()})
 await page.screenshot({path:'canyon-check.jpg'})
 await page.evaluate(()=>window.stages.next())
 await page.screenshot({path:'alpine-check.jpg'})
 await page.evaluate(()=>window.raidCheck())
 await page.screenshot({path:'bomber-pass.jpg'})
 await page.evaluate(()=>window.finishRaid())
 await page.evaluate(()=>window.stages.next())
 await page.screenshot({path:'citadel-check.jpg'})
 await page.evaluate(()=>window.finish())
 await page.screenshot({path:'wyrm-check.jpg'})
 await page.evaluate(()=>window.endWyrm())
 await page.evaluate(()=>window.salvoCheck())
 await page.screenshot({path:'salvo-check.jpg'})
 await page.evaluate(()=>window.chaseCheck())
 await page.screenshot({path:'chase-check.jpg'})
 await page.evaluate(()=>window.pilotCheck())
 await page.evaluate(()=>window.newFeatures())
 await page.evaluate(()=>window.hudOptions())
 await page.screenshot({path:'hud-prototypes.jpg'})
 await page.getByRole('button',{name:/Deco/}).click()
 await page.evaluate(()=>{window.street();document.querySelector('section').hidden=true;window.street()})
 await page.screenshot({path:'city-street.jpg'})
 if(errors.length)throw Error(errors.join(';'))
 console.log('Flight, rocket return, refit timeout, combo, city, restart and victory passed')
}finally{await b?.close();await server.close()}
