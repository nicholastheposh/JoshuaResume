import {exhaust} from '../missile-flight.js'
import {arenaView} from './arena-view.js'
let scenery,contrails,grindTime=0,grindSparks=[]
import {missileRack} from '../missile-hud.js'
import {sample} from './playback.js'
const playback={},roundModels=new Map(),weapons=['Twin','Scatter','Lance']
let loadout=[0,1],equipped=[0,1],watchId
function loadoutPicker(box,title='Spawn loadout'){
 const row=document.createElement('div')
 row.style='margin:14px 0;padding:10px;background:#0d212b;border-left:3px solid #cfaa66'
 const label=document.createElement('strong');label.textContent=title;row.append(label)
 const slots=['Primary','Backup'].map((name,i)=>button(row,'',()=>{
  const next=(loadout[i]+1)%3
  if(loadout[1-i]===next)loadout[1-i]=loadout[i]
  loadout[i]=next;refresh()
 }))
 function refresh(){
  slots.forEach((b,i)=>b.textContent=(i?'Backup · ':'Primary · ')+weapons[loadout[i]]+' ↻')
 }
 refresh()
 const hint=document.createElement('div');hint.style='font:13px system-ui;color:#c9dfde'
 hint.textContent='Select each slot to cycle guns. All kits include two missile locks and bombing runs.'
 row.append(hint);box.append(row)
}
function swap(){weapon=equipped.find(w=>w!==weapon)??equipped[0]}
import {stick} from '../gamepad-controls.js'
import {compass,grindDial} from '../navigation-hud.js'
import {grindLaunchPower} from '../grind.js'
import {atmosphere} from '../sky.js'
let sky
import {renderer,disk,scene as campaign} from '../world.js'
import {pilotHUD} from '../hud-design.js'
import {shotRenderer,projectile,trails} from '../ordnance.js'
import {restoreFlight} from './shared.js'
let follow,gauges,drawShots
import * as T from 'three'
import {maps,mapId,arena,step,bombPoint,DT,VERSION,balance} from './shared.js'
import {SoloSession} from './solo.js'
import {PeerSession} from './peer.js'
let overlay,ws,scene,cam,world,disc,meshes=new Map(),id,life,seq=0,keys={},state,history=[],remote=[],acc=0,active=false,phase='',yaw=0,pitch=0,frame=0,shots=[],code='',secret='',owner='',lobby,weapon=0,publicUrl=''
let baselines=new Map(),ack=-1,currentRound=0
let windLines,windSeeds=[]
let settingsPanel=null,sensitivity=.0025,fieldOfView=66
let impacts=[],kick=0
let correction={x:0,y:0,z:0}
let local=null
const style='position:fixed;inset:0;z-index:10000;overflow:auto;background:#102530;color:#ffdc99;font:16px system-ui;'
function send(m){if(local){local.send(m);return}if(ws?.readyState===1)ws.send(JSON.stringify(m))}
function button(parent,label,fn){let b=document.createElement('button');b.textContent=label;b.style='display:inline-block;width:auto;padding:10px 18px;margin:5px;background:#234654;color:#ffe4ae;border:1px solid #bd9556;cursor:pointer';b.onclick=fn;parent.append(b);return b}
function disposeScene(){
 if(scene)document.body.prepend(renderer.domElement)
 scene?.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material]){m.map?.dispose();m.dispose()}}})
 scenery=null;playback.time=null;roundModels.clear();follow=gauges=drawShots=null;scene=null;meshes.clear();markers.clear();impacts=[];kick=0;correction={x:0,y:0,z:0}
}
function close(){keyboardMode();active=false;phase='';send({type:'leave'});local?.close?.();local=null;ws?.close();ws=null;overlay?.remove();overlay=null;settingsPanel=null;disposeScene();keys={};history=[];remote=[];baselines.clear();ack=-1;secret='';loop.last=0;document.exitPointerLock?.()}
function settings(){
 if(settingsPanel){settingsPanel.remove();settingsPanel=null;return}
 keys={};document.exitPointerLock?.()
 settingsPanel=document.createElement('div');settingsPanel.style='position:absolute;top:15%;left:35%;padding:24px;background:#142d38;border:1px solid #bd9556'
 overlay.append(settingsPanel)
 let title=document.createElement('h2');title.textContent='Flight settings';settingsPanel.append(title)
 for(const [label,min,max,step,value,set] of [
  ['Aim sensitivity',.001,.008,.0001,sensitivity,v=>sensitivity=v],
  ['Field of view',50,100,1,fieldOfView,v=>{fieldOfView=v;if(cam){cam.fov=v;cam.updateProjectionMatrix()}}]
 ]){
  let row=document.createElement('label'),input=document.createElement('input');row.style='display:block';row.textContent=label+' ';input.type='range';input.min=min;input.max=max;input.step=step;input.value=value;input.oninput=()=>set(Number(input.value));row.append(input);settingsPanel.append(row)
 }
 loadoutPicker(settingsPanel,'Next spawn')
 button(settingsPanel,'Resume',settings)
 button(settingsPanel,'Leave match',close)
}
function screen(title){overlay.replaceChildren();let box=document.createElement('div');box.style='max-width:640px;margin:3vh auto;padding:24px;border:1px solid #ad884c;background:#142d38';overlay.append(box);let h=document.createElement('h1');h.style='font:italic 800 clamp(28px,5vw,48px)/1 system-ui;letter-spacing:-.04em;margin:8px 0 18px';h.textContent=title;box.append(h);return box}
function signalBox(box,placeholder,value=''){
 const t=document.createElement('textarea');t.placeholder=placeholder;t.value=value
 t.style='display:block;width:100%;height:110px;margin:8px 0;color:#122328;background:#fff';box.append(t);return t
}
async function offerPeer(){
 const box=screen('Connect a peer'),status=document.createElement('p')
 status.textContent='Generating a direct connection offer…';box.append(status)
 try{
  const {key,signal}=await local.offer()
  status.textContent='1. Send this offer to your friend. 2. Paste their answer below.'
  const out=signalBox(box,'Offer',signal);out.readOnly=true
  button(box,'Copy offer',()=>copyText(signal,'Connection offer'))
  const answer=signalBox(box,'Paste their answer')
  button(box,'Connect',async()=>{try{await local.accept(key,answer.value);status.textContent='Connecting… Allow a few seconds.'}catch(e){status.textContent='Could not connect. Check the answer and try again. '+e.message}})
 }catch(e){status.textContent='WebRTC unavailable: '+e.message}
 button(box,'Back to lobby',()=>showLobby(lobby))
}
function joinPeer(name,mode){
 local=new PeerSession(name,mode,receive)
 const box=screen('Join a peer'),status=document.createElement('p')
 status.textContent='Paste the host’s offer, then send your answer back to the host.';box.append(status)
 const offer=signalBox(box,'Host offer')
 button(box,'Create answer',async()=>{
  try{
   const answer=await local.answer(offer.value)
   const out=signalBox(box,'Your answer',answer);out.readOnly=true
   button(box,'Copy answer',()=>copyText(answer,'Connection answer'))
   status.textContent='Send the answer to the host. Keep this page open.'
  }catch(e){status.textContent='Invalid offer or WebRTC unavailable. '+e.message}
 })
 button(box,'Back',()=>{close();menu()})
}
function menu(){active=true;overlay=document.createElement('div');overlay.style=style;document.body.append(overlay);let box=screen('Disc Raider • Multiplayer')
 let name=document.createElement('input');name.placeholder='Pilot name';name.value='Pilot';box.append(name)
 let mode=document.createElement('select');for(let m of ['deathmatch','elimination']){let o=document.createElement('option');o.value=m;o.textContent=m;mode.append(o)}box.append(mode)
 const map=document.createElement('select')
 map.setAttribute('aria-label','Arena')
 for(const [id,title] of Object.entries(maps))map.add(new Option(title,id))
 const label=document.createElement('label');label.style='display:block;margin:14px 0'
 label.append('Arena  ',map);box.append(label)
 const desc=document.createElement('div');desc.style='font:14px system-ui;color:#bceadb'
 desc.textContent='Green updrafts restore lift. Blue Angel Wings give 3.6 seconds of free flight.'
 box.append(desc)
 loadoutPicker(box)
 let intro=document.createElement('p');intro.textContent='Direct Wi-Fi play needs no server. One player hosts in their browser. Exchange an offer and answer for each friend.';box.append(intro)
 button(box,'Host Wi-Fi / P2P',()=>{local=new PeerSession(name.value,mode.value,receive,map.value);local.initHost()})
 button(box,'Join Wi-Fi / P2P',()=>joinPeer(name.value,mode.value))
 let opponents=document.createElement('select')
 for(let i=1;i<=7;i++){let o=document.createElement('option');o.value=i;o.textContent=i+' practice opponent'+(i===1?'':'s');opponents.append(o)}
 box.append(opponents)
 button(box,'Solo test (offline)',()=>{
  ws?.close();ws=null;keys={};local=new SoloSession(Number(opponents.value),mode.value,receive,map.value)
 })
 const advanced=document.createElement('details'),summary=document.createElement('summary')
 summary.textContent='Optional Node server connection';advanced.append(summary);box.append(advanced)
 let room=document.createElement('input');room.placeholder='Room code';room.value=new URL(location.href).searchParams.get('room')||'';advanced.append(room)
 let endpoint=document.createElement('input');endpoint.placeholder='Server URL';endpoint.value=globalThis.DISC_RAIDER_WS||((location.protocol==='http:'||location.protocol==='https:')?(location.protocol==='https:'?'wss://':'ws://')+location.host+'/pvp':'ws://127.0.0.1:8080/pvp');advanced.append(endpoint)
 let status=document.createElement('p');advanced.append(status)
 let help=document.createElement('p');help.textContent='This option requires npm run multiplayer on a host machine.';advanced.append(help)
 function connect(type){ws?.close();let socket
 try{socket=new WebSocket(endpoint.value);ws=socket}catch{status.textContent='Invalid server address';return}
 status.textContent='Connecting to '+endpoint.value+'…'
 const timeout=setTimeout(()=>{if(socket.readyState===0){status.textContent='Connection timed out. Start npm run multiplayer or check the server address.';socket.close()}},6000)
 socket.onopen=()=>{clearTimeout(timeout);if(ws===socket)send({type,version:VERSION,name:name.value,map:map.value,mode:mode.value,code:type==='resume'?code:room.value.trim().toUpperCase(),secret})}
 socket.onerror=()=>{if(ws===socket)status.textContent='Cannot reach the server. Start npm run multiplayer or check the server address.'}
 socket.onmessage=e=>{if(ws===socket)receive(JSON.parse(e.data))}
 socket.onclose=()=>{clearTimeout(timeout);if(!active||ws!==socket)return;ws=null
  if(phase==='match'&&secret){let b=screen('Connection lost');button(b,'Reconnect',()=>connect('resume'));button(b,'Back',close)}
  else status.textContent='Server connection failed or closed. Start npm run multiplayer and check the address above.'
 }
 }
 button(advanced,'Host lobby',()=>connect('create'));button(advanced,'Join lobby',()=>connect('join'));if(secret)button(advanced,'Reconnect',()=>connect('resume'));button(box,'Back',close)
 if(room.value)advanced.open=true
}
function copyText(text,label){if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).catch(()=>prompt(label,text));else prompt(label,text)}
function showLobby(m){lobby=m;if(m.phase==='match')return;phase='lobby';let box=screen('Lobby '+m.code)
 box.append(maps[mapId(m.map)]+' • '+m.mode)
 for(const p of m.players){let line=document.createElement('p');line.textContent=p.name+(p.id===m.owner?' • Host':'')+(p.ready?' • Ready':' • Waiting');box.append(line)}
 let link=new URL(publicUrl||location.href);link.searchParams.set('room',m.code)
 if(local instanceof PeerSession){
  if(local.host)button(box,'Add Wi-Fi peer',offerPeer)
 }else{
  button(box,'Copy code',()=>copyText(m.code,'Room code'))
  button(box,'Copy invite',()=>copyText(link.href,'Invite link'))
 }
 loadoutPicker(box)
 button(box,'Ready',()=>send({type:'ready',ready:true}))
 if(id===m.owner){button(box,'Start match',()=>send({type:'start'}));if(m.phase==='result')button(box,'Return to lobby',()=>send({type:'lobby'}))}
 button(box,'Leave',close)
}
function setup(layout){
 const {seed}=layout
 settingsPanel=null;keys={};loop.last=0
 disposeScene()
 world=layout;scene=new T.Scene();scene.background=new T.Color(0xaacde4);scene.fog=new T.FogExp2(0xaacde4,.0008)
 cam=new T.PerspectiveCamera(fieldOfView,innerWidth/innerHeight,.2,4000)
 overlay.replaceChildren(renderer.domElement)
 drawShots=shotRenderer(scene);sky=atmosphere(scene);scene.environment=campaign.environment;scene.environmentIntensity=campaign.environmentIntensity
 const canvas=document.createElement('canvas')
 canvas.style='position:absolute;inset:0;pointer-events:none'
 overlay.append(canvas);gauges=canvas.getContext('2d')
 scenery=arenaView(scene,world);contrails=exhaust(scene);grindTime=0;grindSparks=[]
 scene.add(new T.HemisphereLight(0xdcefff,0x687e9e,scenery.night?.42:1.5));let sun=new T.DirectionalLight(0xffebce,scenery.night?.36:1.8);sun.position.set(-450,340,230);scene.add(sun)
 if(!world.city&&world.map!=='canyon'){
 let g=new T.PlaneGeometry(2040,2040,204,204);g.rotateX(-Math.PI/2);let pos=g.attributes.position
 const colors=new Float32Array(pos.count*3),rock=new T.Color(0x708297),snow=new T.Color(0xedf8ff),slate=new T.Color(0x344458),c=new T.Color()
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i),y=world.height(x,z)
  pos.setY(i,y)
  const slope=Math.hypot(world.height(x+5,z)-world.height(x-5,z),world.height(x,z+5)-world.height(x,z-5))/10
  const drift=13*Math.sin(x*.05+z*.023)+7*Math.sin(z*.092)
  const snowAmount=T.MathUtils.clamp((y-world.base+5+drift-slope*111)/76,0,1)
  c.copy(rock).lerp(slate,.35+.25*Math.sin(y*.18+x*.013)).lerp(snow,snowAmount)
  if(world.map==='canyon'){
   if(y<1)c.setHex(0x197f92).multiplyScalar(.85+.15*Math.cos(x*.23+z*.34))
   else c.setHex(y>147?0xe5ad6e:0xac5438).multiplyScalar(.91+.18*Math.sin(y*.34+z*.018))
  }
  c.toArray(colors,i*3)
 }
 g.setAttribute('color',new T.BufferAttribute(colors,3))
 g.computeVertexNormals();scene.add(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,flatShading:true})))
 }
 let random=seed>>>0
 const rnd=()=>{random=(Math.imul(random,1664525)+1013904223)>>>0;return random/4294967296}
 windSeeds=Array.from({length:700},()=>[rnd()*1700-850,world.base+rnd()*590+15,rnd()*1700-850,rnd()*20])
 const windGeometry=new T.BufferGeometry()
 windGeometry.setAttribute('position',new T.BufferAttribute(new Float32Array(windSeeds.length*6),3))
 windLines=new T.LineSegments(windGeometry,new T.LineBasicMaterial({color:0xe0f4ff,transparent:true,opacity:.17,depthWrite:false}))
 windLines.frustumCulled=false;scene.add(windLines)
 meshes.clear();history=[];remote=[];acc=seq=0;phase='match';state=null
 let hud=document.createElement('div');hud.id='pvp-hud';hud.style='position:absolute;top:12px;left:16px;right:260px;color:white;text-shadow:0 1px 3px black;font:bold 15px system-ui;pointer-events:none';overlay.append(hud)
 button(overlay,'Leave match',close).style='position:absolute;right:12px;top:8px;width:auto;z-index:2'
 button(overlay,'Settings',settings).style='position:absolute;right:130px;top:8px;width:auto;z-index:2'
 if(!padOwns&&!document.pointerLockElement)showCaptureHint()
}
function receive(m){
 if(m.type==='localExit'){close();menu();return}
 if(m.type==='peerLost'){
  phase='disconnected';let b=screen('Peer connection lost');button(b,'Back',()=>{close();menu()});return
 }
 if(m.type==='snapshot'||m.type==='snapshotDelta'){
  if(m.round!==currentRound||m.tick<=ack)return
  if(m.type==='snapshotDelta'){
   const base=baselines.get(m.base)
   if(!base){ack=-1;return}
   const players=new Map(base.players.map(p=>[p.id,p])),shots=new Map(base.shots.map(s=>[s[0],s]))
   for(const id of m.removedPlayers)players.delete(id)
   for(const p of m.players)players.set(p.id,p)
   for(const id of m.removedShots)shots.delete(id)
   for(const s of m.shots)shots.set(s[0],s)
   m={...m,type:'snapshot',players:[...players.values()],shots:[...shots.values()]}
  }
  baselines.set(m.tick,m);if(baselines.size>64)baselines.delete(baselines.keys().next().value)
  ack=m.tick
 }
 if(m.type==='joined'){id=m.id;secret=m.secret;code=m.code;publicUrl=m.publicUrl||''}
 if(m.type==='lobby')showLobby(m)
 if(m.type==='start'){
  if(m.version!==VERSION){close();return}
  currentRound=m.round;baselines.clear();ack=-1
  const local=arena(m.seed,null,m.map)
  if(local.checksum!==m.checksum){send({type:'terrain'});return}
  setup(local)
 }
 if(m.type==='terrain')setup(arena(m.seed,m.grid,m.map))
 if(m.type==='impact'&&scene){
  const flash=new T.Mesh(new T.SphereGeometry(1,12,8),new T.MeshBasicMaterial({color:0xffcf72,wireframe:true,transparent:true,opacity:1,depthWrite:false}))
  flash.position.set(m.x,m.y,m.z);scene.add(flash);impacts.push({mesh:flash,age:0})
  if(m.a===id||m.b===id)kick=Math.min(1,m.energy/16)
 }
 if(m.type==='snapshot'&&phase==='match'){
 const shots=m.shots.map(([key,x,y,z,type,vx,vy,vz,owner])=>({id:key,x:x/10,y:y/10,z:z/10,vx,vy,vz,rocket:type===1,bomb:type===2,
  kind:['twin',m.players[owner]?.id===id?'missile':'hostile','flak','scatter','rail'][type]}))
 let own=m.players.find(p=>p.id===id)
 if(own){
  if(!state||life!==own.life){equipped=[...loadout];weapon=equipped[0];correction={x:0,y:0,z:0};watchId=null;state={...own.state};life=own.life;history=[];yaw=state.yaw;pitch=state.pitch;follow=restoreFlight(state,world)}
  else {
   const before=state
   state={...own.state};history=own.dead?[]:history.filter(h=>h.seq>own.seq);for(const h of history)for(let i=0;i<2;i++)step(state,h.input,world,DT)
   const dx=before.x-state.x,dy=before.y-state.y,dz=before.z-state.z
   if(Math.hypot(dx,dy,dz)<8){correction.x+=dx;correction.y+=dy;correction.z+=dz}
   else correction={x:0,y:0,z:0}
  }
  state.dead=own.dead
 }
 remote.push({time:m.tick/60,players:m.players,shots,byId:new Map(shots.map(s=>[s.id,s])),runs:m.runs});if(remote.length>20)remote.shift()
 }
 if(m.type==='result'){document.exitPointerLock?.();phase='result';let b=screen(m.winner===id?'Victory':'Match result');button(b,'Return',()=>send({type:'lobby'}));button(b,'Leave',close)}
 if(m.type==='error'){let b=document.createElement('p');b.textContent=m.message;overlay?.append(b)}
}
function model(key){
 if(!meshes.has(key)){
  const m=disk(key!==id)
  scene.add(m);meshes.set(key,m)
 }
 return meshes.get(key)
}
function pose(m,s,dt){
 m.rotation.order='ZXY'
 m.rotation.x=Math.atan2(s.vy,Math.hypot(s.vx,s.vz))*.6
 m.rotation.z=s.dodge>0?s.rollDir*s.dodge*15.708:s.bank||0
 m.rotation.y+=dt*10
}
let padOwns=false,padBlocked=false
function keyboardMode(){if(padOwns){keys={};padMove=[0,0];padAim=[0,0];padOwns=false;padBlocked=true}}
let padPrev=[],padAim=[0,0],padMove=[0,0]
let markers=new Map()
function marker(key,x,y,z,color){
 let m=markers.get(key)
 if(!m){m=new T.Mesh(new T.RingGeometry(12,13,40).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color,transparent:true,opacity:.75,side:T.DoubleSide,depthWrite:false}));scene.add(m);markers.set(key,m)}
 m.position.set(x,y+2,z);return m
}
export function multiplayerFrame(dt,preferences,speedFX){
 if(!active)return false
 loop(dt,preferences,speedFX);return true
}
function loop(frameDt,preferences,speedFX){
 if(active){
  let pad=Array.from(navigator.getGamepads?.()||[]).find(Boolean)
  if(pad){
   let b=pad.buttons.map(x=>x.pressed),edge=i=>b[i]&&!padPrev[i]
   const move=stick(pad.axes[0],pad.axes[1]),aim=stick(pad.axes[2],pad.axes[3])
   const moving=move.amount||aim.amount||b.some(Boolean)
   if(!moving||b.some((_,i)=>edge(i)))padBlocked=false
   if(moving&&!padBlocked&&!padOwns){padOwns=true;keys={};document.exitPointerLock?.()}
   if(padOwns){
   padMove=[move.x,move.y];padAim=[aim.x,aim.y]
   if(phase==='match'&&!settingsPanel){
    yaw+=padAim[0]*2.5*frameDt;pitch=Math.max(-1.2,Math.min(1.2,pitch+padAim[1]*1.95*frameDt))
    keys.Space=b[0];keys.ShiftLeft=b[10];keys.Mouse0=b[7];keys.Mouse2=b[6];keys.KeyQ=b[4];keys.KeyE=b[5];keys.KeyB=b[12];keys.KeyX=b[1];keys.KeyC=b[2]
    if(edge(9))settings()
    if(edge(3))swap()
   }else{
    let buttons=[...overlay.querySelectorAll('button')],idx=buttons.indexOf(document.activeElement)
    if(edge(12)||edge(13)){idx=(idx+(edge(12)?-1:1)+buttons.length)%buttons.length;buttons[idx]?.focus()}
    if(edge(0)&&overlay.contains(document.activeElement))document.activeElement?.click()
    if(edge(1))close()
   }
   }
   padPrev=b
  }else{keyboardMode();padBlocked=false;padMove=[0,0];padPrev=[]}
 }
 if(local&&active&&phase==='match')local.advance(performance.now())
 if(!active||phase!=='match'||!renderer||!state)return
 const now=performance.now();let dt=Math.min(.05,(now-(loop.last||now))/1000);loop.last=now;acc+=dt
 while(acc>=1/60){acc-=1/60
 let input=settingsPanel?{yaw,pitch,weapon,cancel:true}:{yaw,pitch,weapon,lock:!!keys.Mouse2,forward:Math.max(-1,Math.min(1,+!!keys.KeyW-+!!keys.KeyS+padMove[1])),side:Math.max(-1,Math.min(1,+!!keys.KeyD-+!!keys.KeyA+padMove[0])),boost:!!keys.ShiftLeft,lift:!!keys.Space,dive:!!keys.KeyC,fire:!!keys.Mouse0,bomb:!!keys.KeyB,cancel:!!keys.KeyX,dodge:keys.KeyQ?-1:keys.KeyE?1:0}
 if(!state.dead){step(state,input,world);step(state,input,world);if(state.grip)yaw=state.yaw}
 let n=seq++;history.push({seq:n,input});if(history.length>180)history.shift();send({type:'input',life,seq:n,ack,input})
 }
 const smooth=Math.exp(-dt/.08)
 correction.x*=smooth;correction.y*=smooth;correction.z*=smooth
 let me=model(id);me.visible=!state.dead;me.position.set(state.x+correction.x,state.y+correction.y,state.z+correction.z);pose(me,state,dt)
 const latest=remote.at(-1),self=latest.players.find(p=>p.id===id)
 const visual=sample(remote,playback,dt)
 const living=visual.players.filter(p=>p.id!==id&&!p.dead)
 const target=state.dead&&(living.find(p=>p.id===(watchId||self?.spectate))||living[0])
 const watching=target?.state
 if(target&&target.id!==watchId){watchId=target.id;follow=restoreFlight(watching,world)}

 const view=watching||state
 restoreFlight(view,world,follow)
 const W=innerWidth,H=innerHeight,g=gauges
 if(g.canvas.width!==W||g.canvas.height!==H){g.canvas.width=W;g.canvas.height=H;cam.aspect=W/H;cam.updateProjectionMatrix()}
 g.clearRect(0,0,W,H)
 follow.camera(cam,watching?new T.Vector3(view.x,view.y,view.z):me.position,dt,{...preferences,baseFov:fieldOfView},!!keys.ShiftLeft&&state.boost>0)
 pilotHUD(g,W,H,preferences.hud,{lift:view.lift/25,boost:view.boost/50,slots:0,reserve:0,flight:true,air:follow.airspeed,ground:follow.groundSpeed})
 cam.updateMatrixWorld()
 const mark=follow.aim.clone().multiplyScalar(150).add(watching?view:me.position).project(cam)
 g.strokeStyle=state.lock>=1?'#66ffb3':'white';g.lineWidth=2
 g.beginPath();g.arc((1+mark.x)*W/2,(1-mark.y)*H/2,7,0,Math.PI*2);g.stroke()
 if(view.grip||view.down){g.fillStyle=view.goldReady?'#ffd260':'white';g.textAlign='center';g.font='bold 18px system-ui';g.fillText(view.down?'STALL':view.goldReady?'GOLDEN GRIND   /   SPACE':'GRIND',W/2,H*.72)}
 if(kick>0){cam.position.x+=Math.sin(now*.09)*kick*.3;cam.position.y+=Math.cos(now*.07)*kick*.22;kick=Math.max(0,kick-dt*3)}
 for(let i=impacts.length-1;i>=0;i--){
  const effect=impacts[i];effect.age+=dt
  if(effect.age>.4){scene.remove(effect.mesh);effect.mesh.geometry.dispose();effect.mesh.material.dispose();impacts.splice(i,1)}
  else{effect.mesh.scale.setScalar(1+effect.age*18);effect.mesh.material.opacity=1-effect.age/.4}
 }
 for(const p of visual.players)if(p.id!==id){
  const m=model(p.id)
  m.visible=!p.dead;m.position.copy(p.state);pose(m,p.state,dt)
 }
 for(const [key,m] of meshes)if(key!==id&&!visual.players.some(p=>p.id===key)){
  scene.remove(m);m.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});meshes.delete(key)
 }
 compass(g,W,H,view,view.yaw,(latest?.players||[]).filter(p=>!p.dead&&p.id!==id).map(p=>({hp:1,position:p.state})),now/1000)
 if(view.grip)grindDial(g,Math.min(W-42,W/2+Math.min(200,W*.23)),H-145,follow,follow.settings.terrain,grindLaunchPower(follow)**2/(2*follow.settings.flight.gravity))
 const threat=latest?.shots.some(s=>s.kind==='hostile'&&Math.hypot(s.x-state.x,s.y-state.y,s.z-state.z)<70)
 const h=document.querySelector('#pvp-hud')
 const rack=state.lock?'Locked '+Math.floor(state.lock)+'/2':''
 if(!state.dead)missileRack(g,W-22,H-142,2,1-(state.rocketCd||0)/balance.rocket.reload,Math.floor(state.lock))
 if(view.wings>0||view.rescue>0){
  g.save();g.fillStyle='#acffff';g.textAlign='center';g.font='bold 20px system-ui'
  g.shadowColor='#08243a';g.shadowBlur=6
  g.fillText(view.wings>0?'ANGEL WINGS  '+view.wings.toFixed(1)+' S':'UPDRAFT  + LIFT',W/2,H*.65)
  g.restore()
 }
 const action=padOwns?'Y swap   LT lock':'F swap   RMB lock'
 if(h)h.textContent=state.dead?'SPECTATING':maps[world.map]+'   •   Lift '+Math.round(state.lift)+'  •  '+weapons[weapon]+'  /  '+weapons[equipped.find(w=>w!==weapon)]+'    •    Missiles '+rack+'    •    '+action+'    •    Score '+(self?.score||0)+(self?.out?'    RETURN TO ARENA '+Math.max(0,5-self.out).toFixed(1)+'s':'')+(threat?'    INCOMING ROCKET':'')+(latest.runs?.length?'    BOMBING RUN':'')
 const visibleMarkers=new Set()
 if(keys.KeyB&&!state.dead){const p=bombPoint(state,world);marker('preview',p.x,p.y,p.z,0xffdd66);visibleMarkers.add('preview')}
 for(const [i,run] of (remote.at(-1)?.runs||[]).entries()){
  const key='run:'+i;marker(key,run.x,world.height(run.x,run.z),run.z,0xff5544);visibleMarkers.add(key)
 }
 for(const [key,m] of markers)if(!visibleMarkers.has(key)){scene.remove(m);m.geometry.dispose();m.material.dispose();markers.delete(key)}
 contrails.advance(dt)
 const rounds=visual.shots
 const visible=new Set(rounds.map(s=>s.id))
 for(const key of roundModels.keys())if(!visible.has(key))roundModels.delete(key)
 for(const shot of rounds){
  let m=roundModels.get(shot.id)
  if(!m){m=projectile(shot.kind,new T.Vector3());if(shot.rocket)m.scale.setScalar(1.8);roundModels.set(shot.id,m)}
  const before=m.userData.last?.clone()||new T.Vector3(shot.x,shot.y,shot.z)
  shot.m=m;m.position.copy(shot)
  if(shot.rocket&&before.distanceToSquared(m.position)<900)contrails.add(before,m.position)
  m.userData.last=m.position.clone()
  shot.history=m.userData.history??=[]
  shot.history.push(m.position.clone())
  if(shot.history.length>32)shot.history.shift()
  shot.m.lookAt(shot.x+shot.vx,shot.y+shot.vy,shot.z+shot.vz)
 }
 contrails.draw()
 drawShots(rounds,cam,new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)))
 if(windLines){
  const a=windLines.geometry.attributes.position,t=now/1000
  for(let i=0;i<windSeeds.length;i++){
   const [sx,sy,sz,phase]=windSeeds[i],f=world.wind(sx,sy,sz)
   const wrap=(v,n)=>((v%n)+n)%n
   const x=wrap(sx+f.x*(t+phase)+850,1700)-850,y=world.base+wrap(sy-world.base+f.y*(t+phase),610),z=wrap(sz+f.z*(t+phase)+850,1700)-850
   a.setXYZ(i*2,x,y,z);a.setXYZ(i*2+1,x-f.x*.65,y-f.y*.65,z-f.z*.65)
  }
  a.needsUpdate=true
 }
 scenery.draw(cam,view,watching||me.position,visual.players,target?.id||id,now/1000,dt)
 sky(now/1000,.1,scenery.night)
 speedFX.begin(cam,follow,preferences,dt,!!keys.ShiftLeft&&view.boost>0,true,null,scenery.lights)
 renderer.render(scene,cam)
 speedFX.finish(cam,target?meshes.get(target.id):me,[...meshes.values()])
 const project=v=>{const q=v.clone().project(cam);return [(q.x+1)*W/2,(1-q.y)*H/2,q.z]}
 trails(g,rounds,project)
 if(view.grip&&!state.dead){
  for(let i=0;i<(view.goldReady?5:2);i++)grindSparks.push({
   v:new T.Vector3(view.x,view.y,view.z).addScaledVector(follow.face||new T.Vector3(-view.grip,0,0),-.8),
   d:follow.v.clone().multiplyScalar(.15).add(new T.Vector3(-view.grip*Math.random()*5,Math.random()*8-3,Math.random()*5)),
   tint:view.goldReady?'#ffb653':'#79fff8',life:.18+Math.random()*.23})
 }
 g.save();g.globalCompositeOperation='lighter'
 for(const a of grindSparks){
  a.life-=dt;a.d.y-=dt*15
  const [x,y,z]=project(a.v);a.v.addScaledVector(a.d,dt)
  const [u,v,z2]=project(a.v)
  if(z>=.99||z2>=.99)continue
  g.strokeStyle=a.tint;g.lineWidth=3;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
 }
 g.restore();grindSparks=grindSparks.filter(a=>a.life>0)
 if(preferences.lines)speedFX.streaks(g,W,H)
}
document.addEventListener('keydown',e=>{if(!active)return;if(!e.repeat)keyboardMode();e.stopImmediatePropagation();if(settingsPanel){if(e.code==='Escape')settings();return}if(phase==='match'&&!padOwns&&!document.pointerLockElement&&e.code.startsWith('Key'))captureMouse();if(phase==='match'&&e.code==='KeyF'&&!e.repeat)swap();keys[e.code]=true;if(phase==='match')e.preventDefault();if(e.code==='Escape'&&phase==='match')settings()},true)
document.addEventListener('keyup',e=>{if(active){e.stopImmediatePropagation();if(!padOwns)keys[e.code]=false}},true)
function overArena(e){
 return active&&phase==='match'&&!settingsPanel&&
  (e.target===renderer.domElement||e.target===overlay||document.pointerLockElement===renderer.domElement)
}
function showCaptureHint(){
 if(!overlay||document.querySelector('#pvp-capture-hint'))return
 const hint=document.createElement('div');hint.id='pvp-capture-hint'
 hint.style='position:absolute;bottom:12%;left:50%;transform:translateX(-50%);padding:8px 16px;background:#102530bb;color:#ffe4ae;font: bold 14px system-ui;pointer-events:none'
 hint.textContent='Click To Capture Mouse · Esc To Release';overlay.append(hint)
}
function captureMouse(){
 if(!active||phase!=='match'||settingsPanel||padOwns||document.pointerLockElement)return
 try{renderer?.domElement.requestPointerLock?.()?.catch(()=>{})}catch{}
}
document.addEventListener('pointerlockchange',()=>{
 if(!document.pointerLockElement&&active){keys={};if(phase==='match'&&!settingsPanel)showCaptureHint() }else document.querySelector('#pvp-capture-hint')?.remove()
})
document.addEventListener('mousedown',e=>{
 if(!active)return
 keyboardMode()
 if(!overArena(e))return
 keys['Mouse'+e.button]=true
 e.stopImmediatePropagation()
 // A sandbox, Escape cooldown or browser policy can deny capture. Relative
 // movement over the playfield still works in that case.
 if(!document.pointerLockElement){captureMouse();if(!document.pointerLockElement)showCaptureHint()}
},true)
document.addEventListener('mouseup',e=>{
 if(!active||phase!=='match')return
 if(!padOwns)keys['Mouse'+e.button]=false
 if(overArena(e))e.stopImmediatePropagation()
},true)
window.addEventListener('blur',()=>{if(active)keys={}})
document.addEventListener('contextmenu',e=>{if(active&&phase==='match')e.preventDefault()},true)
document.addEventListener('mousemove',e=>{
 if(!active||phase!=='match'||settingsPanel)return
 if(document.pointerLockElement!==renderer.domElement&&!overArena(e))return
 e.stopImmediatePropagation()
 if(padOwns||!state||state.dead)return
 yaw+=e.movementX*sensitivity
 pitch=Math.max(-1.2,Math.min(1.2,pitch-e.movementY*sensitivity*.92))
},true)
function install(){if(document.querySelector('#pvp-entry'))return;let section=document.querySelector('section');if(!section||!section.innerText.includes('DISC')||!section.innerText.includes('Board train'))return
 let b=document.createElement('button');b.id='pvp-entry';b.textContent='Multiplayer';b.onclick=menu;section.append(b)
 if(new URL(location.href).searchParams.has('room')&&!active)menu()
}
new MutationObserver(install).observe(document.documentElement,{childList:true,subtree:true})
