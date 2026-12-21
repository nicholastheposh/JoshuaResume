import * as T from 'three'
import {masterDestination} from './sound-studio.js'

// Nested, broken rings and a rotating fan of streaks pick up the rim colour.
export function spinDrive(scene){
 const rig=new T.Group(),rings=[]
 scene.add(rig)
 for(let i=0;i<9;i++){
 const arc=new T.Mesh(new T.TorusGeometry(.61+i*.031,.012+i%3*.006,5,27,1.48+i%3*.52),
 new T.MeshBasicMaterial({color:0x47fff1,transparent:true,opacity:.9,toneMapped:false,depthWrite:false}))
 rig.add(arc);rings.push(arc)
 }
 const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(96*6),3)
 geo.setAttribute('position',pos)
 const lines=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xabfff6,transparent:true,depthWrite:false}))
 scene.add(lines);lines.frustumCulled=false
 let oscillator,gain,filter
 return (air,p,t,enabled,audio,showLines=true)=>{
 const active=enabled&&air.grip,gold=air.goldReady
 rig.visible=!!active;rig.position.copy(p)
 if(active){
 rig.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),air.face||air.right)
 for(const [i,arc] of rings.entries()){
 arc.rotation.set(.32*Math.sin(i*4+t*7),.45*Math.cos(i*3+t*6),t*(29+2*i)+i*2.4)
 arc.material.color.setHex(gold?i%2?0xff3e2b:0xff792c:i%2?0x16c9c3:0x8bfff1)
 }
 if(audio&&!oscillator){
 oscillator=audio.createOscillator();oscillator.type='triangle'
 gain=audio.createGain();gain.gain.value=0
 filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=1100
 oscillator.connect(filter);filter.connect(gain);gain.connect(masterDestination(audio));oscillator.start()
 }
 }
 if(oscillator){
 oscillator.frequency.setTargetAtTime(105+Math.min(air.chain,2.2)*125+air.v.length()*2+Math.sin(72*t)*19,audio.currentTime,.021)
 gain.gain.setTargetAtTime(active?.044+.018*Math.sin(84*t):0,audio.currentTime,.045)
 }
 const speed=air.v.length(),strength=T.MathUtils.smoothstep(speed,35,79)
 lines.visible=!!enabled&&showLines&&strength>.01
 if(!lines.visible)return
 lines.material.opacity=.07+.18*strength;lines.material.color.setHex(gold?0xffcc56:0xe5ffff)
 const axis=air.v.clone().normalize(),right=air.right,up=new T.Vector3().crossVectors(right,axis).normalize()
 for(let i=0;i<96;i++){
 const a=i*2.39996,r=4+i%11*.74
 const head=p.clone().addScaledVector(right,r*Math.cos(a)).addScaledVector(up,r*Math.sin(a)).addScaledVector(axis,26-((t*(43+i%8)+i*17.776)%34))
 pos.setXYZ(i*2,head.x,head.y,head.z)
 head.addScaledVector(axis,1+strength*5)
 pos.setXYZ(i*2+1,head.x,head.y,head.z)
 }
 pos.needsUpdate=true
 }
}
