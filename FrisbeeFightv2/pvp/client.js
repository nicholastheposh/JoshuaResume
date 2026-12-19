import * as T from 'three'
import {arena,spawn,step,DT,VERSION} from './shared.js'
let overlay,ws,scene,renderer,cam,world,disc,meshes=new Map(),id,life,seq=0,keys={},state,history=[],remote=[],acc=0,active=false,phase='',yaw=0,pitch=0,frame=0,shots=[],code='',secret='',owner='',lobby,weapon=0
const style='position:fixed;inset:0;z-index:10000;background:#102530;color:#ffdc99;font:16px system-ui;'
function send(m){if(ws?.readyState===1)ws.send(JSON.stringify(m))}
function button(parent,label,fn){let b=document.createElement('button');b.textContent=label;b.style='padding:10px 18px;margin:5px;background:#234654;color:#ffe4ae;border:1px solid #bd9556;cursor:pointer';b.onclick=fn;parent.append(b);return b}
function close(){active=false;ws?.close();ws=null;overlay?.remove();overlay=null;renderer?.dispose();renderer=null;meshes.clear();keys={};document.exitPointerLock?.()}
function screen(title){overlay.replaceChildren();let box=document.createElement('div');box.style='max-width:640px;margin:8vh auto;padding:24px;border:1px solid #ad884c;background:#142d38';overlay.append(box);let h=document.createElement('h1');h.textContent=title;box.append(h);return box}
function menu(){active=true;overlay=document.createElement('div');overlay.style=style;document.body.append(overlay);let box=screen('Disc Raider • Multiplayer')
 let name=document.createElement('input');name.placeholder='Pilot name';name.value='Pilot';box.append(name)
 let mode=document.createElement('select');for(let m of ['deathmatch','elimination']){let o=document.createElement('option');o.value=m;o.textContent=m;mode.append(o)}box.append(mode)
 let room=document.createElement('input');room.placeholder='Room code';room.value=new URL(location.href).searchParams.get('room')||'';box.append(room)
 let endpoint=document.createElement('input');endpoint.placeholder='Server URL';endpoint.value=globalThis.DISC_RAIDER_WS||((location.protocol==='http:'||location.protocol==='https:')?(location.protocol==='https:'?'wss://':'ws://')+location.host+'/pvp':'ws://localhost:8080/pvp');box.append(endpoint)
 let status=document.createElement('p');box.append(status)
 function connect(type){ws?.close();try{ws=new WebSocket(endpoint.value)}catch{status.textContent='Invalid server address';return}
 ws.onopen=()=>send({type,name:name.value,mode:mode.value,code:room.value.trim().toUpperCase()})
 ws.onerror=()=>status.textContent='Cannot connect. Start the multiplayer server or enter its public address.'
 ws.onmessage=e=>receive(JSON.parse(e.data))
 ws.onclose=()=>{if(active)status.textContent='Disconnected. Return to menu to reconnect.'}
 }
 button(box,'Host lobby',()=>connect('create'));button(box,'Join lobby',()=>connect('join'));button(box,'Back',close)
}
function showLobby(m){lobby=m;if(m.phase==='match')return;phase='lobby';let box=screen('Lobby '+m.code)
 for(const p of m.players){let line=document.createElement('p');line.textContent=p.name+(p.id===m.owner?' • Host':'')+(p.ready?' • Ready':' • Waiting');box.append(line)}
 let link=new URL(location.href);link.searchParams.set('room',m.code)
 button(box,'Copy invite',()=>{navigator.clipboard?.writeText(link.href).catch(()=>prompt('Invite link',link.href))||prompt('Invite link',link.href)})
 button(box,'Ready',()=>send({type:'ready',ready:true}))
 if(id===m.owner){button(box,'Start match',()=>send({type:'start'}));if(m.phase==='result')button(box,'Return to lobby',()=>send({type:'lobby'}))}
 button(box,'Leave',close)
}
function setup(seed){
 world=arena(seed);scene=new T.Scene();scene.background=new T.Color(0xaacde4);scene.fog=new T.FogExp2(0xaacde4,.0008)
 cam=new T.PerspectiveCamera(70,innerWidth/innerHeight,.2,4000)
 renderer=new T.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);renderer.domElement.style=style;overlay.replaceChildren(renderer.domElement)
 scene.add(new T.HemisphereLight(0xdcefff,0x665444,2));let sun=new T.DirectionalLight(0xffe3ae,2);sun.position.set(100,500,100);scene.add(sun)
 let g=new T.PlaneGeometry(2040,2040,204,204);g.rotateX(-Math.PI/2);let pos=g.attributes.position
 for(let i=0;i<pos.count;i++)pos.setY(i,world.height(pos.getX(i),pos.getZ(i)))
 // Plane indices use the opposite diagonal from the height sampler.
 g.computeVertexNormals();scene.add(new T.Mesh(g,new T.MeshStandardMaterial({color:0x899da9,flatShading:true})))
 meshes.clear();history=[];remote=[];acc=seq=0;phase='match';state=null
 let hud=document.createElement('div');hud.id='pvp-hud';hud.style='position:absolute;top:12px;left:16px;color:white;font: bold 16px system-ui;pointer-events:none';overlay.append(hud)
 button(overlay,'Leave match',close).style='position:absolute;right:12px;top:8px'
}
function receive(m){
 if(m.type==='joined'){id=m.id;secret=m.secret;code=m.code}
 if(m.type==='lobby')showLobby(m)
 if(m.type==='start'){if(m.version!==VERSION){close();return}setup(m.seed)}
 if(m.type==='snapshot'&&phase==='match'){
 let own=m.players.find(p=>p.id===id)
 if(own){
  if(!state||life!==own.life){state={...own.state};life=own.life;history=[];yaw=state.yaw;pitch=state.pitch}
  else {state={...own.state};history=history.filter(h=>h.seq>own.seq);for(const h of history)for(let i=0;i<2;i++)step(state,h.input,world,DT)}
  state.dead=own.dead
 }
 remote.push({time:performance.now(),players:m.players,shots:m.shots});if(remote.length>20)remote.shift()
 }
 if(m.type==='result'){phase='result';let b=screen('Match result');button(b,'Return',()=>send({type:'lobby'}));button(b,'Leave',close)}
 if(m.type==='error'){let b=document.createElement('p');b.textContent=m.message;overlay?.append(b)}
}
function model(key){if(meshes.has(key))return meshes.get(key)
 let m=new T.Mesh(new T.TorusGeometry(2,.55,8,24).rotateX(Math.PI/2),new T.MeshStandardMaterial({color:key===id?0xffca65:0xff6555}));scene.add(m);meshes.set(key,m);return m}
function loop(){requestAnimationFrame(loop);if(!active||phase!=='match'||!renderer||!state)return
 const now=performance.now();let dt=Math.min(.05,(now-(loop.last||now))/1000);loop.last=now;acc+=dt
 while(acc>=1/60){acc-=1/60
 let input={yaw,pitch,weapon,lock:!!keys.Mouse2,forward:+!!keys.KeyW-+!!keys.KeyS,side:+!!keys.KeyD-+!!keys.KeyA,boost:!!keys.ShiftLeft,lift:!!keys.Space,fire:!!keys.Mouse0,bomb:!!keys.KeyB,dodge:keys.KeyQ?-1:keys.KeyE?1:0}
 if(!state.dead){step(state,input,world);step(state,input,world)}
 let n=seq++;history.push({seq:n,input});if(history.length>180)history.shift();send({type:'input',life,seq:n,input})
 }
 let me=model(id);me.visible=!state.dead;me.position.set(state.x,state.y,state.z);cam.position.set(state.x-Math.sin(yaw)*12,state.y+5,state.z+Math.cos(yaw)*12);cam.lookAt(state.x+Math.sin(yaw)*10,state.y+pitch*10,state.z-Math.cos(yaw)*10)
 let target=now-75,older=remote[0],newer=remote.at(-1)
 for(let i=1;i<remote.length;i++)if(remote[i].time>=target){older=remote[i-1];newer=remote[i];break}
 if(newer)for(const p of newer.players)if(p.id!==id){let m=model(p.id),a=older?.players.find(q=>q.id===p.id&&q.life===p.life)||p,t=Math.max(0,Math.min(1,(target-older.time)/(newer.time-older.time||1)));m.visible=!p.dead;m.position.set(T.MathUtils.lerp(a.state.x,p.state.x,t),T.MathUtils.lerp(a.state.y,p.state.y,t),T.MathUtils.lerp(a.state.z,p.state.z,t))}
 let h=document.querySelector('#pvp-hud');if(h)h.textContent='Lift '+Math.round(state.lift)+' • '+['Twin','Scatter','Lance'][weapon]+' • F switch / RMB lock / B bombing / Q E dodge'+(Math.hypot(state.x,state.z)>850?' • RETURN TO ARENA':'')
 for(const [key,m] of meshes)if(key.startsWith('shot:'))m.visible=false
 for(const [i,shot] of (remote.at(-1)?.shots||[]).entries()){let m=model('shot:'+i);m.visible=true;m.position.set(shot.x,shot.y,shot.z);m.scale.setScalar(shot.rocket?1:.25)}
 renderer.render(scene,cam)
}
requestAnimationFrame(loop)
document.addEventListener('keydown',e=>{if(!active)return;e.stopImmediatePropagation();if(e.code==='KeyF'&&!e.repeat)weapon=(weapon+1)%3;keys[e.code]=true;if(phase==='match')e.preventDefault();if(e.code==='Escape'&&phase==='match')close()},true)
document.addEventListener('keyup',e=>{if(active){e.stopImmediatePropagation();keys[e.code]=false}},true)
document.addEventListener('mousedown',e=>{if(active&&phase==='match'&&e.target===renderer?.domElement){keys['Mouse'+e.button]=true;renderer?.domElement.requestPointerLock?.();e.stopImmediatePropagation()}},true)
document.addEventListener('mouseup',e=>{keys['Mouse'+e.button]=false},true)
document.addEventListener('contextmenu',e=>{if(active&&phase==='match')e.preventDefault()},true)
document.addEventListener('mousemove',e=>{if(active&&phase==='match'&&document.pointerLockElement){yaw+=e.movementX*.003;pitch=Math.max(-1.2,Math.min(1.2,pitch-e.movementY*.003));e.stopImmediatePropagation()}},true)
function install(){if(document.querySelector('#pvp-entry'))return;let section=document.querySelector('section');if(!section||!section.innerText.includes('DISC')||!section.innerText.includes('Board train'))return
 let b=document.createElement('button');b.id='pvp-entry';b.textContent='Multiplayer';b.onclick=menu;section.append(b)
 if(new URL(location.href).searchParams.has('room')&&!active)menu()
}
new MutationObserver(install).observe(document.documentElement,{childList:true,subtree:true})
