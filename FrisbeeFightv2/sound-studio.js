const names=['Shot','Missile','Impact','Grind','Lift','Explosion','Menu music','Level 1 music','Level 2 music','Level 3 music','Boss 1 music','Boss 2 music','Boss 3 music']

const dbKey='frisbee.audio.v1'

let settings={}

try{settings=JSON.parse(localStorage.getItem(dbKey)||'{}')}catch{}

const buffers=new Map()

const controls={}

try{Object.assign(controls,JSON.parse(localStorage.getItem(dbKey+'.controls')||'{}'))}catch{}

const defaults={volume:80,high:20,low:20000,wave:'triangle',pitch:1,end:1,detune:0,voices:1,attack:.012,noise:0}

let outputContext=null,masterBus=null,musicBus=null
export function masterDestination(ctx){
 if(outputContext!==ctx){
 outputContext=ctx
 masterBus=ctx.createGain();masterBus.connect(ctx.destination)
 musicBus=ctx.createGain();musicBus.connect(masterBus)
 room=null
 }
 masterBus.gain.value=Math.max(0,Math.min(1,(settings.masterVolume??100)/100))
 musicBus.gain.value=settings.musicMuted?0:1
 return masterBus
}
function musicDestination(ctx){masterDestination(ctx);return musicBus}
function updateOutput(){if(outputContext)masterDestination(outputContext)}
function saveSettings(){localStorage.setItem(dbKey,JSON.stringify(settings))}

function config(kind){return {...defaults,...controls[kind]}}

function chain(ctx,kind,destination=masterDestination(ctx)){

 const c=config(kind),hi=ctx.createBiquadFilter(),lo=ctx.createBiquadFilter(),out=ctx.createGain()

 hi.type='highpass';hi.frequency.value=c.high

 lo.type='lowpass';lo.frequency.value=c.low

 out.gain.value=c.volume/100

 hi.connect(lo);lo.connect(out);out.connect(destination)

 return hi

}

function database(){

 return new Promise((resolve,reject)=>{

 const req=indexedDB.open('frisbee-audio',1)

 req.onupgradeneeded=()=>req.result.createObjectStore('clips')

 req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)

 })

}

async function clip(key,value){

 const db=await database()

 return new Promise((resolve,reject)=>{

 const tx=db.transaction('clips',value?'readwrite':'readonly'),store=tx.objectStore('clips')

 const req=value?store.put(value,key):store.get(key)

 tx.oncomplete=()=>{db.close();resolve(req.result)};tx.onerror=()=>reject(tx.error)

 })

}

// Shared room response keeps distant voices inexpensive.
let room=null,listenerRotation=null,listenerPosition=null
function spatial(ctx,position){
 const output=masterDestination(ctx)
 if(!position||!listenerPosition)return output
 if(!room){
 const impulse=ctx.createBuffer(2,Math.ceil(ctx.sampleRate*1.8),ctx.sampleRate)
 for(let ch=0;ch<2;ch++){
 const a=impulse.getChannelData(ch)
 for(let i=0;i<a.length;i++){
 const t=i/ctx.sampleRate
 a[i]=(Math.random()*2-1)*Math.exp(-t*3.8)*.36
 }
 a[Math.floor(ctx.sampleRate*.078)]+=.45
 }
 room=ctx.createConvolver();room.buffer=impulse;room.connect(output)
 }
 const v=position.clone().sub(listenerPosition)
 if(listenerRotation)v.applyQuaternion(listenerRotation)
 const distance=v.length(),pan=ctx.createPanner()
 pan.panningModel='HRTF';pan.distanceModel='inverse'
 pan.refDistance=12;pan.rolloffFactor=1.2;pan.maxDistance=800
 pan.positionX.value=v.x;pan.positionY.value=v.y;pan.positionZ.value=v.z
 const wet=ctx.createGain(),dry=ctx.createGain()
 const mix=Math.min(.52,distance/400)
 wet.gain.value=mix;dry.gain.value=1-mix*.6
 pan.connect(dry);dry.connect(output)
 pan.connect(wet);wet.connect(room)
 // A discrete early reflection adds an audible outdoor echo.
 const delay=ctx.createDelay(1),echo=ctx.createGain()
 delay.delayTime.value=Math.min(.55,.025+distance/1100)
 echo.gain.value=mix*.42;pan.connect(delay);delay.connect(echo);echo.connect(output)
 setTimeout(()=>{pan.disconnect();wet.disconnect();dry.disconnect();delay.disconnect();echo.disconnect()},12000)
 return pan
}
// Crossfade the last bars into the intro once, then loop past the blended head.
// A single source keeps the seam sample-accurate even when the tab is throttled.
export function loopMusic(src,buffer){
 const n=Math.min(Math.floor(buffer.length/4),Math.round(buffer.sampleRate*1.5))
 if(n>1)for(let ch=0;ch<buffer.numberOfChannels;ch++){
  const data=buffer.getChannelData(ch),start=data.length-n
  for(let i=0;i<n;i++){
   const f=.5-.5*Math.cos(Math.PI*i/(n-1))
   data[start+i]=data[start+i]*(1-f)+data[i]*f
  }
 }
 src.buffer=buffer;src.loop=true;src.loopStart=n>1?n/buffer.sampleRate:0;src.loopEnd=buffer.duration
}
export function audioStudio(context){

 let track=null,timer=null,beat=0,generation=0,current=null,previewTrack=null

 function stop(){generation++;clearInterval(timer);timer=null;if(track){track.stop();track=null}current=null}

 async function music(name='Menu music'){
 if(current===name)return
 stop();current=name
 const ticket=generation,ctx=context()
 if(ctx.state!=='running'||settings[name]==='Muted')return
 if(settings[name]==='Upload'||(name==='Menu music'&&!settings[name]&&settings.Music==='Upload')){
 try{
 const bytes=await clip(name)||((name==='Menu music')?await clip('Music'):null)
 if(!bytes)return
 const buffer=await ctx.decodeAudioData(bytes.slice(0))
 if(ticket!==generation)return
 const src=ctx.createBufferSource();loopMusic(src,buffer)
 src.connect(chain(ctx,name,musicDestination(ctx)));src.start();track=src
 }catch{}return
 }
 const melodies=[[110,164.81,220,196,130.81,196,261.63,164.81],[146.83,220,174.61,196,220,174.61,164.81,130.81],[98,146.83,196,174.61,146.83,130.81,164.81,110]]
 const notes=melodies[name==='Level 1 music'?1:name==='Level 2 music'?2:0]
 const tick=()=>{if(ctx.state==='running'){const f=notes[beat++%notes.length];play(name,f,.78,f*.998)}}
 tick();timer=setInterval(tick,600)
 }
 const get=(i)=>{if(!context())context() ;return context()}

 async function play(kind,f=240,d=.15,end=40,position=null){

 const ctx=get();if(!ctx)return

 const i=names.indexOf(kind),choice=settings[kind]||'Classic'
 const destination=kind.endsWith(' music')?musicDestination(ctx):spatial(ctx,position)

 if(choice==='Muted')return

 if(choice==='Upload'){

 try{

 if(!buffers.has(kind)){const bytes=await clip(kind);if(!bytes)return;buffers.set(kind,await ctx.decodeAudioData(bytes.slice(0)))}

 const src=ctx.createBufferSource();src.buffer=buffers.get(kind);src.connect(chain(ctx,kind,destination));src.start();return

 }catch{return}

 }

 const c=config(kind),t=ctx.currentTime, gain=ctx.createGain()

 gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.19,t+Math.min(Math.max(.001,c.attack),Math.max(.002,d*.7)))

 gain.gain.exponentialRampToValueAtTime(.001,t+Math.max(.05,d));gain.connect(chain(ctx,kind,destination))

 const presets={Deep:{wave:'sine',pitch:.5,voices:2},Metallic:{wave:'sawtooth',pitch:1.5,voices:3},Soft:{wave:'sine',attack:.06},Pulse:{wave:'square',pitch:1.2,voices:2}}
 const preset=presets[choice]
 if(preset)Object.assign(c,preset)
 const variant=choice==='Heavy'?1:choice==='Bright'?2:0

 for(let j=0;j<((choice==='Synth'||preset)?c.voices:variant?3:1);j++){

 const o=ctx.createOscillator()

 o.type=(choice==='Synth'||preset)?c.wave:variant===1?(j?'sine':'sawtooth'):variant===2?(j?'sine':'square'):'triangle'

 const mult=variant===1?[.5,1,1.47][j]:variant===2?[1,1.5,2.01][j]:1

 o.frequency.setValueAtTime(Math.max(10,f*mult*c.pitch),t)

 o.frequency.exponentialRampToValueAtTime(Math.max(10,end*mult*c.end),t+d)

 o.detune.value=(j-(c.voices-1)/2)*c.detune

 o.connect(gain);o.start(t);o.stop(t+d+.02)

 }

 if(c.noise>0){

 const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*d),ctx.sampleRate),a=b.getChannelData(0)

 for(let n=0;n<a.length;n++)a[n]=(Math.random()*2-1)*c.noise/100

 const src=ctx.createBufferSource();src.buffer=b;src.connect(gain);src.start(t)

 }

 }

 function studio(){

 const box=document.createElement('aside');box.id='soundStudio'

 box.innerHTML='<h2>Sound studio</h2><p>Preview and assign sounds. Upload MP3 or WAV for each category.</p><div class="global-sound"></div><div class="clips"></div><button data-close>Close</button>'

 document.body.append(box)

 const global=box.querySelector('.global-sound')
 const master=document.createElement('label'),caption=document.createElement('span'),dial=document.createElement('div'),needle=document.createElement('i'),slider=document.createElement('input'),value=document.createElement('output')
 master.className='sound-control';caption.textContent='Overall volume'
 dial.className='dial';slider.type='range';slider.min=0;slider.max=100;slider.step=1
 slider.value=Math.max(0,Math.min(100,settings.masterVolume??100));value.textContent=slider.value+'%'
 dial.append(needle,slider);dial.tabIndex=0;dial.setAttribute('role','slider');dial.setAttribute('aria-label','Overall volume')
 const setMaster=n=>{slider.value=Math.max(0,Math.min(100,n));slider.dispatchEvent(new Event('input'))}
 slider.oninput=()=>{settings.masterVolume=+slider.value;value.textContent=slider.value+'%';dial.style.setProperty('--angle',(-135+270*settings.masterVolume/100)+'deg');dial.setAttribute('aria-valuenow',slider.value);saveSettings();updateOutput()}
 slider.dispatchEvent(new Event('input'))
 let origin=0,start=0
 dial.onpointerdown=e=>{origin=e.clientY;start=+slider.value;dial.setPointerCapture(e.pointerId)}
 dial.onpointermove=e=>{if(dial.hasPointerCapture(e.pointerId))setMaster(start+(origin-e.clientY)*100/160)}
 dial.onkeydown=e=>{if(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].includes(e.key)){e.preventDefault();setMaster(+slider.value+(['ArrowUp','ArrowRight'].includes(e.key)?1:-1))}}
 master.append(caption,dial,value)
 const mute=document.createElement('label'),checkbox=document.createElement('input')
 mute.className='music-mute';checkbox.type='checkbox';checkbox.checked=!!settings.musicMuted
 checkbox.onchange=()=>{settings.musicMuted=checkbox.checked;saveSettings();updateOutput()}
 mute.append(checkbox,' Mute music');global.append(master,mute)


 for(const name of names){

 const row=document.createElement('div'),label=document.createElement('strong'),select=document.createElement('select'),preview=document.createElement('button'),upload=document.createElement('input')

 label.textContent=name

 for(const x of ['Classic','Heavy','Bright','Deep','Metallic','Soft','Pulse','Synth','Upload','Muted'])select.add(new Option(x,x))

 select.value=settings[name]||'Classic'

 select.onchange=()=>{if(name.endsWith(' music')){stop();previewTrack=null}settings[name]=select.value;localStorage.setItem(dbKey,JSON.stringify(settings))}

 preview.textContent='Preview'

 preview.onclick=async()=>{

 const ctx=get();if(!ctx)return

 await ctx.resume()

 if(name.endsWith(' music')){
 if(previewTrack===name){stop();previewTrack=null;return}
 stop()
 previewTrack=name
 await music(name)

 }else play(name,[480,180,95,140,220,90,220][names.indexOf(name)],.4,45)

 }

 upload.type='file';upload.accept='.mp3,.wav,audio/mpeg,audio/wav'

 upload.onchange=async()=>{

 const file=upload.files[0];if(!file)return

 try{

 const bytes=await file.arrayBuffer(),ctx=get()

 await ctx.decodeAudioData(bytes.slice(0))

 await clip(name,bytes);buffers.delete(name)

 select.value='Upload';select.onchange()

 }catch{label.textContent=name+' (invalid audio)'}

 }

 row.append(label,select,preview,upload)

 const sheet=document.createElement('div'),summary=document.createElement('strong'),edit=document.createElement('button')

 sheet.className='sound-panel';sheet.hidden=true
 summary.textContent=name+' controls';sheet.append(summary)
 edit.textContent='Controls'
 edit.onclick=()=>{const open=sheet.hidden;box.querySelectorAll('.sound-panel').forEach(p=>p.hidden=true);sheet.hidden=!open}
 row.append(edit)

 const fields=[['volume','Volume',0,100,1,'%'],['high','High-pass',20,20000,10,'Hz'],['low','Low-pass',20,20000,10,'Hz'],['wave','Waveform'],['pitch','Start pitch',.25,4,.05,'×'],['end','End pitch',.25,4,.05,'×'],['detune','Voice detune',0,100,1,'cents'],['voices','Voices',1,8,1,''],['attack','Attack',.001,.3,.001,'s'],['noise','Noise mix',0,100,1,'%']]

 controls[name]??={}

 function save(){localStorage.setItem(dbKey+'.controls',JSON.stringify(controls))}

 for(const [key,title,min,max,step,unit] of fields){

 const line=document.createElement('label'),caption=document.createElement('span')

 caption.textContent=title+' '+unit+' '

 let input

 if(key==='wave'){

 input=document.createElement('select')

 for(const w of ['sine','triangle','square','sawtooth'])input.add(new Option(w,w))

 }else{

 input=document.createElement('input');input.type='range';input.min=min;input.max=max;input.step=step
 const dial=document.createElement('div');dial.className='dial'
 const knob=document.createElement('i');dial.append(knob,input)
 line.append(dial)
 const rotate=()=>dial.style.setProperty('--angle',(-135+270*(+input.value-min)/(max-min))+'deg')
 input.value=config(name)[key];rotate()
 input.addEventListener('input',rotate)
 let origin=0,start=0
 input.style.pointerEvents='none'
 input.tabIndex=-1
 dial.tabIndex=0;dial.setAttribute('role','slider');dial.setAttribute('aria-label',name+' '+title)
 function set(v){input.value=Math.min(max,Math.max(min,v));dial.setAttribute('aria-valuenow',input.value);input.dispatchEvent(new Event('input'))}
 dial.onpointerdown=e=>{origin=e.clientY;start=+input.value;dial.setPointerCapture(e.pointerId)}
 dial.onpointermove=e=>{if(dial.hasPointerCapture(e.pointerId))set(start+(origin-e.clientY)*(max-min)/160)}
 dial.onkeydown=e=>{if(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].includes(e.key)){e.preventDefault();set(+input.value+(['ArrowUp','ArrowRight'].includes(e.key)?step:-step))}}
 

 }

 input.value=config(name)[key]

 const value=document.createElement('output');value.textContent=input.value

 input.oninput=()=>{controls[name][key]=key==='wave'?input.value:+input.value;value.textContent=input.value;save()}

 line.className='sound-control';line.prepend(caption);if(key==='wave')line.append(input);line.append(value);sheet.append(line)

 }

 box.querySelector('.clips').append(row,sheet)

 }

 box.querySelector('[data-close]').onclick=()=>{stop();previewTrack=null;box.remove()}

 }

 function listener(pos,rotation){
 listenerPosition=pos.clone()
 listenerRotation=rotation.clone().invert()
 }
 return {play,studio,music,stop,listener}

}

