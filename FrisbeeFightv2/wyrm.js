import * as T from 'three'
import {plume} from './plume.js'
import {firefall} from './firefall.js'
import {tune} from './tuning.js'

const V=T.Vector3,{clamp,smoothstep}=T.MathUtils
export function wyrm(root,height,solid){
 const body=new T.Group(),head=new T.Group(),wings=[],bones=[],shots=[]
 root.add(body);body.add(head)
 const embers=plume(root,850,6),napalm=firefall(root)
 const metal=color=>new T.MeshStandardMaterial({color,metalness:.42,roughness:.38,flatShading:true,side:T.DoubleSide})
 const glow=color=>new T.MeshBasicMaterial({color,toneMapped:false,side:T.DoubleSide})
 const jade=metal(0x137777),black=metal(0x142434),gold=metal(0xf4b04e),fire=glow(0xff6126),light=glow(0xffec94)
 const shell=new T.IcosahedronGeometry(1,1),horn=new T.ConeGeometry(1,1,6)
 function part(parent,geo,mat,x,y,z,w,h,d){
 const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m
 }
 function spar(parent,a,b,r,mat){
 const delta=b.clone().sub(a),m=part(parent,horn,mat,...a.clone().lerp(b,.5).toArray(),r,delta.length(),r)
 m.quaternion.setFromUnitVectors(new V(0,1,0),delta.normalize());return m
 }
 part(head,shell,jade,0,0,0,6,5,7)
 part(head,shell,gold,0,-.4,5,4.5,2.7,6)
 const jaw=part(head,shell,black,0,-3,5,4.1,1.2,6)
 const throat=part(head,shell,fire,0,-2,8,3,1,3)
 for(const s of [-1,1]){
 part(head,shell,light,s*4.6,1,4,1.1,.75,1.8)
 spar(head,new V(s*3,3,-1),new V(s*8,9,-13),2,gold)
 for(let i=0;i<5;i++)spar(head,new V(s*4,2-i,-2),new V(s*(9-i*.65),6-i*2,-12+i),1.6,i%2?gold:black)
 for(let i=0;i<3;i++)spar(head,new V(s*3,-1,5+i*2),new V(s*3,-3,6+i*2),.5,light)
 }
 const dummy=new T.Object3D()
 function layer(geo,mat){
 const m=new T.InstancedMesh(geo,mat,38);body.add(m);return m
 }
 const scales=layer(shell,jade),belly=layer(shell,gold),spines=layer(horn,fire),bands=layer(shell,black)
 for(let i=0;i<38;i++)bones.push(new V())
 for(let j=0;j<3;j++)for(const side of [-1,1]){
 const hinge=new T.Group(),fan=new T.Group();body.add(hinge);hinge.add(fan)
 const tips=[[31,5,5],[33,1,-6],[27,-1,-15],[18,-1,-21],[7,0,-20]].map(([x,y,z])=>new V(x*side,y,z))
 const elbow=new V(11*side,4,4),base=new V(),verts=[]
 spar(fan,base,elbow,2.2,gold)
 tips.forEach((tip,i)=>{
 spar(fan,elbow,tip,i?.72:1.5,i?black:gold)
 if(!i)return
 const a=tips[i-1],mid=a.clone().lerp(tip,.5).lerp(elbow,.22)
 for(const v of [elbow,a,mid,elbow,mid,tip])verts.push(...v.toArray())
 })
 for(const v of [base,elbow,tips[4]])verts.push(...v.toArray())
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.computeVertexNormals()
 const silk=metal(0xbd3423);silk.emissive.setHex(0x68200c)
 fan.add(new T.Mesh(geo,silk))
 part(fan,shell,light,...elbow.toArray(),2.3,2.3,2.3)
 fan.scale.setScalar(1-j*.09)
 wings.push({model:fan,hinge,side,elbow,index:5+j*6,position:new V(),wing:true,castle:true,max:148,hp:0,radius:9})
 }
 const marker=new T.Mesh(new T.TorusGeometry(26,1,6,48).rotateX(Math.PI/2),fire)
 root.add(marker)
 const debris=new T.InstancedMesh(new T.DodecahedronGeometry(1),metal(0x534251),100)
 const halo=new T.Mesh(new T.TorusGeometry(1,.019,5,80),new T.MeshBasicMaterial({color:0xffce76,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 root.add(debris,halo)
 const origin=new V(),focus=new V(),goal=new V(),anchor=new V(),mouth=new V()
 let age,volley,burn,storm,dead,turn
 function reset(){
 age=burn=dead=turn=0;volley=3;storm=6
 debris.visible=halo.visible=body.visible=marker.visible=false;shots.length=0;napalm.clear();embers.begin();embers.end()
 for(const w of wings){w.hp=0;w.model.visible=false}
 }
 function emerge(q){
 reset();origin.copy(q);focus.copy(q);body.visible=true
 for(const [i,b] of bones.entries())b.copy(q).add(new V(0,-i*.8,0))
 for(const w of wings){w.position.copy(q);w.hp=w.max;w.model.visible=true}
 }
 function tick(p,v,dt,hit,blast,lift){
 age+=dt;embers.begin()
 const remaining=wings.filter(w=>w.hp).length
 if(!remaining)dead+=dt
 const fury=1-remaining/6
 // Bend the spine along the head's actual path. Preserve segment lengths in tight turns.
 const a=age*(.46+.04*fury)
 turn+=dt*(.48+.13*fury)
 const z=clamp(p.z,-720,0)
 goal.set(12*Math.sin(turn*2)+clamp(p.x,-8,8),clamp(p.y+26+39*Math.sin(a*1.7),36,310),z+148*Math.cos(turn))
 if(goal.z>10)goal.x+=65*smoothstep(goal.z,10,80)*Math.sin(turn*2)
 goal.y=Math.max(goal.y,height(goal.x,goal.z)+78)
 if(goal.z< -420)goal.y=Math.min(goal.y,155)
 if(age<2)goal.lerp(origin.clone().add(new V(0,80,0)),1-smoothstep(age,.4,2))
 bones[0].lerp(goal,1-Math.exp(-dt*2.2))
 for(let i=1;i<bones.length;i++){
 const b=bones[i],prev=bones[i-1]
 b.x+=dt*4*Math.sin(3*age-i*.4);b.y+=dt*5*Math.cos(age*3-i*.4)
 b.sub(prev).normalize().multiplyScalar(3.6*smoothstep(age,0,1.8)).add(prev)
 }
 focus.copy(bones[9]);head.position.copy(bones[0]);head.lookAt(p)
 for(const [i,b] of bones.entries()){
 const width=(4.4+.65*Math.cos(i*.7))*(1-.88*smoothstep(i,14,39))
 dummy.position.copy(b);dummy.lookAt(bones[Math.max(0,i-1)])
 function stamp(mesh,x,y,z,w,h,d){
 dummy.position.set(x,y,z).applyQuaternion(dummy.quaternion).add(b)
 dummy.scale.set(w,h,d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)
 }
 stamp(scales,0,0,0,width,width,4.1)
 stamp(belly,0,-width*.44,0,width*.87,width*.7,3.7)
 stamp(bands,0,0,-1.3,width*1.03,width*1.03,1)
 stamp(spines,0,width,0,width*.32,width*1.6,width*.45)
 if(age>2&&!dead&&p.distanceToSquared(b)<(width+1)**2)hit('bite')
 }
 for(const m of [scales,belly,spines,bands]){m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere()}
 for(const w of wings){
 w.hinge.position.copy(bones[w.index]);w.hinge.lookAt(bones[w.index-2])
 w.model.rotation.z=w.side*(.22+.53*Math.sin(turn*7-w.index*.21))
 w.model.rotation.y=w.side*(.16+.09*Math.cos(turn*7))
 w.position.copy(w.elbow);w.model.localToWorld(w.position)
 }
 debris.visible=halo.visible=age<2.2||dead>0
 if(debris.visible){
 const t=dead||age
 halo.position.copy(dead?focus:origin);halo.rotation.set(1.3,t*.3,0)
 halo.scale.setScalar(t*99);halo.material.opacity=Math.max(0,1-t*.64)
 for(let i=0;i<100;i++){
 const a=i*2.4,r=(15+i%45)*t
 dummy.position.copy(dead?bones[i%38]:origin)
 dummy.position.add(new V(Math.sin(a)*r,t*(i%67)-26*t*t,Math.cos(a)*r))
 dummy.rotation.set(i+t*3,a,t*4)
 dummy.scale.set(2,3,5).multiplyScalar((1+i%4*.2)*(1-smoothstep(t,.5,2.2)))
 dummy.updateMatrix();debris.setMatrixAt(i,dummy.matrix)
 }
 debris.instanceMatrix.needsUpdate=true;debris.computeBoundingSphere()
 if(dead>.55)body.visible=false
 for(let i=0;i<220;i++){
 const q=dead?bones[i%38]:origin,r=(12+i%55)*t
 embers.add(q.x+r*Math.cos(i*2.4),q.y+t*(i%81-23)-17*t*t,q.z+r*Math.sin(i*2.4),2+i%12,i+t,i%3?0xff5820:0xffdf68,Math.max(0,1-t/2.2))
 }
 }
 if(!dead){
 volley-=dt;storm-=dt
 jaw.position.y=-3-Math.max(0,.8-volley)*3;throat.scale.y=1+Math.max(0,.8-volley)*3
 mouth.set(0,-2,10);head.localToWorld(mouth)
 if(volley<=0){
 volley=2.45-fury*.92
 const lead=Math.min(1.55,p.distanceTo(mouth)/113)
 for(let i=-2;i<=2;i++){
 const dir=p.clone().addScaledVector(v,lead*.81).sub(mouth).normalize().applyAxisAngle(new V(0,1,0),i*.094)
 shots.push({q:mouth.clone(),v:dir.multiplyScalar(111+fury*21),life:4})
 }
 blast(mouth.clone(),.25)
 }
 if(storm<=1.6&&!marker.visible){
 anchor.copy(p).addScaledVector(v,1.3);anchor.y=Math.max(anchor.y,height(anchor.x,anchor.z)+16)
 marker.visible=true;marker.position.copy(anchor)
 }
 if(storm<=0){
 marker.visible=false;storm=8-fury*2;napalm.clear();burn=tune.bomber.duration;blast(anchor.clone(),.5)
 }
 if(burn>0){
 burn-=dt;napalm.draw(p,anchor,anchor.y,1,burn,height,()=>hit('fire'),lift)
 if(burn<=0)napalm.clear()
 }
 for(let i=shots.length-1;i>=0;i--){
 const f=shots[i];f.life-=dt;f.q.addScaledVector(f.v,dt)
 const close=p.distanceTo(f.q)<5
 if(close||solid(f.q)||f.q.y<height(f.q.x,f.q.z)||f.life<=0){
 if(close)hit('fire');shots.splice(i,1);continue
 }
 for(let j=0;j<9;j++){
 const q=f.q.clone().addScaledVector(f.v,-.016*j)
 embers.add(q.x,q.y,q.z,4.6-j*.38,j+age*6,j<2?0xfff4ad:0xff410d,1-j*.1)
 }
 }
 }else{marker.visible=false;if(burn){burn=0;napalm.clear()}}
 embers.end()
 }
 reset()
 return {gust:delta=>bones[0].add(delta),reset,emerge,tick,wings,focus,get warning(){return marker.visible?'NAPALM':volley<.75?'FIREBALLS':''},get done(){return dead>1.75}}
}
