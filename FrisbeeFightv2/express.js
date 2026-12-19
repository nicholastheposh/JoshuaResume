import {plume} from './plume.js'
import {cabin} from './cabin.js'
import {railway} from './railway.js'
import * as T from 'three'
const {damp,clamp,smoothstep}=T.MathUtils
const colors=[0x62eeff,0xffb04a,0xd09cff]
const gateZ=-60
export function express(train,scene){
 const paintGates=[]
 const paints=[['TIDAL',0x62eeff],['EMBER',0xffb04a],['VIOLET',0xd09cff],['CRIMSON',0xff405e],['JADE',0x56ef91],['PEARL',0xf4f4ff]]
 for(const part of ['top','ring'])for(let i=0;i<paints.length;i++){
 const g=new T.Group(),mat=new T.MeshBasicMaterial({color:paints[i][1],toneMapped:false})
 g.position.set((i%3-1)*3.55,i<3?2.5:6,part==='top'?-96:-110)
 g.userData={part,index:i,label:part.toUpperCase()+' '+paints[i][0],color:'#'+paints[i][1].toString(16).padStart(6,'0')}
 for(const r of [1.6,1.39])g.add(new T.Mesh(new T.TorusGeometry(r,.065,8,40),mat))
 train.add(g);paintGates.push(g)
 }
 const gates=[]
 for(let i=0;i<3;i++){
 const gate=new T.Group()
 gate.position.set((i-1)*3.55,3,gateZ)
 const light=new T.MeshBasicMaterial({color:colors[i],toneMapped:false})
 for(let j=0;j<2;j++){
 const rim=new T.Mesh(new T.TorusGeometry(1.63-j*.17,j?.035:.115,8,48),light)
 gate.add(rim)
 }
 const haze=new T.Mesh(new T.CircleGeometry(1.59,48),new T.MeshBasicMaterial({color:colors[i],transparent:true,opacity:.18,depthWrite:false}))
 gate.add(haze)
 for(let k=0;k<12;k++){
 const tab=new T.Mesh(new T.BoxGeometry(.24,.12,.12),light)
 tab.position.set(1.32*Math.cos(k*Math.PI/6),1.32*Math.sin(k*Math.PI/6),0)
 tab.rotation.z=k*Math.PI/6;gate.add(tab)
 }
 gates.push(gate);train.add(gate)
 }
 const stack=new T.Group();scene.add(stack)
 for(let [y,r,h,c] of [[-4,4,9,0x283338],[1,4.4,1,0xba773a],[2,4.6,1,0x262a2c],[2.55,4.2,.12,0xff8733]]){
 const part=new T.Mesh(new T.CylinderGeometry(r,r*.93,h,32),y>2?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c}))
 part.position.y=y+3;stack.add(part)
 }
 const engine=(geo,c,x,y,z)=>{
 const obj=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,metalness:.55,roughness:.42}))
 obj.position.set(x,y,z);stack.add(obj)
 }
 const metal=0x2b4143,brass=0xc48a45
 engine(new T.CylinderGeometry(4.8,4.8,24,24).rotateX(Math.PI/2),metal,0,-2,5)
 for(let z=-6;z<=16;z+=4)engine(new T.TorusGeometry(4.82,.19,6,32),brass,0,-2,z)
 engine(new T.BoxGeometry(11,9,9),metal,0,-1,18)
 engine(new T.BoxGeometry(12,.55,10),brass,0,3.6,18)
 for(let s of [-1,1]){
 engine(new T.CylinderGeometry(.42,.42,23,10).rotateX(Math.PI/2),brass,s*4.5,0,5)
 }
 stack.position.y=8
 const exhaust=plume(stack,95)
 const flight=cabin(train,gates),move=railway(scene,stack)
 function travel(t){
 move(t)
 if(!stack.visible)return
 exhaust.begin()
 for(let i=0;i<52;i++){
 const u=(i/52+t*.58)%1,a=i*2.4+t
 exhaust.add(Math.sin(a)*(1+u*3),5.6+u*16+Math.sin(a*7)*u,u*42+Math.cos(a)*1.6,
 1.7+u*4.6,a*.58,i%3?0x484548:0x948981,.42*(1-u))
 }
 if(t<1.2){
 const u=1-(1-t/1.2)**3
 for(let i=0;i<40;i++){
 const a=i*2.4,r=1+u*(5+i%6)
 exhaust.add(Math.cos(a)*r,5.6+u*(1+i%5)+t*2,Math.sin(a)*r+t*12,
 (1+u*3)*(1+i%4*.13),a+u*2,i%4?0xffedd3:0xbeb2a1,.64*(1-t/1.2)**2)
 }
 }
 exhaust.end()
 }
 function begin(p){
 flight.begin(p);travel(-1)
 for(const g of paintGates)g.visible=false
 }
 function launch(p,t){
 travel(t);train.visible=false
 p.set(0,14+21*t-8*t*t,-10*t*t)
 }
 function camera(cam,p,t,launching,title){
 cam.fov=launching?68:76;cam.updateProjectionMatrix()
 if(title){cam.position.set(-.88,4,2.4);cam.lookAt(-.88,3,0)}
 else if(launching){
 const u=smoothstep(t,.5,1.23)
 cam.position.set((u-1)*14,p.y+1.46+9*(1-u),p.z+5.3+(1-u)*15)
 cam.lookAt(8*(1-u),p.y-4.5+4.9*u,p.z-2-9*(1-u))
 }else{
 flight.camera(cam,p)
 }
 }
 function step(p,dt,t,k){
 const state=flight.step(p,dt,t,k)
 if(state.picked>=0){
 for(const g of paintGates){
 g.visible=g.userData.part===(p.z> -96?'top':'ring')&&p.z>=-110.7
 if(Math.abs(p.z-g.position.z)<.7&&Math.hypot(p.x-g.position.x,p.y-g.position.y)<1.64){
 state.paint=g.userData.index;state.paintPart=g.userData.part
 }
 g.rotation.z=t*.45
 }
 }
 return state
 }
 return {...flight,step,gates,paintGates,stack,begin,launch,camera,travel}
}



