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
 window.trainingTest=()=>{
 start()
 for(const type of drills.slice(0,4)){
 drill=type;practice()
 const expected=mode
 for(let i=0;i<1500;i++){update(1/120);if(mode!==expected||!menu.hidden||xp)throw Error('drill '+type)}
 }
 drill=drills[0];practice()
 p.set(-1.5,4,-200);e.position.set(1.5,4,-200)
 tap.trigger=true;update(1/120);tap.trigger=false
 for(let i=0;i<140&&!verdict;i++)update(1/120)
 if(!verdict)throw Error('missing impact')
 render(.016)
 }
 window.inspectRun=()=>({gear,mode,level,salvo,charge,shots:shots.map(b=>b.rate),hp:e?.hp,wind:p.wind})
 window.restartTrain=()=>{reset();mode='train';rail.begin(p);valley.visible=false;trainState={picked:-1,lane:1};menu.hidden=true}
 window.afterTrain=()=>{reset();menu.hidden=true;gear[0]=1}
 window.pirateView=()=>{
 reset();menu.hidden=true
 p.copy(ships.raiders[0].position);p.z+=61;p.x-=23;p.y-=6
 air.aim.copy(ships.raiders[0].position).sub(p).normalize()
 render(.016)
 }
 window.wreckView=()=>{
 reset();menu.hidden=true
 const r=ships.raiders[0]
 r.hp=0;debris.ship(r,new T.Vector3(.2,0,-1))
 let impacts=0
 for(let i=0;i<1200&&r.age<.19;i++){
 ships.tick(1/120,hit=>{impacts++;debris.blast(hit,24,true)})
 debris.tick(1/120)
 }
 if(!debris.waves.some(w=>w.r===24))throw Error('wreck blast')
 if(!r.crashed||impacts!==1||!r.ring.visible)throw Error('missing impact')
 p.copy(r.position);p.z+=40;p.x-=16;p.y+=5
 air.aim.copy(r.ring.position).sub(p).normalize()
 render(.016)
 for(let i=0;i<900;i++)ships.tick(1/120,()=>impacts++)
 if(impacts!==1||!r.group.visible||Math.abs(r.position.y-12-bed(-r.position.z))>1)throw Error('wreck settlement')
 if(ships.city.parent!==skyScene||skyCam.position.length())throw Error('city moved')
 }
 window.clashTest=(speed,height)=>{
 reset();menu.hidden=true
 for(const k in keys)keys[k]=false
 e=foes[0];e.visible=true;e.position.set(-3,18,-15)
 p.set(3,18+height,0);air.v.set(0,0,-speed)
 change('intro')
 for(let i=0;i<158&&mode!=='close';i++)update(1/120)
 return {damage:100-e.hp,knockback:rival.v.length()}
 }
 window.volley=(prior=0)=>{
 reset();menu.hidden=true
 for(const k in keys)keys[k]=false
 const r=ships.raiders[0]
 p.copy(r.position);p.z+=110;air.v.set(0,0,-22);run=9
 earnXP(prior);selectTarget();salvo=3;keys.track=true
 for(let i=0;i<205;i++)rack.track(r,1/120,3)
 onmouseup({button:2})
 for(let i=0;i<36;i++)update(1/120)
 render(.016)
 const launches=shots.filter(b=>!b.bad)
 if(launches.length!==3||launches[0].life-launches[2].life<.2)throw Error('salvo spacing')
 const span=Math.abs(launches[0].m.position.x-launches[2].m.position.x)
 if(span<10)throw Error('volley too narrow')
 window.flank=()=>{
 for(let i=0;i<140;i++)update(1/120)
 if(!r.hp||!r.shield.active)throw Error('volley shield '+[r.hp,r.shield.hp,shots.length])
 p.copy(r.position);p.z-=52;air.v.set(0,0,0)
 shoot(false,true,0,20,0,0,0,r)
 }
 }
 window.lakeTest=(i,style)=>{
 const l=lakes[i]
 reset();menu.hidden=true;inv=60 // Isolate crossing energy from bomber attacks.
 for(let k in keys)keys[k]=false
 const hull=ships.hulls.find(o=>-o.z===l+240)
 p.set(hull.x+(style==='grind'?15:45),bed(l)+54,-l)
 air.v.set(0,0,-50)
 if(style==='high'){p.y=bed(l)+115;air.v.z=-76}
 boost=style==='boost'?tank:0;keys.w=true
 let contact=false
 for(let i=0;i<120*30&&menu.hidden&&mode!=='train'&&-p.z<l+480;i++){
 keys.shift=style==='boost'||contact&&!air.grip
 if(style==='grind'&&!contact)air.yaw=Math.atan((hull.x+13-p.x)/19)
 update(1/120)
 if(air.hull&&air.grip)contact=true
 }
 return {l,style,contact,d:-p.z-l,boost,lift,alive:menu.hidden&&mode!=='train'}
 }
 window.overlook=()=>{
 reset();menu.hidden=true
 for(const k in keys)keys[k]=false
 p.set(0,80,0);air.pitch=.42;air.v.z=-75
 keys.w=keys.shift=keys[' ']=true
 for(let i=0;i<490;i++){keys[' ']=i<104;update(1/120)}
 if(!air.above)throw Error('high speed climb')
 air.pitch=-.24;air.aim.set(0,-.24,-1).normalize();render(.016)
 }
 window.fanView=()=>{
 reset();menu.hidden=true;run=9
 const wall=valley.children.find(c=>c.isGroup&&c.position.z===-lakes[0]-105)
 p.copy(wall.position);p.x+=30;p.y-=21;p.z+=44
 air.aim.copy(wall.position).sub(p).normalize()
 air.weather.step(-p.z,1/60)
 render(.016)
 }
 window.viewLake=()=>{
 reset();menu.hidden=true
 const l=lakes[0]
 p.set(center(l+240)+20,bed(l)+62,-l)
 air.aim.set(-.11,-.08,-1).normalize();render(.016)
 }
 window.clickDuel=()=>{
 reset();menu.hidden=true;for(let k in keys)keys[k]=false
 e=foes[0];e.visible=true;change('intro');change('close')
 enemyFire=4;transition=0;p.set(-1.5,4,0);e.position.set(1.5,4,0)
 }
 window.lanceTrial=()=>{
 reset();menu.hidden=true;for(let k in keys)keys[k]=false
 e=foes[0];e.visible=true;gear[2]=1;primary=2
 e.position.set(2,19,-125);chase.velocity.set(14,0,-15)
 if(!lockColor(e).startsWith('rgba'))throw Error('idle target')
 keys.track=true;keys.trigger=true
 if(lockColor(e)!==red)throw Error('acquiring target')
 for(let i=0;i<105;i++){
 air.aim.copy(e.position).sub(p).normalize();air.yaw=Math.atan2(air.aim.x,-air.aim.z);air.pitch=Math.asin(air.aim.y);mouseY=air.pitch/1.14
 update(1/120)
 }
 if(lockColor(e)!=='#51ff88')throw Error('confirmed target')
 keys.trigger=false
 for(let i=0;i<54;i++)update(1/120)
 if(e.hp!==16)throw Error('moving lance hit '+[e.hp,locked,e.position.toArray(),p.toArray(),shots.map(b=>b.v.toArray())])
 }
 window.checkPerk=()=>JSON.stringify({gear,stats,power,salvo,side,vert})
 window.crashTest=()=>{
 reset();menu.hidden=true
 p.set(0,38,-22)
 e=foes[0];e.visible=true;e.position.set(-6,39,-46);e.hp=3
 air.aim.copy(e.position).sub(p).normalize()
 shoot(false,false,0,4)
 for(let i=0;i<30;i++)combat(1/120,false)
 const f=debris.falling[0]
 if(!f||!debris.waves.length||f.v.dot(air.aim)<25)throw Error('initial explosion or knockback')
 for(let i=0;i<112;i++)debris.tick(1/120)
 if(Math.abs(f.body.rotation.z)<6||!f.body.visible)throw Error('roll')
 air.aim.copy(f.body.position).sub(p).normalize()
 render(.016)
 window.finishCrash=()=>{
 for(let i=0;i<950&&debris.falling.length;i++)debris.tick(1/120)
 if(debris.falling.length||!debris.waves.some(w=>w.r>8))throw Error('secondary explosion')
 const ground=debris.waves.at(-1).wave.position
 if(Math.abs(ground.y-bed(-ground.z))>.1)throw Error('impact height')
 for(let i=0;i<21;i++)debris.tick(1/120)
 air.aim.copy(ground).sub(p).normalize();render(.016)
 }
 }
 window.tuningTrial=()=>{
 reset();menu.hidden=true
 const restore={missile:tune.missile.speed,scatter:tune.scatter.reload,health:tune.fighter.hp}
 try{
 tune.missile.speed=185;tune.scatter.reload=.44;tune.fighter.hp=180
 foes[0].hp=50;refreshHealth()
 if(foes[0].hp!==90||foes[0].max!==180)throw Error('live health ratio')
 shoot(false,true,0,20)
 if(shots[0].rate!==185)throw Error('live missile speed')
 gear[1]=1;primary=1;keys.trigger=true;combat(1/120,false)
 if(scatterCool!==.44)throw Error('live scatter cooldown')
 }finally{
 keys.trigger=false;tune.missile.speed=restore.missile;tune.scatter.reload=restore.scatter;tune.fighter.hp=restore.health
 reset()
 }
 }
 window.fireWall=()=>{
 reset();menu.hidden=true;run=10
 const runAt=lakes[0]+608;p.set(center(runAt),bed(runAt)+88,-runAt);air.v.set(0,0,-26)
 for(let i=0;i<150;i++)raid.tick(p,air,1/120,()=>{},()=>{})
 air.aim.set(0,0,-1);render(.016)
 window.dropFire=()=>{
 for(let i=0;i<274;i++)raid.tick(p,air,1/120,()=>{},()=>{})
 if(!raid.fire)throw Error('fire wall missing')
 render(.016)}
 }
 window.shipTests=()=>{
 const check=(value,reason)=>{if(!value)throw Error(reason)}
 const fresh=()=>{reset();menu.hidden=true;for(let k in keys)keys[k]=false}
 const tick=n=>{for(let i=0;i<n&&menu.hidden;i++)update(1/120)}
 fresh();lift=1;reserve=0;air.v.set(0,-10,-32);hurt(12)
 const remaining=boost
 keys.shift=true;tick(72)
 check(!air.down&&air.v.y>0&&boost<remaining&&lift===0&&mode==='flight','boost pullout')
 fresh();lift=1;boost=5;hurt(12);keys.shift=true;tick(36)
 check(air.down&&air.v.y<0,'empty boost should not recover')
 fresh();e=foes[1];e.visible=true;e.position.copy(p);e.position.z-=105
 enemyFire=0;inv=5
 for(let i=0;i<410&&mode==='flight';i++)update(1/120)
 check(mode==='intro'&&!shots.some(s=>s.bad),'melee rush')
 fresh()
 for(const o of [ships.hulls[0],ships.hulls[8]]){
 const L=o.carrier?99:60
 for(const z of [0,-L*1.15,L-.1]){
 const pos=o.clone();pos.z+=z
 if(!separate(pos,null,ships)||separate(pos,null,ships))throw Error('hull penetration '+z)
 }
 }
 const carrier=ships.hulls[8]
 p.copy(carrier).add(new T.Vector3(8,19.85,40.69))
 air.v.set(0,-1,-18);keys.w=true;boost=0;air.exposure=4
 tick(100)
 check(p.z-carrier.z<40||Math.abs(p.x-carrier.x)>12,'trapped by deck turret')
 const hull=ships.raiders[0]
 for(const y of [0,-12]){
 const pos=hull.position.clone();pos.y+=y
 if(!separate(pos,null,ships)||separate(pos,null,ships))throw Error('pirate penetration '+y)
 }
 fresh();e=foes[0];lift=5;boost=30;energy=20;reward()
 check(xp===50&&lift===20&&energy===60&&boost===50&&!pending,'disc rewards')
 fresh();air.v.y=11;lift=.0001;keys[' ']=true;tick(2)
 check(air.down&&air.v.y>10,'manual lift stall should conserve momentum')
 fresh();const runAt=lakes[0]+608;p.set(center(runAt),bed(runAt)+80,-runAt);air.v.set(0,0,0)
 let impacts=0,bombHits=0
 for(let i=0;i<240;i++)raid.tick(p,air,1/120,()=>bombHits++,()=>impacts++)
 check(raid.warning>0&&!raid.fire&&!bombHits,'napalm warning')
 for(let i=0;i<260;i++)raid.tick(p,air,1/120,()=>bombHits++,()=>impacts++)
 const tailPoint=p.clone().add(new T.Vector3(1,-15,27))
 let burned=false
 raid.tick(tailPoint,air,1/120,n=>{if(n===14)burned=true},()=>impacts++)
 check(burned,'napalm trail hit')
 let boosts=0
 const above=p.clone();above.y+=61
 for(let i=0;i<12;i++)raid.tick(above,air,1/120,()=>{throw Error('burned above strike')},()=>impacts++,()=>boosts++)
 check(boosts===1,'single fire thermal '+boosts)
 for(let i=0;i<530;i++)raid.tick(p,air,1/120,()=>bombHits++,()=>impacts++)
 check(!impacts&&raid.target.napalm,'napalm should carry no bombs')
 const second=lakes[1]+606
 p.set(center(second),bed(second)+80,-second)
 for(let i=0;i<1100;i++){
 raid.tick(p,air,1/120,()=>bombHits++,()=>impacts++)
 check(!raid.fire&&!raid.target.napalm,'conventional bomber ignited napalm')
 }
 check(raid.bombs.every(b=>Math.abs(b.shell.position.x-b.ring.position.x)<2&&Math.abs(b.shell.position.z-b.ring.position.z)<2),'bomb prediction')
 check(impacts===7&&bombHits>0,'bomber run '+impacts+' / '+bombHits)
 p.set(center(runAt),bed(runAt)+80,-runAt)
 raid.reset();raid.tick(p,air,1/120,()=>{},()=>{})
 air.aim.copy(raid.target.position).sub(p).normalize();selectTarget()
 check(balloon===raid.target,'bomber lock')
 lift=0;shoot(false,false,0,38,0,1)
 for(let i=0;i<38;i++)combat(1/120,false)
 check(!raid.target.hp&&lift===22.5&&xp===50,'bomber kill')
 fresh();air.v.y=11;lift=1;hurt(32);tick(2)
 check(air.down&&air.v.y< -5,'damage stall impulse missing')
 fresh();reserve=0;lift=1;hurt(32);tick(15)
 check(air.down&&menu.hidden&&p.y<18,'height loss should stall')
 p.x=wall(-p.z,p.y-bed(-p.z),1)-.69;air.v.x=4;tick(16)
 check(air.grip&&lift===0&&!air.down,'wall recovery '+[air.grip,air.down,lift])
 air.chain=2;air.goldReady=true;air.goldElapsed=.2;keys[' ']=true;tick(1)
 check(state.kick&&lift===4.5,'gold grind lift '+lift)
 keys[' ']=false;tick(4)
 check(lift===4.5,'gold grind repeated')
 for(const elapsed of [.1,.8,1]){
 fresh();lift=24;p.x=wall(-p.z,p.y-bed(-p.z),1)-.76;air.grip=1
 air.chain=2;air.goldReady=elapsed<.85;air.goldElapsed=elapsed;keys[' ']=true;tick(1)
 check(state.kick&&lift===(elapsed<.85?25:24),'gold velocity window '+[elapsed,lift])
 }
 fresh();p.copy(ships.hulls[0]);p.x-=7.8;tick(8)
 check(air.hull&&air.grip,'hull grind')
 keys[' ']=true;tick(6);check(!air.grip&&air.v.y>15,'hull jump')
 fresh();const r=ships.raiders[0]
 p.copy(r.position);p.z+=76;r.alert=2.5;selectTarget();tick(1)
 check(shots.some(b=>b.pirate),'pirate firing')
 rack.marks=[r];keys.track=true;onmouseup({button:2});tick(115)
 check(r.hp===28&&xp===0,"first missile should leave half health")
 keys.alt=false;p.copy(r.position);p.z-=38;air.v.set(0,0,0);shoot(false,true,0,20);tick(65)
 check(!r.hp&&xp===50&&!r.group.children[0].visible,'balloon kill')
 fresh();reserve=0;lift=1;hurt(32);tick(320)
 check(menu.hidden&&mode==='train'&&train.visible&&!xp&&!pending&&reserve===1&&salvo===1&&!gear.some(Boolean),'automatic canyon restart')
 fresh()
 return 'Stall, recovery, hull jump, pirate XP and impact loss passed'
 }
 window.setupTarget=()=>{
 reset();menu.hidden=true;gear[0]=1
 e=foes[0];e.visible=true;e.position.set(10,22,-86)
 p.set(0,67,0)
 air.aim.copy(e.position).sub(p).normalize();air.pitch=Math.asin(air.aim.y);air.yaw=Math.atan2(air.aim.x,-air.aim.z);mouseY=air.pitch/1.14
 }
 window.inputs=()=>({xp,locked,primary,guided:shots.filter(b=>!b.bad).map(b=>b.guided),diving:chase.diving})
 window.mechanics=()=>{
 const check=(condition,name)=>{if(!condition)throw Error(name)}
 const fresh=()=>{reset();menu.hidden=true;for(let k in keys)keys[k]=false}
 const advance=n=>{for(let i=0;i<n;i++){update(1/120);for(let k in tap)delete tap[k]}}
 fresh();keys.w=keys[' ']=true;advance(36)
 let rise=p.y-18
 check(rise>4&&reserve,'powered rise')
 fresh();lift=9;keys.c=true;p.y=2;air.v.y=-24;advance(60)
 let bounce=p.y-bed(-p.z)
 check(lift===9&&!reserve&&bounce>20&&menu.hidden,'water recovery')
 fresh();keys.alt=true;advance(1);keys.alt=false
 check(!shots.length,'unlocked missile')
 shoot(false,true,0,20)
 e=foes[0];e.position.set(0,18,-45);e.visible=true
 const missile=shots[0]
 change('intro');advance(10)
 check(shots.includes(missile)&&missile.life>0,'missile through entry')
 advance(130)
 check(mode==='close','close entry')
 p.set(2,4.5,p.z);e.position.set(-2,4.5,p.z)
 pilot=new Body();rival=new Body();enemyFire=0
 advance(15);tap[' ']=true;advance(64)
 check(boost===tank&&e.position.x>2&&rival.carry>0,'evade and overshoot')
 combo=0;p.set(0,4,p.z);e.position.set(0,7,p.z)
 pilot=new Body();rival=new Body();keys.shift=tap.d=keys.d=true
 advance(32);keys.shift=keys.d=false;advance(29)
 check(pilot.v.x>15&&pilot.carry>.8,'attack carry')
 const vy=pilot.v.y
 keys.w=true;advance(10);keys.w=false
 check(pilot.v.y>vy&&pilot.carry>0,'steering '+vy+' to '+pilot.v.y)
 change('range');shoot(true,true)
 const incoming=shots.at(-1)
 change('close');advance(3)
 check(shots.includes(incoming)&&incoming.life>0,'incoming across modes')
 change('range');leaving=2;change('flight');advance(6)
 check(shots.includes(incoming)&&incoming.life>.06,'incoming on exit')
 for(const duelMode of ['close','range']){
 fresh();window.setupTarget();change('intro');change(duelMode)
 p.set(-2,4,0);e.position.set(2,4,0)
 pilot.v.set(-4,3,0);tap.dodge=true
 advance(1)
 check(pilot.v.x< -10&&pilot.v.y>7&&inv>0,'momentum dodge')
 keys.r=true;advance(29)
 check(mode===duelMode,'escaped before quarter second')
 advance(1)
 check(mode==='flight'&&leaving>0,'R escape from '+duelMode)
 }
 fresh();window.setupTarget();change('intro');change('range')
 e.hp=1;p.set(0,4.5,p.z);e.position.set(4,5,p.z)
 advance(145)
 check(mode==='slam'&&slamStart.landed&&Math.abs(e.position.y+shelf(-p.z)+24-bed(-p.z))<1,'surface slam')
 advance(84)
 check(kills===1&&p.y-bed(-p.z)>6,'slam rebound')
 fresh();window.setupTarget();air.weather.used.add(100);earnXP(50);keys.track=keys.shift=true
 for(let i=0;i<600&&menu.hidden;i++){
 if(chase.committed){
 keys.d=chase.cue===1;keys.a=!keys.d
 }
 advance(1)
 }
 check(kills===1&&p.y>67&&menu.innerText.includes('REFIT'),'strike rebound and reward '+[kills,p.y,xp,mode,chase.miss])
 return {rise,bounce,apex:p.y}
 }
 window.enemyTest=()=>{
 reset();menu.hidden=true
 e=foes[0];e.position.copy(p);e.position.z-=100;e.pattern=0
 air.v.set(40,0,0)
 enemyVolley();enemyVolley();enemyVolley()
 if(!shots[0].homing||shots.length!==12||!shots.slice(1).every(b=>b.enemyGun&&b.rate===92))throw Error('weapon rotation')
 const early=shots[1].v.x
 stage=2;enemyVolley();enemyVolley();stage=1
 if(early>.2||Math.abs(shots.at(-1).v.x-.88*40/92)>.001)throw Error('lead progression')
 const missile={guided:true,homing:true,v:new T.Vector3(0,0,-1)}
 index=1;tryEvade(missile,14)
 if(missile.checked)throw Error('first rival evaded')
 index=2;e.dodgeAt=0
 const rand=Math.random
 try{Math.random=()=>.1;tryEvade(missile,14)}finally{Math.random=rand}
 if(!missile.evaded||missile.guided)throw Error('rival failed to evade')
 }
 window.gunnery=()=>{
 const check=(ok,reason)=>{if(!ok)throw Error(reason)}
 function fresh(){
 reset();menu.hidden=true
 for(const k in keys)keys[k]=false
 }
 fresh()
 gear[1]=1;keys.j=true;combat(1/120,false)
 check(shots.length===12&&shots.every(b=>b.bullet)&&shots.every(b=>b.v.z<-.9985&&b.ttl===4)&&shots.some(b=>b.v.y>.02)&&shots.some(b=>b.v.y<-.02),'shotgun cone')
 for(let i=0;i<35;i++)combat(1/120,false)
 check(shots.length===12,'shotgun reload')
 render(.016)
 }
 window.fuseTest=()=>{
 const check=(ok,reason)=>{if(!ok)throw Error(reason)}
 keys.j=false
 // Isolate weapon range above the rim, away from procedural bends.
 p.y+=260;for(const b of shots)b.m.position.y+=260
 e=foes[0];e.position.copy(p);e.position.z-=500
 for(let i=0;i<400;i++)combat(1/120,false)
 check(e.hp<100,'long range scatter')
 reset();menu.hidden=true
 for(const k in keys)keys[k]=false
 e=foes[0];e.position.copy(p);e.position.z-=40;e.position.x=5
 shoot(false,false,0,4)
 for(let i=0;i<44;i++){e.position.x-=.05;combat(1/120,false)}
 check(e.hp===96&&pulses.some(p=>p.chaff),'moving target proximity')
 e.position.x=3;shoot(false,false,0,38,0,1)
 for(let i=0;i<16;i++)combat(1/120,false)
 check(e.hp===96,'lance should miss')
 reset();menu.hidden=true
 const r=ships.raiders[0];p.copy(r.position);p.z+=110;p.y-=11;r.alert=2.5;air.v.set(0,0,0)
 for(let i=0;i<100;i++){ships.tick(1/120,()=>{});pirateFire(1/120);combat(1/120,false)}
 check(r.origin.distanceTo(r.position)>1&&shots.filter(b=>b.pirate&&b.homing).length===4,'pirate patrol and barrage')
 for(let i=0;i<240;i++){p.x+=.055;combat(1/120,false)}
 check(lift===liftCapacity,'strafe failed to evade')
 }
 window.nextRoute=()=>{
 const seed=routeSeed,position=center(2480),old=valley.children.find(m=>m.userData.land)
 start()
 if(seed===routeSeed||position===center(2480)||old.parent||!lakes.every(l=>ships.hulls.some(h=>h.x===center(l+240)&&-h.z===l+240)))throw Error('route restart')
 if(salvo!==1||reserve!==1||recoveryCapacity()!==1)throw Error('new run must start with one missile and one tank')
 return [seed,routeSeed]
 }
 window.bufferTest=()=>{
 reset();menu.hidden=true
 for(const key in keys)keys[key]=false
 e=foes[0];e.visible=true
 change('intro');change('close')
 transition=0;p.set(-2,4,0);e.position.set(2,4,0)
 combo=.65;freeze=.07;tap.shift=tap.d=true
 window.tick(last+40)
 if(p.wind||!tap.d)throw Error('input dropped during hit stop')
 window.tick(last+50)
 if(!p.wind||p.wind.duration>.1)throw Error('buffered counter missing')
 for(let i=0;i<45;i++)update(1/120)
 if(kills!==1)throw Error('counter missed')
 return 'Buffered counter connected'
 }
 window.cabinTrial=()=>{
 window.restartTrain()
 rail.aim(600,-240,true);keys.w=true
 window.sim(.65)
 if(p.x<5||p.y<5)throw Error('cabine movement '+p.toArray())
 rail.aim(-600,240,true)
 window.sim(2)
 if(p.z< -30||trainState.picked>=0)throw Error('missed doorway')
 keys.w=false
 }
 window.siegeView=()=>{
 reset();menu.hidden=true
 p.copy(boss.base);p.z+=237;air.v.set(0,0,-18);air.aim.set(0,0,-1);siege(.01);render(.01)
 }
 window.siegeTrial=()=>{
 for(const local of [[-26,68,0],[0,33,19],[0,0,0],[93,-1,15]]){
 const pos=boss.ship.position.clone().add(new T.Vector3(...local))
 if(!separate(pos,null,ships))throw Error('boss armour penetration')
 }
 for(let i=0;i<300;i++)boss.tick(p,air,1/120,i/120,broadside)
 if(!shots.some(b=>b.shell))throw Error('missing boss fire')
 clear()
 reserve=0;p.y=bed(-p.z)+6;air.v.y=-20
 siege(1/120)
 if(air.v.y<=0)throw Error('updraft catch')
 hurt(29);air.v.y=-20;siege(1/120)
 if(air.v.y>=0||!boss.breach)throw Error('damage did not interrupt updraft')
 let count=0
 for(let phase=1;phase<=3;phase++){
 if(phase>1){
 if(!boss.turn||boss.guns.some(g=>boss.visible(g,p)))throw Error('turn protection')
 for(let i=0;i<295;i++)boss.tick(p,air,1/120,i/120,()=>{})
 }
 const row=boss.guns.filter(g=>g.phase===phase)
 if(row.length!==(phase===3?16:4))throw Error('phase size')
 for(const g of row){
 p.copy(g.position);p.z+=90
 air.aim.copy(g.position).sub(p).normalize()
 selectTarget()
 if(balloon!==g)throw Error('gun selection')
 for(let i=0;i<3;i++){
 shoot(false,true,0,20)
 for(let j=0;j<125&&menu.hidden;j++)combat(1/120,false)
 if(g.hp!==40-i*20)throw Error('gun damage '+g.hp)
 }
 if(++count<24&&(!menu.hidden||salvo!==1))throw Error('premature clear')
 }
 }
 if(!menu.innerText.includes('REWARD')||salvo!==1||menu.querySelectorAll('button').length!==2)throw Error('boss choice')
 menu.querySelectorAll('button')[1].click()
 if(salvo!==1||reserve!==2)throw Error('tank reward')
 reset();menu.hidden=true
 for(let i=1;i>=0;i--){
 air.recovery=air.rescue=0;p.y=elevation(p.x,-p.z)+1.4;air.v.y=-12;update(1/120)
 if(reserve!==i||air.v.y<20||!menu.hidden)throw Error('reserve consumption')
 }
 start()
 if(reserve!==1||recoveryCapacity()!==1||salvo!==1)throw Error('recovery reward carried into canyon')
 clearLevel()
 }
 window.checkAscent=()=>{
 if(salvo!==2||reserve!==1)throw Error('missile reward')
 if(stage!==2||!alpine)throw Error('no mountain transition')
 render(.016)
 }
 window.alpineView=d=>{
 const save=p.clone(),aim=air.aim.clone()
 p.set(pathX(d),grade(d)+145,-d)
 air.aim.set((pathX(d+155)-p.x)/155,.23,-1).normalize()
 air.weather.step(d,.2,p)
 render(.016)
 p.copy(save);air.aim.copy(aim)
 }
 window.ridgeTrial=()=>{
 const peak=mountainside.yeti[0].peak
 const top=elevation(peak.x,peak.d)
 const a=new T.Vector3(peak.x-78,top-20,-peak.d),b=a.clone();b.x+=156
 if(!terrainHit(a,b)||terrainHit(a.clone().setY(top+50),b.clone().setY(top+50)))throw Error('ridge ray')
 const save=p.clone()
 p.copy(a);e=foes[0];e.position.copy(b);air.aim.set(1,0,0)
 shoot(false,false,0,38,0,1);shoot(false,true);shoot(false,false,0,4)
 shoot(true,false,0,4);shoot(true,true)
 for(let i=0;i<248;i++)combat(1/120,false)
 if(shots.length||lift!==liftCapacity||e.hp!==100)throw Error('ridge blocked shots '+[shots.length,lift,e.hp])
 e=null;p.copy(save);air.aim.set(0,0,-1)
 }
 window.mountainTrial=()=>{
 const r=ships.raiders[0]
 if(r.hp!==168)throw Error('armor')
 const priorPower=power;power=1
 for(const [height,band,ratio] of [[-19,0,.3],[0,0,.45],[0,1,1]]){
 p.copy(r.position);p.x+=24;p.y+=height*1.55;p.z+=band*3.27*1.55
 air.aim.set(-1,0,0);shoot(false,false,0,38,0,1)
 for(let i=0;i<7;i++)combat(1/120,false)
 if(Math.abs(168-r.hp-84*ratio)>.001)throw Error('plate / hull damage '+[height,band,r.hp])
 r.hp=168;r.shield.reset()
 }
 power=priorPower;air.aim.set(0,0,-1)
 p.copy(r.position);p.z+=82;air.v.set(0,0,0);p.y-=17;update(1/120)
 if(mountainside.drones.filter(b=>b.hp).length!==3)throw Error('escort launch')
 const escort=mountainside.drones.find(b=>b.hp)
 escort.position.copy(p).add(new T.Vector3(0,0,-35));lift=1;air.aim.copy(escort.position).sub(p).normalize()
 shoot(false,false,0,4)
 for(let i=0;i<85;i++)combat(1/120,false)
 if(lift!==6||escort.hp)throw Error('escort reward '+lift)
 const src=p.clone()
 if(r.shield.blocks(src))throw Error('first hit')
 r.shield.tick(.3)
 if(!r.shield.blocks(src)||r.shield.blocks(r.position.clone().add(new T.Vector3(60,0,0))))throw Error('shield flank')
 render(.016)
 }
 window.cutTest=()=>{
 const r=ships.raiders[0]
 p.copy(r.position);p.y-=17;update(1/120)
 if(r.hp||r.kit.visible)throw Error('rigging cut')
 const beast=mountainside.yeti[0]
 const originalLine=beast.route
 beast.passed=false
 let thrown=false,blocked=false
 function step(){
 mountainside.tick(p,air,1/120,0,(_,snow)=>{if(snow)thrown=true},()=>{},()=>blocked=true,()=>blocked=true)
 }
 p.set(0,40,-87);step()
 if(air.snow)throw Error('foothill snow')
 p.y=1250;step()
 if(air.snow<.9)throw Error('drift')
 air.hull=null;air.grip=0
 p.copy(beast.model.position);p.z+=165;p.y-=60;air.v.set(0,0,0)
 for(let i=0;i<290;i++)step()
 if(!thrown)throw Error('Yeti throw '+[beast.passed,beast.cast,beast.cool,beast.model.position.y,p.y])
 air.grip=beast.s;air.v.set(0,0,-40)
 const x=beast.home-beast.s*64
 for(let i=0;i<190;i++){
 const d=beast.d-60+i/3
 p.set(x,elevation(x,d)+1.5,-d)
 step()
 }
 if(beast.hp&&beast.route===originalLine&&!beast.spent&&!beast.leap&&!beast.passed)throw Error('Yeti slope interception')
 const hunter=mountainside.yeti[1]
 air.grip=0;air.v.set(0,0,0);blocked=false
 p.copy(hunter.model.position);p.x-=hunter.s*36;p.y+=22;p.z+=7
 for(let i=0;i<44;i++)step()
 if(!hunter.leap?.v)throw Error('Yeti pounce')
 air.aim.copy(hunter.model.position).sub(p).add(new T.Vector3(0,6,0)).normalize()
 render(.016)
 window.landing=()=>{
 for(let i=0;i<520&&hunter.leap;i++)step()
 if(!blocked||hunter.leap)throw Error('Yeti landing '+[blocked,!!hunter.leap])
 const prey=mountainside.yeti[2]
 p.copy(prey.position);p.y+=49;step()
 air.aim.copy(prey.position).sub(p).normalize();selectTarget()
 if(balloon!==prey)throw Error('Yeti lock')
 shoot(false,false,0,38,0,1)
 for(let i=0;i<15;i++)combat(1/120,false)
 step()
 if(prey.hp||prey.model.visible)throw Error('Yeti kill')
 const catcher=mountainside.yeti[3]
 p.copy(catcher.position);air.v.set(0,0,0);roll=0
 catcher.leap={time:0,from:catcher.model.position.clone()}
 update(1/120)
 if(!menu.hidden||air.v.y> -35)throw Error('Yeti throw missed '+air.v.y)
 menu.hidden=true
 freeze=0;air.grip=0;air.v.set(0,-31,0);p.set(0,elevation(0,6210)+.67,-6210)
 reserve=1;update(1/120)
 if(!menu.hidden||reserve||air.v.y<50)throw Error('Saviour lift failed '+[reserve,air.v.y,air.rescue,menu.hidden])
 air.rescue=0;air.v.y=-38;p.y=elevation(p.x,-p.z)+.6;update(1/120)
 if(!gameOver||!menu.innerText.includes('OVER'))throw Error('mountain game over')
 onkeydown({key:'r',preventDefault(){},repeat:false})
 if(gameOver||!menu.hidden||mode!=='flight'||!alpine||p.z!==0||p.y!==105||xp!==checkpoint.xp||level!==checkpoint.level||pending||reserve!==recoveryCapacity()||gear.join()!==checkpoint.gear.join())throw Error('mountain restart')
 menu.hidden=true;clear();raid.reset();air=new Flight();air.hulls=ships.hulls;flash=0;run=12
 p.set(0,grade(6700)+155,-6500);air.v.set(0,0,0);air.aim.set(0,-.44,-1).normalize()
 let count=0
 const stepGate=()=>summit.tick(p,air,1/120,run,()=>count++,()=>{},()=>{})
 for(let i=0;i<300;i++)stepGate()
 if(summit.remaining()!==3||count<6)throw Error('guard volley '+count)
 render(.016)
 window.fightPass=()=>{
 p.y+=530
 for(let i=0;i<85;i++)stepGate()
 const attacker=summit.guards.find(a=>a.leap?.v)
 if(!attacker||attacker.leap.v.y<200)throw Error('high leap')
 const v=attacker.leap.v.clone()
 p.x+=120
 for(let i=0;i<40;i++)stepGate()
 if(!attacker.leap||!v.equals(attacker.leap.v))throw Error('leap tracked the player')
 p.set(0,grade(7000)+86,-7001)
 if(summit.barrier(p,air)||p.z<=-7000)throw Error('gate bypass')
 for(let i=0;i<600;i++)stepGate()
 for(const a of summit.guards){
 p.copy(a.position);p.y+=36;air.aim.set(0,-1,0);balloon=a
 for(let j=0;j<2;j++){
 shoot(false,false,0,38,0,1)
 for(let k=0;k<12;k++)combat(1/120,false)
 }
 if(a.hp)throw Error('guard health '+a.hp)
 }
 p.set(0,grade(7000)+86,-7001);air.v.set(0,0,-35);pending=0;update(1/120)
 if(!menu.innerText.includes('CLEAR'))throw Error('pass exit')
 }
 
 }
 }
 window.course=()=>{
 for(const k in keys)keys[k]=false
 for(const k in tap)delete tap[k]
 reset();menu.hidden=true
 air.weather.directions=[1.7,3.2,4.9]
 let duels=0,returned=0,events=[]
 for(let i=0;i<120*360;i++){
 if(!menu.hidden){
 if(menu.innerText.includes('REFIT'))menu.querySelector('button').click()
 else break
 }
 if(boss.active||mode==='train')break
 keys.w=mode==='flight'
 const lake=lakes.find(l=>-p.z>l-115&&-p.z<=l+480)
 keys.shift=keys[' ']=false
 if(mode==='flight'&&lake!==undefined){
 const target=ships.hulls.find(o=>-o.z===lake+240)
 const progress=-p.z-lake
 keys.shift=progress>=0&&!air.grip&&boost>0
 air.yaw=Math.atan((target.x+12-p.x)/32)
 air.pitch=clamp((target.y+5-p.y)/55,-.55,.55)
 keys[' ']=!air.grip&&p.y<target.y-5&&lift>12&&progress<142
 if(air.grip&&air.hull)air.yaw=air.pitch=0
 }else if(lake===undefined)air.pitch=0
 if(air.down&&air.shotDown&&boost>0)keys.shift=true
 if(mode==='flight'&&roll<-.34&&(raid.fire>0&&raid.fire<2.9&&raid.fire>1.8||raid.shock.some(m=>m.visible&&Math.abs(p.y-m.position.y)<25&&Math.abs(p.distanceTo(m.position)-m.scale.x)<38)))tap.q=true
 if(shots.some(b=>b.bad&&(b.homing&&!b.pirate?b.ttl-b.life<.85:b.m.position.distanceTo(p)<20))&&roll<-.34)tap.e=true
 keys.r=mode==='close'||mode==='range'
 keys.d=false
 let was=mode
 update(1/120);delete tap.e;delete tap.q
 if(mode!==was)events.push([mode,Math.round(-p.z),Math.round(boost),Math.round(lift)])
 if(mode==='intro'&&was==='flight')duels++
 if(mode==='flight'&&was!=='flight')returned++
 }
 return {events,duels,returned,index,position:p.toArray(),relative:ships.hulls.map(h=>p.clone().sub(h)).filter(h=>Math.abs(h.z)<140),d:-p.z,boost,lift,mode,arena:boss.active}
 }
 window.speedTrial=()=>{
 reset();menu.hidden=true;gear[0]=1
 p.set(center(67),bed(67)+24,-67);air.v.set(0,1,-72);state.turbo=true
 for(let i=0;i<14;i++){p.z-=1.2;run+=1/60;render(1/60)}
 if(cam.fov<83||air.arm<.4)throw Error('camera lag or FOV')
 }
 window.bikeTrial=()=>{
 const point=new T.Vector3(pathX(740),900,-740)
 const isolated={hulls:[],raiders:[]}
 let fired=0
 for(let i=0;i<230;i++)bike.tick(point,1/120,isolated,()=>fired++)
 if(fired!==3||!bike.target.model.visible)throw Error('outrider burst '+fired)
 point.copy(bike.target.position);point.z+=15
 const from=bike.target.position.clone()
 for(let i=0;i<120;i++)bike.tick(point,1/120,isolated,()=>{})
 if(bike.target.position.distanceTo(from)>19.01||point.distanceTo(bike.target.position)<21)throw Error('bike escape')
 bike.reset()
 }
 window.modelTrial=(name)=>{
 const display=new T.Scene(),camera=new T.PerspectiveCamera(36,16/9,.1,150)
 display.background=new T.Color(0x729ebe)
 const source=name==='pirate'?ships.raiders[0].group:bike.target.model
 const model=source.clone();model.visible=true;model.position.set(0,0,0);model.rotation.set(0,0,0)
 if(name==='pirate'){model.children[0].visible=true;model.children[2].visible=false}
 const sun=new T.DirectionalLight(0xfff0da,3);sun.position.set(4,7,3)
 display.add(model,sun,new T.HemisphereLight(0xffffff,0x8d7563,1.7))
 if(name==='pirate'){camera.position.set(51,2,-10);camera.lookAt(0,-3,0)}
 else {camera.position.set(6,6,8);camera.lookAt(0,.48,0)}
 renderer.clear();renderer.render(display,camera);g.clearRect(0,0,W,H)
 }
 window.openTraining=training
 window.goldView=()=>{
 setAlpine(false);reset();menu.hidden=true
 const d=170
 p.set(wall(d,45,1)-.76,bed(d)+45,-d)
 air.v.set(0,8,-62);air.grip=1;air.face=new T.Vector3(-1,0,0)
 air.goldReady=true;air.goldElapsed=.2;air.chain=2.2
 run=11;render(.016)
 }
 window.focused=()=>{
 const result={}
 reset();menu.hidden=true;e=foes[0];e.visible=true
 const o=ships.hulls[0]
 p.copy(o);e.position.copy(o);e.position.z-=10
 result.near=clearDuelEntry()
 p.set(0,100,-2100);e.position.set(8,100,-2105)
 result.away=clearDuelEntry()
 result.bikes=[]
 for(const [i,d] of [2550,4820,5900].entries()){
 p.set(center(d),shelf(d)+45,-d)
 bikes[i].tick(p,1/120,ships,()=>{})
 result.bikes.push(bikes.map(b=>b.target.hp>0))
 }
 reset();menu.hidden=true
 p.set(center(3450),shelf(3450)+35,-3450)
 spawnMeleeAmbush()
 result.ambush={first:e?.rammer,second:ambushMate?.rammer,visible:ambushMate?.visible}
 reward()
 result.followup={second:e===foes[8],mate:ambushMate}
 for(const i of [2,4,5,6]){
 drill=drills[i];practice()
 const before={mode,stage,rammer:e?.rammer}
 for(let j=0;j<15;j++)update(1/120)
 result[i]={...before,bike:bike.target.hp,napalm:raid.target.napalm,errors:menu.hidden}
 }
 drill='';roundWait=0;freeze=0;setAlpine(false);reset();menu.hidden=true;reserve=0
 p.set(center(90),bed(90)+2,-90);air.v.set(0,-30,-5);air.weather.consume=()=>0
 result.samples=[]
 for(let j=0;j<50&&!gameOver;j++){update(1/120);if(j<10)result.samples.push([p.y,air.v.y,state.bottom,reserve,air.recovery,air.rescue])}
 result.over=gameOver;result.text=menu.innerText;result.impact={mode,y:p.y,bed:bed(-p.z),reserve,down:air.down,bottom:state.bottom,water:state.water}
 onkeydown({key:'r',preventDefault(){},repeat:false})
 result.restarted=!gameOver&&mode==='train'&&train.visible
 boardTrain();menu.hidden=true;gear[0]=1;trainState={picked:0,lane:1}
 p.set(0,3,-87);render(.016)
 return result
 }
 window.sim=seconds=>{
 for(let i=0;i<seconds*120;i++)if(menu.hidden){update(1/120);for(let k in tap)delete tap[k]}
 render(.016)
 return {mode,index,z:p.z,x:p.x,h:p.y-bed(-p.z),yaw:air.yaw,speed,grip:air.grip,chain:air.chain,boost}
 };render(0)`})
 })
 await page.goto(server.resolvedUrls.local[0])
 await page.locator('button').first().click({timeout:6000})
 if(process.env.FOCUSED){
 const report=await page.evaluate(()=>window.focused())
 await page.screenshot({path:'train-colors.jpg'})
 await page.evaluate(()=>window.goldView())
 await page.screenshot({path:'golden-grind.jpg'})
 const menuText=await page.evaluate(()=>{window.openTraining();return document.querySelector('section').innerText})
 if(!['Melee fighter','Yeti bike','Napalm run','Bomb carrier','Flight workshop'].every(t=>menuText.includes(t)))throw Error('practice menu')
 await page.screenshot({path:'practice-menu.jpg'})
 if(report.near||!report.away||!report.ambush.first||!report.ambush.second||!report.ambush.visible||!report.followup.second||
 !report.bikes.every((row,i)=>row[i])||!report[4].rammer||report[4].mode!=='close'||!report[5].bike||
 report[2].napalm!==true||report[6].napalm!==false||!report.over||!report.text.includes('OVER')||!report.restarted||
 ![2,4,5,6].every(i=>report[i].errors))throw Error('focused checks '+JSON.stringify(report))
 console.log('New practice modes, frigate duel guard, game over, and train colors passed')
 await b.close();await server.close();process.exit(0)
 }else if(!process.env.ALPINE_ONLY){
 for(const name of ['bike','pirate']){
 await page.evaluate(name=>window.modelTrial(name),name)
 await page.screenshot({path:name+'-profile.jpg'})
 }
 await page.evaluate(()=>window.speedTrial())
 await page.screenshot({path:'boost-view.jpg'})
 await page.evaluate(()=>window.restartTrain())
 let sim=async t=>{let a=await page.evaluate(t=>window.sim(t),t);return a}
 for(let lane=0;lane<3;lane++){
 if(lane)await page.evaluate(()=>window.restartTrain())
 await page.keyboard.down('w')
 await sim(2.4)
 const key=['a',null,'d'][lane]
 if(key)await page.keyboard.down(key)
 await sim(.36)
 if(key)await page.keyboard.up(key)
 if(!lane)await page.screenshot({path:'gates.jpg'})
 const position=await sim(.88)
 const before=await page.evaluate(()=>window.inspectRun())
 if(!before.gear[lane]||before.gear.reduce((a,b)=>a+b)!==1)throw Error('gate '+lane+JSON.stringify(position))
 const correct=['d',null,'a'][lane]
 if(correct)await page.keyboard.down(correct)
 await sim(.36)
 if(correct)await page.keyboard.up(correct)
 for(let i=0;i<90;i++){
 const step=await sim(.1)
 if(!lane&&step.z< -135&&step.z> -137)await page.screenshot({path:'boiler.jpg'})
 if(step.mode==='launch')break
 }
 await page.keyboard.up('w')
 await sim(.31)
 if(!lane)await page.screenshot({path:'launch.jpg'})
 if((await sim(1)).mode!=='flight')throw Error('launch '+JSON.stringify(await sim(0)))
 }
 console.log('All three train gates, manual alignment and launch passed')
 await page.keyboard.press('f')
 await page.mouse.down()
 await sim(.67)
 let rail=await page.evaluate(()=>window.inspectRun())
 if(rail.charge!==1||rail.shots.length)throw Error('charge')
 await page.mouse.up()
 await sim(.016)
 rail=await page.evaluate(()=>window.inspectRun())
 if(rail.shots[0]!==1080)throw Error('release '+JSON.stringify(rail))
 await page.evaluate(()=>window.afterTrain())
 await page.keyboard.down('w')
 await sim(.5)
 await page.screenshot({path:'test.jpg'})
 await page.mouse.move(580,270)
 await page.keyboard.down('d')
 await page.keyboard.down('Shift')
 let wall=await sim(2)
 for(let i=0;i<15&&!wall.grip;i++)wall=await sim(.1)
 if(wall.grip)wall=await sim(.4)
 await page.screenshot({path:'grind.jpg'})
 await page.keyboard.up('d')
 await page.keyboard.up('Shift')
 await page.keyboard.down('Space')
 let exit=await sim(.24)
 await page.keyboard.up('Space')
 let free=await sim(7)
 await sim(7)
 if(wall.index||exit.index||free.index!==Number(-free.z>=350)||exit.grip||exit.h<=wall.h||!wall.grip)throw Error('Flight regression '+JSON.stringify({free,exit,wall}))
 const a=await page.evaluate(()=>window.clashTest(20,0))
 const bfast=await page.evaluate(()=>window.clashTest(63,0))
 const high=await page.evaluate(()=>window.clashTest(63,25))
 console.log({a,bfast,high})
 if(!(a.damage<bfast.damage&&bfast.damage<high.damage&&a.knockback<high.knockback))throw Error('entry')
 await page.evaluate(()=>window.volley())
 await page.screenshot({path:'salvo.jpg'})
 await page.evaluate(()=>window.flank())
 if((await sim(1.1)).mode!=='flight'||!await page.evaluate(()=>window.inputs().xp===50))throw Error('volley')
 await page.evaluate(()=>window.overlook())
 await page.screenshot({path:'overlook.jpg'})
 await page.evaluate(()=>window.fanView())
 await page.screenshot({path:'fans.jpg'})
 await page.evaluate(()=>window.viewLake())
 await page.screenshot({path:'lake.jpg'})
  for(const style of ['empty','high','boost','grind']){
 const rows=await page.evaluate(style=>[0,1,2].map(l=>window.lakeTest(l,style)),style)
 console.log(style,rows.map(r=>[r.alive,Math.round(r.d),r.contact]))
 for(let r of rows)if(r.alive!==['boost','grind'].includes(style)||r.contact!==(style==='grind')||r.alive&&r.d<480)throw Error('crossing '+style)
 }
 await page.evaluate(()=>window.pirateView())
 await page.screenshot({path:'pirate.jpg'})
 await page.evaluate(()=>window.wreckView())
 await page.screenshot({path:'wreck.jpg'})
 await page.evaluate(()=>window.crashTest())
 await page.screenshot({path:'tumble.jpg'})
 await page.evaluate(()=>window.finishCrash())
 await page.screenshot({path:'detonation.jpg'})
 await page.evaluate(()=>window.tuningTrial())
 await page.evaluate(()=>window.fireWall())
 await page.screenshot({path:'napalm.jpg'})
 await page.evaluate(()=>window.dropFire())
 await page.screenshot({path:'fireWall.jpg'})
 console.log(await page.evaluate(()=>window.shipTests()))
 await page.evaluate(()=>window.volley(50))
 await page.evaluate(()=>window.flank())
 await sim(3.2)
 const cards=await page.locator('section button').allInnerTexts()
 if(!cards.every(c=>c.includes('MELEE'))||new Set(cards.map(c=>c.split('MELEE')[1])).size!==3)throw Error('paired melee upgrades')
 if(new Set(cards).size!==3||!cards[0]||!await page.evaluate(()=>window.inputs().xp===100))throw Error('XP choice')
 await page.screenshot({path:'perks.jpg'})
 const old=await page.evaluate(()=>window.checkPerk())
 await page.locator('button').first().click()
 if(old===await page.evaluate(()=>window.checkPerk()))throw Error('perk not applied')
 await page.evaluate(()=>window.clickDuel())
 await page.mouse.click(480,270)
 await sim(.7)
 if((await page.evaluate(()=>window.inspectRun())).hp>=100)throw Error('LMB missed')
 await page.evaluate(()=>window.lanceTrial())
 console.log('Level choices, mouse strike and moving lance hit passed')
 await page.evaluate(()=>window.setupTarget())
 await page.mouse.down({button:'right'})
 await sim(.74)
 if((await page.evaluate(()=>window.inputs())).guided.length)throw Error('early missile')
 await page.mouse.up({button:'right'})
 await page.mouse.down({button:'right'})
 await sim(.02)
 await page.mouse.click(478,277)
 await page.keyboard.down('Shift')
 await sim(.02)
 let controls=await page.evaluate(()=>window.inputs())
 console.log(controls)
 if(!controls.locked||!controls.diving||!controls.guided[0]||controls.guided[1]!==false)throw Error('mouse aim regression')
 await page.mouse.up({button:'right'})
 await page.keyboard.up('Shift')
 await page.evaluate(()=>window.enemyTest())
 await page.evaluate(()=>window.gunnery())
 await page.screenshot({path:'shotgun.jpg'})
 await page.evaluate(()=>window.fuseTest())
 console.log(await page.evaluate(()=>window.mechanics()))
 let result=await page.evaluate(()=>window.course());console.log(result);if(!result.arena||result.duels!==9||result.duels!==result.returned)throw Error('course failed')
 console.log(await page.evaluate(()=>window.bufferTest()))
 await page.evaluate(()=>window.cabinTrial())
 }
 await page.evaluate(()=>window.siegeView())
 await page.screenshot({path:'boss.jpg'})
 await page.evaluate(()=>window.siegeTrial())
 await page.locator('button').first().click()
 await page.evaluate(()=>window.checkAscent())
 await page.evaluate(()=>window.bikeTrial())
 await page.screenshot({path:'pass.jpg'})
 for(const d of [2320,3850,5700]){await page.evaluate(d=>window.alpineView(d),d);await page.screenshot({path:'ridge'+d+'.jpg'})}
 await page.evaluate(()=>window.ridgeTrial())
 await page.evaluate(()=>window.mountainTrial())
 await page.screenshot({path:'armored.jpg'})
 await page.evaluate(()=>window.cutTest())
 await page.screenshot({path:'yeti.jpg'})
 await page.evaluate(()=>window.landing())
 await page.screenshot({path:'summit.jpg'})
 await page.evaluate(()=>window.fightPass())
 console.log('New routes',await page.evaluate(()=>window.nextRoute()))
 await page.keyboard.press('2')
 await page.getByText('Scattergun',{exact:false}).first().click()
 await page.getByRole('slider').fill('3')
 await page.keyboard.press('1')
 for(let i=0;i<3;i++)await page.keyboard.press('2')
 await page.getByText('Extra missile',{exact:false}).first().click({timeout:4000})
 if(!await page.evaluate(()=>{const r=window.inspectRun();return r.mode==='flight'&&r.gear[1]&&r.level===4&&r.salvo===2}))throw Error('level skip')
 console.log('Free cabin steering, doorway collision, 24 guns and boss reward passed')
 await page.evaluate(()=>window.trainingTest())
 await page.screenshot({path:'sparring.jpg'})
 const local=await b.newPage()
 local.on('pageerror',err=>errors.push(err.message))
 await local.goto(new URL('./Play.html',import.meta.url).href)
 await local.locator('button').first().click({timeout:5000})
 await local.keyboard.press('Escape')
 await local.getByText('Resume',{exact:false}).first().waitFor({timeout:3000})
 await local.locator('section button').nth(1).click()
 await local.getByRole('button',{name:/Camera & speed effects/}).click()
 await local.getByRole('checkbox',{name:/Camera shake/}).uncheck()
 await local.getByRole('slider',{name:/FOV expansion/}).fill('19')
 await local.reload()
 await local.getByRole('button',{name:/Settings/}).click()
 await local.getByRole('button',{name:/Camera & speed effects/}).click()
 if(await local.getByRole('checkbox',{name:/Camera shake/}).isChecked()||
 await local.getByRole('slider',{name:/FOV expansion/}).inputValue()!=='19')throw Error('camera preferences lost')
 await local.screenshot({path:'camera-settings.jpg'})
 if(errors.length)throw Error(errors.join('\n'))
 console.log('Standalone launch and pause passed')
}finally{await b?.close();await server.close()}













