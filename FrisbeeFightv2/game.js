import {wingDuration} from './flight.js'
import {nightWatch} from './night-watch.js'
import {missileRack} from './missile-hud.js'
let watch=null,nightCity=false
import {interception} from './barrage.js'
import {multiplayerFrame} from './pvp/client.js'
import {capacity,perks,elements,isBoss} from './elements.js'
import {scatterIncoming,catchesRocket,forkShell} from './barrage.js'
import {covered,fitPlates,hullContact} from './plating.js'
import {tune,species,variantName,skillAt} from './tuning.js'
import {spinDrive} from './spin.js'
import {Rack,interceptShots,scatterDamage,rails} from './arsenal.js'
import {crashes} from './crash.js'
import {yetiRagdolls} from './yeti-ragdolls.js'
import {retryHistory,levelRules,levelRows,saveLevelRules,resetLevelRules} from './level-settings.js'
import {frigateTriggers} from './frigate-triggers.js'
import {terrainHit,separate} from './contact.js'
import {elevation,grade,pathX,slope} from './range.js'
import {mountains} from './mountains.js'
import {alpine,setAlpine} from './canyon.js'
import {intercept,provoke,responseTime} from './aim.js'
import {motion,obstructed,strikeDirection} from './duel-controls.js'
import {gamepadControls,xbox} from './gamepad-controls.js'
import {dreadnought,approach} from './dreadnought.js'
import {express} from './express.js'
import {exhaust,steerMissile,missileCamera} from './missile-flight.js'
import {projectile,trace,trails,shotRenderer} from './ordnance.js'
import {bake} from './bake.js'
import {fleet,pirateMuzzle} from './fleet.js'
import {lighting} from './lighting.js'
import {Pursuit} from './pursuit.js'
import {Body,collide} from './duel.js'
import {effects} from './effects.js'
import {Flight,tank,liftCapacity} from './flight.js'
import {placePlatforms} from './weather.js'
import {center,bed,wall,shelf,lakes,lakeAt,lakeLength,generateRoute,landscape,routeSeed} from './canyon.js'
let chase,primary=0,locked,freeze,shake,air,state,free,mouseX=0,mouseY=0
const pollGamepad=gamepadControls()
let padActive=false,padHeld={},padLock=false,padAim=null,padMenuIndex=0,padMenuSignature='',padMenuBlocked=false,padFrame=null,padMenuFocus=null
let duelCursor=null,padWaitForRelease=false
const lastDuelAim=new T.Vector3(1,0,0)
function capture(){
 if(padActive)return
 try{hud.requestPointerLock?.()?.catch(()=>{})}catch{}
}
onmousemove=a=>{
 if(lab.open)return
 if(padActive)return
 if(!menu.hidden)return
 if(offer){
  const cursor=offer.cursor??{x:W/2,y:H*.46}
  offer.cursor=document.pointerLockElement?
   {x:clamp(cursor.x+a.movementX,0,W),y:clamp(cursor.y+a.movementY,0,H)}:
   {x:clamp(a.clientX,0,W),y:clamp(a.clientY,0,H)}
  const hovered=upgradeHit(W,H,offer.choices.length,offer.cursor.x,offer.cursor.y)
  if(hovered>=0)offer.selected=hovered
  return
 }
 if(mode==='close'||mode==='range'||mode==='intro'){
  const cursor=duelCursor??{x:W/2,y:H/2}
  duelCursor=document.pointerLockElement?
   {x:clamp(cursor.x+a.movementX,0,W),y:clamp(cursor.y+a.movementY,0,H)}:
   {x:clamp(a.clientX,0,W),y:clamp(a.clientY,0,H)}
  return
 }
 if(menu.hidden&&mode==='train'){
 if(document.pointerLockElement)rail.aim(a.movementX,a.movementY,true)
 else rail.aim(a.clientX/W*2-1,1-a.clientY/H*2,false)
 return
 }
 if(!menu.hidden||mode!=='flight')return
 if(document.pointerLockElement){
 air.yaw+=a.movementX*.0025*tune.flight.mouse
 air.pitch=clamp(air.pitch-a.movementY*.0023*tune.flight.mouse,-1.23,1.23)
 }else{
 mouseX=a.clientX/W*2-1;mouseY=1-a.clientY/H*2
 }
}
import * as T from 'three'
import {renderer,scene,cam,train,valley,disk,sun} from './world.js'
import {compass,grindDial} from './navigation-hud.js'
import {grindLaunchPower} from './grind.js'
import {speedEffects} from './speed-effects.js'
const speedFX=speedEffects(renderer)
const menu=document.querySelector('section'),hud=document.createElement('canvas'),g=hud.getContext('2d')
document.body.insertBefore(hud,menu)
let W,H
onresize=()=>{W=hud.width=innerWidth;H=hud.height=innerHeight;renderer.setSize(W,H);cam.aspect=W/H;cam.updateProjectionMatrix()}
onresize()
const skyScene=new T.Scene(),skyCam=cam.clone()
skyScene.background=scene.background;scene.background=null
skyScene.fog=scene.fog
skyScene.add(new T.HemisphereLight(0xffefd5,0x987567,1.36),sun.clone())
import {columns,citadel} from './city.js'
import {cityDefense} from './city-defense.js'
import {powerDrafts} from './power-drafts.js'
import {motionPips} from './motion-pips.js'
import {cityBombers} from './city-bombers.js'
import {skillHUD,pilotHUD,upgradeHUD,upgradeLayout,upgradeHit,hudStyles,hudPreview} from './hud-design.js'
import {KillChain,drawKillFeedback,drawHazardWarnings} from './combat-feedback.js'
const drawShots=shotRenderer(scene),view=new T.Frustum(),projection=new T.Matrix4(),localEye=new T.Vector3()
const contrails=exhaust(scene),followSalvo=missileCamera()
let missileIndex=0
const mediumCity=()=>stage===3&&preferences.difficulty==='Medium'
const magic=elements(scene),hazards=columns(valley),actors=new T.Group()
let city=citadel(scene)
city.root.add(actors)
const rail=express(train,scene)
const boss=dreadnought(valley)
let canyonReward='',rewardStage=2
const difficulties={Easy:{tanks:3,damage:.5},Medium:{tanks:2,damage:.8},Hard:{tanks:1,damage:1}}
const difficulty=()=>difficulties[preferences.difficulty]||difficulties.Medium
const recoveryCapacity=()=>difficulty().tanks+Number(stage===rewardStage&&canyonReward==='recovery')
import {crossfire,pirateRange} from './crossfire.js'
const ships=fleet(valley,skyScene)
ships.boss=boss
const debris=crashes(valley,ships,(point,radius)=>{
 const distance=point.clone().add(valley.position).distanceTo(p)
 if(distance<245){
 sound(98,.29+radius*.019,21,point)
 shake=Math.max(shake,Math.min(.26,radius*.33/(distance+13)))
 }
})
const ragdolls=yetiRagdolls(valley)
const frigatePads=frigateTriggers(valley,ships)
const exchange=crossfire(valley,ships)
import {bomber} from './bomber.js'
const mountainside=mountains(valley,skyScene,ships)
import {outrider} from './outrider.js'
const bikes=Array.from({length:3},(_,i)=>outrider(valley,i)),bike=bikes[0]
const raid=bomber(valley),summit=mountainside.gate,targets=[raid.target,...raid.wingmen,...bikes.map(b=>b.target),...mountainside.yeti,...summit.guards]
let stage=1,checkpoint=null,duelX=0,duelY=0,duelLift=0
// Local combat coordinates ride a moving origin, independent of terrain height.
const planeY=()=>duelY+duelLift
const drift=new T.Vector3(),carryVelocity=new T.Vector3()
const duelRadius=12,warningTime=.5,clashTime=.78
function approaching(dt,d){
 const delta=e.position.clone().sub(p),relative=chase.velocity.clone().sub(air.v)
 const closing=-delta.dot(relative)/Math.max(.01,d)
 const closest=delta.addScaledVector(relative,clamp(-delta.dot(relative)/Math.max(1,relative.lengthSq()),0,.8)).length()
 const eligible=!air.down&&!air.grip&&!chase.diving&&!chase.rebound&&chase.miss<=0&&roll<=0&&!keys.r&&!offer
 const near=d<=duelRadius+5||d<62&&closest<duelRadius+4&&closing>1
 if(!eligible||!near||terrainHit(p,e.position)||!clearDuelEntry()){
 chase.warning=0
 return false
 }
 if(!chase.warning)sound(420,.24,930)
 chase.warning=Math.min(warningTime,(chase.warning||0)+dt)
 return chase.warning>=warningTime&&d<=duelRadius&&closing>=-1
}
function aimSkill(){
 // Add stages here without tying enemy behaviour to the XP meter.
 return Math.min(1,skillAt(-p.z/7000,stage)*tune.fighter.aim)
}
lighting(renderer,scene,sun)
bake(valley)
renderer.autoClear=false
let cityEntryLevel=0,refitAfter=0
let xp=0,balloon=null,level,pending,choiceAt,charge,lanceCool,stats,trainState
const rack=new Rack(),laser=rails(scene)
const preferences={hud:'Deco',difficulty:'Medium',manual:false,hints:true,shake:true,lag:1,fov:26,blur:.65,radial:.55,lines:true,fringe:true}
try{Object.assign(preferences,JSON.parse(localStorage.frostSettings||'{}'))}catch{}
function switchGun(step=1){
 for(let i=1;i<=3;i++){
 const gun=(primary+step*i+6)%3
 if(gear[gun]){primary=gun;charge=0;say(guns[gun][0].toUpperCase());break}
 }
}
function selectTarget(){
 let best=.82,target=null
 const pool=stage===3?[...city.parts,...cityGuard.units,...(watch?.units||[]),...cityRaid.units]:boss.active?boss.guns:[e,ambushMate,...ships.raiders,...targets,...mountainside.drones]
 for(const obj of pool){
 if(!obj||!obj.hp||obj.skip||obj.visible===false||obj.model?.visible===false||obj.gun&&!boss.visible(obj,p))continue
 const delta=obj.position.clone().sub(p)
 if(delta.length()>tune.missile.range)continue
 const score=air.aim.dot(delta.normalize())
 if(score>best&&(stage===3?cityGuard.clearPath(p,obj.position):!terrainHit(p,obj.position))){best=score;target=obj}
 }
 target=front(target)
 if(target?.shield){provoke(target);if(target.close)target.delay=Math.min(target.delay,.14)}
 locked=!!e&&target===e
 balloon=locked?null:target
 return target
}
function surge(){
 const axis=air.v.lengthSq()>1?air.v.clone().normalize():air.aim.clone()
 air.v.addScaledVector(axis,22).clampLength(0,86)
 speed=air.v.length();air.limit=Math.max(air.limit,53)
 boost=Math.min(tank,boost+13)
}
let rescueFlash=0
function saveLift(draft){
 if(draft)restoreLift(.14+Math.min(.16,draft*.12))
 if(!draft&&!reserve)return
 if(!draft){reserve--;rescueFlash=.65}
 if(mode!=='flight')pilot.impulse(0,6)
 grounded=stall=false;inv=1;air.down=false
 chase.diving=chase.committed=chase.rebound=false
 air.autoRecover(draft?draft*(1+(1-stats.lift)*.65):undefined)
 burst(p,42);sound(220,.48,940);say(draft?'UPDRAFT':'SAVIOUR’S LIFT   /   '+reserve+' LEFT')
}
const spin=spinDrive(scene)
const drawEffects=effects(valley,scene,skyScene)
const player=disk(),foes=Array.from({length:10},(_,i)=>{
 const m=disk(true)
 m.rammer=i===7||i===8
 m.aggressive=i===9
 if(m.aggressive){
  const trim=new T.MeshBasicMaterial({color:0xffa43a,toneMapped:false})
  m.add(new T.Mesh(new T.TorusGeometry(.62,.09,6,28).rotateX(Math.PI/2),trim))
 }
 if(m.rammer){
 const steel=new T.MeshStandardMaterial({color:0x394557,metalness:.72,roughness:.32})
 const edge=new T.MeshBasicMaterial({color:0xff3151,toneMapped:false})
 for(let j=0;j<6;j++){
 const a=j*Math.PI/3,blade=new T.Group()
 blade.rotation.y=a
 const tooth=new T.Mesh(new T.ConeGeometry(.24,.59,4),steel)
 tooth.rotation.x=Math.PI/2;tooth.scale.z=.48;tooth.position.z=.57
 const tip=new T.Mesh(new T.BoxGeometry(.12,.08,.28),edge)
 tip.position.set(0,.07,.61);blade.add(tooth,tip);m.add(blade)
 }
 m.add(new T.Mesh(new T.TorusGeometry(.46,.065,6,32).rotateX(Math.PI/2),edge))
 }
 return m
}),keys=new Proxy({},{
 get(target,key){return target[key]||padHeld[key]||false}
}),tap={}
const cityGuard=cityDefense(actors,city),powers=powerDrafts(scene)
const cityRaid=cityBombers(actors,city,raid.target.model),pips=motionPips()
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
import {audioStudio} from './sound-studio.js'
let audio
const audioLab=audioStudio(()=>audio??=new AudioContext())
function sound(f,d=.15,end=40,position=null){
 if(!audio)return
 const kind=f<110?'Explosion':f<160?'Impact':f<240?'Grind':f<350?'Lift':f<500?'Shot':'Missile'
 audioLab.play(kind,f,d,end,position);return
 const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime
 o.type='triangle';o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(end,t+d)
 v.gain.value=.24;v.gain.exponentialRampToValueAtTime(.001,t+d)
 o.connect(v).connect(audio.destination);o.start();o.stop(t+d)
}
let frigateTime=0,fallingFrigate=null
let canyon=false,index=0,p,e,mode,time,run,kills,reserve,grounded,speed,boost,lift,energy,stall,edge,roll,rollDir,combo,fire,rocket,enemyFire,flash,note,msg,gear,power,side,vert,inv,shots=[],sparks=[],serial=0
let pulses=[],salvo=1,pilot,rival,arrival,cruise,transition,leaving,scatterCool
let ambushMate=null,ambushChase=null,ambushDone=false,ambushHitCool=0
let avoid=0,focusX=0,focusY=4.5,zoom=0,slamStart
const viewOffset=new T.Vector3(),viewRotation=new T.Quaternion()
let rangeGuard=0,offer,dualTime,streak,magnet,bump,advantage,score,decision,citySave
let reveal=null
const killChain=new KillChain()
let lastHazard='',hazardChime=-Infinity
function makeOffer(choices){
 const selected=Math.floor(choices.length/2),card=upgradeLayout(W,H,choices.length)[selected]
 mouseX=mouseY=0
 return {choices,time:6,selected,cursor:{x:card.x+card.w/2,y:card.y+card.h/2}}
}
function pick(i,automatic=false){
 if(!offer||!offer.choices[i])return
 const choices=offer.choices,choice=choices[i];offer=null;choice[2]()
 if(cityEntryLevel)refitAfter=run+18
 reveal={choices,index:i,age:0,automatic}
 sound(650,.2,1200)
 say(choice[0].toUpperCase()+' INSTALLED')
}
function killCredit(){
 kills++
 if(dualTime>0&&++streak>=2){dualTime+=20;streak=0}
 if(kills%7===0){dualTime=Math.max(dualTime,10);streak=0}
}
function attract(t,rocketHit=false){
 if(!t)return
 magnet={t,until:run+7}
 if(t===e&&mode==='flight'&&t.hp>0&&rocketHit){
 chase.hideUntil=chase.age+5
 chase.cover=ships.raiders.filter(r=>r.hp>0&&r.position.distanceTo(t.position)<285).sort((a,b)=>a.position.distanceTo(t.position)-b.position.distanceTo(t.position))[0]
 }
}

function front(t){
 if(!t||!t.hp||t.gun||stage===3)return t
 const ray=t.position.clone().sub(p),length=ray.length()
 ray.normalize()
 let best=t,depth=length
 for(const o of [e,ambushMate,...ships.raiders,...targets,...mountainside.drones]){
 if(!o||o===t||!o.hp||o.visible===false||o.model?.visible===false||!(o.shield||o.bike||o.bomber||o===e||o===ambushMate||mountainside.drones.includes(o)))continue
 const v=o.position.clone().sub(p),d=v.dot(ray)
 if(d>0&&d<depth&&v.addScaledVector(ray,-d).length()<(o.shield?9*o.group.scale.x:o.bomber?9:o.bike?4:1.6)){depth=d;best=o}
 }
 return best
}
function reset(){
 paidKills.clear();magic.reset()
 stormQueue=[];stormDelay=stormArmed=0;powers.clear();cityGuard.reset();cityRaid.reset();hazards.clear();city.root.visible=false;ships.city.visible=true;city.target.hp=0

 reveal=offer=magnet=decision=null;dualTime=streak=bump=advantage=score=0
 killChain.reset()
 lastHazard='';hazardChime=-Infinity

 frigateTime=0
 for(const m of valley.children)if(m.userData.crashHidden){m.visible=true;delete m.userData.crashHidden}
 if(fallingFrigate){valley.remove(fallingFrigate);fallingFrigate=null}
 ragdolls.reset();frigatePads.reset();debris.reset();raid.reset();bikes.forEach(b=>b.reset());boss.reset();boss.ship.visible=!alpine
 exchange.reset()
 cityEntryLevel=refitAfter=0
 level=1;pending=charge=lanceCool=0;choiceAt=Infinity;rail.travel(-1)
 stats={rack:0,jet:1,slug:1,heavy:1,engine:1,lift:1,armor:1,rate:1,scatter:1,reload:1,focus:1,strike:1}

 chase=new Pursuit();rack.reset();laser.reset();primary=0;locked=false;freeze=shake=0;pilot=new Body();rival=new Body();transition=leaving=0

 canyon=true;index=0;scene.fog.density=.005;air=new Flight();air.hulls=ships.hulls;ships.reset();xp=0;balloon=null;state={};free=mouseX=mouseY=0
 p=player.position;p.set(0,18,0);valley.position.set(0,0,0)
 foes.forEach((m,i)=>{m.visible=false;m.position.set(i%2?-3:3,4,-78-i*68);m.hp=m.max=i>=7?tune.fighter.hp*1.1:tune.fighter.hp+i*14;m.skip=false;m.position.wind=null})
 ambushMate=null;ambushChase=null;ambushDone=false;ambushHitCool=0
 player.rotation.set(0,0,0);valley.visible=true;train.visible=false
 rescueFlash=0;mode='flight';time=run=kills=edge=roll=combo=fire=rocket=flash=note=inv=serial=scatterCool=0
 speed=26;boost=tank;lift=liftCapacity;energy=100;reserve=recoveryCapacity();grounded=stall=false;enemyFire=2
 pulses=[];salvo=capacity(stage,stats,canyonReward==='missile'&&stage===rewardStage);gear=[0,0,0];power=1;side=vert=0;e=null;p.wind=null;clear();sparks=[]
}
function change(m){
 charge=0
 const entering=m==='intro',exiting=m==='flight'&&mode!=='flight'
 if(entering){duelCursor=null;padAim=null;lastDuelAim.copy(e.position).sub(p).setZ(0).normalize();if(!lastDuelAim.lengthSq())lastDuelAim.x=1}
 const safeExit=exiting&&['range','close','intro'].includes(mode)&&!air.down&&
 p.y+planeY()-(stage===3?city.height(p.x+duelX,p.z):alpine?elevation(p.x+duelX,-p.z):bed(-p.z))<32
 if(m==='range'){
 rangeGuard=2
 const sign=Math.sign(p.x-e.position.x)||1
 pilot.v.x=sign*Math.max(5,Math.abs(pilot.v.x)*.55)
 rival.v.x=-sign*Math.max(5,Math.abs(rival.v.x)*.55)
 p.wind=e.position.wind=null
 }
 if(entering||exiting){
 // Rebase the entire scene at once, including ordnance and the current camera.
 if(exiting&&decision){advantage=score>0?4:0;decision.life=2}
 if(entering){score=0;decision=null;duelX=p.x;duelY=p.y-4.5;duelLift=0;chase.warning=0}
 const offset=new T.Vector3(duelX,planeY(),0).multiplyScalar(entering?-1:1)
 contrails.clear()
 for(const b of shots)b.history=[]
 for(const v of [p,cam.position,...(e?[e.position]:[]),...(ambushMate?[ambushMate.position]:[]),...shots.map(b=>b.m.position),...sparks.map(a=>a.v),...pulses.map(a=>a.v)])v.add(offset)
 viewOffset.copy(cam.position).sub(p)
 viewRotation.copy(cam.quaternion)
 transition=0.8
 }
 if(entering||exiting){rack.reset();laser.reset()}
 if(entering){if(ambushMate)ambushMate.visible=false;balloon=null;
 for(let b of shots)b.balloon=null
 locked=false;chase.diving=false;
 pilot=new Body();rival=new Body()
 // Keep the incoming velocity at the handoff. The opponent contributes a
 // limited share over the approach, so a head-on pass cannot reverse us.
 drift.copy(air.v)
 carryVelocity.copy(chase.velocity).sub(air.v).clampLength(0,Math.min(70,air.v.length()*1.5))
 carryVelocity.multiplyScalar(.18).add(air.v)
 carryVelocity.y=0
 avoid=focusX=zoom=0;focusY=4.5;arrival={p:p.clone(),r:e.position.clone(),side:p.x>=0?1:-1,
 relative:chase.velocity.clone().sub(air.v).clampLength(0,32),speed:air.v.length(),height:p.y-e.position.y,climb:air.v.y}
 arrival.power=clamp((arrival.speed-16)*.012+clamp(arrival.height,-20,46)*.014,0,1.45)
 arrival.damage=Math.round(4+arrival.power*42)
 cruise=-drift.z;air.grip=0;stall=false
 }
 if(exiting){
 if(ambushMate)ambushMate.visible=true
 air.v.copy(drift).add(pilot.v)
 if(safeExit){air.autoRecover();lift=Math.max(lift,liftCapacity*.25);say('SAFETY LIFT / DUEL EXIT')}
 chase.velocity.copy(drift).add(rival.v)
 air.limit=Math.max(air.limit,air.v.length())
 separate(p,air.v,ships)
 state={};free=0
 }
 mode=m;time=edge=0;p.wind=null;if(e)e.position.wind=null
}
function clearDuelEntry(){
 // Keep the cinematic duel plane away from the frigate's collision volume.
 // Both discs must have room for the first clash and the camera move.
 for(const q of [p,e.position]){
 for(const o of ships.hulls){
 const carrier=!!o.carrier
 if(Math.abs(q.z-o.z)<(carrier?134:91)&&
 Math.abs(q.x-o.x)<(carrier?31:27)&&
 Math.abs(q.y-o.y)<(carrier?34:27))return false
 }
 for(const r of ships.raiders)if(r.hp&&
 Math.abs(q.z-r.position.z)<34&&Math.abs(q.x-r.position.x)<23&&Math.abs(q.y-r.position.y)<31)return false
 }
 return true
}
function say(s){msg=s;note=1.7}
const guns=[['Twin cannon','Rapid • straight'],['Scattergun','12-pellet shotgun'],['Rail lance','Hold • release']]
function panel(tag,title,desc,items,fn){
 charge=0
 padHeld={};padLock=false;padMenuBlocked=true;padMenuIndex=0;padMenuSignature=''
 menu.classList.remove('practice-menu','hud-picker')
 menu.hidden=false;hadLock=false;document.exitPointerLock?.();for(let k in keys)keys[k]=false
 menu.innerHTML='<small>✦ &nbsp; '+tag+'</small><h1>'+title+'</h1><p>'+desc+'</p>'
 items.forEach(([a,b],i)=>{
 let btn=document.createElement('button')
 btn.innerHTML='<b>0'+(i+1)+'</b>'+a+'<span>'+b+'</span>';menu.append(btn)
 btn.onclick=()=>{audio??=new AudioContext();audio.resume();menu.hidden=true;fn(i);if(menu.hidden&&!lab.open){capture();audioLab.music(stage===3?(city.active?'Boss 3 music':'Level 3 music'):stage===2?'Level 2 music':'Level 1 music')}sound(240,.2,840)}
 })
 menu.insertAdjacentHTML('beforeend','<footer>1 – '+items.length+' SELECT &nbsp; / &nbsp; ESC PAUSE &nbsp; · &nbsp; D-PAD MOVE &nbsp; / &nbsp; A SELECT &nbsp; / &nbsp; B BACK</footer>')
}
function boardTrain(){
 player.userData.paint(0)
 reset();mode='train';rail.begin(p);valley.visible=false;trainState={picked:-1,lane:1}
}
let drill='',wins=0,losses=0,roundWait=0,verdict=null
const drills=['Continuous duel','Projectile duel','Napalm run','Wall grind','Melee fighter','Yeti bike','Bomb carrier']
function training(){
 panel('PRACTICE   /   NO XP','TEST<br><em>RANGE</em>','Repeat a drill with your workshop settings.<br>T resets the attempt. Esc changes drills.',[
 [drills[0],'LMB strike · RMB dodge'],[drills[1],'F cycles weapons'],[drills[2],'Fire and thermals'],[drills[3],'Charge 5 s · Space'],
 [drills[4],'Rush fighter · stronger melee'],[drills[5],'Three-turbine outrider'],[drills[6],'Conventional bombs'],
 ['Flight workshop','Edit enemy stats'],['Back','Main menu']
 ],i=>{if(i===8)return start();if(i===7)return editFlight();drill=drills[i];wins=losses=0;practice()})
 menu.classList.add('practice-menu')
}
function practice(){
 const mountain=drill===drills[5],bombRun=drill===drills[2]||drill===drills[6]
 const previousAlpine=alpine
 setAlpine(mountain);stage=mountain?2:1
 if(previousAlpine!==mountain){
 generateRoute();landscape(valley);mountainside.setup(mountain);ships.place()
 }
 if(mountain){
 for(const hunter of mountainside.yeti){hunter.hp=0;hunter.model.visible=false}
 }
 reset();roundWait=0;verdict=null;menu.hidden=true
 raid.setPracticeVariant(drill===drills[2]?true:drill===drills[6]?false:null)
 for(const k in keys)keys[k]=false
 for(const k in tap)delete tap[k]
 gear=[1,1,1];salvo=3;run=17
 const d=mountain?740:bombRun?lakes[0]+607:200
 p.set(mountain?pathX(d):center(d),mountain?Math.max(900,elevation(pathX(d),d)+80):bed(d)+45,-d)
 air.v.set(0,0,-32)
 if(drill===drills[3]){
 p.x=wall(d,45,1)-.72;air.grip=1
 }else if(!bombRun&&!mountain){
 e=foes[drill===drills[4]?7:0];e.visible=true;e.position.copy(p);e.pattern=0
 change('intro')
 p.set(-3,4.5,-d);e.position.set(3,4.5,-d)
 change(drill===drills[0]||drill===drills[4]?'close':'range')
 transition=0;enemyFire=1.2;index=2;e.dodgeAt=0
 }
}
function roundResult(won){
 if(roundWait)return
 if(won)wins++;else losses++
 roundWait=1.15
}
const retries=retryHistory()
const assist=()=>drill?0:retries.benefit(stage,p.z)
function rebuildCanyon(){
 generateRoute();placePlatforms();ships.place()
 for(const item of valley.children)if(item.userData.anchor)item.position.copy(item.userData.anchor)
 landscape(valley);bake(valley)
}
function start(){
 nightCity=false
 retries.clear()
 drill='';roundWait=0;verdict=null
 raid.setPracticeVariant(null)
 canyonReward=''
 stage=1;setAlpine(false);mountainside.setup(false)
 if(canyon)rebuildCanyon()
 boardTrain()
 panel('PROLOGUE &nbsp; / &nbsp; BRASS EXPRESS','DISC<br><em>RAIDER</em>','Mouse to aim · W / S fly · A / D strafe · Space / C rise and dive.<br>Xbox controller · Left stick fly · Right stick aim · A lift · RT fire · LT missiles.<br>Fly through the first doorway to choose a weapon.<br>Hold RMB or LT to lock. '+(preferences.hints?'Release to fire missiles.':'')+'',[['Board train','Launch run'],['Settings','Level select & controls'],['Practice','Test range'],['Sound studio','Audio']],i=>{
 if(i===1)return settings(start)
 if(i===2)return training()
 if(i===3){start();audioLab.stop();audioLab.studio()}
 })
}
function levelSelect(back){
 panel('FLIGHT SETTINGS','LEVEL<br><em>SELECT</em>','Choose a starting level for a new run.',[
 ['Gilded Canyon','Board the train'],['Frostfang Pass','Level 2'],['Floating City','Level 3 · Day'],['City After Dark','Level 3 · Zeppelin patrol'],['Back','Settings']
 ],i=>{
 if(i===4)return settings(back)
 start()
 nightCity=i===3
 if(i===0){menu.hidden=true;return}
 const destination=Math.min(3,i+1),cityStart=destination===3
 panel('LEVEL '+destination,'STARTING<br><em>UPGRADES</em>',
 'Choose your number of refits. You always pick the boss reward.<br><input type="range" min="0" max="'+(cityStart?14:7)+'" value="'+(cityStart?6:3)+'" style="accent-color:#46ad9c;width:70%"><br><output></output>',
 [['Choose upgrades','Weapon and refits'],['Pick for me','Random weapon and refits'],['Back','Level select']],option=>{
 if(option===2)return levelSelect(start)
 const automatic=option===1
 const equip=weapon=>{
 primary=weapon;gear[weapon]=1
 const next=()=>pending?refit(next,automatic):chooseReward('LEVEL '+destination+' / LOADOUT',destination)
 earnXP(Number(count.value)*135)
 next()
 }
 if(automatic)equip(Math.floor(Math.random()*guns.length))
 else panel('LEVEL '+destination,'CHOOSE<br><em>WEAPON</em>','Pick your starting weapon.',guns,equip)
 })
 const count=menu.querySelector('input'),history=[]
 let previous=count.value
 const undo=document.createElement('button')
 undo.textContent='Undo slider';undo.disabled=true
 menu.querySelector('footer').before(undo)
 count.onchange=()=>{if(previous!==count.value){history.push(previous);previous=count.value;undo.disabled=false}}
 undo.onclick=()=>{if(history.length){previous=count.value=history.pop();count.oninput();undo.disabled=!history.length}}
 count.onkeydown=e=>{if(e.ctrlKey&&e.key==='z'){e.preventDefault();undo.click()}}
 count.oninput=()=>menu.querySelector('output').textContent=count.value+' REFITS   /   '+count.value*135+' XP'
 count.oninput()
 })
}
// Keep campaign XP and pre-flight loadouts intact. Only refits earned
// after entering the city have the increasing cost.
function xpFloor(rank){
 if(!cityEntryLevel||rank<=cityEntryLevel)return (rank-1)*135
 const n=rank-cityEntryLevel
 return (cityEntryLevel-1)*135+420*n+70*n*(n-1)
}
function earnXP(amount,kill=amount===enemyXP){
 if(drill)return
 if(kill){
  killCredit()
  const previous=killChain.last
  amount=killChain.award(amount)
  if(killChain.clock-previous>.09)sound(540+killChain.multiplier*80,.14,1060)
 }
 xp+=amount
 while(xp>=xpFloor(level+pending+1))pending++
 if(pending)choiceAt=Math.min(choiceAt,run+2.4)
}
const paidKills=new Set()
function earnDefeat(target,amount=enemyXP){
 if(!target||paidKills.has(target))return
 paidKills.add(target)
 earnXP(amount,true)
}
const enemyXP=34
function restoreLift(fraction=1){
 lift=Math.max(lift,Math.min(liftCapacity,lift+liftCapacity*fraction))
 air.down=false
}
function killLift(fraction){lift=Math.min(liftCapacity*2,lift+liftCapacity*fraction);air.down=false}
function frigateImpact(t,direction,origin){
 const damage=tune.missile.damage
 burst(t.position,20,false)
 if(t.shield&&t.shield.blocks(origin,tune.missile.ship,true))return
 t.hp=Math.max(0,t.hp-(t.shield?tune.missile.ship*tune.pirate.hull/100:damage))
 if(t.hp)return
 if(t===e){reward(direction);return}
 if(t.shield){debris.ship(t,direction);surge()}
 else if(t===ambushMate){debris.disc(t,direction);t.visible=false;ambushMate=null;ambushChase=null}
 else{
 if(t.bike||t.bomber)debris.disc(t.model,direction,t.bomber?2.6:1.45)
 else ragdolls.drop(t,direction)
 t.model.visible=false
 }
 if(balloon===t)balloon=null
 killLift(.4);earnDefeat(t);say('FRIGATE HIT / ENEMY DOWN')
}
function reward(direction=e.position.clone().sub(p)){
 if(drill)return roundResult(true)
 earnDefeat(e)
 killLift(.5+.1*Math.max(1,index));energy+=(100-energy)*.5
 boost=Math.min(tank,boost+20);speed=Math.max(speed,19)
 if(grounded){reserve=Math.min(recoveryCapacity(),reserve+1);grounded=false}
 const victory=mode!=='flight'||stage>1||chase.rebound
 clear();locked=false
 change('flight')
 if(victory)surge()
 debris.disc(e,direction)
 e.visible=false;e=null;enemyFire=2
 if(ambushMate?.hp>0){
 e=ambushMate;e.visible=true;ambushMate=null
 chase=ambushChase;ambushChase=null
 enemyFire=1.35;say('SECOND MELEE FIGHTER   /   INBOUND')
 }
}
function spawnMeleeAmbush(){
 ambushDone=true
 chase=new Pursuit();ambushChase=new Pursuit()
 e=foes[7];ambushMate=foes[8]
 for(const [i,m] of [e,ambushMate].entries()){
 m.visible=true;m.skip=false;m.hp=m.max=tune.fighter.hp*1.1
 m.position.set(p.x+(i?11:-11),p.y+(i?4:-3),p.z-110-(i?15:0))
 m.dodgeAt=0;m.pattern=0
 }
 enemyFire=1.4
 say('TWO MELEE FIGHTERS   /   AMBUSH')
}
function pairUpgrades(pool){
 const melee=[
 ['+'+tune.rewards.side+' horizontal reach',()=>side+=tune.rewards.side],
 ['+'+tune.rewards.vert+' vertical reach',()=>vert+=tune.rewards.vert],
 ['+'+tune.rewards.strike+'% strike damage',()=>stats.strike+=tune.rewards.strike/100]
 ]
 return pool.map(([name,detail,apply])=>{
 const [bonus,train]=melee.splice(Math.floor(Math.random()*melee.length),1)[0]
 return [name,detail+'<br><strong style="color:#46ad9c">MELEE  '+bonus+'</strong>',()=>{apply();train()}]
 })
}
function refit(after,automatic=false){
 if(offer||!pending)return
 level++;pending--;choiceAt=pending?run+.3:Infinity
 const pool=[
 
 ...perks(stats,()=>salvo++),
 ['Hot loads','+'+tune.rewards.damage+'% weapon damage',()=>power+=tune.rewards.damage/100],
 ['Ceramic rim','Take '+tune.rewards.armor+'% less damage',()=>stats.armor*=1-tune.rewards.armor/100],
 ['Slipstream','Boost costs '+tune.rewards.engine+'% less',()=>stats.engine*=1-tune.rewards.engine/100],
 ['Feather frame','Lift costs '+tune.rewards.lift+'% less',()=>stats.lift*=1-tune.rewards.lift/100],
 ['Quick loader',''+tune.rewards.reload+'% shorter reload',()=>stats.reload*=1-tune.rewards.reload/100]
 ]
 guns.forEach(([name,detail],i)=>{
 if(!gear[i])pool.push([name,'Equip · F to cycle',()=>{gear[i]=1;primary=i}])
 })
 if(gear[2])pool.push(['Flux coil',''+tune.rewards.focus+'% faster lance charge',()=>stats.focus*=1+tune.rewards.focus/100])
 if(gear[0]||gear[1])pool.push(['Rapid cycling','Twin -'+tune.rewards.twin+'% / Scatter -'+tune.rewards.scatter+'%',()=>{stats.rate*=1-tune.rewards.twin/100;stats.scatter*=1-tune.rewards.scatter/100}])
 const choices=pairUpgrades(Array.from({length:3},()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0]))
 const finish=()=>{
  if((level-1)%3!==0){after?.();return}
  const install=kind=>{stats.specials=[...(stats.specials||[]),kind];stats.rack++;salvo++}
  const free=[['Splitter Storm','Splits into 6 slow seekers',()=>install('storm')],['Fast Blaster','High speed · Wide turns',()=>install('fast')]]
  if(automatic){free[Math.floor(Math.random()*2)][2]();after?.();return}
  if(after)panel('FREE MISSILE','CHOOSE<br><em>WARHEAD</em>','An extra missile for every salvo.',free,i=>{free[i][2]();after()})
  else stats.freeMissile=free
 }
 if(automatic){choices[Math.floor(Math.random()*choices.length)][2]();finish();return}
 if(!after)for(const row of choices){const apply=row[2];row[2]=()=>{apply();finish()}}
 if(!after&&menu.hidden){offer=makeOffer(choices);return}
 panel('LEVEL '+level+' &nbsp; / &nbsp; '+xp+' XP','FIELD<br><em>REFIT</em>','Choose a pair. Both upgrades last for this run.',choices,i=>{
 choices[i][2]();say(choices[i][0].toUpperCase()+'  /  INSTALLED');finish()
 })
}
function ascent(){
 checkpoint={speed:boss.active?57:35,primary,gear:[...gear],level,xp,stats:{...stats},power,side,vert,kills}
 rebuildPass()
}
function rebuildPass(){
 stage=2;setAlpine(true);generateRoute();placePlatforms();ships.place()
 landscape(valley)
 // Alternate high and low lines on both flanks, keeping hulls clear of ridges.
 function crossing(o,x,span,clearance){
 let y=0
 for(let z=-o.z-span;z<=-o.z+span;z+=8)for(const u of [-16,0,16])y=Math.max(y,elevation(x+u,z))
 o.set(x,y+clearance,o.z)
 }
 ships.hulls.forEach((o,i)=>crossing(o,[18,-365,348,-58,531,-426,24,-318,94,-585,431][i],i>=8?128:80,56))
 ships.raiders.forEach((r,i)=>crossing(r.origin,[25,379,-390,51,-440,450,24,367][i],48,87))
 let i=0
 for(const item of valley.children)if(item.userData.anchor){
 const o=item.userData.anchor
 crossing(o,[375,-468,94,-243,528,-72][i++%6],24,46)
 item.position.copy(o)
 }
 bake(valley);beginPass()
}
function beginPass(){
 reset();mountainside.setup(true);powers.reset(stage,city)
 primary=checkpoint.primary;gear=[...checkpoint.gear];stats={...checkpoint.stats}
 ;({level,xp,power,side,vert,kills}=checkpoint)
 salvo=capacity(2,stats,canyonReward==='missile')
 p.set(0,105,0);air.v.set(0,0,-checkpoint.speed);air.limit=Math.max(air.limit,checkpoint.speed)
 menu.hidden=true;say('II    /    FROSTFANG PASS')
}
function restartLevel(){
 for(const k in keys)keys[k]=false
 for(const k in tap)delete tap[k]
 menu.hidden=true
 if(stage===3)beginCity()
 else if(alpine)rebuildPass()
 else {rebuildCanyon();boardTrain()}
}
let gameOver=false
function showGameOver(){
 if(gameOver)return
 gameOver=true
 if(!drill)retries.record(stage,p.z)
 burst(p,52)
 const help=assist()>0?'<br>Retry assist in this section · '+Math.round(assist()*100)+'% less damage and lift cost.':''
 panel('FLIGHT ENDED','GAME<br><em>OVER</em>','You hit the ground. Press any key or click to restart this level.'+help,[['Restart level','Fly again']],()=>{
 gameOver=false;restartLevel()
 })
}
function beginCity(){
 actors.removeFromParent()
 city.dispose()
 city=citadel(scene,undefined,nightCity)
 watch=nightCity?nightWatch(city.root,city):null
 city.root.add(actors)
 cityGuard.setCity(city);cityRaid.setCity(city)
 stage=3;setAlpine(false);mountainside.setup(false);reset();mountainside.hidePreview()
 ;({primary,level,xp,power,side,vert,kills}=citySave)
 cityEntryLevel=level
 stats={...citySave.stats};gear=[...citySave.gear];salvo=capacity(3,stats,rewardStage===3&&canyonReward==='missile')
 city.reset();cityGuard.reset();cityRaid.reset();powers.reset(3,city);ships.city.visible=false;valley.visible=false;air.city=city;air.above=true
 for(const t of [...targets,...ships.raiders,...mountainside.drones])t.hp=0
 air.hulls=[];p.set(0,nightCity?89:50,0);air.v.set(0,0,-36);air.limit=36;scene.fog.density=.0013
 menu.hidden=true;say(nightCity?'III  /  CITY AFTER DARK   •   AVOID SEARCHLIGHTS':'III  /  THE FLOATING CITY')
}
function clearLevel(){
 if(alpine){
 citySave={primary,level,xp,power,side,vert,kills,stats:{...stats},gear:[...gear]}
 panel('III / THE FLOATING CITY','PASS<br><em>CLEAR</em>',capacity(3,citySave.stats)+' MISSILES UNLOCKED / Silence the four arrow towers and chase the citadel.',[['Enter city','Daylight'],['City After Dark','Zeppelin patrol']],i=>{nightCity=i===1;beginCity()})
 return
 }
 chooseReward('GILDED CANYON &nbsp; / &nbsp; '+kills+' KILLS')
}
function chooseReward(tag,destination=2){
 rewardStage=destination
 const launch=()=>{
 if(destination===2)return ascent()
 citySave={primary,level,xp,power,side,vert,kills,stats:{...stats},gear:[...gear]}
 beginCity()
 }
 const spoils=pairUpgrades([
 ['Extra missile','+1 missile / '+tune.rewards.rack+'% faster reload',()=>{canyonReward='missile';stats.reload*=1-tune.rewards.rack/100}],
 ['Recovery tank','+1 automatic save in Level '+destination,()=>canyonReward='recovery']
 ])
 if(boss.active&&menu.hidden){
 if(offer)pick(Math.floor(Math.random()*offer.choices.length),true)
 salvo=capacity(2,stats);offer=makeOffer(spoils.map(([name,detail,apply])=>[name,detail,()=>{apply();ascent()}]))
 return
 }
 panel(tag,'BOSS<br><em>REWARD</em>',capacity(destination,stats)+' missiles unlocked. Choose your bonus.',spoils,i=>{
 spoils[i][2]()
 launch()
 })
}
import {workshop} from './lab.js'
function refreshHealth(){
 function adjust(obj,max){
 if(obj.hp>0&&obj.max&&obj.max!==max)obj.hp=max*obj.hp/obj.max
 obj.max=max
 }
 foes.forEach((m,i)=>adjust(m,tune.fighter.hp+i*14))
 for(const r of ships.raiders){adjust(r,pirateStats().hp);fitPlates(r.kit,r.slot)}
 for(const t of targets)adjust(t,t.bomber?tune.bomber.hp:t.bike?tune.bike.hp:tune[species(t)].hp)
 for(const d of mountainside.drones)adjust(d,tune.drone.hp)
 for(const g of boss.guns)adjust(g,tune.crown.hp)
}
const lab=workshop({flight:player,fighter:foes[0],rammer:foes[1],bike:bike.target.model,bomber:raid.target.model,
 pirate:ships.raiders[0].group,armored:ships.raiders[0].group,drone:mountainside.drones[0].model,
 guard:summit.guards[0].model,crown:boss.ship},refreshHealth,()=>{
 menu.inert=false
 if(menu.hidden)capture()
},()=>[stage,-p.z/7000])
function editFlight(){
 for(const k in keys)keys[k]=false
 for(const k in tap)delete tap[k]
 hadLock=false;document.exitPointerLock?.();menu.inert=true;lab.show()
}
function settings(back){
 panel('CONTROLS','FLIGHT<br><em>SETTINGS</em>','Saviour’s Lift always catches you at the bottom if a tank remains.',[
 ['Missile prompts',preferences.hints?'On':'Off'],
 ['Manual Saviour’s Lift',preferences.manual?'Tab enabled':'Automatic only'],
 ['Flight workshop','~'],['Camera & speed effects','View'],['Difficulty',preferences.difficulty],['HUD style',preferences.hud],['Level select','New run'],['Level parameters','Per level'],['Back','Return']
 ],i=>{
 if(i===8)return back()
 if(i===7)return levelSettings(back)
 if(i===6)return levelSelect(back)
 if(i===5)return hudSettings(back)
 if(i===4)return panel('FLIGHT SETTINGS','DIFFICULTY','Easy also keeps upward momentum longer.',[
 ['Easy','3 lifts / 50% damage'],['Medium','2 lifts / 80% damage'],['Hard','1 lift / 100% damage'],['Back','Settings']
 ],index=>{
 if(index===3)return settings(back)
 const spent=recoveryCapacity()-reserve
 preferences.difficulty=Object.keys(difficulties)[index]
 reserve=Math.max(0,recoveryCapacity()-spent)
 try{localStorage.frostSettings=JSON.stringify(preferences)}catch{}
 settings(back)
 })
 if(i===3)return cameraSettings(back)
 if(i===2){settings(back);editFlight();return}
 const key=i?'manual':'hints';preferences[key]=!preferences[key]
 try{localStorage.frostSettings=JSON.stringify(preferences)}catch{}
 settings(back)
 })
 menu.classList.add('practice-menu')
}
function levelSettings(back,n=stage){
 panel('SETTINGS / LEVEL '+n,'LEVEL<br><em>PARAMETERS</em>','Changes apply immediately.',[['Level 1','Canyon'],['Level 2','Mountains'],['Level 3','City'],['Reset','Defaults'],['Back','Settings']],i=>{
 if(i<3)return levelSettings(back,i+1)
 if(i===3){resetLevelRules(n);return levelSettings(back,n)}
 settings(back)
 })
 const list=menu.querySelector('p');list.className='flight-options';list.textContent='Layout changes apply on restart.'
 for(const [key,[name,base,min,max,step,help,only]] of Object.entries(levelRows)){
 if(only&&![].concat(only).includes(n))continue
 const row=document.createElement('label');row.title=help
 const caption=document.createElement('strong');caption.textContent=name
 const input=document.createElement('input');input.type='range';input.min=min;input.max=max;input.step=step;input.value=levelRules[n][key];input.title=help
 const out=document.createElement('output');out.textContent=input.value
 input.oninput=()=>{levelRules[n][key]=+input.value;out.textContent=input.value;saveLevelRules()}
 row.append(caption,input,out);list.append(row)
 }
}
function hudSettings(back){
 panel('FLIGHT SETTINGS','HUD STYLE','Select a flight display.',[...hudStyles.map(name=>[name,preferences.hud===name?'Selected':'']),['Back','Return']],i=>{
 if(i<3){preferences.hud=hudStyles[i];try{localStorage.frostSettings=JSON.stringify(preferences)}catch{}}
 settings(back)
 })
 menu.classList.add('hud-picker')
 for(const [i,btn] of [...menu.querySelectorAll('button')].slice(0,3).entries()){
 const preview=document.createElement('canvas');hudPreview(preview,hudStyles[i]);btn.append(preview)
 }
 }
 function cameraSettings(back){
 const rows=[['shake','Camera shake'],['fov','FOV expansion',36,1],['lag','Spring arm',1.5,.05],['blur','Motion blur',1,.05],['radial','Radial blur & vignette',1,.05],['lines','Speed lines'],['fringe','Boost color split']]
 panel('SETTINGS   /   FLIGHT','CAMERA<br><em>& SPEED</em>','', [['Back','Settings']],()=>settings(back))
 const list=menu.querySelector('p')
 list.className='flight-options'
 for(const [key,name,max,step] of rows){
 const row=document.createElement('label')
 row.innerHTML='<strong>'+name+'</strong>'+(max?'<input type="range" min="0" max="'+max+'" step="'+step+'">':'<input type="checkbox">')+'<output></output>'
 const input=row.querySelector('input'),out=row.querySelector('output')
 if(max)input.value=preferences[key]
 else input.checked=preferences[key]
 const show=()=>out.textContent=max?(key==='fov'?input.value+'°':Math.round(input.value*100)+'%'):(input.checked?'On':'Off')
 input.oninput=()=>{
 preferences[key]=max?Number(input.value):input.checked
 show()
 try{localStorage.frostSettings=JSON.stringify(preferences)}catch{}
 }
 show();list.append(row)
 }
}
function pause(){if(drill)return panel('PRACTICE',drill.toUpperCase(),'T resets the attempt. ~ opens the workshop.',[['Resume','Esc'],['Change drill','Test range'],['Flight workshop','Edit enemy stats'],['Settings','Camera & controls'],['Exit practice','Main menu']],i=>{if(i===1)training();if(i===2)editFlight();if(i===3)settings(pause);if(i===4)start()})
 panel('FLIGHT MANUAL','PAUSED','Mouse look · W / S thrust · A / D strafe · Space lift · C dive<br>F / wheel cycle primary · LMB fire · Hold RMB to lock, release to launch · Q / E dodge<br>Xbox · Left stick move · Right stick aim · A lift · X dive · L3 boost<br>RT fire · LT lock / release missiles · LB / RB dodge · LT dodge in melee · Y weapon<br>Duels — mouse aim + LMB or right stick to aim and fire / strike · B / R break away<br>D-pad ↑ / ↓ menu · A select · B back · Menu pause<br>Upgrades — LB / RB or D-pad ← / → highlight · ↑ confirm · click a card with the mouse<br>~ Open flight workshop', [['Resume','Esc'],['Settings','Controls'],['Restart','New run']],i=>{if(i===1)settings(pause);if(i===2)start()})}
onkeydown=a=>{
 if(!a.repeat)useMouse()
 let k=a.key.toLowerCase()
 if(gameOver){a.preventDefault();if(!a.repeat){gameOver=false;restartLevel()}return}
 if(a.code==='Backquote'||k==='~'||k==='\x60'||lab.open&&k==='escape'){
 a.preventDefault()
 if(!a.repeat){if(lab.open)lab.close();else editFlight()}
 return
 }
 if(lab.open)return
 if(menu.hidden&&(k==='alt'||k==='tab'&&preferences.manual))a.preventDefault()
 if(a.repeat)return
 if(k==='escape'){if(menu.hidden)pause();else if(menu.innerText.includes('PAUSED')||drill&&menu.innerText.includes('Resume')){menu.hidden=true;capture()};return}
 if(!menu.hidden){menu.querySelectorAll('button')[Number(k)-1]?.click();return}
 if(offer&&/^[123]$/.test(k)&&+k<=offer.choices.length){pick(+k-1);return}
 if(k==='t'&&drill){practice();return}
 if(k==='f')switchGun()
 keys[k]=tap[k]=true
}
onkeyup=a=>{if(a.key==='Alt')a.preventDefault();keys[a.key.toLowerCase()]=false}
oncontextmenu=a=>a.preventDefault()
onwheel=a=>{if(padActive)return;if(menu.hidden&&!lab.open)switchGun(a.deltaY<0?-1:1)}
onmousedown=a=>{
 useMouse()
 if(gameOver){gameOver=false;restartLevel();return}
 if(lab.open||!menu.hidden)return
 if(offer&&a.button===0){
  const cursor=document.pointerLockElement?offer.cursor:{x:a.clientX,y:a.clientY}
  const choice=cursor?upgradeHit(W,H,offer.choices.length,cursor.x,cursor.y):-1
  if(choice>=0){keys.trigger=false;delete tap.trigger;pick(choice);return}
 }
 if((mode==='range'||mode==='close')&&!document.pointerLockElement)duelCursor={x:a.clientX,y:a.clientY}
 if(a.button===2){keys.track=true;beginLock();if(mode==='close'||mode==='range')tap.dodge=true}
 if(a.button===0)tap.trigger=keys.trigger=true
 if(!document.pointerLockElement)capture()
}
onmouseup=a=>{
 if(padActive)return
 if(a.button===2){
 if(keys.track)endLock()
 keys.track=false
 }
 if(a.button===0)keys.trigger=false
}
function beginLock(){
 rack.marks=[];rack.progress=0
 if(!leaving&&mode==='flight')selectTarget()
}
function endLock(fire=true){
 if(fire&&menu.hidden&&!lab.open&&(mode==='flight'||mode==='range'))rack.fire()
 else rack.marks=[]
 rack.progress=0;rack.focus=null
}
function useMouse(){
 if(!padActive)return
 if(padLock)endLock(false)
 padWaitForRelease=!!padFrame?.active;duelCursor=null
 padLock=false;padHeld={};padAim=null;padActive=false
 padMenuFocus?.removeAttribute('data-gamepad-focus');padMenuFocus=null
}
function useGamepad(){
 if(padActive)return
 for(const k in keys)keys[k]=false
 if(document.pointerLockElement){hadLock=false;document.exitPointerLock?.()}
 if(!menu.hidden||lab.open||document.querySelector('#soundStudio'))padMenuBlocked=false
 mouseX=mouseY=0;padActive=true
}
function navigateGamepad(root,input){
 const {pressed,held}=input
 const controls=[...root.querySelectorAll('button,input[type=range],input[type=checkbox],select,[role=slider]')].filter(el=>
  !el.disabled&&el.getClientRects().length&&!(el.matches('input')&&el.closest('[role=slider]')))
 if(!controls.length)return
 const signature=controls.map(el=>el.tagName+':'+(el.getAttribute('aria-label')||el.textContent||el.type)).join('|')
 if(signature!==padMenuSignature){padMenuSignature=signature;padMenuIndex=0}
 const focusIndex=controls.indexOf(document.activeElement)
 if(focusIndex>=0)padMenuIndex=focusIndex
 padMenuIndex=Math.min(padMenuIndex,controls.length-1)
 const step=input.navPressed||Number(pressed[xbox.rb])-Number(pressed[xbox.lb])
 const horizontal=input.horizontalPressed
 let focused=controls[padMenuIndex]
 if(step)padMenuIndex=(padMenuIndex+step+controls.length)%controls.length
 else if(horizontal){
  if(focused.matches('input[type=range]')){
   try{focused.stepUp(horizontal)}catch{}
   focused.dispatchEvent(new Event('input',{bubbles:true}))
   focused.dispatchEvent(new Event('change',{bubbles:true}))
  }else if(focused.matches('select')){
   focused.selectedIndex=clamp(focused.selectedIndex+horizontal,0,focused.options.length-1)
   focused.dispatchEvent(new Event('change',{bubbles:true}))
  }else if(focused.matches('[role=slider]')){
   focused.dispatchEvent(new KeyboardEvent('keydown',{key:horizontal>0?'ArrowRight':'ArrowLeft',bubbles:true}))
  }else padMenuIndex=(padMenuIndex+horizontal+controls.length)%controls.length
 }
 focused=controls[padMenuIndex]
 if(focused!==padMenuFocus){
  padMenuFocus?.removeAttribute('data-gamepad-focus')
  padMenuFocus=focused;focused.setAttribute('data-gamepad-focus','')
  focused.focus({preventScroll:true});focused.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 const confirm=pressed[xbox.a]||pressed[xbox.start]
 if(confirm&&!padMenuBlocked){
  padMenuBlocked=true
  if(focused.matches('button,input[type=checkbox]'))focused.click()
 }
 if(!held(xbox.a)&&!held(xbox.start))padMenuBlocked=false
 if(pressed[xbox.b]){
  const back=root.querySelector('[data-close],[data-x]')||controls.find(el=>el.matches('button')&&/^(back|return|resume|close)/i.test(el.textContent.replace(/^\d+\s*/,'')))
  if(back)back.click()
 }
}
function updateGamepad(){
 let input
 try{input=pollGamepad(navigator.getGamepads?.())}catch{return}
 if(!input.connected){
  if(input.disconnected&&padActive){useMouse();if(menu.hidden&&!lab.open)pause()}
  return
 }
 if(!input.active||input.pressed.some(Boolean))padWaitForRelease=false
 if(input.active&&!padWaitForRelease)useGamepad()
 if(!padActive)return
 padFrame=input
 const {held,pressed,released}=input
 const overlay=lab.open?document.querySelector('#lab'):document.querySelector('#soundStudio')
 if(overlay){padHeld={};padLock=false;navigateGamepad(overlay,input);return}
 if(gameOver&&pressed.some(Boolean)){
  gameOver=false;padHeld={};padMenuBlocked=true;restartLevel();return
 }
 if(!menu.hidden){
  padHeld={};padLock=false;navigateGamepad(menu,input);return
 }
 padMenuFocus?.removeAttribute('data-gamepad-focus');padMenuFocus=null
 if(padMenuBlocked){if(!held(xbox.a)&&!held(xbox.start))padMenuBlocked=false}
 if(pressed[xbox.start]&&!padMenuBlocked){pause();return}
 if(offer){
  const direction=Number(pressed[xbox.right]||pressed[xbox.rb])-Number(pressed[xbox.left]||pressed[xbox.lb])
  if(direction){
   offer.selected=((offer.selected??0)+direction+offer.choices.length)%offer.choices.length
   sound(410,.07,720)
  }
  if(pressed[xbox.up]||pressed[xbox.a]){
   if(pressed[xbox.a])padMenuBlocked=true
   pick(offer.selected??0);return
  }
 }
 const duelMode=mode==='range'||mode==='close'
 padHeld={
  a:Math.max(0,-input.move.x),d:Math.max(0,input.move.x),
  w:Math.max(0,input.move.y),s:Math.max(0,-input.move.y),
  ' ':held(xbox.a)&&!padMenuBlocked,c:held(xbox.x),shift:held(xbox.ls),
  r:held(xbox.b),trigger:held(xbox.rt)||mode==='range'&&input.aiming,
  track:held(xbox.lt)&&(mode==='flight'||mode==='range')
 }
 if(padHeld.track&&!padLock){padLock=true;beginLock()}
 else if(padLock&&!padHeld.track){endLock(released[xbox.lt]);padLock=false}
 if(pressed[xbox.y])switchGun()
 if(pressed[xbox.back]&&drill){practice();return}
 if(!offer&&pressed[xbox.lb])tap.q=true
 if(!offer&&mode==='close'&&pressed[xbox.lt])tap.dodge=true
 if(!offer&&pressed[xbox.rb])tap.e=true
 if(pressed[xbox.a]&&!padMenuBlocked)tap[' ']=true
 if(pressed[xbox.ls]&&!duelMode)tap.shift=true
 if(pressed[xbox.rs])tap.tab=true
 if(pressed[xbox.rt]||mode==='close'&&input.aimPressed)tap.trigger=true
 if(duelMode&&input.aiming)padAim=new T.Vector3(input.aim.x,input.aim.y,0).normalize()
}
function readDuelAim(){
 if(padActive){
  if(padAim?.lengthSq())return padAim.clone().normalize()
  return lastDuelAim.clone()
 }
 if(!duelCursor)return lastDuelAim.clone()
 cam.updateMatrixWorld()
 const point=new T.Vector3(duelCursor.x/W*2-1,1-duelCursor.y/H*2,.5).unproject(cam)
 const direction=point.sub(cam.position)
 if(Math.abs(direction.z)>.00001){
  const target=cam.position.clone().addScaledVector(direction,(p.z-cam.position.z)/direction.z)
  target.sub(p).setZ(0)
  if(target.lengthSq()>.0025)return target.normalize()
 }
 return lastDuelAim.clone()
}
function duelAim(){return lastDuelAim.clone()}
function smoothDuelAim(dt){
 const target=readDuelAim()
 if(!target.lengthSq())return
 const current=Math.atan2(lastDuelAim.y,lastDuelAim.x)
 const delta=Math.atan2(Math.sin(Math.atan2(target.y,target.x)-current),Math.cos(Math.atan2(target.y,target.x)-current))
 const angle=current+delta*(1-Math.exp(-14*dt))
 lastDuelAim.set(Math.cos(angle),Math.sin(angle),0)
}
// A menu can release pointer lock and start the next stage in the same frame.
let hadLock=false
document.addEventListener("pointerlockchange",()=>{
 const lost=hadLock&&!document.pointerLockElement
 hadLock=!!document.pointerLockElement
 if(lost&&menu.hidden&&!lab.open)pause()
})
onblur=()=>{for(let k in keys)keys[k]=false;if(menu.hidden&&!lab.open)pause()}
function impact(amount){
 freeze=.045+.052*amount;shake=.13+.17*amount
 sound(97,.34,24)
}
function blastImpulse(point,radius,strength){
 if(mode==='range'||mode==='close'){
 const center=p.clone().lerp(e.position,.5),delta=center.sub(point),d=delta.length()
 if(d>0&&d<radius){
 delta.multiplyScalar(strength*(1-d/radius)*.12/d)
 pilot.impulse(delta.x,delta.y);rival.impulse(delta.x,delta.y)
 }
 return
 }
 if(mode!=='flight')return
 const push=(pos,velocity)=>{
 if(!velocity)return
 const delta=pos.clone().sub(point),d=delta.length()
 if(d>=radius||d<.001)return
 velocity.addScaledVector(delta,strength*(1-d/radius)/d)
 }
 for(const b of shots)if(b.homing&&b.ttl>0){
 const drift=new T.Vector3();push(b.m.position,drift)
 b.blastDrift??=new T.Vector3();b.blastDrift.add(drift)
 }
 for(const u of cityGuard.units)if(u.hp>0)push(u.position,u.velocity)
 if(e?.position)push(e.position,chase.velocity)
 }
function burst(v,count=25,local=true){
 if(count>=25)blastImpulse(v,Math.max(14,count*.8),Math.min(65,count*.65))
 if(local){sound(145,.28,22,v);flash=.11}
 for(let i=0;i<count;i++)sparks.push({v:v.clone(),d:new T.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(34),life:.2+Math.random()*.42})
}
function clear(){contrails.clear();missileIndex=0;for(let b of shots)scene.remove(b.m);shots=[]}

const pirateStats=()=>alpine?tune.armored:tune.pirate
function shotSpeed(type){
 if(type==='hostile')return tune.fighter.missile*levelRules[stage].rockets
 if(type==='missile')return tune.missile.speed*stats.jet
 if(type==='rail')return tune.lance.speed*stats.slug
 const base=tune[type]?.speed??tune.twin.speed
 return base*(type==='twin'||type==='scatter'?stats.slug*(1+(stage-1)*levelRules[stage].bullets/100):1)
}
function livingTargets(){
 const pool=stage===3?[...city.parts,...cityGuard.units,...(watch?.units||[]),...cityRaid.units]:boss.active?boss.guns:[e,ambushMate,...ships.raiders,...targets,...mountainside.drones]
 return pool.filter(t=>t?.hp>0&&t.visible!==false&&t.model?.visible!==false&&(!t.gun||boss.visible(t,p)))
}
const clearArc=(a,b)=>stage===3?cityGuard.clearPath(a,b):!terrainHit(a,b)
function bolt(target,damage,origin){
 // Short, instantaneous discharge. Resolve with the normal shield, kill and XP path.
 const m=projectile('orb',target.position);scene.add(m);m.userData.launch=origin.clone()
 shots.push({arcHit:target,m,bad:false,damage,life:0,ttl:.2,rate:0,v:target.position.clone().sub(origin).normalize(),tint:'#97ecff'})
}
function shoot(bad,homing,angle=0,damage=10,fan=0,railPower=0,elevation=0,mark=balloon){
 if(!bad&&stats.wind&&mode==='flight')magic.fire(p,livingTargets,clearArc)
 let from=bad?e.position:p
 const guided=bad||homing&&(mode!=='flight'||locked)
 const target=!bad&&homing&&mode==='flight'&&mark?.hp>0&&mark!==e?mark:null
 let to=bad?p:target?target.position:(guided||homing&&mark===e)&&e?e.position:p.clone().add(mode==='range'?duelAim():air.aim)
 const type=homing?(bad?'hostile':'missile'):bad?'orb':damage===38?'rail':damage===6?'scatter':'twin'
 const m=projectile(type,from);scene.add(m)
 if(!bad)m.userData.launch=from.clone()
 if(mode!=='flight')m.scale.setScalar(.64)
 const axis=mode==='flight'?new T.Vector3(0,1,0):new T.Vector3(0,0,1)
 const v=to.clone().sub(from).normalize()
 const bullet=type==='scatter'||type==='twin'||type==='orb'
 // A small lead correction at launch, never homing after the shot.
 if(bullet&&!bad&&mode==='flight'&&locked&&e){
 const aim=e.position.clone().sub(p)
 const intercept=aim.clone()
 for(let i=0;i<3;i++)intercept.copy(aim).addScaledVector(chase.velocity,intercept.length()/shotSpeed(type))
 intercept.normalize()
 if(v.dot(intercept)>.984)v.lerp(intercept,.8).normalize()
 }
 if(elevation)v.applyAxisAngle(air.right,elevation)
 v.applyAxisAngle(axis,angle)
 if(type==='rail'){
 m.scale.multiplyScalar(.7+railPower*.6)
 if(mode==='flight'&&locked&&e){
 const dest=e.position.clone()
 for(let i=0;i<3;i++){
 const seconds=p.distanceTo(dest)/tune.lance.speed
 dest.copy(e.position).addScaledVector(chase.velocity,seconds)
 }
 const lead=dest.sub(p).normalize()
 if(lead.dot(air.aim)>(keys.track?.84:.975))v.copy(lead)
 }
 }
 if(type==='twin')m.position.addScaledVector(mode==='flight'?air.right:new T.Vector3(-v.y,v.x,0),Math.sign(angle)*.28)
 if(fan){
 v.applyAxisAngle(axis,fan*.85)
 if(mode==='flight')v.y+=Math.abs(fan)*.21
 v.normalize()
 }
 const tint=!bad&&stats.cold?'#96dcff':bad?'#ff552d':homing?'#60f6ff':damage===38?'#df99ff':damage===6?'#ffc356':'#6effed'
 pulses.push({v:m.position.clone().addScaledVector(v,.47),born:run,tint,duration:.09,size:homing?14:damage===38?22:8})
 shots.push({type,duelOwned:mode==='range'||mode==='close',bad,bullet,homing,fan,tint,railPower,balloon:target,guided:guided||!!target||homing&&!!e&&mark===e,m,v,rate:mode==='flight'?shotSpeed(type):type==='rail'?72:bad?4:14,damage,life:0,ttl:bad&&homing?1.65:homing?7.6:4})
 if(bad&&homing&&mode==='flight')shots.at(-1).rate=shotSpeed('hostile')
 if(!bad&&homing&&mode==='flight'){
 const i=missileIndex++
 if(isBoss(mark)){
 const range=from.distanceTo(mark.position)
 shots.at(-1).defense={range,trigger:Math.min(200,range*(.26+.35*Math.random()))}
 }
 Object.assign(shots.at(-1),{mark,path:i%3,phase:i*2.4,previous:to.clone(),estimate:new T.Vector3()})
 m.scale.setScalar(1.45)
 }
 if(type==='rail')laser.add(shots.at(-1))
}
function hurt(amount){
 if(inv>0)return
 if(boss.active)boss.breach=3.6
 amount*=(1-assist())*stats.armor*tune.flight.damage*difficulty().damage
 if(!amount)return
 if(mode!=='flight'){score-=Math.min(amount,lift);decision={life:1.7}}
 if(amount>liftCapacity*.22)advantage=0
 burst(p,15);boost=Math.max(0,boost-amount);lift=Math.max(0,lift-amount);speed*=.62;air.v.x*=.62;air.v.z*=.62;inv=tune.flight.inv
 if(lift<=0&&!air.down){dropOut(true);air.v.y=Math.min(-6,air.v.y-14)}
}
function dropOut(damage=false){
 if(drill)return roundResult(false)
 if(air.down)return
 if(mode!=='flight'){
 clear();if(e)e.skip=true
 change('flight')
 }
 chase.diving=chase.rebound=chase.committed=false
 air.down=stall=true;air.shotDown=damage;air.rescue=air.recovery=0;air.grip=0;air.cool=0
 lift=0
 say(damage&&boost>0?'HOLD SHIFT  /  PULL UP':'LIFT LOST  /  STEER INTO A WALL')
}
function broadside(origin,spread){
 const m=projectile('flak',origin);m.scale.setScalar(4);scene.add(m)
 const t=p.distanceTo(origin)/tune.crown.speed
 const v=p.clone().addScaledVector(air.v,t*Math.min(1,.88*tune.skill.scale)).sub(origin).normalize()
 v.applyAxisAngle(new T.Vector3(0,1,0),spread*.052)
 shots.push({bad:true,shell:true,split:0,splitAt:clamp(t*.24,.06,.55),m,v,rate:tune.crown.speed,life:0,ttl:5})
 if(!spread)sound(89,.38,23,origin)
}
function crashFrigate(){
 const pos=ships.hulls.find(h=>!h.carrier&&h.z>boss.base.z&&h.z<boss.base.z+500)
 const source=pos&&valley.children.find(m=>m.position===pos)
 if(!source)return
 fallingFrigate=source.clone();valley.add(fallingFrigate);fallingFrigate.userData.age=0
 source.visible=false;source.userData.crashHidden=true
}
function siege(dt){
 if(!boss.active){
 boss.active=true;leaving=0;rack.reset();rocket=0;balloon=null;locked=false;clear()
 if(e){e.visible=false;e=null}
 say('THE CROWN   /   BREAK THE BROADSIDE')
 }
 if(fallingFrigate){
 const m=fallingFrigate;m.userData.age+=dt
 m.position.y-=dt*dt*0+dt*(8+m.userData.age*12);m.rotation.z+=dt*.33
 if(Math.random()<.12)burst(m.position,3,false)
 if(m.position.y<bed(-m.position.z)){debris.blast(m.position,75,true);valley.remove(m);fallingFrigate=null}
 }
 boss.tick(p,air,dt*Math.min(...boss.guns.map(g=>g.pace||1)),run,broadside)
 separate(p,air.v,ships)
 const altitude=p.y-bed(-p.z)
 if(!boss.breach){
 // The lake's cushion catches a falling disc until flak disrupts it.
 const cushion=1-T.MathUtils.smoothstep(altitude,15,62)
 air.v.y+=dt*cushion*(46-2.2*air.v.y)
 if(altitude<13){air.v.y=Math.max(air.v.y,12);state.water=state.bottom=false}
 if(altitude<48)air.down=false
 }
 for(const side of [-1,1]){
 const excess=side*(p.z-boss.base.z)-245
 if(excess>0){
 air.v.z-=side*dt*(excess*2+Math.max(0,air.v.z*side)*3)
 if(excess>45){p.z=boss.base.z+side*290;air.v.z=-side*12}
 }
 }
}
const snowball=new T.Mesh(new T.IcosahedronGeometry(1.05,1),new T.MeshStandardMaterial({color:0xf2ffff,flatShading:true}))
snowball.add(new T.Mesh(new T.IcosahedronGeometry(1.18,1),new T.MeshBasicMaterial({color:0x294566,side:T.BackSide})))
const brownSnow=new T.MeshStandardMaterial({color:0x914826,flatShading:true})
function alpineFire(origin,snow,guard=false,brown=false,kind=guard?'guard':'yeti'){
 const rate=brown?tune[kind].mud:snow?tune[kind].snow:tune.drone.bullet
 const {direction,seconds}=intercept(origin,p,air.v,rate,brown?0:Math.min(1,(snow?.8:.6)*tune.skill.scale))
 if(snow)direction.y+=5*seconds/rate
 for(const offset of snow?[0]:[-.6,.6]){
 const m=snow?snowball.clone():projectile('orb',origin)
 if(snow)m.userData.type='snow'
 if(brown){m.material=brownSnow;m.scale.setScalar(1.3)}
 if(guard){m.scale.setScalar(1.9);sound(290,.14,68)}
 m.position.copy(origin);m.position.x+=offset;scene.add(m)
 shots.push({bad:true,snow,kind,guard,escort:!snow,bullet:true,m,v:direction.clone(),rate,life:0,ttl:snow?6:4,tint:brown?'#b76e39':snow?'#c4efff':red})
 }
}
function cityFire(unit){
 const origin=unit.position,rate=unit.bike?tune.bike.bullet:unit.kind==='escort'?tune.drone.bullet:tune.fighter.bullet
 const {direction:v}=intercept(origin,p,air.v,rate,mediumCity()?(unit.kind==='escort'?.89:.97):.73)
 const m=projectile('orb',origin);scene.add(m);m.scale.setScalar(1.3)
 shots.push({cityRound:true,bad:true,bike:unit.bike,escort:unit.kind==='escort',enemyGun:unit.kind==='fighter',bullet:true,m,v,rate,life:0,ttl:3,tint:'#ffad50'})
 sound(420,.1,95,origin)
 }
 function activatePower(kind,bonus=1){
 if(kind==='multi'){
 const seconds=Math.round(15*bonus);dualTime+=seconds;streak=0
 say('MULTI-GUN  /  HOLD LMB  /  +'+seconds+' S');sound(420,.36,1350)
 return
 }
 if(kind==='wings'){
 air.wings=wingDuration*bonus;air.down=false;restoreLift(.24);say('ANGEL WINGS  /  FREE FLIGHT');sound(720,.5,1500)
 }else{
 const enemies=livingTargets().filter(t=>t.position.distanceTo(p)<=tune.missile.range)
 if(!enemies.length){if(!stormArmed){stormBonus=bonus;say('MISSILE STORM  /  READY');stormArmed=6}return}
 enemies.sort((a,b)=>a.position.distanceToSquared(p)-b.position.distanceToSquared(p))
 const count=Math.round(32*bonus)
 for(const target of enemies)for(let i=0;i<count;i++)stormQueue.push({target,fan:2*i/(count-1)-1})
 say('MISSILE STORM  /  '+(enemies.length*count)+' ROCKETS');sound(240,.5,1200)
 }
 }
 let stormQueue=[],stormBonus=1,stormDelay=0,stormArmed=0
 function bikeFire(origin){
 const rate=tune.bike.bullet
 const v=intercept(origin,p,air.v,rate,aimSkill()*.8).direction
 const m=projectile('orb',origin);scene.add(m);m.scale.setScalar(1.55)
 shots.push({bad:true,bike:true,bullet:true,m,v,rate,life:0,ttl:2,tint:'#ffab4a'})
 sound(411,.12,93,origin)
}
function pirateFire(dt){
 exchange.step(p,dt,shots)
 for(const r of ships.raiders){
 if(r.hp&&r.position.distanceTo(p)<260){
 r.altitude=T.MathUtils.damp(r.altitude||0,clamp(p.y-r.origin.y,0,120),.45,dt)
 if(r.bombUntil>run&&p.y<r.position.y-10&&run>=(r.bombTime||0)){r.bombTime=run+1.5;hazards.drop(r.position,p,air.v)}
 }
 if(!r.hp||!r.close||air.down)continue
 // Launchers track independently while the hull slowly presents its nearest broadside.
 const cfg=pirateStats(),step=T.MathUtils.degToRad(cfg.turn)*dt
 const bearing=Math.atan2(p.x-r.position.x,p.z-r.position.z)
 const yaw=r.group.rotation.y
 const error=.5*Math.atan2(Math.sin(2*(bearing-yaw-Math.PI/2)),Math.cos(2*(bearing-yaw-Math.PI/2)))
 r.group.rotation.y+=clamp(error,-step,step)
 r.delay-=dt
 if(r.delay<=0){
 const side=Math.sign(Math.sin(bearing-r.group.rotation.y))||1
 const index=r.volley,count=Math.max(1,Math.round(cfg.salvo))
 r.volley=(index+1)%count
 r.delay=r.volley?cfg.spacing:cfg.reload
 const muzzle=pirateMuzzle(r,side,index)
 const m=projectile('hostile',muzzle);scene.add(m);m.scale.setScalar(1.8)
 const rate=cfg.speed*levelRules[stage].rockets
 const {direction}=intercept(muzzle,p,air.v,rate,Math.min(1,tune.skill.scale))
 // Fan successive shots around the broadside normal, with the outer
 // lanes holding their heading longer before turning back to pursue.
 const phase=(index+1)*2.39996+(Math.random()-.5)*.24
 const spread=1.45+Math.random()*1.1
 const arc=new T.Vector3(side*1.25,Math.sin(phase)*spread,Math.cos(phase)*spread*1.18)
  .applyQuaternion(r.group.quaternion)
 const launch=arc.clone().addScaledVector(direction,.18).normalize()
 m.lookAt(muzzle.clone().add(launch))
 pulses.push({v:muzzle,born:run,tint:'#ffac54',duration:.11,size:10})
 shots.push({bad:true,pirate:true,source:r,jink:side*(index+1),homing:true,m,v:launch,arc,
  history:[muzzle],arcTime:.67+.21*(spread-1.45)+Math.random()*.3,rate,life:0,
  ttl:Math.min(cfg.lifeMin,cfg.lifeMax)+Math.random()*Math.abs(cfg.lifeMax-cfg.lifeMin)})
 sound(180,.27,550,m.position)
 }
 }
}
function enemyVolley(){
 const attack=(e.pattern??0)%3
 e.pattern=attack+1
 if(!attack){shoot(true,true);sound(880,.25,500);return}
 const scatter=attack===2,flight=mode==='flight'
 const rate=flight?tune.fighter.bullet:8
 const forward=intercept(e.position,p,flight?air.v:pilot.v,rate,aimSkill()).direction
 const right=flight?forward.clone().cross(new T.Vector3(0,1,0)).normalize():new T.Vector3(-forward.y,forward.x,0).normalize()
 const up=right.clone().cross(forward)
 const count=scatter?9:2
 for(let i=0;i<count;i++){
 const m=projectile('orb',e.position);scene.add(m)
 m.scale.setScalar(flight?2:1.15)
 const v=forward.clone()
 if(scatter){
 const radius=.11*Math.sqrt(i/8),angle=i*2.4
 v.addScaledVector(right,flight?radius*Math.cos(angle):(i-4)*.065)
 if(flight)v.addScaledVector(up,radius*Math.sin(angle))
 }else m.position.addScaledVector(right,(i-.5)*(flight?1.1:.56))
 shots.push({duelOwned:mode==='range'||mode==='close',bad:true,bullet:true,enemyGun:true,m,v:v.normalize(),rate,life:0,ttl:4,tint:'#ff7043'})
 }
 sound(scatter?130:370,.2,45)
}
function tryEvade(b,gap){
 if(index<2||!e||b.checked||b.bad||!b.homing||b.balloon||!b.guided||leaving)return
 const flight=mode==='flight'
 if(!flight&&mode!=='range'||gap>(flight?24:3.8))return
 b.checked=true
 if(run<e.dodgeAt||Math.random()>(index===2?.32:.46)*tune.fighter.evade*tune.skill.scale)return
 e.dodgeAt=run+3
 const side=Math.random()<.5?-1:1
 if(flight){
 const lateral=b.v.clone().cross(new T.Vector3(0,1,0)).normalize().multiplyScalar(side)
 chase.velocity.addScaledVector(lateral,33)
 }else rival.impulse(side*17,5)
 b.guided=false;b.evaded=true
 say('RIVAL EVADED')
}
function rocketBlast(point,radius){
 pulses.push({v:point.clone(),born:run,tint:amber,duration:.65,size:radius*3,chaff:true})
 burst(point,20,false);sound(95,.45,32,point)
 blastImpulse(point,radius,48)
}
function combat(dt,armed=true){
 // Pairwise separation for the simulated rocket swarm.
 const swarm=shots.filter(b=>b.pirate&&b.jink&&b.arc)
 for(let i=0;i<swarm.length;i++)for(let j=i+1;j<swarm.length;j++){
 const a=swarm[i],b=swarm[j],away=a.m.position.clone().sub(b.m.position)
 const d=away.length()
 if(d>=1||d<.0001)continue
 away.multiplyScalar((1-d)/d)
 a.v.addScaledVector(away,dt*24).normalize()
 b.v.addScaledVector(away,-dt*24).normalize()
 }

 enemyFire-=dt*(1-assist());fire-=dt;rocket-=dt;scatterCool-=dt
 if(e&&!e.rammer&&armed&&enemyFire<=0){
 enemyFire=tune.fighter.reload*(mode==='range'?1.25/1.65:1)
 enemyVolley()
 }
 if(!gear[primary])primary=Math.max(0,gear.findIndex(Boolean))
 const firing=keys.j||keys.trigger||tap.trigger
 lanceCool-=dt
 if(primary===2&&gear[2]&&(armed||mode==='flight')&&lanceCool<=0){
 if(firing){
 if(!charge)sound(260,.7,1080)
 const prev=charge
 charge=Math.min(1,charge+dt*stats.focus/tune.lance.charge)
 if(charge===1&&prev<1)sound(920,.09,1500)
 }else if(charge){
 shoot(false,false,0,38,0,charge)
 sound(1780,.28,62);shake=.045+.06*charge
 lanceCool=tune.lance.reload;charge=0
 }
 }
 if((armed||mode==='flight')&&firing){
 if((primary===0&&gear[0]||dualTime>0&&mode!=='range'&&primary!==0)&&fire<=0){
 fire=tune.twin.reload*stats.rate;sound(480,.08)
 for(let i of [-1,1])shoot(false,false,tune.twin.spread*i,4)
 }
 if((primary===1&&gear[1]||dualTime>0&&mode!=='range'&&primary===0)&&scatterCool<=0){
 scatterCool=tune.scatter.reload*stats.scatter;serial++
 sound(112,.28,26);shake=Math.max(shake,.055)
 const last=Math.max(0,Math.floor(tune.scatter.count)-1)
 for(let i=0;i<=last;i++){
 const a=i*2.39996+serial*.31,r=tune.scatter.spread*Math.pow(i/(last||1),.9)
 shoot(false,false,mode==='flight'?r*Math.cos(a):(i/(last||1)-.5)*3.6*tune.scatter.spread,6,0,0,mode==='flight'?r*Math.sin(a):0)
 }
 }

 }
 if(stormArmed>0){stormArmed=Math.max(0,stormArmed-dt);if(stormArmed>0&&Math.floor(stormArmed*4)!==Math.floor((stormArmed+dt)*4)){const remaining=stormArmed;activatePower('salvo',stormBonus);stormArmed=stormQueue.length?0:remaining}}
 if(stormQueue.length){
 stormDelay-=dt
 if(stormDelay<=0){
 stormDelay=.045
 const count=Math.min(12,stormQueue.length)
 for(let i=0;i<count;i++){
 const {target,fan}=stormQueue.shift()
 if(target.hp>0)shoot(false,true,fan*.22,20,fan,0,0,target)
 }
 }
 }
 const launch=rocket<=0||rack.firing?rack.step(dt):null
 if(launch&&!rack.firing)rocket=tune.missile.reload*stats.reload
 rack.firing=!!rack.queue.length&&!!(launch||rack.firing)
 if(launch&&launch.target.hp>0){
 const special=mode==='flight'?stats.specials?.[launch.slot]:null
 shoot(false,true,0,20,special==='fast'?0:launch.fan,0,0,launch.target)
 const missile=shots.at(-1)
 if(special==='fast'){missile.fast=true;missile.rate*=1.85;missile.tint='#fff09a'}
 if(special==='storm')missile.splitAt=80+20*Math.random()
 sound(122,.25,840)
 }
 if(mode!=='flight'&&!drill)for(const b of shots)if(!b.duelOwned)b.ttl=0
 if(mode!=='range')interceptShots(shots,dt,mode!=='flight',(v,rail)=>pulses.push({v,born:run,tint:rail?'#229aff':amber,duration:.24,size:23,chaff:true}))
 for(let b of [...shots]){
 const v=b.m.position,to=b.bad?p:b.balloon?b.balloon.position:e?.position
 const before=v.clone()
 b.life+=dt
 if(b.arcHit&&!b.arcHit.hp)b.ttl=0
 if(b.ttl===0){scene.remove(b.m);shots.splice(shots.indexOf(b),1);continue}
 if(!b.bad&&b.splitAt&&b.mark?.hp>0&&mode==='flight'&&v.distanceTo(b.mark.position)<=b.splitAt){
  const nearby=livingTargets().filter(t=>t!==b.mark&&v.distanceTo(t.position)<145&&clearArc(v,t.position))
  for(let i=0;i<6;i++){
   const target=i%2&&nearby.length?nearby[(i>>1)%nearby.length]:b.mark
   const a=i*Math.PI/3,m=projectile('missile',v);scene.add(m);m.scale.setScalar(1.12)
   const dir=target.position.clone().sub(v).normalize().addScaledVector(air.right,Math.cos(a)*1.55)
   dir.y+=Math.sin(a)*1.55
   shots.push({type:'missile',bad:false,homing:true,guided:true,child:true,mark:target,balloon:target===e?null:target,
    m,v:dir.normalize(),phase:a,path:2,fan:Math.cos(a),previous:target.position.clone(),estimate:new T.Vector3(),
    rate:tune.pirate.speed,life:0,ttl:7,damage:7,tint:'#ffbc54'})
  }
  burst(v,12,false);sound(255,.26,770,v);scene.remove(b.m);shots.splice(shots.indexOf(b),1);continue
 }
 if(b.frigate){
 const t=b.frigateTarget
 if(!t?.hp||t.visible===false||t.model?.visible===false||b.life>=b.ttl){
 scene.remove(b.m);shots.splice(shots.indexOf(b),1);continue
 }
 const aim=t.position.clone().sub(v).normalize()
 if(b.life<.45)aim.addScaledVector(b.arc,1-b.life/.45).normalize()
 b.v.lerp(aim,1-Math.exp(-dt*12)).normalize()
 v.addScaledVector(b.v,dt*b.rate)
 const nearest=new T.Line3(before,v).closestPointToPoint(t.position,true,new T.Vector3())
 if(terrainHit(before,v)||nearest.distanceTo(t.position)<(t.shield?12:t.bomber?9:6)){
 scene.remove(b.m);shots.splice(shots.indexOf(b),1)
 if(!terrainHit(before,v))frigateImpact(t,b.v,b.origin)
 continue
 }
 contrails.add(before,v);trace(b,dt);continue
 }
 if(!b.bad&&b.defense&&b.mark?.hp>0&&v.distanceTo(b.mark.position)<=b.defense.trigger){
 // A rocket already inside the hit volume has passed the battery.
 const chance=v.distanceTo(b.mark.position)<(b.mark.radius||12)?0:interception(b.defense.range,tune.missile.range,b.rate,tune.missile.speed,levelRules[stage].defense)
 b.defense=null
 if(chance>0&&clearArc(v,b.mark.position)){
 const stopped=Math.random()<chance
 const end=stopped?v:v.clone().addScaledVector(air.right,6)
 magic.line(b.mark.position,end,true)
 pulses.push({v:end.clone(),born:run,tint:'#ff9540',duration:.25,size:stopped?34:9,chaff:true})
 if(stopped){
 burst(v,12,false);sound(950,.12,130,v)
 scene.remove(b.m);shots.splice(shots.indexOf(b),1);continue
 }
 }
 }
 if(!b.bad&&b.homing&&b.mark?.aggressive&&!b.aggressiveChecked&&v.distanceTo(b.mark.position)<105){
  b.aggressiveChecked=true
  if(Math.random()<.5){
   magic.line(b.mark.position,v,true)
   pulses.push({v:v.clone(),born:run,tint:'#ffad55',duration:.25,size:26,chaff:true})
   scene.remove(b.m);shots.splice(shots.indexOf(b),1);continue
  }
 }
 const daughter=forkShell(b)
 if(daughter){
 scene.add(daughter.m);shots.push(daughter)
 pulses.push({v:before.clone(),born:run,tint:amber,duration:.15,size:16,chaff:true})
 }
 if(b.scatterTime>0){
 b.scatterTime=Math.max(0,b.scatterTime-dt)
 v.addScaledVector(b.v,dt*b.scatterSpeed)
 if(!b.scatterTime&&!b.pirate&&b.disoriented){b.ttl=Math.min(b.ttl,b.life+.1);b.evaded=true}
 }else if(b.evaded&&b.bad)v.addScaledVector(b.v,dt*b.scatterSpeed)
 else if(b.bad&&b.homing&&!b.pirate)v.addScaledVector(b.v.copy(to).sub(v).normalize(),dt*shotSpeed('hostile'))
 else{
 if(b.pirate&&!b.jink&&b.life<b.track&&mode==='flight'){
 b.v.copy(intercept(v,p,air.v,b.rate,Math.min(1,tune.skill.scale)).direction)
 }
 if(b.jink&&b.arc){
 const t=b.life/b.arcTime
 const direct=p.clone().sub(v).normalize()
 const bend=b.arc.clone().multiplyScalar(1-T.MathUtils.smoothstep(t,.08,1.35))
 const side=direct.clone().cross(new T.Vector3(0,1,0)).normalize()
 const lift=side.clone().cross(direct).normalize()
 const phase=b.jink*2.4+b.life*(8+Math.abs(b.jink))
 const swirl=1-T.MathUtils.smoothstep(v.distanceTo(p),3,12)
 const envelope=(1-swirl)*Math.min(1,b.life*3)
 const aim=direct.add(bend)
 .addScaledVector(side,Math.sin(phase)*.85*envelope)
 .addScaledVector(lift,Math.cos(phase*.83)*.72*envelope).normalize()
 b.v.lerp(aim,1-Math.exp(-dt*(3+3*T.MathUtils.smoothstep(t,.4,1.4)))).normalize()
 b.rate=T.MathUtils.damp(b.rate,(b.returned?tune.pirate.speed*.72:pirateStats().speed)*levelRules[stage].rockets*(.52+.56*T.MathUtils.smoothstep(t,0,1.4)),4,dt)
 }
 if(to&&!b.bad&&b.homing)tryEvade(b,v.distanceTo(to))
 if(to&&b.guided&&b.homing){
 const toward=to.clone().sub(v).normalize()
 if(b.fast){
  const angle=b.v.angleTo(toward),axis=b.v.clone().cross(toward)
  if(axis.lengthSq()>1e-9)b.v.applyAxisAngle(axis.normalize(),Math.min(angle,dt*1.28))
 }else if(mode==='flight'&&b.previous&&dt>0)steerMissile(b,to,dt)
 else if(!b.fan||b.life>.28)b.v.copy(toward)
 else if(b.life>.06)b.v.lerp(toward,1-Math.exp(-dt*17)).normalize()
 }
 if(b.snow)b.v.y-=10*dt/b.rate
 else if(b.bike)b.rate=tune.bike.bullet
 else if(b.escort)b.rate=tune.drone.bullet
 else if(b.enemyGun)b.rate=mode==='flight'?tune.fighter.bullet:8
 else if(!b.arcHit&&!b.shell&&!b.pirate&&!b.homing)b.rate=T.MathUtils.damp(b.rate,mode==='flight'||mode==='intro'?shotSpeed(b.type):(b.bad?4:b.damage===38?72:14),6,dt)
 v.addScaledVector(b.v,dt*b.rate)
 if(b.blastDrift){v.addScaledVector(b.blastDrift,dt);b.blastDrift.multiplyScalar(Math.exp(-dt*2.5))}
 }
 const offset=mode==='flight'?null:new T.Vector3(duelX,planeY(),0)
 const obstruction=stage===3?(city.solid(v)||v.y<city.height(v.x,v.z)?v.clone():null):offset?terrainHit(before.clone().add(offset),v.clone().add(offset))?.sub(offset):terrainHit(before,v)
 if(b.rail){if(obstruction)v.copy(obstruction);laser.update(b)}
 b.distance=(b.distance||0)+v.distanceTo(before)
 if(obstruction){
 pulses.push({v:obstruction,born:run,tint:b.tint||amber,duration:.2,size:b.homing?27:11,chaff:true})
 scene.remove(b.m);shots.splice(shots.indexOf(b),1);continue
 }
 const segment=new T.Line3(before,v)
 const near=q=>segment.closestPointToPoint(q,true,new T.Vector3())
 const fuse=b.guard?2.58:b.snow?1.7:b.bullet?(b.bad?(b.cityRound&&mediumCity()?1.13:.87):mode==='flight'?4.2:1.27):b.shell?3.2:b.pirate?1.18:b.bad?.58:mode==='flight'?1.65:.81
 const extra=b.bullet?3.5:0
 let hullHit=null
 // Pirate rockets can strike a different airship during pursuit.
 if(b.pirate&&mode==='flight'){
 const ship=ships.raiders.find(r=>r!==b.source&&r.hp>0&&near(r.position).distanceTo(r.position)<75&&hullContact(r,before,v,1.2))
 if(ship){
 const point=hullContact(ship,before,v,1.2)||v
 ship.hp=Math.max(0,ship.hp-pirateStats().damage)
 rocketBlast(point,pirateStats().blastRadius)
 if(!ship.hp)debris.ship(ship,b.v)
 scene.remove(b.m);shots.splice(shots.indexOf(b),1);continue
 }
 }
 const matches=t=>!b.arcHit||b.arcHit===t
 const bag=!b.bad&&mode==='flight'&&ships.raiders.find(r=>{
 if(!matches(r)||r.hp<=0)return false
 const q=r.position,contact=near(q)
 if(contact.distanceToSquared(q)>70*70)return false
 hullHit=hullContact(r,before,v,extra*.55)
 if(hullHit)return true
 const local=contact.sub(q).applyQuaternion(r.group.quaternion.clone().invert())
 return (local.x**2+local.y**2)/(7.5*r.group.scale.x+extra)**2+local.z**2/(19*r.group.scale.x+extra)**2<=1
 })
 const gun=boss.active&&!b.bad&&boss.guns.find(g=>matches(g)&&boss.visible(g,b.arcHit?p:before)&&near(g.position).distanceTo(g.position)<11+extra)
 const escort=alpine&&!b.bad&&mode==='flight'&&mountainside.drones.find(o=>matches(o)&&o.hp&&near(o.position).distanceTo(o.position)<3)
 const victim=stage===3&&!b.bad?([...city.parts,...cityGuard.units,...(watch?.units||[]),...cityRaid.units].find(t=>matches(t)&&t.hp>0&&near(t.position).distanceTo(t.position)<(t.castle?t.radius:t.bomber?9:t.bike?5:2.5)+extra)):!b.bad&&mode==='flight'&&targets.find(t=>t.hp>0&&t.model.visible&&near(t.position).distanceTo(t.position)<(t.guard?10:t.bomber?9:5.5)+extra)
 const wingman=matches(ambushMate)&&!b.bad&&mode==='flight'&&ambushMate?.hp>0&&near(ambushMate.position).distanceTo(ambushMate.position)<1.5+extra?ambushMate:null
 if(victim?.bike&&b.homing&&catchesRocket(victim)){
 scene.remove(b.m);b.m=projectile('hostile',victim.position);scene.add(b.m)
 b.bad=b.pirate=true;b.type='hostile';b.m.scale.setScalar(1.6);b.guided=false;b.balloon=null;b.life=0;b.returned=true;b.jink=(victim.catches%2?1:-1)*victim.catches
 b.arc=new T.Vector3(Math.sign(b.jink)*1.3,.6+Math.random(),Math.cos(b.jink))
 b.arcTime=.48+Math.random()*.35;b.ttl=T.MathUtils.lerp(tune.pirate.lifeMin,tune.pirate.lifeMax,Math.random());b.rate=tune.pirate.speed*.72;b.tint='#ff5522';b.history=[]
 b.v.copy(p).sub(victim.position).normalize().add(b.arc).normalize();say('ROCKET RETURNED  /  ROLL');continue
 }
 const struck=victim||wingman||escort||gun||bag
 const contact=hullHit||struck?.position||to
 const hit=(struck||matches(e)&&!b.balloon&&!b.evaded&&!b.scatterTime&&to&&near(to).distanceTo(to)<fuse)&&
 !(alpine&&terrainHit(offset?v.clone().add(offset):v,offset?contact.clone().add(offset):contact))
 if(hit)v.copy(hullHit||near((victim||wingman||escort||gun||bag)?.position||to))
 if(b.homing&&mode==='flight')contrails.add(before,v)
 trace(b,dt)
 if(hit||b.balloon?.hp===0||b.life>=b.ttl||mode==='range'&&!b.homing&&(Math.abs(v.x)>12||v.y< -2||v.y>11)){
 scene.remove(b.m);shots.splice(shots.indexOf(b),1)
 if(b.pirate&&b.life>=b.ttl&&!hit){
 rocketBlast(v,(alpine?tune.armored:tune.pirate).blastRadius)
 }
 if(hit){
 if(b.pirate)rocketBlast(v,(alpine?tune.armored:tune.pirate).blastRadius)
 pulses.push({v:v.clone(),born:run,tint:b.tint||red,duration:b.homing?.32:.18,size:b.homing?42:b.damage===38?31:b.shell?44:24,chaff:b.bullet||b.shell})
 const impactTarget=struck||e
 if(!b.bad&&!b.arcHit&&mode==='flight'&&impactTarget&&!bag&&(stats.arc||stats.wind||stats.cold)){
 magic.hit(impactTarget,b.v,stats,stats.arc?livingTargets():[],clearArc,bolt)
 if(stats.cold)pulses.push({v:v.clone(),born:run,tint:'#9aeaff',duration:.54,size:30,chaff:true})
 }
 const raw=b.child?b.damage:b.railPower?tune.lance.base+Math.round(tune.lance.extra*b.railPower):b.type==='scatter'?scatterDamage(b.distance):b.type==='twin'?tune.twin.damage:b.homing?tune.missile.damage:b.damage
 const damage=b.bad?raw:raw*(b.homing&&isBoss(impactTarget)?levelRules[stage].warhead/100:b.homing||b.arcHit?1:stats.heavy)
 const count=b.homing?26:b.damage===38?18:14
 for(let i=0;i<count;i++)sparks.push({v:v.clone(),d:new T.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(b.homing?29:b.bullet?26:14),tint:b.tint||red,life:.12+Math.random()*.15})
 if(b.homing)sound(137,.28,28)
 if(!b.bad&&!bag)attract(struck||e,b.homing)
 if(wingman){
 wingman.hp=Math.max(0,wingman.hp-damage*power)
 if(!wingman.hp){
 debris.disc(wingman,b.v);wingman.visible=false
 ambushMate=null;ambushChase=null;killLift(.5);earnDefeat(wingman)
 say('MELEE FLANKER DOWN')
 }
 }else if(victim){
 if(!b.bad)victim.lastHit=run
 if(victim.castle)city.damage(damage*power,victim)
 else victim.hp=Math.max(0,victim.hp-damage*power)
 if(!victim.hp){
 if(victim.castle){
 const core=victim===city.target
 burst(victim.position,core?160:55);impact(core?1:.6)
 sound(core?64:118,core?1.6:.42,24,victim.position)
 killLift(core?.6:.14)
 if(balloon===victim)balloon=null
 say(core?'THE EMBER WYRM  /  BREAK SIX WINGS':victim.wing?'WING SEVERED':'PARAPET DESTROYED')
 continue
 }
 if(victim.cityUnit){
 if(victim.bomber)debris.disc(victim.model,b.v,2.6)
 else burst(victim.position,42)
 cityGuard.defeat(victim);victim.model.visible=false
 killLift(mediumCity()?(victim.kind==='escort'?.1:.3):(victim.kind==='escort'?.2:.5));earnDefeat(victim,victim.patrol?6:victim.kind==='escort'?14:victim.bomber?22:enemyXP)
 say(victim.kind.toUpperCase()+' DOWN');continue
 }
 if(victim.guard&&!summit.remaining())surge()
 if(victim.bike)debris.disc(victim.model,b.v,1.45)
 else if(victim.bomber){debris.disc(victim.model,b.v,2.6);surge()}
 else {ragdolls.drop(victim,b.v);burst(victim.position,24)}
 victim.model.visible=false
 if(balloon===victim)balloon=null
 killLift(victim.guard?1:victim.bomber?.9:.4);earnDefeat(victim)
 say((victim.bomber?'BOMBER':victim.bike?'OUTRIDER':'YETI')+' DOWN')
 }
 }else if(escort){escort.lastHit=run;escort.hp=Math.max(0,escort.hp-damage*power);if(escort.hp)continue;earnDefeat(escort,14);killLift(.2);debris.disc(escort.model,b.v,1.2);escort.model.visible=false}else if(gun){
 gun.lastHit=run
 boss.hit(gun,damage*power)
 if(!gun.hp){
 if(balloon===gun)balloon=null
 burst(gun.position,75);impact(.65);say('GUN DESTROYED  /  '+boss.remaining+' LEFT')
 if(!boss.remaining){
 surge();restoreLift()
 clearLevel();return
 }
 }
 }else if(bag){
 provoke(bag);if(p.y<bag.position.y-10)bag.bombUntil=run+5
 if(!hullHit&&bag.shield.blocks(b.m.userData.launch||p,b.homing?tune.missile.ship*power:damage*power,!!b.railPower)){
 pulses.push({v:v.clone(),born:run,tint:ice,duration:.32,size:40})
 say(bag.shield.active?'SHIELDED  /  FLANK THE BALLOON':'SHIELD BROKEN')
 continue
 }
 if(!b.arcHit&&(stats.arc||stats.wind||stats.cold))magic.hit(bag,b.v,stats,stats.arc?livingTargets():[],clearArc,bolt)
 const band=clamp(Math.round(v.clone().sub(bag.position).applyQuaternion(bag.group.quaternion.clone().invert()).z/bag.group.scale.x/3.27)+5,0,10)
 const plated=!hullHit&&alpine&&covered(band,bag.slot)
 const factor=hullHit?pirateStats().hull/100:plated?1-tune.armored.resist/100:1
 const loss=(b.homing?tune.missile.ship*power:damage*power)*factor
 if(loss>0)attract(bag)
 bag.hp=Math.max(0,bag.hp-loss)
 if(hullHit||plated)say((hullHit?'HULL':'ARMOR')+'   /   −'+loss.toFixed(1)+' HP')
 if(!bag.hp){
 debris.ship(bag,b.v);surge();killLift(alpine?.8:.5);earnDefeat(bag)
 if(bag===balloon)balloon=null
 say(hullHit?'HULL DESTROYED':'BALLOON POPPED')
 }
 }else if(b.bad){if(roll<=0)hurt(b.bike?tune.bike.damage:b.escort?tune.drone.damage:b.snow?tune[b.kind||'yeti'].damage:b.enemyGun?tune.fighter.damage:b.shell?tune.crown.damage:b.pirate?pirateStats().damage:b.homing?tune.fighter.impact:16);if(!menu.hidden||e?.skip)return}
 else{if(mode!=='flight'){score+=Math.min(e.hp,damage*power);decision={life:1.7}}e.hp-=damage*power;sound(240,.06);if(e.hp<=0){if(drill||mode!=='range'){reward(b.v);return}e.hp=1}}
 }}
 }
}
function strikeFrame(text,color,point){
 verdict={text,color,point:point.clone(),life:1.02}
 freeze=Math.max(freeze,.113)
 sound(144,.28,32)
}
function attack(a,x,y){
 const duration=a===p&&(combo>0||pilot.brace>3)?.075:.25
 a.wind={x,y,t:duration,duration}
}
function duel(dt,x,y){
 const r=e.position
 if(mode!=='slam'){
 combat(dt,mode==='range')
 if(!menu.hidden||mode==='flight')return
 }
 if(mode==='intro'){
 if(keys.r&&time<clashTime){
 leaving=2.2;change('flight');say('DUEL AVOIDED');return
 }
 const u=clamp(time/clashTime,0,1),t=T.MathUtils.smootherstep(u,0,1)
 const side=arrival.side,arc=Math.sin(Math.PI*t)
 const opening=Math.sin(Math.PI*Math.min(1,u/.55))*(1-T.MathUtils.smoothstep(u,.32,.7))
 // Follow the enemy's incoming tangent, then fold it into the clash.
 const tangent=clashTime*u*(1-u)**3
 p.x=side*(.46*t+.72*arc+2.4*opening)
 p.y=4.5+.32*arc
 r.x=arrival.r.x*(1-t)+arrival.relative.x*tangent-side*(.46*t+1.65*arc+2.4*opening)
 r.y=T.MathUtils.lerp(arrival.r.y,4.5,t)+arrival.relative.y*tangent-.55*arc
 r.z=p.z+(arrival.r.z-arrival.p.z)*(1-t)+arrival.relative.z*tangent
 if(time>=clashTime&&time-dt<clashTime){
 burst(p,Math.round(55+arrival.power*66));impact(.42+arrival.power*.5)
 arrival.damage=Math.round(arrival.damage*tune.duel.damage);score+=Math.min(arrival.damage,e.hp);decision={life:1.7};e.hp-=arrival.damage
 say('CLASH  −'+arrival.damage+'   /   '+Math.round(arrival.speed)+' m/s   '+(arrival.height>=0?'+':'')+Math.round(arrival.height)+' m')
 if(e.hp<=0){reward();return}
 }
 if(time>clashTime+.02){
 change('close');enemyFire=e.rammer?.82:1.15
 pilot.impulse(side*(10-arrival.power*3),clamp(arrival.power*2,0,4))
 rival.impulse(-side*(10+arrival.power*11),-clamp(arrival.height*.18,-3,8))
 rival.stun=.12+arrival.power*.16
 }
 return
 }
 if(mode==='slam'){
 const surface=(alpine?elevation(duelX,-p.z):bed(-p.z))-planeY()+.42
 const grab=T.MathUtils.smootherstep(time,0,.32)
 const descent=clamp((time-.32)/.82,0,1)
 const y=7+(surface-7)*descent**2
 p.x=slamStart.p.x*(1-grab)
 r.x=slamStart.r.x*(1-grab)
 r.y=T.MathUtils.lerp(slamStart.r.y,y,grab)
 p.y=T.MathUtils.lerp(slamStart.p.y,y+1.35,grab)
 if(descent===1){
 if(!slamStart.landed){
 slamStart.landed=true
 impact(1);burst(r,140)
 pilot.impulse(0,23)
 }
 const rebound=time-1.14
 p.y+=23*rebound-8*rebound*rebound
 pilot.v.y=23-16*rebound
 if(rebound>.5)reward()
 }
 return
 }
 const close=mode==='close'
 if(tap.dodge&&roll<=0){
 const dir=motion(pilot.v,x,y,p.clone().sub(r).setZ(0))
 if(!dir.lengthSq())dir.y=1
 const impulse=Math.min(36,tune.duel.dodge+pilot.v.length()*.55)
 pilot.impulse(dir.x*impulse,dir.y*impulse)
 pilot.active=0;p.wind=null;inv=tune.duel.protect;roll=.38;rollDir=dir.x<0?-1:1
 if(close&&(r.wind||rival.active>0))combo=1.2
 scatterIncoming(shots,p,false)
 sound(670,.24,110)
 }
 if(tap[' ']&&lift>=14){
 lift-=14;if(!lift){dropOut();return}
 pilot.impulse(pilot.v.x*.4,18);pilot.active=0;inv=.36
 if(close&&(r.wind||rival.active>0)){combo=1.2;say('COUNTER  /  SHIFT + S')}
 }
 if(close){
 avoid=Math.max(0,avoid-dt)
 const gap=dist(p,r)
 if(enemyFire<=0&&!r.wind&&!rival.active&&rival.stun<=0&&gap<10){
 const aim=p.clone().sub(r).addScaledVector(pilot.v,Math.min(.15,gap*.018)).normalize()
 attack(r,aim.x,aim.y)
 enemyFire=(tune.fighter.attack/Math.max(.15,tune.skill.scale)+gap*.068+Math.max(0,p.y-r.y)*.098)/(e.rammer?tune.rammer.skill:1)
 }
 const swingKey=(keys.shift||tap.shift)&&(tap.shift||tap.w||tap.s||tap.a||tap.d)&&(x||y)
 if((tap.trigger||swingKey)&&!p.wind&&!pilot.active&&energy>=tune.duel.stamina){
 if(tap.trigger){
 const dir=strikeDirection(pilot.v,duelAim())
 attack(p,dir.x,dir.y)
 }else if(x||y)attack(p,y?0:x,y)
 else{
 const aim=r.clone().sub(p).normalize()
 attack(p,aim.x,aim.y)
 }
 energy-=tune.duel.stamina
 }
 for(const a of [p,r]){
 const w=a.wind
 if(!w)continue
  w.t-=dt
 if(w.t>0){
 const body=a===p?pilot:rival
 // Wind up against the direction of travel without cancelling existing drift.
 if(w.duration>.1){
 body.v.x-=w.x*dt*8
 body.v.y-=w.y*dt*8
 }
 continue
 }
 a.wind=null
 if(a===r)rival.launch(w.x,w.y,10,false,r.y-p.y,dist(p,r))
 else{
 serial++
 if(combo>0)pilot.launch(w.x,w.y,14,true,p.y-r.y)
  else{
 pilot.launch(w.x,w.y,Math.abs(w.x)>.5?7+side:5+vert,false,p.y-r.y,dist(p,r))
 }
 }
 sound(530,.14,80)
 }
 if(p.wind&&p.wind.t<.115*Math.min(1.8,tune.skill.scale)&&!r.wind&&!rival.active&&!avoid&&combo<=0&&rival.stun<=0){
 const dx=r.x-p.x,dy=r.y-p.y
 const onLine=Math.abs(dx*p.wind.y-dy*p.wind.x)<1.04
 if(onLine&&gap>4&&dx*p.wind.x+dy*p.wind.y>0){
 const sign=p.wind.x?(r.y>6?-1:1):(r.x>0?-1:1)
 rival.impulse(p.wind.y?sign*11:rival.v.x*.5,p.wind.x?sign*11:rival.v.y*.5)
 avoid=2.8
 }
 }
 energy=Math.min(100,energy+dt*tune.duel.regen)
 }
 pilot.step(p,p.wind?0:x,p.wind?0:y,dt,!close,tune.duel.steer)
 if(close){
 const seek=!r.wind&&rival.carry<.55
 const preferred=Math.min(7.8,p.y+1.55+Math.max(0,pilot.v.y)*.16)
 const side=p.x>r.x?1:-1
 const space=enemyFire>.6?4.1:2.65
 rival.step(r,seek?(p.x-r.x-side*space)*.3:0,seek&&combo<=0?(preferred-r.y)*.4:0,dt,false,tune.fighter.step*(e.rammer?tune.rammer.skill:1))
 const contact=roll<=0&&!(inv>0&&rival.active&&!pilot.active)?collide(pilot,rival,p,r):null
 if(contact?.strike){
 const {own,equal,mutual,force}=contact
 impact(force/25)
 p.wind=r.wind=null
 if(mutual){
 const dealt=Math.round((11+force*1.15+pilot.drop*5)*stats.strike*tune.duel.damage)
 e.hp-=dealt;score+=dealt
 hurt(Math.round((9+force*.82+rival.drop*2)*tune.fighter.melee*(e.rammer?tune.rammer.skill:1)))
 if(mode==='flight'||!menu.hidden)return
 strikeFrame('DOUBLE HIT  /  REPELLED',amber,p.clone().lerp(r,.5));burst(p,55)
 if(e.hp<=0){reward();return}
 change('range');enemyFire=.65;return
 }else if(own){
 burst(r,Math.round(11+force));energy=Math.min(100,energy+44)
 const dealt=pilot.counter?tune.duel.counter:Math.round((11+force*1.15+pilot.drop*5)*stats.strike*tune.duel.damage)
 strikeFrame((pilot.counter?'COUNTER':'YOUR HIT')+'   /   FOE −'+Math.min(dealt,Math.ceil(e.hp))+' HP',ice,r)
 attract(e);score+=Math.min(dealt,e.hp);decision={life:1.7}
 e.hp-=dealt;combo=0
 if(e.hp<=0){reward();return}
 }else{
 const before=lift
 hurt(Math.round((9+force*.82+rival.drop*2)*tune.fighter.melee*(e.rammer?tune.rammer.skill:1)))
 decision={life:1.7}
 strikeFrame(before===lift?'GUARDED':'YOU TOOK A HIT   /   −'+Math.round(100*(before-lift)/liftCapacity)+'% LIFT',red,p)
 if(mode==='flight'||!menu.hidden)return
 if(e.rammer&&before>lift){
 const away=Math.sign(p.x-r.x)||Math.sign(pilot.v.x)||1
 pilot.impulse(away*Math.min(30,14+force*.46),7+Math.min(4,force*.12))
 pilot.active=0
 }
 }
 }else if(contact?.closing>8)sound(135,.09,60)
 }else{
 const sign=Math.sign(r.x-p.x)||1
 const target=new T.Vector3(sign*(6.7+1.1*Math.sin(time*1.4)),clamp(6-p.y*.32+2*Math.sin(time*1.7),1,8),p.z)
 rival.chase(r,e.rammer&&!rangeGuard?p:target,dt)
 if(rangeGuard>0){
 // Equal outward acceleration at 30% of the normal chase force.
 const outward=r.clone().sub(p).setZ(0).normalize()
 if(!outward.lengthSq())outward.x=sign
 const push=.3*39*tune.fighter.step*dt
 pilot.v.addScaledVector(outward,-push);rival.v.addScaledVector(outward,push)
 return
 }
 if(e.rammer&&!keys.r&&time>.65&&dist(p,r)<2){change('close');enemyFire=.5;return}
 if(e.aggressive&&dist(p,r)<4.4){rival.v.addScaledVector(r.clone().sub(p).normalize(),15*dt);enemyFire=Math.min(enemyFire,.65)}
 if(!drill&&!keys.r&&!e.aggressive&&rangeGuard<=0&&dist(p,r)<2.4&&Math.hypot(p.x,p.y-4.5)<1.7){
 if(ready()){slamStart={p:p.clone(),r:r.clone()};change('slam');return}
 if(time>.65){change('close');enemyFire=.95;return}
 }
 }
 if(drill)return
 const outward=p.x*x>5.1||(p.y-4.5)*y>2.95
 edge=keys.r||outward?edge+dt:Math.max(0,edge-dt*1.5)
 if(edge>=.25-1e-8){
 if(close&&!keys.r){change('range');enemyFire=.65;pilot.active=rival.active=0}
 else{leaving=2.2;locked=false;change('flight');say('DISENGAGED')}
 }
}
function ready(){return e.hp<e.max*.55&&boost>tank*e.hp/e.max}
function update(dt){
 killChain.tick(dt)
 if(reveal&&(reveal.age+=dt)>1.45)reveal=null
 if(offer){offer.time-=dt;if(offer.time<=1e-8){pick(Math.floor(Math.random()*offer.choices.length),true);return}dt*=.18}
 if(decision)decision.life-=dt
 if(mode==='range')rangeGuard=Math.max(0,rangeGuard-dt)
 if(mode==='close'||mode==='range'||mode==='intro')dt*=.73
 if(mode!=='range')dualTime=Math.max(0,dualTime-dt)
 bump-=dt

 if(verdict&&(verdict.life-=dt)<=0)verdict=null
 if(freeze>0){freeze-=dt;return}
 if(roundWait>0){roundWait-=dt;if(roundWait<=0)practice();return}
 if(mode==='close'&&[p.wind,e?.position.wind].some(w=>w&&w.t<.095&&w.duration>.1))dt*=tune.duel.slow
 if(drill&&mode==='flight'&&run>26){roundResult(false);return}
 if(mode==='train'||mode==='launch'){
 time+=dt;flash-=dt
 if(mode==='train'){
 if(padActive&&padFrame)rail.aim(padFrame.aim.x*dt*850,-padFrame.aim.y*dt*780,true)
 trainState=rail.step(p,dt,time,keys)
 if(trainState.paint!==undefined)player.userData.paint(trainState.paint,trainState.paintPart)
 if(trainState.picked>=0&&!gear[trainState.picked]){
 primary=trainState.picked;gear[primary]=1;sound(330,.45,1150);flash=.065
 }
 if(trainState.launch){
 mode='launch';time=0;flash=.115;sound(80,1,760);valley.visible=true;rail.launch(p,0)
 }
 }else{
 rail.launch(p,time)
 if(time>=1.23){
 mode='flight';powers.reset(stage,city);run=time=free=0;rail.travel(1.23);air.v.set(0,7,-26)
 say(preferences.hints?'RMB  LOCK   /   RELEASE TO FIRE':'GILDED CANYON   /   F  PRIMARY')
 }
 }
 return
 }
 if(!offer&&!reveal&&stats.freeMissile&&mode==='flight'){
  offer=makeOffer(stats.freeMissile);delete stats.freeMissile;say('FREE MISSILE   /   CHOOSE A WARHEAD');return
 }
 if(!offer&&!reveal&&pending&&run>=refitAfter&&run>=choiceAt&&mode==='flight'&&!chase.rebound){refit();return}
 magic.tick(dt,(t,delta)=>{
 if(t.gun){boss.gust.add(delta).clampLength(0,8);return}
 if(t.castle){city.gust(delta);return}
 if(t.shield){t.gust??=new T.Vector3();t.gust.add(delta).clampLength(0,14);return}
 if(t.bomber){t.drift??=new T.Vector3();t.drift.add(delta).clampLength(0,16);return}
 if(t===e&&mode!=='flight')return
 if(t.model&&t.model.position!==t.position)t.model.position.add(delta)
 t.position.add(delta)
 })
 contrails.advance(dt)
 ships.tick(dt,point=>debris.blast(point,24,true))
 debris.tick(dt);ragdolls.tick(dt);laser.step(dt)
 shake=Math.max(0,shake-dt)
 if(stage===1&&run<16)rail.travel(run+1.23)
 if(mode==='range'||mode==='close')smoothDuelAim(dt)
 run+=dt;time+=dt;roll-=dt;inv-=dt;combo-=dt;note-=dt;flash-=dt;rescueFlash=Math.max(0,rescueFlash-dt)
 let x=Number(keys.d||tap.d||0)-Number(keys.a||tap.a||0),y=Number(keys.w||tap.w||0)-Number(keys.s||tap.s||0)
 if(!['intro','slam'].includes(mode)){
 if((tap.q||tap.e)&&roll<-.34){
 roll=.4;rollDir=tap.q?-1:1;
 if(mode==='close'&&(e.position.wind||rival.active)){
 combo=.78;say('COUNTER  /  SHIFT + DIRECTION')
 }
 if(mode!=='flight'){pilot.impulse(rollDir*17,pilot.v.y*.35);pilot.active=0}
 sound(620,.25,120)
 if(scatterIncoming(shots,p,mode==='flight',levelRules[stage].confusion))say('MISSILES SCATTERED')
 }
 }
 if(stage!==3&&!drill&&mode!=='slam'){
 const world=mode==='flight'?p:p.clone().add(new T.Vector3(duelX,planeY(),0))
 const draft=air.weather.consume(world)
 if(draft)saveLift(draft)
 else if(preferences.manual&&tap.tab&&reserve)saveLift(false)
 }
 if(mode==='range'&&keys.track&&e&&rack.track(e,dt,salvo))sound(820,.1,1250)
 if(mode==='flight'){
 if(!drill)powers.tick(p,air,run,activatePower,saveLift)
 free+=dt
 if(padActive&&padFrame){
 air.yaw+=dt*padFrame.aim.x*2.5*tune.flight.mouse
 air.pitch=clamp(air.pitch+dt*padFrame.aim.y*1.95*tune.flight.mouse,-1.23,1.23)
 }else if(!document.pointerLockElement){
 air.yaw+=dt*mouseX*Math.abs(mouseX)*2.8*tune.flight.mouse
 air.pitch+=(mouseY*1.14-air.pitch)*dt*5
 }
 rack.marks=rack.marks.map(front).filter(t=>t.hp>0&&t.visible!==false&&p.distanceTo(t.position)<=tune.missile.range&&(!t.gun||t.phase===boss.phase))
 if(keys.track&&(!leaving||boss.active)&&!(keys.shift&&locked)){
 const target=selectTarget()
 if(rack.track(target,dt,salvo))sound(820,.1,1250)
 }else if(!keys.track){rack.track(null,dt,salvo)}
 if(balloon&&(!balloon.hp||p.distanceTo(balloon.position)>tune.missile.range))balloon=null
 if(!e||e.skip||leaving)locked=false
 if(alpine&&-p.z>=6440&&!summit.active){
 if(e){e.visible=false;e=null;locked=false}
 raid.reset();balloon=null
 clear();say('THE THREE   /   BREAK THE ICE GATE')
 }
 if(alpine)mountainside.tick(p,air,dt,run,alpineFire,r=>{r.hp=0;debris.ship(r,air.v);surge();killLift(.8);earnDefeat(r);say('RIGGING CUT')},hurt,a=>{
 if(roll>0||inv>0||!menu.hidden)return false
 air.cool=.38;air.grip=air.chain=air.rescue=air.recovery=0
 chase.diving=chase.committed=chase.rebound=false
 air.v.y=-tune[species(a)].slam;air.v.x+=Math.sign(p.x-a.position.x)*9
 air.pitch=Math.min(air.pitch,-.36);inv=.45
 impact(.48);say('THROWN   /   PULL UP AND THRUST')
 })
 if(alpine)for(const a of [...mountainside.yeti,...summit.guards])if(a.fell){
 a.fell=false;burst(a.position,38)
 if(a.guard&&!summit.remaining())surge()
 if(balloon===a)balloon=null
 killLift(a.guard?1:.4);earnDefeat(a);say('YETI FALL')
 }
 if(!menu.hidden)return
 if(stage===3){
 watch?.tick(p,dt,u=>{if(cityGuard.clearPath(u.position,p))cityFire(u)})
 const cleared=cityGuard.tick(p,air.v,dt,cityFire,mediumCity())
 if(cleared){cityRaid.trigger();say('WAVE '+cleared+' CLEARED / TEN BOMBERS INBOUND')}
 cityRaid.tick(p,air.v,dt,tune.bomber.hp,q=>{
 burst(q,32,false);blastImpulse(q,80,48)
 pulses.push({v:q,born:run,tint:amber,duration:.4,size:55})
 if(Math.hypot(p.x-q.x,p.z-q.z)<tune.bomber.radius&&p.y>q.y-6&&p.y<q.y+110&&roll<=0)hurt(tune.bomber.bomb)
 })
 city.tick(p,air.v,dt*Math.min(1,...city.parts.map(t=>t.pace||1)),attack=>{
 if(roll>0||inv>0)return
 hurt(attack==='bite'?24:attack==='fire'?18:attack?19:11)
 if(attack===true){air.v.y=Math.min(-32,air.v.y-28);impact(.9);say('CHAIN STRIKE')}
 },(point,scale=1,chain=false)=>{
 if(chain)shake=Math.max(shake,.22+.35*Math.max(0,1-point.distanceTo(p)/450))
 else impact(.45*scale)
 burst(point,Math.round(48*scale),false);sound(85,.55,26,point)
 },()=>{saveLift(tune.bomber.thermal/100);say('FIRE UPDRAFT')})
 if(city.unleashed&&!city.parts.length)inv=2
 if(city.unleashed&&city.dragon.done){
 panel('III / THE FLOATING CITY','WYRM<br><em>FALLEN</em>','Six wings broken. The sky is clear, Disc Raider.',[['New run','Board train']],start);return
 }
 }else{
 hazards.tick(dt,p,()=>{if(roll<=0)hurt(tune.bomber.bomb)})
 if((!drill||drill===drills[2]||drill===drills[6])&&!boss.active&&!(alpine&&summit.active))raid.tick(p,air,dt,n=>{if(roll<=0)hurt(n)},v=>{
 if(!raid.target.napalm)hazards.blast(v);blastImpulse(v,raid.target.napalm?95:65,55);burst(v,16,false)
 pulses.push({v:v.clone(),born:run,tint:amber,duration:.38,size:47})
 if(p.distanceTo(v)<75)sound(98,.17,35,v)
 },()=>{saveLift(tune.bomber.thermal/100);say('FIRE UPDRAFT   /   RISING');if(drill)roundResult(true)},(point,radius,strength)=>{
 blastImpulse(point,radius,strength)
 const delta=p.clone().sub(point),d=delta.length()
 if(d<radius&&d>.001){
 air.v.addScaledVector(delta,strength*(1-d/radius)/d)
 impact(.2);say('BOMBER WAKE  /  STABILIZE')
 }
 })
 if(raid.warning&&Math.floor(raid.warning*2)!==Math.floor((raid.warning+dt)*2))sound(610,.13,360)
 if(!drill||drill===drills[5])for(const rider of drill?[bike]:bikes)rider.tick(p,dt*(rider.target.pace||1),ships,bikeFire)
 if(!drill){
 pirateFire(dt)
 if(stage!==3&&!alpine)frigatePads.tick(p,dt,run,(m,v,target,arc)=>{
 scene.add(m)
 shots.push({frigate:true,bad:false,frigateTarget:target,origin:m.position.clone(),homing:true,m,v,arc,rate:tune.missile.speed*.75,life:0,ttl:8})
 if(Math.random()<.2)sound(180,.2,550,m.position)
 },fired=>say(fired?'FRIGATE / DECK BATTERY FIRING':'FRIGATE / NO ENEMIES IN RANGE'),levelRules[stage].barrage,
 [e,ambushMate,...ships.raiders,...targets,...mountainside.drones])
 }
 if(e&&!leaving&&!e.skip){
 chase.fly(e.position,p,dt*(e.pace||1),e.rammer?air.v:null)
 if(chase.grinding&&Math.random()<dt*45)sparks.push({v:e.position.clone(),d:chase.velocity.clone().multiplyScalar(-.4),tint:amber,life:.25})
 if(alpine)e.position.y=Math.max(e.position.y,elevation(e.position.x,-e.position.z)+3)
 separate(e.position,chase.velocity,ships)
 // Prefer the far side of a nearby freighter during normal flight.
 if(!chase.diving&&!chase.committed){
 const cover=ships.raiders.filter(r=>r.hp>0&&r.position.distanceTo(e.position)<240&&r.position.distanceTo(p)>28).sort((a,b)=>a.position.distanceToSquared(e.position)-b.position.distanceToSquared(e.position))[0]
 if(cover){chase.cover=cover;chase.hideUntil=chase.age+2}
 }
 if(!air.down&&chase.guide(air,p,e.position,keys,dt,locked&&keys.track)==='miss')say('MISSED  /  PULL UP')
 }
 if(mode==='flight'&&ambushMate?.hp>0){
 ambushChase.fly(ambushMate.position,p,dt*(ambushMate.pace||1),air.v)
 separate(ambushMate.position,ambushChase.velocity,ships)
 ambushHitCool=Math.max(0,ambushHitCool-dt)
 if(p.distanceTo(ambushMate.position)<5&&ambushHitCool<=0){
 const shove=p.clone().sub(ambushMate.position).normalize()
 air.v.addScaledVector(shove,19)
 hurt(10*tune.rammer.skill)
 ambushHitCool=1.1
 say('MELEE FLANKER   /   DODGE')
 }
 }
 }
 const rising=chase.rebound
 chase.rise(air,p,dt)
 if(rising&&!chase.rebound){refit();return}
 if(tap.shift&&boost<=0&&bump<=0){air.v.addScaledVector(air.v.clone().normalize(),6);bump=.75}
 if(magnet?.t.hp>0&&run<magnet.until&&!air.down){
 const delta=magnet.t.position.clone().sub(p),d=delta.length()
 if(d>3&&air.aim.dot(delta.normalize())>.92)air.v.addScaledVector(delta,dt*Math.max(36,air.v.length())*(.02+.1*(1-clamp(d/140,0,1)))*Math.min(1,magnet.until-run))
 }
 if(advantage>0){
 advantage-=dt
 const h=p.y-(alpine?elevation(p.x,-p.z):bed(-p.z))
 if(lift>liftCapacity*.22){air.v.y+=dt*(1-T.MathUtils.smoothstep(h,15,62))*(46-2.2*air.v.y);if(h<13)air.v.y=Math.max(12,air.v.y)}
 }
 const pursuit=!air.down&&locked&&keys.track&&keys.shift&&!chase.spent&&chase.miss<=0
 air.easy=preferences.difficulty==='Easy'
 air.lakeScale=levelRules[stage].lake
 state=air.step(p,keys,dt,boost,lift,roll>0?rollDir:0,pursuit||!!chase.rebound,!!chase.rebound)
 if(stage===3)city.cloudPush(p,air.v,dt)
 if(stage!==3&&!boss.active)separate(p,air.v,ships)
 const strikeDirection=chase.diving?air.v.clone():null
 if(e&&chase.strike(air,p,e.position)){
 impact(1);speed=air.v.length();reward(strikeDirection);say('DIVE STRIKE  /  REBOUND');return
 }
 speed=air.v.length();stall=state.stall
 boost=clamp(boost+dt*((air.grip?32:0)-(state.rates.boostCost*stats.engine)),0,tank)
 const goldLift=state.kick&&state.timed
 const beforeLift=lift
 if(goldLift&&drill===drills[3])roundResult(true)
 if(air.hull?.carrier&&air.grip){
 const seconds=Math.min(dt,Math.max(0,tune.terrain.frigateTime-frigateTime))
 frigateTime+=seconds;restoreLift(seconds*tune.terrain.frigateLift/100)
 }else if(!air.grip)frigateTime=0
 if(lift>liftCapacity)lift=Math.max(liftCapacity,lift-2*dt)
 if(!state.rise&&!air.down&&lift>0&&inv<=0&&lift<liftCapacity)restoreLift(dt*.012)
 if(goldLift)restoreLift(tune.terrain.refund/100)
 else if(state.rates.liftCost){
 lift=Math.max(0,lift-dt*state.rates.liftCost*stats.lift*(1-assist()))
 if(!lift)dropOut()
 }
 if(stage!==3&&!alpine&&(boss.active||-p.z>=approach))siege(dt)
 if(state.bounce){boost*=1-tune.terrain.bounce/100;sound(240,.13,73);say('RICOCHET  /  −'+tune.terrain.bounce+'% BOOST')}
 if(state.bottom&&!reserve){if(drill)roundResult(false);else showGameOver();return}
 if((state.water||state.bottom)&&reserve)saveLift(false)
 if(state.gold){say('GOLDEN GRIND LIFT   /   SPACE NOW');sound(538,.39,1700)}
 if(state.enter)sound(140,.28,510)
 if(state.kick){
 sound(270,.38,970)
 const gain=Math.round(100*(lift-beforeLift)/liftCapacity)
 const reward=goldLift?(gain>0?'   /   +'+gain+'% LIFT':'   /   LIFT FULL'):''
 say((state.timed?'GOLDEN GRIND LIFT   /   ':'KICKOFF   /   ')+Math.round(air.v.y)+' m/s'+reward)
 }
 if(air.grip){
 grounded=true
 if(sparks.length>220)sparks.splice(0,40)
 for(let i=0;i<(air.goldReady?5:2);i++)sparks.push({v:p.clone().add(new T.Vector3(.43*air.grip,0,0)),d:air.v.clone().multiplyScalar(.15).add(new T.Vector3(-air.grip*Math.random()*5,Math.random()*8-3,Math.random()*5)),tint:air.goldReady?amber:ice,life:.18+Math.random()*.23})
 }
 if(stage===3){
 city.separate(p,air.v)
 if(city.exposed&&p.distanceTo(city.target.position)<16){air.v.copy(p).sub(city.target.position).normalize().multiplyScalar(42);hurt(12)}
 combat(dt,false);return
 }
 if(alpine&&summit.barrier(p,air)){clearLevel();return}
 if(boss.active){
 if(ambushMate){ambushMate.visible=false;ambushMate=null;ambushChase=null}
 combat(dt,false);return
 }
 if(e?.skip){
 leaving=0;clear();e.visible=false;e=null;free=0
 if(ambushMate?.hp>0){
 e=ambushMate;e.visible=true;ambushMate=null
 chase=ambushChase;ambushChase=null;enemyFire=1.4
 say('SECOND MELEE FIGHTER   /   INBOUND')
 }
 }
 if(!drill&&!alpine&&!ambushDone&&!e&&free>4&&-p.z>=3450)spawnMeleeAmbush()
 if(!drill&&!(alpine&&summit.active)&&!e&&free>(alpine?12:4)&&index<(alpine?3:7)&&-p.z>=(alpine?[350,2550,4880]:[350,1120,2070,2970,3890,4870,5850])[index]){
 chase=new Pursuit()
 e=foes[alpine&&index===1?9:index];index++;e.pattern=0;e.dodgeAt=0;e.visible=true;e.position.set(alpine?p.x:center(-p.z+155),alpine?p.y:shelf(-p.z+155)+24,p.z-155);enemyFire=2
 if(e.rammer)say('MELEE FIGHTER   /   INBOUND')
 if(e.aggressive)say('AGGRESSIVE FIGHTER   /   PROJECTILE DUEL')
 }
 if(e){
 let r=e.position
 if(leaving>0){
 leaving-=dt
 r.z-=dt*72
 r.x=T.MathUtils.damp(r.x,center(-r.z),3,dt)
 r.y=T.MathUtils.damp(r.y,bed(-r.z)+20,3,dt)
 combat(dt,false)
 if(leaving<=0&&e)e.skip=true
 return
 }
 const d=p.distanceTo(r)
 if(approaching(dt,d)){
 change('intro');return
 }
 combat(dt,d<145)
 }else combat(dt,false)
 }else{
 // Decelerate along the shared heading. Ease out of a dive and carry
 // climbs longer. A small lift after contact leaves room for recoil.
 if(!drill){
 if(mode==='intro'){
 drift.x=T.MathUtils.damp(drift.x,carryVelocity.x,3,dt)
 drift.z=T.MathUtils.damp(drift.z,carryVelocity.z,3,dt)
 }else{
 const horizontal=Math.hypot(drift.x,drift.z)
 const factor=T.MathUtils.damp(horizontal,Math.min(horizontal,18),1.35,dt)/Math.max(.001,horizontal)
 drift.x*=factor;drift.z*=factor
 }
 const rise=Math.max(0,4-duelLift)*1.8
 drift.y=T.MathUtils.damp(drift.y,rise,drift.y<0?10:3,dt)
 duelX+=drift.x*dt;duelLift+=drift.y*dt
 }
 cruise=-drift.z
 speed=Math.hypot(cruise,drift.x+pilot.v.x,drift.y+pilot.v.y)
 if(air.rescue>0&&mode!=='slam'){
 duelLift+=air.launchSpeed*air.rescue/2.6*dt
 air.rescue=Math.max(0,air.rescue-dt)
 }
 const dz=drill?0:dt*cruise
 p.z-=dz;e.position.z-=dz
 if(ambushMate)ambushMate.position.z-=dz
 for(const b of shots){b.m.position.z-=dz;for(const q of b.history??[])q.z-=dz}
 for(const a of sparks)a.v.z-=dz
 for(const a of pulses)a.v.z-=dz

 if(!drill&&mode!=='slam'&&(alpine&&-p.z>=6440||obstructed(p,e.position,pilot,rival,cruise,ships.hulls,ships.raiders,duelX,duelY,duelLift,drift))){
 leaving=2.2;locked=false;change('flight');say('OBSTACLE  /  DUEL BROKEN');return
 }
 duel(dt,x,y)
 }
}

const amber='#ffbf63',ice='#78fff0',red='#ff7553'
function label(t,x,y,c='white',size=14,align='center'){
 g.textAlign=align;g.fillStyle=c;g.font='bold '+Math.round(size*1.12)+'px monospace';g.fillText(t,x,y)
}
function bar(x,y,w,v,c){
 g.fillStyle='#05181bd9';g.fillRect(x,y,w,12);g.fillStyle=c;g.fillRect(x,y,w*clamp(v/100,0,1),10)
}
function project(v){
 let a=v.clone().project(cam)
 return [(1+a.x)*W/2,(1-a.y)*H/2,a.z]
}
function lockColor(target){
 if(!keys.track)return 'rgba(190,198,205,.56)'
 return rack.marks.includes(target)?'#51ff88':red
}
function targetRing(v,c,size){
 // An acquiring or marked target gets a single animated ring in the HUD.
 if(keys.track&&(rack.focus?.position===v||rack.marks.some(t=>t.position===v)))return
 ring(v,c,size*3)
}
function ring(v,c,size){
 let [x,y,z]=project(v);if(z>1)return
 g.strokeStyle=c;g.lineWidth=2
 for(let i=0;i<4;i++){g.beginPath();g.arc(x,y,size,i*1.57+.2,i*1.57+1.35);g.stroke()}
}
function drawDuelReticle(){
 const aim=duelAim()
 const [px,py]=project(p)
 const [ax,ay]=project(p.clone().addScaledVector(aim,3))
 if(!padActive&&!duelCursor){
  duelCursor={x:clamp(ax,0,W),y:clamp(ay,0,H)}
 }
 const x=padActive?clamp(ax,12,W-12):duelCursor.x
 const y=padActive?clamp(ay,12,H-12):duelCursor.y
 g.save();g.lineWidth=2;g.strokeStyle=ice;g.shadowColor='#081018';g.shadowBlur=4
 g.translate(x,y)
 for(let i=0;i<4;i++){
  g.rotate(Math.PI/2);g.beginPath();g.moveTo(7,0);g.lineTo(14,0);g.stroke()
 }
 g.beginPath();g.arc(0,0,3,0,Math.PI*2);g.stroke()
 g.restore()
 if(mode==='close'){
  const dir=p.wind?new T.Vector3(p.wind.x,p.wind.y,0):strikeDirection(pilot.v,aim)
  const [sx,sy]=project(p.clone().addScaledVector(dir,2.8))
  g.save();g.strokeStyle=amber;g.lineWidth=2;g.setLineDash([5,4])
  g.beginPath();g.moveTo(px,py);g.lineTo(sx,sy);g.stroke();g.setLineDash([])
  g.translate(sx,sy);g.rotate(Math.atan2(sy-py,sx-px))
  g.beginPath();g.moveTo(-9,-5);g.lineTo(0,0);g.lineTo(-9,5);g.stroke();g.restore()
 }
}
function activeHazardWarnings(flight,visibleShots){
 const notices=[]
 const add=(priority,title,action,urgent=false,progress)=>notices.push({priority,title,action,urgent,progress})
 const dodge=padActive?'LB / RB':'Q / E'
 const boostKey=padActive?'L3':'SHIFT'
 const movement=flight?air.v:pilot.v
 let missileTime=Infinity,pirateTime=Infinity,fireTime=Infinity
 for(const b of visibleShots){
  if(!b.bad||b.evaded||b.ttl<=b.life)continue
  const offset=b.m.position.clone().sub(p),distance=offset.length()
  if(distance>(flight?310:17))continue
  const relative=b.v.clone().multiplyScalar(b.rate||0).sub(movement)
  const t=clamp(-offset.dot(relative)/Math.max(.001,relative.lengthSq()),0,2.5)
  const miss=offset.clone().addScaledVector(relative,t).length()
  if(b.homing){
   const eta=distance/Math.max(1,b.rate||50)
   if(eta<2.8||miss<(flight?35:2.5)){
    if(b.pirate)pirateTime=Math.min(pirateTime,eta)
    else missileTime=Math.min(missileTime,eta)
   }
  }else if(miss<(flight?8:1.1)&&t<1.8)fireTime=Math.min(fireTime,t)
 }
 if(missileTime<Infinity)add(120,'MISSILE INBOUND','DODGE '+dodge+'  /  CHANGE DIRECTION',true,missileTime/2.8)
 if(pirateTime<Infinity)add(pirateTime<1.5?115:90,'PIRATE ROCKET SALVO','STRAFE OR DODGE '+dodge,pirateTime<1.2,pirateTime/2.8)
 if(fireTime<Infinity)add(fireTime<.8?112:79,'INCOMING ROUNDS','CHANGE COURSE OR DODGE '+dodge,fireTime<.8,fireTime/1.8)
 if(!flight)return notices.sort((a,b)=>b.priority-a.priority)
 const floor=stage===3?city.height(p.x,p.z):alpine?elevation(p.x,-p.z):bed(-p.z)
 const altitude=p.y-floor
 const fallTime=altitude/Math.max(1,-air.v.y)
 const landing=p.clone().addScaledVector(air.v,Math.min(2.3,fallTime))
 const wallApproach=stage===3?city.solid(landing):alpine?
  slope(landing.x,-landing.z).y<.84:
  landing.x<wall(-landing.z,landing.y-bed(-landing.z),-1)+3||landing.x>wall(-landing.z,landing.y-bed(-landing.z),1)-3
 if(air.v.y<-6&&fallTime<2.3&&!air.rescue&&!air.grip&&!wallApproach)
  add(110,'GROUND IMPACT RISK','PULL UP  /  '+boostKey+' BOOST',true,fallTime/2.3)
 if(air.down)add(103,'LIFT LOST','RECOVER WITH '+boostKey+' OR REACH A GRIND SURFACE',true)
 else if(stall&&air.v.length()<11&&!air.grip&&!air.rescue)add(88,'STALL WARNING','BUILD AIRSPEED  /  AIM DOWN SLIGHTLY',true)

 if(!air.grip&&!air.rescue&&air.v.length()>22){
  const end=p.clone().addScaledVector(air.v,.85)
  const collision=stage===3?[.25,.5,.75,1].some(t=>city.solid(p.clone().lerp(end,t))):terrainHit(p,end)
  if(collision&&fallTime>=2.3)add(80,'TERRAIN AHEAD','TURN OR LINE UP A GRIND',true)
 }
 if(boss.warning)add(113,'BOSS AIR BLAST','BREAK AWAY FROM THE SHIP',true,boss.warning/.7)
 if(stage===3&&city.unleashed&&city.dragon.warning)add(114,city.dragon.warning,city.dragon.warning==='NAPALM'?'CLEAR THE BURN RING':'DODGE '+dodge,true)
 if(stage===3&&city.chainWarning)add(117,'CHAIN SLAM','STRAFE OUT OF THE SWING',true)
 if(stage===3&&city.warning)add(92,'ARROW STORM','BREAK AWAY FROM THE VOLLEY',true)
 if(alpine&&[...mountainside.yeti,...summit.guards].some(a=>a.hp&&a.leap&&!a.leap.hit&&a.position.distanceTo(p)<220))
  add(116,'YETI LEAP','BREAK SIDEWAYS  /  DODGE '+dodge,true)
 if(raid.warning)add(91,raid.target.napalm?'NAPALM RUN INCOMING':'BOMBERS INCOMING',
  'STRAFE CLEAR  /  '+raid.warning.toFixed(1)+'S TO RELEASE',true,raid.warning/raid.duration)
 if(raid.fire>0)add(86,'BURNING NAPALM','CLIMB ABOVE THE FIRE AND SMOKE',true)
 if(stage===1&&!boss.active&&lakes.some(d=>-p.z>=d-420&&-p.z<=d+lakeLength))
  add(66,'DOWNDRAFT LAKE','STICK TO THE SHIPS  /  GRIND TO CROSS')
 if(state.downdraft>.12)add(85,'WALL DOWNDRAFT','STEER TOWARD THE FREIGHTER',true)
 if(alpine&&air.snow>.4)add(57,'SNOWDRIFT','AERO LIFT REDUCED  /  MOVE CLEAR')
 if(stage===3&&watch?.alert)add(112,'SEARCHLIGHT   /   '+watch.alert.toFixed(1)+' S','LEAVE THE BEAM  •  RAIDERS INBOUND',true)
 if(stage===3&&cityGuard.warning>0)add(64,'WAVE INCOMING','CITY DEFENCES AHEAD')
 if(stage===3&&cityRaid.active){
 const count=cityRaid.units.filter(u=>u.hp>0).length
 if(count)add(74,cityRaid.pass===2?'BOMBERS RETURNING':count===10?'TEN BOMBERS INBOUND':count+' BOMBERS ACTIVE','WATCH FOR FALLING BOMBS')
 }
 if(e&&chase.warning&&!leaving)add(75,'DUEL APPROACH','HOLD '+(padActive?'B':'R')+' TO AVOID',false,chase.warning/warningTime)
 return notices.sort((a,b)=>b.priority-a.priority)
}
function render(dt){
 const flight=mode==='flight',title=!menu.hidden&&menu.innerText.includes('RAIDER')
 if(flight)pips.sample([e,ambushMate,...targets,...mountainside.drones,...cityGuard.units,...(watch?.units||[]),...cityRaid.units],dt)
 let back=Math.max(10,14*H/W)
 const boarding=mode==='train'||mode==='launch'
 if(boarding)rail.camera(cam,p,time,mode==='launch',title)
 else if(title){cam.position.set(-.85,18.88,1.64);cam.lookAt(-.85,18,0)}
 else if(flight)air.camera(cam,p,dt,preferences,state.turbo)
 else{
 cam.fov=T.MathUtils.damp(cam.fov,mode==='range'?76:65,5,dt)
 cam.updateProjectionMatrix()
 const rivalPos=e?.position??p
 if(mode==='range'){
 const separation=e?.position.distanceTo(p)||0
 // Fit both discs with space for their silhouettes and projectile trails.
 const halfFov=Math.tan(76*Math.PI/360),aspect=W/H
 const dx=Math.abs((e?.position.x??p.x)-p.x),dy=Math.abs((e?.position.y??p.y)-p.y)
 back=Math.max(back,15,16*H/W,(dx*.58+2)/(halfFov*aspect),(dy*.58+2)/halfFov)
 }
 const weight=mode==='intro'?0:1
 focusX=T.MathUtils.damp(focusX,clamp((p.x+rivalPos.x)*(mode==='range'?.5:.22),mode==='range'?-20:-1.7,mode==='range'?20:1.7)*weight,4,dt)
 focusY=T.MathUtils.damp(focusY,4.5+clamp((p.y+rivalPos.y-9)*(mode==='range'?.5:.2),mode==='range'?-20:-1,mode==='range'?20:1)*weight,4,dt)
 zoom=T.MathUtils.damp(zoom,weight*clamp((dist(p,rivalPos)-6)*.22,-1.35,1.4),3.2,dt)
 const focusZ=mode==='range'?(p.z+rivalPos.z)*.5:p.z
 cam.position.set(focusX,focusY+.9,focusZ+back+zoom)
 cam.lookAt(focusX,focusY,focusZ)
 if(mode==='slam'){
 const tilt=T.MathUtils.smootherstep(time,0,.55)
 const liftOff=T.MathUtils.smootherstep(time,1.14,1.7)
 const y=T.MathUtils.lerp(focusY,p.y,tilt)
 cam.position.set(focusX*(1-tilt),y+.9+tilt*(6-liftOff*4),p.z+back+zoom)
 cam.lookAt(focusX*(1-tilt),y-tilt,p.z)
 }
 }
 if(transition>0){
 transition=Math.max(0,transition-dt)
 const blend=T.MathUtils.smootherstep(transition,0,.8)
 // Interpolate the arm in camera space, so even a backwards approach
 // orbits the disc instead of cutting straight through it.
 const arm=cam.position.sub(p).applyQuaternion(cam.quaternion.clone().invert())
 arm.lerp(viewOffset.clone().applyQuaternion(viewRotation.clone().invert()),blend)
 cam.quaternion.slerp(viewRotation,blend)
 cam.position.copy(arm).applyQuaternion(cam.quaternion).add(p)
 }
 valley.position.set(flight||boarding?0:-duelX,flight||boarding?0:-planeY(),0)
 if(flight){
 const desired=cam.position.clone(),probe=p.clone()
 for(let i=1;i<=12;i++){
 probe.lerpVectors(p,desired,i/12)
 if(stage===3&&city.solid(probe)||stage!==3&&separate(probe,null,ships,.22)||alpine&&probe.y<elevation(probe.x,-probe.z)+.19){
 cam.position.lerpVectors(p,desired,(i-1)/12)
 break
 }
 }
 }
 powers.draw(air,p);player.scale.setScalar(mode==='train'?.56:1)
 player.rotation.order='ZXY'
 player.rotation.x=flight?Math.atan2(air.v.y,Math.hypot(air.v.x,air.v.z))*.6:0
 player.rotation.z=boarding?(trainState.bank||0):roll>0?rollDir*roll*15.708:flight?air.bank:clamp(-pilot.v.x*.025+pilot.spin,-1.1,1.1)
  player.rotation.y+=dt*10
 for(let m of foes){m.rotation.y-=dt*9;m.rotation.z=flight?.24*Math.sin(run*3):clamp(-rival.v.x*.025+rival.spin,-1.1,1.1)}
 if(valley.visible&&!alpine)ships.update(p,run,menu.hidden?0:dt)
 spin(air,p,run,flight&&menu.hidden,audio,preferences.lines)
 drawEffects(p,air,run,stage!==3&&flight&&!title,menu.hidden?0:dt)
 const dark=stage===3&&city.night
 sun.intensity=dark?.32:2.3;scene.environmentIntensity=dark?.14:.68
 scene.children[0].isHemisphereLight&&(scene.children[0].intensity=dark?.38:1.36)
 if(alpine){
 mountainside.draw(p,run,air)
 scene.fog.color.setHex(0xaacbe6);scene.fog.density=.00069+.00068*(air.snow||0)
 }
 if(mode==='train')scene.fog.density=.011
 if(shake>0&&preferences.shake){
 cam.position.x+=shake*Math.sin(run*165)
 cam.position.y+=shake*.7*Math.sin(run*128)
 }
 contrails.draw()
 const chaseShot=followSalvo(cam,shots,flight&&keys.v&&menu.hidden,dt,q=>stage===3?city.solid(q):alpine?q.y<elevation(q.x,-q.z):q.y<bed(-q.z)||q.x<wall(-q.z,q.y-bed(-q.z),-1)||q.x>wall(-q.z,q.y-bed(-q.z),1))
 cam.updateMatrixWorld()
 projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
 view.setFromProjectionMatrix(projection)
 drawShots(shots,cam,view)
 if(valley.visible){
 localEye.copy(cam.position).sub(valley.position)
 projection.makeTranslation(valley.position).premultiply(cam.matrixWorldInverse).premultiply(cam.projectionMatrix)
 view.setFromProjectionMatrix(projection)
 for(const m of valley.children)if(m.userData.land){
 if(!m.geometry.boundingBox)m.geometry.computeBoundingBox()
 m.visible=view.intersectsBox(m.geometry.boundingBox)
 }
 ships.detail(localEye)
 if(alpine)mountainside.visibility(view,cam)
 }
 if(city.root.visible){city.visibility(cam.position,view);cityGuard.draw(view)}
 skyCam.projectionMatrix.copy(cam.projectionMatrix)
 skyCam.quaternion.copy(cam.quaternion)
 speedFX.begin(cam,air,preferences,dt,state.turbo,flight&&menu.hidden&&!transition,chaseShot,dark&&menu.hidden?watch:null)
 renderer.clear()
 renderer.render(skyScene,skyCam)
 renderer.clearDepth()
 renderer.render(scene,cam)
 if(flight)speedFX.finish(cam,chaseShot?.m||player,[player,e,ambushMate,...(valley.visible?ships.raiders.map(r=>r.group).concat(targets.map(t=>t.model)):[]),...shots.filter(b=>b.snow).map(b=>b.m),boss.active?boss.ship:null])
 g.clearRect(0,0,W,H)
 if(!menu.hidden)return
 if(flight&&preferences.lines)speedFX.streaks(g,W,H)
 if(boarding){
 if(flash>0){g.fillStyle='rgba(255,213,135,'+Math.min(1,flash*6)+')';g.fillRect(0,0,W,H)}
 g.shadowColor='#04171c';g.shadowBlur=5
 g.fillStyle='#091d24cc';g.fillRect(W/2-171,13,342,54)
 label('BRASS EXPRESS',W/2,36,amber,15)
 if(mode==='train'&&trainState.picked<0){
 label(-p.z<33?'W / S  FLY    A / D  STRAFE    SPACE / C  HEIGHT':'FLY THROUGH A RING IN CAR 2',W/2,59,'white',12)
 guns.forEach(([name,sub],i)=>{
 const selected=trainState.lane===i,x=W*(.5+(i-1)*.275),y=H-72
 g.fillStyle=selected?'#152f36f5':'#0a191ccc'
 const w=Math.min(218,W*.26)
 g.fillRect(x-w/2,y-26,w,63)
 const c=[ice,amber,'#dfafff'][i]
 g.fillStyle=c;g.fillRect(x-w/2,y-26,w,selected?5:1)
 label((selected?'◆ ':'')+name.toUpperCase(),x,y,c,Math.min(15,W/60))
 label(sub,x,y+22,'white',12)
 const gate=rail.gates[i].position
 const [u,v]=project(gate)
 if(p.z-gate.z>4&&-p.z>32&&project(gate)[2]<1){
 g.strokeStyle=c;g.beginPath();g.moveTo(x,y-26);g.lineTo(u,v+8);g.stroke()
 }
 })
 }else if(mode==='launch')label('SMOKESTACK LAUNCH',W/2,H-50,ice,16)
 if(mode==='train'&&trainState.picked>=0&&p.z>-112){
 label(p.z>-96?'SELECT TOP COLOR':'SELECT RING COLOR',W/2,59,ice,12)
 for(const gate of rail.paintGates){
 if(!gate.visible||p.z<-110)continue
 const [x,y,depth]=project(gate.position)
 if(depth<1&&x>65&&x<W-65&&y>60&&y<H-45){
 if(p.z-gate.position.z>10)continue
 g.fillStyle='#0a1c21df';g.fillRect(x-34,y-10,68,20)
 label(gate.userData.label.split(' ')[1],x,y+4,gate.userData.color,11)
 }
 }
 }
 if(mode==='train'){
 if(preferences.hints){
 const lines=['YOUR HEALTH IS YOUR LIFT','YOUR LIFT IS YOUR HEALTH','YOU LOSE YOUR LIFT, YOU FALL AND FAIL','BE THE INVADERS','UPDRAFTS ARE YOUR NEIGHBOR','GRIND OUR GREEN FREIGHTERS','OVER AND OUT, DISC RAIDER']
 label(lines[Math.floor(time/2.4)%lines.length],W/2,H*.16,ice,16)
 }
 const car=clamp(1+Math.floor((8-p.z)/41),1,4)
 g.fillStyle='#091d24cc';g.fillRect(W-192,15,176,24)
 label((car===4?'LOCOMOTIVE':'CAR '+car+' / 3')+'   ·   '+Math.round(trainState.speed||0)+' m/s',W-24,31,ice,11,'right')
 if(trainState.blocked)label('CLEAR THE OBSTACLE   /   S TO BACK UP',W/2,H*.7,amber,13)
 if(trainState.picked>=0&&p.z<=-112)label(car===4?'FLY INTO THE FIREBOX':'AIM THROUGH THE NEXT DOOR',W/2,58,ice,12)
 }
 g.shadowBlur=0;return
 }
 // Canvas trails and impact sprites need the same occlusion as the 3D
 // objects. Do not draw a shot's tail across the near side of a ridge.
 const occluded=v=>flight&&alpine&&terrainHit(cam.position,v.clone().lerp(cam.position,.001))
 const visibleShots=flight&&alpine?shots.filter(b=>!occluded(b.m.position)&&(!b.history?.length||!occluded(b.history[0]))):shots
 trails(g,visibleShots,project)
 pulses=pulses.filter(event=>run-event.born<event.duration)
 g.save()
 g.globalCompositeOperation='lighter'
 for(const event of pulses){
 const [x,y,z]=project(event.v)
 if(z>=1||z<0||occluded(event.v))continue
 const age=(run-event.born)/event.duration
 const radius=event.size*(.18+Math.sqrt(age)*.82)
 g.strokeStyle=event.tint;g.fillStyle=event.tint
 g.lineWidth=1+3*(1-age);g.globalAlpha=(1-age)**2
 g.beginPath();g.arc(x,y,radius,0,Math.PI*2);g.stroke()
 const glow=g.createRadialGradient(x,y,0,x,y,radius)
 glow.addColorStop(0,'white');glow.addColorStop(.24,event.tint);glow.addColorStop(1,'transparent')
 g.fillStyle=glow;g.fill()
 if(event.chaff){
 g.fillStyle=event.tint
 for(let i=0;i<16;i++){
 const a=i*2.4+age,r=radius*(.7+i%5*.24)
 g.fillRect(x+Math.cos(a)*r,y+Math.sin(a)*r,2+i%3,2)
 }
 }
 }
 g.restore()
 if(rescueFlash>0){g.fillStyle='rgba(255,25,35,'+(rescueFlash*.65)+')';g.fillRect(0,0,W,H)}
 if(flash>0){g.fillStyle='rgba(255,223,155,'+flash*4+')';g.fillRect(0,0,W,H)}
 if(mode==='close'){
 for(const [body,pos,color] of [[pilot,p,ice],[rival,e.position,red]]){
 if(body.v.length()<10)continue
 const [x,y]=project(pos)
 const [u,v]=project(pos.clone().addScaledVector(body.v,-.115))
 const streak=g.createLinearGradient(x,y,u,v)
 streak.addColorStop(0,color);streak.addColorStop(1,'transparent')
 g.strokeStyle=streak;g.lineWidth=body.active?8:4
 for(let j=-1;j<=1;j++){
 g.beginPath();g.moveTo(x,y+j*6);g.lineTo(u,v+j*12);g.stroke()
 }
 }
 if(shake>0){
 const [x,y]=project(p.clone().lerp(e.position,.5))
 g.save();g.globalAlpha=Math.min(1,shake*4);g.strokeStyle='#fff0a6'
 g.lineWidth=shake*14;g.beginPath();g.ellipse(x,y,Math.max(2,150-shake*400),Math.max(2,90-shake*230),run,0,Math.PI*2);g.stroke();g.restore()
 }
 }
 if(mode==='slam'&&slamStart.landed){g.fillStyle='#fff089';g.fillRect(W/2-7,0,14,project(e.position)[1])}
 for(let a of sparks){
 a.life-=dt;a.d.y-=dt*15
 let [x,y,z]=project(a.v);a.v.addScaledVector(a.d,dt)
 let [u,v,z2]=project(a.v)
 if(z>=.99||z2>=.99)continue
 g.strokeStyle=a.tint||(a.life>.24?'#fffbcb':'#ffac2f');g.lineWidth=3;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
 }
 sparks=sparks.filter(a=>a.life>0)
 g.shadowColor='#001215';g.shadowBlur=5
 for(let m of foes)if(m.visible&&p.distanceTo(m.position)<480){
 let [x,y,depth]=project(m.position)
 if(depth>=1||flight&&alpine&&terrainHit(p,m.position))continue
 if(m!==e||flight)targetRing(m.position,lockColor(m),m===rack.focus?29:20)
 if(m===e||m===ambushMate){
 bar(x-32,y-36,64,m.hp/m.max*100,red)
 if(flight)label((m.rammer?variantName('rammer','MELEE FIGHTER'):variantName('fighter','DISC FIGHTER'))+'  /  '+Math.ceil(p.distanceTo(m.position))+' m',x,y+40)
 }
 }
 if(e)for(let a of [p,e.position])if(a.wind){
 let [x,y]=project(a),w=a.wind
 for(let i=0;i<24;i++){
 let radius=20+130*w.t
 g.fillStyle=a===p?ice:red;g.fillRect(x+radius*Math.sin(i*7+time*9),y+radius*Math.cos(i*7+time*9),4,4)
 }
 label(Math.abs(w.x)>Math.abs(w.y)?(w.x>0?'▶':'◀'):(w.y>0?'▲':'▼'),x+w.x*60,y-w.y*60,amber,26)
 }
 if(mode==='close'){
 let advantage=p.y-e.position.y
 label(pilot.brace>3?'REVERSE  /  STRIKE NOW':advantage>1?'HIGH GROUND  +'+Math.round(advantage*5):advantage< -1?'CLIMB  /  W':'EVEN',W/2,H-36,advantage< -1?red:ice,13)
 }
 const incoming=visibleShots.filter(b=>b.bad&&b.homing&&!b.pirate&&b.ttl>b.life).sort((a,b)=>a.ttl-a.life-(b.ttl-b.life))[0]
 let warn=incoming||visibleShots.find(b=>b.pirate&&b.ttl>0)
 g.shadowBlur=4
 
 const stageText=stage===3?(city.night?'III CITY AFTER DARK':'III FLOATING CITY'):boss.active?'CROWN / '+boss.remaining+' GUNS':alpine?'II FROSTFANG PASS':'I GILDED CANYON'
 const progress=stage===3?(city.returning?city.progress:-p.z/2460):boss.active?boss.remaining*(boss.phase===3?.0625:.25):-p.z/7000
 const cost=xpFloor(level+1)-xpFloor(level),earned=clamp(xp-xpFloor(level),0,cost)
 const xpText=drill?'PRACTICE / ESC':'LV '+level+'   '+earned+'/'+cost+' XP'
 let status=warn?(warn.pirate?'PIRATE SALVO  /  STRAFE':warn.ttl-warn.life<=1?'EVADE NOW   Q / E':'MISSILE LOCKED ON YOU'):note>0?msg:flight?(air.grip?'GRIND   '+air.chain.toFixed(1)+'s   + BOOST':stall?'STALL  /  AIM DOWN + W':state.wind?'UPDRAFT':run<7?'MOUSE  AIM    W S  THRUST    A D  STRAFE    SHIFT  BOOST    SPACE  LIFT':e?'LMB FIRE   /   RMB LOCK':''):edge>0?'BREAK AWAY  '+Math.floor(edge*400)+'%':mode==='range'?(ready()?'RETURN TO CENTER  /  SUPLEX':'LMB FIRE    CENTER  MELEE    HOLD R  FLEE'):mode==='slam'?'SUPLEX':mode==='intro'?'CLASH':'LMB STRIKE    RMB MOMENTUM DODGE    HOLD EDGE  RANGE    HOLD R  FLEE'
 if(flight){
 const alt=stage===3?p.y-city.height(p.x,p.z):p.y-(alpine?elevation(p.x,-p.z):bed(-p.z))
 const flow=air.weather.flow
 const lateral=flow.x*Math.cos(air.yaw)+flow.z*Math.sin(air.yaw)
 const ahead=flow.x*Math.sin(air.yaw)-flow.z*Math.cos(air.yaw)
 g.save()
 g.translate(35,H-175)
 g.rotate(Math.atan2(lateral,ahead))
 g.strokeStyle=flow.length()>10?amber:ice;g.lineWidth=2.3
 g.beginPath();g.moveTo(0,10);g.lineTo(0,-10);g.moveTo(-6,-3);g.lineTo(0,-10);g.lineTo(6,-3);g.stroke()
 g.restore()
 label('WIND  '+flow.length().toFixed(1)+' m/s',55,H-171,flow.length()>10?amber:ice,12,'left')
 label('AERO LIFT  '+air.liftG.toFixed(2)+' g',20,H-148,air.liftG>=1?ice:amber,12,'left')

 label(Math.round(alt)+' m  AGL    '+(air.v.y>=0?'+':'')+Math.round(air.v.y)+' m/s',W-20,H-(preferences.hud==='Deco'?150:66),ice,12,'right')
 if(e&&!leaving){
 const rel=e.position.clone().sub(p)
 let [tx,ty,depth]=project(e.position)
 if(depth>1||tx<18||ty<18||tx>W-18||ty>H-18){
 const local=rel.clone().applyQuaternion(cam.quaternion.clone().invert())
 const angle=Math.atan2(-local.y,local.x)
 g.save();g.translate(W*(.5+.42*Math.cos(angle)),H*(.5+.37*Math.sin(angle)));g.rotate(angle)
 label('▶',0,5,amber,17);g.restore()
 }
 if(locked&&!flight){
 const lead=e.position.clone()
 for(let n=0;n<4;n++){
 const seconds=lead.distanceTo(p)/[tune.twin.speed,tune.scatter.speed,tune.lance.speed][primary]
 lead.copy(e.position).addScaledVector(chase.velocity,seconds)
 }
 ring(lead,ice,9)
 }
 const high=p.y-e.position.y>=tune.duel.height
 const tip=chase.diving&&chase.cue?'ALIGN   '+(chase.cue>0?'D  ▶':'◀  A'):chase.diving?'DIVE STRIKE':locked?(high?'RMB + SHIFT   DIVE STRIKE':'RMB + SHIFT   PURSUE'):'RMB   TRACK  /  F   SWITCH'
 label(tip,W/2,H-38,locked?amber:ice,14)
 }
 }
 if(flight){
 for(const r of ships.raiders)if(r.hp&&p.distanceTo(r.position)<=pirateRange&&!occluded(r.position)){
 const [x,y,z]=project(r.position)
 if(z<1){
 targetRing(r.position,lockColor(r),22)
 if(alpine||r.shield.active)label(r.shield.active?'SHIELD '+Math.ceil(r.shield.hp)+'  /  FLANK': 'CUT RIGGING BELOW',x,y+53,ice,10)
 label((keys.track&&rack.marks.includes(r)?'LOCKED':keys.track&&r===rack.focus?'LOCKING':variantName(alpine?'armored':'pirate',alpine?'ARMORED':'PIRATE'))+(r.close?' • HOSTILE':' • '+(responseTime-r.alert).toFixed(1)+'s'),x,y-32,keys.track&&rack.marks.includes(r)?lockColor(r):r.close?red:amber,11)
 bar(x-22,y+28,44,100*r.hp/r.max,red)
 }
 }
 const crossing=stage!==3&&!alpine&&lakes.find(l=>-p.z>l-155&&-p.z<l+lakeLength)
 if(crossing&&!warn&&note<=0){
 status=air.grip?'GRIND   /   BOOST':'LAKE DOWNDRAFT   /   GRIND HULL OR HOLD SHIFT'
 const hull=ships.hulls.find(o=>o.carrier&&Math.abs(-o.z-crossing-240)<30)
 if(hull&&hull.z<p.z){
 const [x,y,z]=project(hull)
 if(z<1)label('◆  GRIND   '+Math.round(p.z-hull.z)+' m',clamp(x,86,W-86),clamp(y-32,88,H-95),ice,13)
 }
 }
 if(state.downdraft>.12)status='WALL DOWNDRAFT   /   STEER TOWARD THE CARRIER'
 if(air.down)status=air.shotDown&&boost>0?'HOLD SHIFT  /  BOOST OUT OF DIVE':'STALL  /  STEER INTO A WALL'
 if(air.grip&&air.hull)status=air.hull.platform?'FLOATING WALL   + BOOST':'HULL GRIND   + BOOST'
 if(stage!==3&&!alpine&&air.above&&!warn&&!crossing&&!air.down&&note<=0)status='ABOVE RIM'
 }
 if(boss.active){
 let seen=0
 for(const gun of boss.guns)if(boss.visible(gun,p)){
 seen++
 const [x,y,z]=project(gun.position)
 if(z>1||z<0)continue
 const selected=keys.track&&balloon===gun
 targetRing(gun.position,lockColor(gun),selected?26:19)
 bar(x-19,y+24,38,gun.hp/tune.crown.hp*100,selected?ice:red)
 if(selected||gun.cool<.95)label(selected?(rack.marks.includes(gun)?'LOCKED':'LOCKING'):'FIRING',x,y-30,selected?lockColor(gun):amber,11)
 }
 status=boss.warning?'AIR BLAST  /  PULL BACK':boss.turn?(boss.phase===3?'FINAL TURN   /   16 GUNS':'TURNING   /   DOUBLE FIRE'):boss.breach?'UPDRAFT DISRUPTED   '+boss.breach.toFixed(1)+' s':seen?(boss.phase===3?'FINAL BATTERY   /   16 GUNS':boss.enraged?'DOUBLE FIRE   /   RMB LOCK GUN':'UPDRAFT ACTIVE   /   RMB LOCK GUN   ·   LMB FIRE'):'CIRCLE THE SHIP   /   ATTACK THE OTHER SIDE'
 }
 if(flight&&!boss.active)for(const t of targets){
 if(!t.hp||!t.model.visible||p.distanceTo(t.position)>(t.guard?680:t.yellow?650:425)||alpine&&terrainHit(p,t.position))continue
 const [x,y,z]=project(t.position)
 if(z>=1)continue
 const col=t===balloon?amber:t.guard?'#ff6535':t.yellow?'#ffd333':red
 if(t.bomber&&t!==balloon&&!rack.marks.includes(t)&&p.distanceTo(t.position)>65){
 const span=clamp(1160/p.distanceTo(t.position),6,18)
 g.fillStyle=col;g.fillRect(x-span,y-19,2*span*t.hp/t.max,3)
 continue
 }
 targetRing(t.position,lockColor(t),t.bomber?31:17)
 bar(x-26,y-32,52,100*t.hp/t.max,col)
 const name=variantName(t.bike?'bike':t.bomber?'bomber':species(t),t.bike?'YETI OUTRIDER':t.guard?'SUMMIT GUARD':t.bomber?(t.napalm?'NAPALM BOMBER':'BOMB CARRIER'):t.yellow?'GOLDEN YETI':'YETI')
 label(name+(t.leap?'  /  DODGE':''),x,y-43,col,11)
 }
 if(alpine&&flight){
 const climate=p.y<570?'FOOTHILLS':p.y<915?'SNOWLINE':air.snow>.65?'WHITEOUT':'HIGH PASS'
 label(Math.round(p.y)+' m ASL   /   '+climate,20,86,ice,11,'left')
 label((air.weather.flow.y>=0?'↑ ':'↓ ')+Math.abs(air.weather.flow.y).toFixed(1)+' m/s',170,H-171,ice,11,'left')
 if(summit.active){
 const remaining=summit.remaining()
 label(remaining?'THE THREE   /   '+remaining+' GUARDS':'GATE OPEN   /   FLY BETWEEN THE SPIRES',W/2,32,remaining?amber:ice,14)
 for(const [i,a] of summit.guards.entries())bar(W/2-116+80*i,42,72,100*a.hp/a.max,red)
 const jump=summit.guards.find(a=>a.hp&&a.leap&&!a.leap.hit&&a.leap.time<1.65)
 if(jump){
 const u=jump.leap.time
 const bearing=jump.position.clone().sub(p).applyQuaternion(cam.quaternion.clone().invert())
 const angle=Math.atan2(-bearing.y,bearing.x)
 g.save();g.translate(W/2,H*.5);g.rotate(angle)
 g.fillStyle=u<0?amber:red
 g.beginPath();g.moveTo(103,0);g.lineTo(87,-9);g.lineTo(91,0);g.lineTo(87,9);g.fill()
 g.restore()
 }
 if(!remaining||Math.abs(p.x)>134){
 const goal=new T.Vector3(0,grade(7000)+118,-7000)
 ring(goal,ice,32)
 }
 }
 for(const drone of mountainside.drones)if(drone.hp&&!occluded(drone.position))targetRing(drone.position,lockColor(drone),12)
 if(summit.active){
 const incoming=summit.guards.find(a=>a.hp&&a.leap&&!a.leap.hit&&a.leap.time<1.65)
 if(incoming)status=incoming.leap.time<0?'LEAP   /   GET READY':'LEAP   /   BREAK SIDEWAYS'
 else if(!summit.remaining())status=Math.abs(p.x)>134?'LINE UP WITH THE GATE':'FLY THROUGH THE OPEN PASS'
 else if(-p.z>6850)status='SEALED   /   DEFEAT THE GUARDS'
 else status='RMB  LOCK   /   Q E  ROLL'
 }
 else if(air.snow>.4&&!warn)status='SNOWDRIFT   /   AERO LIFT −'+Math.round(air.snow*tune.terrain.snow)+'%'
 }
 if(flight&&alpine){
 for(const a of mountainside.yeti)if(a.hp&&a.leap&&!a.leap.hit){
 const [sx,sy,depth]=project(a.position)
 if(depth<1&&sx>26&&sx<W-26&&sy>26&&sy<H-26)continue
 const v=a.position.clone().sub(p).applyQuaternion(cam.quaternion.clone().invert())
 const angle=Math.atan2(-v.y,v.x)
 const x=W/2+Math.cos(angle)*W*.35,y=H/2+Math.sin(angle)*H*.33
 g.save();g.translate(x,y);g.rotate(angle)
 label('▶',0,6,red,24);g.restore()
 label('YETI LEAP',x,y+22,red,13)
 }
 }
 if((raid.fire>0||raid.target.hp)&&flight&&!warn&&!air.down&&!summit.active)status=!raid.target.napalm?'BOMB RUN   /   CLIMB ABOVE THE BLAST':raid.lifted?'FIRE UPDRAFT   /   SPENT':'NAPALM   /   CLIMB ABOVE FOR LIFT'
 if(boss.active&&!boss.warning&&boss.cooldown>0)label('AIR BLAST    '+boss.cooldown.toFixed(1)+' s',W/2,86,ice,12)
 if(incoming){
 const remaining=incoming.ttl-incoming.life
 const urgent=remaining<=1
 const cue=padActive?'LB / RB':mode==='range'||mode==='close'?'RMB  /  Q E':'Q  /  E'
 status=urgent?'DODGE NOW    '+cue:'MISSILE INBOUND    '+remaining.toFixed(1)+' s'
 const [mx,my]=project(incoming.m.position)
 const ix=clamp(mx,32,W-32),iy=clamp(my,100,H-32)
 g.save();g.strokeStyle=urgent?red:amber;g.lineWidth=3
 g.beginPath();g.arc(ix,iy,19+4*Math.sin(run*16),0,Math.PI*2);g.stroke()
 label('DODGE',ix,iy-26,urgent?red:amber,12);g.restore()
 }
 if(alpine&&summit.active&&flight){g.fillStyle='#102636cc';g.fillRect(W/2-141,51,282,20)}
 if(flight&&air.grip&&!warn)status=(air.goldReady?'GOLDEN GRIND LIFT   /   +'+tune.terrain.refund+'%':air.goldSpent?'GOLDEN WINDOW PASSED':'GRIND   '+Math.round(air.v.length())+' / '+tune.terrain.goldSpeed+' m/s')+'   /   SPACE  LAUNCH'
 if(drill){
 const help=mode==='close'?'LMB  STRIKE   /   RMB  DODGE':mode==='range'?'F  WEAPON   /   LMB  FIRE   /   RMB  LOCK':drill===drills[3]?'REACH '+tune.terrain.goldSpeed+' m/s   •   SPACE  LAUNCH':'CLIMB ABOVE THE FIRE'
 if(!incoming)status=drill.toUpperCase()+'    '+wins+' W   '+losses+' L    /    T RESET'
 label(roundWait?(verdict?.color===red||lift===0?'ROUND OVER':'NEXT ATTEMPT'):help,W/2,H-82,ice,13)
 }
 const briefing=flight&&preferences.hints&&!drill&&stage===1&&run<23
 if(padActive)status=status.replaceAll('RMB MOMENTUM DODGE','LB / RB DODGE').replaceAll('LMB','RT').replaceAll('RMB','LT').replaceAll('Q / E','LB / RB').replaceAll('Q E','LB / RB').replaceAll('SHIFT','L3').replaceAll('HOLD R ','HOLD B ').replaceAll('SPACE','A')
 const hazardNotices=activeHazardWarnings(flight,visibleShots)
 if(!offer&&!hazardNotices.length&&!warn&&!stall&&(!briefing||note>0)&&stage!==3)label(status.toUpperCase(),W/2,decision?.life>0?79:64,amber,13)
 if(flight){
 if(stage===1)for(const pad of frigatePads.pads){
 if(!pad.group.visible||p.distanceTo(pad.group.position)>180)continue
 const [x,y,z]=project(pad.group.position)
 if(z<1&&x>30&&x<W-30&&y>50&&y<H-30)
 label(pad.cool>0?'FRIGATE / RECHARGING':'TRIGGER FRIGATE MISSILES',x,y-23,pad.cool>0?ice:amber,12)
 }
 let [x,y]=project(p.clone().addScaledVector(air.aim,100))
 g.strokeStyle=ice;g.lineWidth=1.4;g.beginPath();g.arc(x,y,6,0,Math.PI*2);g.stroke()
 g.fillStyle='white';g.fillRect(x-1,y-1,2,2)
 }
 if(mode==='range'&&rangeGuard)label('REPEL  /  '+rangeGuard.toFixed(1)+' S',W/2,88,ice,13)
 if(mode==='range'&&!rangeGuard)ring(new T.Vector3(0,4.5,p.z),ready()?ice:amber,42)

 if(flight||mode==='range'){
 const name=['TWIN','SCATTER','LANCE'][primary]
 label(name+(gear.filter(Boolean).length>1?'  [F]':'')+'   /   '+rack.marks.length+' of '+salvo+' LOCKED',W-20,H-(flight&&preferences.hud==='Deco'?169:flight?89:45),ice,12,'right')
 if(keys.track&&rack.marks.length>=salvo&&salvo>0)label('ALL '+salvo+' MISSILES LOCKED  /  RELEASE '+(padActive?'LT':'RMB'),W/2,H*.36,'#77ffbd',19)
 const hint=preferences.hints&&(run<9||keys.track||rack.marks.length)
 const rackY=H-(flight&&preferences.hud==='Deco'?183:flight?103:58)
 missileRack(g,W-20,rackY,salvo,1-Math.max(0,rocket)/Math.max(.001,tune.missile.reload*stats.reload),rack.marks.length,stats.specials)
 if(hint||flight&&!padActive&&shots.some(b=>b.homing&&!b.bad&&b.guided))label(hint?(padActive?'HOLD LT':'HOLD RMB')+'  /  RELEASE TO FIRE':'HOLD V  /  MISSILE CAM',W-20,rackY-34,amber,11,'right')
 if(keys.track&&rack.focus&&!rack.marks.includes(rack.focus)&&!occluded(rack.focus.position))ring(rack.focus.position,red,3*(26-7*rack.progress))
 if(flight)for(const t of new Set([rack.focus,...rack.marks,...livingTargets().filter(t=>t.lastHit!==undefined&&run-t.lastHit<3)])){
 if(!t?.hp||t.castle||t.shield||t.model?.visible===false||occluded(t.position))continue
 if(t.position.clone().sub(p).normalize().dot(air.aim)<.2)continue
 const lead=pips.predict(t,p,[tune.twin.speed,tune.scatter.speed,tune.lance.speed][primary])
 const [x,y,z]=project(t.position),[lx,ly,lz]=project(lead)
 if(z>=1||lz>=1||lx<0||lx>W||ly<0||ly>H)continue
 g.save();g.strokeStyle=ice;g.lineWidth=1.4;g.setLineDash([3,5])
 g.beginPath();g.moveTo(x,y);g.lineTo(lx,ly);g.stroke();g.setLineDash([])
 g.translate(lx,ly);g.rotate(Math.PI/4);g.strokeRect(-5,-5,10,10);g.restore()
 label('LEAD',lx+12,ly-8,ice,10,'left')
 }
 if(keys.track&&rack.progress>0)bar(W/2-31,H/2+28,62,100*rack.progress,lockColor(rack.focus))
 for(const t of new Set(rack.marks)){
 const [tx,ty,z]=project(t.position)
 if(z>=1||occluded(t.position))continue
 if(keys.track||mode==='range'||p.distanceTo(t.position)>425)ring(t.position,lockColor(t),75)
 label('◆ ×'+rack.marks.filter(r=>r===t).length,tx+82,ty,lockColor(t),12,'left')
 }
 if(primary===2&&gear[2]){
 const [cx,cy]=project(p)
 const color=charge>=1?'#ffffff':'#d89eff'
 label(charge?'RELEASE   '+Math.round(charge*100)+'%':lanceCool>0?'COOLING':'HOLD FIRE  /  CHARGE',W/2,H-72,color,12)
 bar(W/2-72,H-62,144,charge*100,color)
 if(charge){
 g.strokeStyle=color;g.lineWidth=3;g.beginPath()
 g.arc(cx,cy,30+charge*8,-Math.PI/2,charge*2*Math.PI-Math.PI/2);g.stroke()
 for(let i=0;i<14;i++){
 const a=run*4+i*2.4,r=28+((i*.61-run*2)%1+1)%1*55
 g.fillStyle=color;g.fillRect(cx+Math.sin(a)*r,cy+Math.cos(a)*r,2+charge,2+charge)
 }
 }
 }
 }
 const focusHud=flight&&!keys[' ']&&!keys.shift&&!air.down&&!stall&&!activeHazardWarnings(flight,shots).some(w=>w.urgent)&&!(stage===3&&city.active)&&!offer&&!reveal&&(air.grip&&air.v.length()>air.limit*.85||!e&&!ambushMate&&!ships.raiders.some(r=>r.hp&&r.position.distanceTo(p)<300)&&!targets.some(t=>t.hp&&t.model?.visible&&t.position.distanceTo(p)<300)&&!cityGuard.units.some(t=>t.hp&&t.position.distanceTo(p)<300)&&![...mountainside.drones,...cityRaid.units].some(t=>t.hp&&t.position.distanceTo(p)<300)&&kills>0)
 if(focusHud){
 g.save();g.translate(-12,H-150);g.scale(1.45,1.45)
 pilotHUD(g,920,250,preferences.hud,{lift:lift/liftCapacity,boost:boost/tank,slots:recoveryCapacity(),reserve,flight:true,air:air.airspeed,ground:air.groundSpeed})
 g.restore()
 }else pilotHUD(g,W,H,preferences.hud,{stageText,progress,xpText,xp:earned/cost,lift:lift/liftCapacity,boost:flight?boost/tank:energy/100,slots:recoveryCapacity(),reserve,flight,air:air.airspeed,ground:air.groundSpeed})
 if(!flight)label(Math.round(speed)+' m/s',W-20,H-20,amber,19,'right')
 if(!focusHud){
 if(mode==='close'&&e){
 for(const [disc,body,color] of [[p,pilot,ice],[e.position,rival,red]]){
 const [cx,cy]=project(disc)
 const tip=disc.clone().addScaledVector(body.v,.11)
 const [tx,ty]=project(tip)
 g.save();g.strokeStyle=color;g.lineCap='round';g.globalAlpha=.74
 g.lineWidth=3;g.beginPath();g.moveTo(cx,cy);g.lineTo(tx,ty);g.stroke()
 if(disc.wind){
 const w=disc.wind
 g.lineWidth=4;g.beginPath();g.arc(cx,cy,32,-Math.PI/2,Math.PI*(1.5-2*w.t/w.duration));g.stroke()
 if(w.t<.1)label(disc===p?'STRIKE':'DODGE',cx,cy+51,color,15)
 }
 g.restore()
 }
 }
 if(verdict){
 const {text,color,point,life}=verdict
 if(freeze>0&&mode==='close'){
 const [cx,cy]=project(point)
 g.save();g.fillStyle='#080e1c88';g.fillRect(0,0,W,H)
 g.translate(cx,cy)
 for(let j=0;j<30;j++){
 g.rotate(2.4);g.fillStyle=j%3?color:'#fffceb'
 g.beginPath();g.moveTo(15,-2);g.lineTo(64+(j*73)%160,0);g.lineTo(26,4);g.fill()
 }
 g.restore()
 }
 g.save();g.globalAlpha=Math.min(1,life*4)
 g.fillStyle='#07151ef2';g.fillRect(W/2-173,H*.21-24,346,38)
 label(text,W/2,H*.21,color,17);g.restore()
 }
 if(menu.hidden){
 if(stage===3){
 for(const u of cityRaid.units)if(u.hp>0){
 const [x,y,z]=project(u.position)
 if(z>=1||!cityGuard.clearPath(p,u.position))continue
 targetRing(u.position,lockColor(u),22)
 }
 for(const u of [...cityGuard.units,...(watch?.units||[])])if(u.hp>0&&(!u.patrol||u.position.distanceTo(p)<95||rack.focus===u)){
 const [x,y,z]=project(u.position);if(z>=1||z< -1||!cityGuard.clearPath(p,u.position))continue
 targetRing(u.position,lockColor(u),u.bike?18:12)
 bar(x-23,y-24,46,100*u.hp/u.max,red)
 label(u.kind==='bike'?'OUTRIDER':u.kind.toUpperCase(),x,y-33,amber,11)
 }
 if(city.active){
 const parts=city.parts
 for(const t of parts){
 const [x,y,z]=project(t.position)
 if(z>=1||z< -1||!cityGuard.clearPath(p,t.position))continue
 targetRing(t.position,lockColor(t),t.wing?4:6)
 if(!t.wing)bar(x-19,y-29,38,100*t.hp/t.max,red)
 }
 const delta=city.focus.clone().sub(p)
 const turn=Math.atan2(delta.dot(air.right),delta.dot(air.aim))
 const title=city.unleashed?'EMBER WYRM   /   '+parts.length+' WINGS':city.turretRound===2?'II   /   REINFORCED PARAPETS':city.returning?'I   /   THE PURSUIT':'I   /   SKY CITADEL'
 const route=city.unleashed?(parts.length?'BREAK THE WING JOINTS':'SKY CLEAR'):city.exposed?'DESTROY THE HEART':city.returning&&!city.vulnerable?'CHASE  '+Math.floor(city.progress*100)+'%   /   '+parts.length+' PARAPETS':'BREAK THE PARAPETS'
 label(title,W/2,35,amber,15)
 // Map left and right wings from the front pair outward from the centre.
 if(city.unleashed){
 g.save()
 for(const w of city.dragon.wings){
 const pair=(w.index-5)/6
 const x=W/2+w.side*(24+pair*42)-19
 g.fillStyle='#10212bea';g.fillRect(x,45,38,9)
 g.fillStyle=w.hp?amber:'#5b5050';g.fillRect(x+1,46,w.hp?36*w.hp/w.max:36,7)
 if(w.hp&&(rack.focus===w||rack.marks.includes(w))){
 g.strokeStyle=ice;g.lineWidth=2;g.strokeRect(x-1,44,40,11)
 }
 }
 g.restore()
 }else if(parts.length){
 const health=parts.reduce((sum,t)=>sum+t.hp,0)
 bar(W/2-125,46,250,100*health/(city.exposed?city.target.max:4*city.turrets[0].max),amber)
 }
 label((Math.abs(turn)>1?(turn>0?'TURN RIGHT  >  ':'<  TURN LEFT  '):'')+route+'  '+Math.round(delta.length())+' M',W/2,72,ice,13)
 }else label(p.y<410?'CLIMB TO THE CITADEL  /  '+Math.round(410-p.y)+' M ABOVE':'REACH THE INNER WALLS',W/2,66,amber,14)
 }
 if(!offer&&decision?.life>0)label(score>0?'DUEL WIN':score<0?'DUEL LOSS':'EVEN CLASH',W/2,55,score>0?'#ffd04d':red,28)
 else if(!offer&&briefing&&!raid.warning&&!warn&&!stall&&note<=0)label(['YOUR HEALTH IS YOUR LIFT','YOUR LIFT IS YOUR HEALTH','YOU LOSE YOUR LIFT, YOU FALL AND FAIL','BE THE INVADERS','UPDRAFTS ARE YOUR NEIGHBOR','GRIND OUR GREEN FREIGHTERS','OVER AND OUT, DISC RAIDER'][Math.min(6,Math.floor(Math.max(0,run-2)/3))],W/2,68,ice,15)
 if(flight){
 for(const d of powers.drafts)if(d.group.visible&&p.distanceTo(d.position)<(stage===3&&city.active?72:630)){
 const [x,y,z]=project(d.position);if(z<1&&z> -1)label(d.kind==='multi'?'MULTI-GUN  +'+Math.round(15*d.bonus)+' S':d.kind==='wings'?'ANGEL WINGS  '+(wingDuration*d.bonus).toFixed(1)+' S':Math.round(32*d.bonus)+'x MISSILE STORM',x,y-25,'#'+d.color.toString(16),15)
 }
 if(air.wings>0)label('ANGEL WINGS  '+air.wings.toFixed(1)+' S',W/2,H*.72,'#9effff',24)
 }
 if(dualTime>0)label(mode==='range'?'DUAL FIRE / SUSPENDED':'DUAL FIRE  '+Math.ceil(dualTime)+' S',W/2,raid.warning?H*.76:146,amber,15)
 }
 if(flight){
 compass(g,W,H,p,air.yaw,[e,ambushMate,...(stage===3?city.parts:[]),...cityGuard.units,...(stage===3?[...cityRaid.units,...(watch?.units||[])]:[]),...ships.raiders,...targets,...mountainside.drones,...(boss.active?boss.guns:[])],run)
 if(air.grip)grindDial(g,Math.min(W-42,W/2+Math.min(200,W*.23)),H-145,air,tune.terrain,grindLaunchPower(air)**2/(2*tune.flight.gravity))
 }
 if(mode==='intro'&&time<clashTime){
 const x=W/2,y=H*.30
 label('CLASH  /  HOLD R TO BREAK AWAY',x,y,amber,13)
 bar(x-90,y+8,180,100*(1-time/clashTime),amber)
 }
 if(menu.hidden&&(mode==='range'||mode==='close'))drawDuelReticle()
 if(menu.hidden&&padActive&&(mode==='flight'||mode==='range'||mode==='close')){
 const hint=mode==='flight'?'LT MISSILES  •  RT FIRE  •  LB / RB DODGE  •  A LIFT  •  L3 BOOST':
 mode==='range'?'RIGHT STICK FIRE  •  LT MISSILES  •  LB / RB DODGE  •  B DISENGAGE':
 'RIGHT STICK AIM / STRIKE  •  RT STRIKE  •  LB / RB DODGE  •  B DISENGAGE'
 label(hint,W/2,H-12,ice,11)
 }
 }
 if(menu.hidden){
 const alert=hazardNotices[0]
 if(alert?.urgent&&alert.title!==lastHazard&&run-hazardChime>.75){sound(690,.13,940);hazardChime=run}
 lastHazard=alert?.title??''
 drawHazardWarnings(g,W,H,hazardNotices,run,!!offer);drawKillFeedback(g,W,H,killChain)
 }
 if(!focusHud&&!offer&&!reveal)skillHUD(g,W,H,{gear,stats,power,side,vert,dualTime,wings:air.wings,reward:stage===rewardStage?canyonReward:''})
 if(reveal&&!offer)upgradeHUD(g,W,H,preferences.hud,reveal.choices,0,performance.now()/1000,reveal)
 if(offer){
 upgradeHUD(g,W,H,preferences.hud,offer.choices,offer.time,performance.now()/1000,null,offer.selected??0)
 const card=upgradeLayout(W,H,offer.choices.length)[0]
 label(padActive?'LB / RB  OR  ← / →   •   ↑ CONFIRM':'CLICK A CARD OR PRESS 1 / 2 / 3',W/2,card.y+card.h+23,ice,14)
 if(!padActive&&document.pointerLockElement&&offer.cursor){
  const {x,y}=offer.cursor
  g.save();g.fillStyle='#fff5d8';g.strokeStyle='#13252e';g.lineWidth=2
  g.beginPath();g.moveTo(x,y);g.lineTo(x+4,y+19);g.lineTo(x+9,y+12);g.lineTo(x+16,y+12);g.closePath();g.fill();g.stroke();g.restore()
 }
 }
 g.shadowBlur=0
}
start()
let last=performance.now()
renderer.setAnimationLoop(now=>{
 const elapsed=(now-last)/1000,dt=Math.min(.05,elapsed);last=now
 if(multiplayerFrame(dt,preferences,speedFX))return
 updateGamepad()
 if(menu.hidden&&!lab.open&&offer)offer.time-=elapsed-dt
 audioLab.listener(p,cam.quaternion)
 if(audio?.state==='running'&&!document.querySelector('#soundStudio'))audioLab.music(!menu.hidden&&menu.innerText.includes('RAIDER')?'Menu music':boss.active?'Boss 1 music':alpine&&summit.active?'Boss 2 music':stage===3?(city.active?'Boss 3 music':'Level 3 music'):stage===2?'Level 2 music':'Level 1 music')
 if(lab.open){lab.draw(dt);return}
 for(let left=dt;left>0&&menu.hidden;left-=1/120){
 const pausedByImpact=freeze>0
 update(Math.min(left,1/120))
 if(!pausedByImpact)for(let k in tap)delete tap[k]
 }
 if(!menu.hidden)for(let k in tap)delete tap[k]
 render(dt)
})






