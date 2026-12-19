import {fitPlates} from './plating.js'
import * as T from 'three'
import {profiles,sheets,defaults,activate,active,persist,serialize,bank,storePreset,loadPreset,skillAt} from './tuning.js'
import {makeYeti,perch} from './yeti.js'

const statHelp={
 speed:'Controls travel speed in metres per second.',damage:'Controls damage dealt on a hit.',
 reload:'Controls the time between attacks.',spacing:'Controls the delay between rockets in a salvo.',
 salvo:'Controls how many rockets fire before reloading.',hp:'Controls the amount of damage this unit can take.',
 aim:'Controls how accurately the unit predicts the target path.',turn:'Controls how quickly the hull rotates.',
 shield:'Controls how much damage the shield absorbs.',recharge:'Controls how long the shield takes to recharge.',
 reach:'Controls how far the yeti can jump.',lock:'Controls the time needed to acquire a target.',
 lift:'Controls lift consumption or recovery for this profile.',gravity:'Controls downward acceleration in flight.'
}
function displayModel(id,models){
 const source=models[id]||models.flight
 if(id==='yellow'||id==='yeti'){
 const a=makeYeti(new T.Group(),0)
 perch(a,{x:0,d:0,r:0,s:1},id==='yellow')
 a.mud.visible=a.dust.visible=a.ball.visible=false
 a.arms.forEach(({arm},i)=>arm.rotation.z=i?.29:-.29)
 a.model.visible=true
 return a.model
 }
 // Copy transforms and mesh references only. Live combat state stays in the world.
 function copy(obj){
 const m=obj.isMesh?new T.Mesh(obj.geometry,obj.material):new T.Group()
 m.position.copy(obj.position);m.quaternion.copy(obj.quaternion);m.scale.copy(obj.scale)
 m.visible=obj.visible;m.userData.band=obj.userData.band
 for(const c of obj.children)if(!c.isInstancedMesh&&!c.isPoints) m.add(copy(c))
 return m
 }
 const node=copy(source)
 node.visible=true;node.position.set(0,0,0);node.rotation.set(0,0,0)
 if(id==='pirate'||id==='armored'){
 const heavy=id==='armored'
 node.children[0].visible=true;node.children[0].geometry=source.userData.balloon
 const pivot=node.children[1]
 pivot.position.set(0,heavy?-19:-12,0);pivot.rotation.set(0,0,0)
 pivot.children[0].geometry=heavy?source.userData.heavy:source.userData.normal
 node.children[2].visible=false
 node.children[3].visible=heavy
 }
 return node
}
function viewer(canvas,models){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.01,100)
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
 renderer.setSize(420,380,false)
 const pivot=new T.Group(),sun=new T.DirectionalLight(0xffeacc,3.2)
 sun.position.set(4,7,4)
 scene.add(pivot,sun,new T.HemisphereLight(0xf4feff,0x9fb5ce,1.65))
 cam.position.set(0,1.55,4);cam.lookAt(0,0,0);cam.aspect=420/380;cam.updateProjectionMatrix()
 const cache=new Map()
 return {
 show(id){
 if(sheets[id][0]!=='NPCs')id='flight'
 pivot.clear()
 if(!cache.has(id)){
 const m=displayModel(id,models)
 m.updateMatrixWorld(true)
 const box=new T.Box3()
 m.traverseVisible(x=>{if(x.geometry){
 if(!x.geometry.boundingBox)x.geometry.computeBoundingBox()
 box.union(x.geometry.boundingBox.clone().applyMatrix4(x.matrixWorld))
 }})
 m.position.sub(box.getCenter(new T.Vector3()))
 cache.set(id,[m,1.95/Math.max(.01,...box.getSize(new T.Vector3()).toArray())])
 }
 const [model,scale]=cache.get(id)
 pivot.add(model);pivot.scale.setScalar(scale);pivot.rotation.y=.48
 },
 plates(cfg){if(pivot.children[0]===cache.get('armored')?.[0])fitPlates(pivot.children[0].children[3],0,cfg)},
 draw(dt){pivot.rotation.y+=dt*.63;renderer.render(scene,cam)}
 }
}
export function workshop(models,onChange,onClose,progress){
 const root=document.createElement('aside')
 root.id='lab';root.hidden=true;root.setAttribute('aria-label','Flight workshop')
 root.innerHTML='<header><small>DISC RAIDER &nbsp; / &nbsp; TUNING</small><button data-x aria-label="Close workshop">Close &nbsp; ×</button></header><h2>Flight workshop</h2><nav></nav><main><div class="left"><div class="stage"><canvas></canvas></div><div class="list"></div></div><div class="sheet"><div class="profile"></div><div class="rows"></div></div></main><div class="bottom"><output></output><button data-undo disabled>Undo</button><button data-bank>Presets</button><button data-reset>Reset sheet</button><button data-save>Export JSON</button></div>'
 document.body.append(root)
 const $=q=>root.querySelector(q)
 let preview,id='flight',index=0
 const undo=[]
 function remember(){
 undo.push({data:serialize(),id,index,y:$('.sheet').scrollTop})
 if(undo.length>100)undo.shift()
 $('[data-undo]').disabled=false
 }
 function revert(){
 const state=undo.pop()
 if(!state)return
 loadPreset(state.data);onChange();show(state.id,state.index);$('.sheet').scrollTop=state.y
 $('[data-undo]').disabled=!undo.length;$('output').textContent='Undone'
 }
 $('[data-undo]').onclick=revert
 window.addEventListener('keydown',e=>{
 if(root.hidden)return
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!$('.presets')&&e.target.type!=='text'){e.preventDefault();revert()}
 })
 const last={Flight:'flight',Weapons:'twin',NPCs:'fighter'}
 const button=(parent,text,fn,selected=false)=>{
 const el=document.createElement('button');el.textContent=text;el.onclick=fn
 el.classList.toggle('chosen',selected);parent.append(el);return el
 }
 function report(){
 if(id!=='skill')return
 const [stage,d]=progress()
 const pct=x=>Math.round(x*100)+'%'
 const lead=x=>pct(Math.min(1,x*tuneAim()))
 const curve=[skillAt(0),skillAt(1),skillAt(1,2),skillAt(1,3)]
 $('.summary').textContent='Fighter lead • '+curve.map(lead).join(' → ')+'\nNow '+lead(skillAt(d,stage))+'  /  Fighter aim ×'+tuneAim()+'\nScales lead, fighter dodges and duel reactions. Ship and snow aim cap at 100%.'
}
function tuneAim(){return profiles.fighter[active.fighter].values.aim}
function save(){
 report()
 $('output').textContent=persist()?'Saved locally':'Session only • export to keep'
 onChange()
 }
 function show(key,i=active[key]){
 id=key;index=i
 const [tab,title,params]=sheets[id],npc=tab==='NPCs'
 last[tab]=id
 const selected=profiles[id][i]
 const nav=$('nav'),list=$('.list'),profile=$('.profile'),rows=$('.rows')
 for(const el of [nav,list,profile,rows])el.replaceChildren()
 for(const t of Object.keys(last))button(nav,t,()=>show(last[t]),t===tab)
 for(const [k,[category,name]] of Object.entries(sheets))if(tab===category){
 button(list,name,()=>show(k),k===id)
 }
 const text=document.createElement('strong');text.textContent=title;profile.append(text)
 if(id==='skill'){profile.insertAdjacentHTML('beforeend','<div class="summary"></div>');report()}
 if(npc){
 const select=document.createElement('select');select.ariaLabel='Enemy variant'
 profiles[id].forEach((item,j)=>select.add(new Option((j===active[id]?'●  ':'')+item.name,j)))
 select.value=i;select.onchange=()=>show(id,+select.value);profile.append(select)
 if(i){
 const name=document.createElement('input')
 name.type='text';name.maxLength=36;name.ariaLabel='Variant name';name.value=selected.name
 name.oninput=()=>{
 selected.name=name.value.trim()||title+' '+i
 select.options[i].textContent=(active[id]===i?'●  ':'')+selected.name;save()
 }
 name.onblur=()=>name.value=selected.name
 profile.append(name)
 }
 const actions=document.createElement('div');actions.className='actions';profile.append(actions)
 button(actions,'+ Copy enemy',()=>{
 remember();const n=profiles[id].length
 profiles[id].push({name:title+' '+n,values:{...selected.values}})
 activate(id,n);save();show(id)
 const input=$('input[type=text]');input.focus();input.select()
 })
 const use=button(actions,i===active[id]?'● Active':'Activate',()=>{remember();activate(id,i);save();show(id)},i===active[id])
 use.disabled=i===active[id]
 }
 for(const [k,[label,base,min,max,step,unit='']] of Object.entries(params)){
 const row=document.createElement('div');row.className='stat'
 const slider=document.createElement('input'),num=document.createElement('input')
 const caption=document.createElement('div')
 const help=statHelp[k]||('Adjusts '+label.toLowerCase()+' for this profile.')
 row.title=help+' Double-click the slider to restore '+base+(unit?' '+unit:'')
 caption.textContent=label+(unit?'  ·  '+unit:'')
 slider.type='range';num.type='number';slider.title=num.title=row.title
 for(const input of [slider,num]){
 if(input===slider){input.min=min;input.max=max;input.step=step}else input.step='any'
 input.value=selected.values[k]
 input.setAttribute('aria-label',label+(input===num?' value':''))
 }
 function sync(){
 num.value=selected.values[k]
 slider.style.setProperty('--fill',100*(+slider.value-min)/(max-min)+'%')
 }
 let dragging=false
 slider.onchange=()=>dragging=false
 function change(){
 if(!dragging&&+slider.value!==selected.values[k])remember()
 selected.values[k]=+slider.value;sync();save()
 if(id==='armored')preview.plates(selected.values)
 }
 slider.oninput=()=>{change();dragging=slider.matches(':active')}
 num.onchange=()=>{if(Number.isFinite(num.valueAsNumber)){remember();selected.values[k]=num.valueAsNumber;slider.value=num.value;save();if(id==='armored')preview.plates(selected.values)}sync()}
 num.onkeydown=e=>{if(e.key==='Enter')num.blur()}
 slider.ondblclick=()=>{slider.value=base;change()}
 sync();row.append(caption,num,slider);rows.append(row)
 }
 preview.show(id);if(id==='armored')preview.plates(selected.values);$('.sheet').scrollTop=0
 }
 function presets(){
 const box=document.createElement('div');box.className='presets'
 box.innerHTML='<strong>Tuning presets</strong><input type="text" maxlength="42" placeholder="Preset name"><div class="actions"></div><select aria-label="Saved presets"></select><div class="actions"></div><div class="summary"></div>'
 root.append(box)
 const [actions,files]=box.querySelectorAll('.actions')
 const select=box.querySelector('select'),name=box.querySelector('input'),summary=box.querySelector('.summary')
 function refresh(){
 select.replaceChildren(...bank.map((v,i)=>new Option(v.name,i)))
 const notes=[]
 for(const [key,items] of Object.entries(profiles))for(const item of items){
 for(const [stat,[label,base]] of Object.entries(sheets[key][2])){
 const value=item.values[stat]
 if(value!==base)notes.push(item.name+' · '+label+'   '+base+' → '+value)
 }
 }
 summary.textContent='Current changes from defaults\n'+(notes.join('\n')||'Factory values')
 }
 function load(text){
 try{remember();const ok=loadPreset(text);onChange();box.remove();show(id);$('output').textContent=ok?'Loaded & saved':'Session only'}
 catch{summary.textContent='Choose a valid workshop JSON file.'}
 }
 button(actions,'Save new',()=>{
 try{storePreset(name.value.trim()||new Date().toLocaleString());refresh();name.value=''}
 catch{summary.textContent='Storage unavailable. Export JSON instead.'}
 })
 button(actions,'Back',()=>box.remove())
 button(files,'Load selected',()=>{if(select.value)load(bank[+select.value].data)})
 const input=document.createElement('input');input.type='file';input.accept='.json'
 input.onchange=async()=>{if(input.files[0])load(await input.files[0].text())}
 button(files,'Import JSON',()=>input.click())
 button(files,'Export JSON',()=>$('[data-save]').click())
 refresh()
 }
 $('[data-bank]').onclick=presets
 $('[data-x]').onclick=()=>api.close()
 $('[data-reset]').onclick=()=>{
 const data=profiles[id][index].values
 remember();Object.assign(data,defaults(id));save();show(id,index)
 }
 $('[data-save]').onclick=()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([serialize()],{type:'application/json'}))
 link.download='disc-raider-tuning.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
 }
 const api={
 get open(){return !root.hidden},
 show(){preview??=viewer($('canvas'),models);root.hidden=false;show(id,index);$('[data-x]').focus();$('output').textContent='Paused  /  ~ to close';preview.draw(0)},
 close(){$('.presets')?.remove();document.activeElement?.blur();root.hidden=true;onClose()},
 draw(dt){preview.draw(dt)}
 }
 return api
}
