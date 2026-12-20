import {batchParts} from './static-batch.js'
import {alpine} from './canyon.js'
import {shoreFog} from './shore.js'
import {cascadeMist} from './spray.js'
import {atmosphere} from './sky.js'
import * as T from 'three'
import {platforms,windLines} from './weather.js'
export function effects(root,scene,skyScene){
 const banks=shoreFog(root),mist=cascadeMist(root),rotors=[],sky=atmosphere(skyScene)
 const brass=new T.MeshStandardMaterial({color:0xf0ad50}),steel=new T.MeshStandardMaterial({color:0x293f43})
 const line=new T.MeshBasicMaterial({color:0x97fff6})
 const part=(parent,g,m)=>{let obj=new T.Mesh(g,m);parent.add(obj);return obj}
 const breeze=windLines(scene,root)
 for(const center of platforms){
 const slab=new T.Group()
 slab.position.copy(center);slab.userData.anchor=center;root.add(slab)
 const plate=(x,y,z,w,h,l,mat)=>{
 const m=part(slab,new T.BoxGeometry(w,h,l),mat);m.position.set(x,y,z)
 }
 plate(0,0,0,5,19,40,steel)
 for(let y of [-9,0,9])plate(0,y,0,5.32,.36,40.5,brass)
 for(let z of [-19,-13,-7,0,7,13,19])plate(0,0,z,5.16,19,.25,brass)
 for(const side of [-1,1]){
 plate(side*2.69,1,0,.1,.18,39,line)
 for(let z of [-16,-5,5,16])plate(side*2.69,7,z,.12,.5,2,line)
 }
 for(const z of [-12,12]){
 const frame=new T.Group()
 slab.add(frame);frame.position.set(0,-11,z)
 part(frame,new T.TorusGeometry(6,.72,8,40),brass).rotation.x=Math.PI/2
 for(let y of [-.58,.58]){
 const rim=part(frame,new T.TorusGeometry(5.66,.12,6,40),line)
 rim.rotation.x=Math.PI/2;rim.position.y=y
 }
 const rotor=new T.Group();frame.add(rotor);rotors.push(rotor)
 part(rotor,new T.CylinderGeometry(1.1,1.4,2.2,16),steel)
 for(let i=0;i<8;i++){
 const a=i*Math.PI/4
 const blade=part(rotor,new T.BoxGeometry(1.1,.27,4.48),i%2?steel:brass)
 blade.position.set(3.16*Math.sin(a),0,3.16*Math.cos(a))
 blade.rotation.order='YXZ';blade.rotation.y=a;blade.rotation.z=.42
 }
 const wash=part(frame,new T.CylinderGeometry(5,7,10,24,1,true),new T.MeshBasicMaterial({color:0x97fff6,transparent:true,opacity:.065,depthWrite:false,side:T.DoubleSide}))
 wash.position.y=-5.5
 batchParts(rotor);batchParts(frame)
 }
 batchParts(slab)
 }
 const ribbon=[]
 for(let i=0;i<2;i++){
 let geo=new T.BufferGeometry(),positions=new T.BufferAttribute(new Float32Array(90),3)
 geo.setAttribute('position',positions)
 let strip=new T.Line(geo,new T.LineBasicMaterial({color:i?0xffc653:0x79fff8,transparent:true,opacity:.82}))
 strip.frustumCulled=false;scene.add(strip);ribbon.push(strip)
 }
 return (p,air,run,flight,dt)=>{
 breeze(p,air.weather,flight,dt)
 for(let rotor of rotors)rotor.rotation.y=run*9
 let storm=alpine?air.weather.storm||0:T.MathUtils.smoothstep(-p.z,2800,3000)*(1-T.MathUtils.smoothstep(-p.z,3700,3900))
 scene.fog.color.setHex(0x95bcdc).lerp(new T.Color(0x506070),storm)
 skyScene.background.setHex(0xbfd6d2).lerp(new T.Color(0x47586b),storm)
 banks(alpine?-3000:-p.z,run);mist(alpine?-3000:-p.z,run);sky(run,storm,air.city?.night);scene.fog.density=.00125+storm*.0018
 if(air.city?.night){scene.fog.color.setHex(0x414e91);scene.fog.density=.00108}
 ribbon.forEach((strip,i)=>{
 strip.material.color.setHex(air.goldReady?i?0xffb347:0xff4939:i?0xffc653:0x79fff8)
 let attr=strip.geometry.attributes.position
 let pos=p.clone().addScaledVector(air.right,(i?1:-1)*.36*Math.cos(air.bank))
 pos.y+=(i?1:-1)*.36*Math.sin(air.bank)
 if(!strip.visible||Math.abs(attr.getZ(0)-p.z)>6)for(let n=0;n<30;n++)attr.setXYZ(n,pos.x,pos.y,pos.z)
 attr.array.copyWithin(3,0,87);attr.setXYZ(0,pos.x,pos.y,pos.z);attr.needsUpdate=true
 strip.visible=flight&&!!(air.grip||air.v.length()>43)
 })
 }
}




