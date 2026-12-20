import * as T from 'three'
const colors={missile:0x66ffed,hostile:0xff4935,twin:0x7ffff7,scatter:0xffbf45,rail:0xc29bff,flak:0xff6531,orb:0xff4141}
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const templates={}
const canvas=document.createElement('canvas')
canvas.width=canvas.height=64
const ctx=canvas.getContext('2d'),glow=ctx.createRadialGradient(32,32,0,32,32,32)
glow.addColorStop(0,'white');glow.addColorStop(.28,'#ffffff80');glow.addColorStop(1,'#ffffff00')
ctx.fillStyle=glow;ctx.fillRect(0,0,64,64)
const halo=new T.CanvasTexture(canvas)
function build(type){
 const group=new T.Group(),tint=colors[type]
 const solid=new T.MeshBasicMaterial({color:tint,toneMapped:false})
 const core=new T.MeshBasicMaterial({color:0xfff6da,toneMapped:false})
 const shell=new T.MeshStandardMaterial({color:0x415861,metalness:.52,roughness:.4})
 function add(geo,mat,z){
 const m=new T.Mesh(geo,mat)
 m.position.z=z;group.add(m);return m
 }
 const missile=type==='missile'||type==='hostile'
 if(missile){
 for(const [w,h] of [[4,4],[11,.55]]){
 const flare=new T.Sprite(new T.SpriteMaterial({map:halo,color:tint,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
 flare.position.z=-.86;flare.scale.set(w,h,1);group.add(flare)
 }
 add(new T.CylinderGeometry(.092,.118,.63,10).rotateX(Math.PI/2),shell,0)
 add(new T.ConeGeometry(.103,.25,10).rotateX(Math.PI/2),solid,.42)
 for(let i=0;i<4;i++){
 const a=i*Math.PI/2
 const fin=add(new T.BoxGeometry(.18,.033,.23),solid,-.23)
 fin.rotation.z=a;fin.position.x=.14*Math.cos(a);fin.position.y=.14*Math.sin(a)
 }
 add(new T.ConeGeometry(.102,.65,8).rotateX(-Math.PI/2),core,-.61)
 }else{
 const radius={rail:.12,scatter:.22,twin:.19,orb:.23,flak:.42}[type]
 const length={rail:3.4,scatter:.36,twin:.75,orb:.28,flak:.72}[type]
 add(new T.SphereGeometry(radius,10,8).scale(1,1,length/radius),type==='orb'?solid:core,0)
 if(type==='rail')for(let i of [-1,1])add(new T.BoxGeometry(.032,.032,5),solid,-1).position.x=i*.18
 }
 const light=new T.Sprite(new T.SpriteMaterial({map:halo,color:tint,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
 light.scale.setScalar(missile?1.38:type==='flak'?2.5:type==='rail'?1.65:1.48)
 light.position.z=missile?-.44:0;group.add(light)
 // Bake the nose and fins together. All glows use one camera-facing quad.
 const groups=new Map(),lights=[]
 for(const part of group.children){
 if(part.isSprite){lights.push(part);continue}
 part.updateMatrix()
 if(!groups.has(part.material))groups.set(part.material,[])
 groups.get(part.material).push(part.geometry.applyMatrix4(part.matrix))
 }
 const parts=[]
 for(const [material,list] of groups)parts.push({material,geometry:list.length===1?list[0]:mergeGeometries(list)})
 return {parts,lights,items:[],tint:new T.Color(tint)}
}
export function projectile(type,origin){
 templates[type]??=build(type)
 const m=new T.Group()
 m.position.copy(origin);m.userData.type=type
 return m
}
// Physics owns transforms, while render buffers grow only at new high-water marks.
export function shotRenderer(scene){
 const glow={geometry:new T.PlaneGeometry(),material:new T.MeshBasicMaterial({
 map:halo,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})}
 const instances=new Map()
 const pos=new T.Vector3(),size=new T.Vector3(),matrix=new T.Matrix4(),bound=new T.Sphere()
 function prepare(part,count){
 let mesh=instances.get(part)
 if(mesh&&mesh.instanceMatrix.count<count){
 scene.remove(mesh);mesh.dispose();mesh=null
 }
 if(!mesh&&count){
 mesh=new T.InstancedMesh(part.geometry,part.material,Math.max(16,T.MathUtils.ceilPowerOfTwo(count)))
 instances.set(part,mesh)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(mesh)
 }
 if(mesh){mesh.visible=count>0;mesh.count=count}
 return mesh
 }
 function upload(mesh){
 if(!mesh?.count)return
 mesh.instanceMatrix.needsUpdate=true
 if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
 mesh.computeBoundingSphere()
 }
 return (shots,cam,frustum)=>{
 let count=0
 for(const m of Object.values(templates))m.items.length=0
 for(const {m} of shots){
 const t=templates[m.userData.type]
 if(!t||!m.visible)continue
 bound.center.copy(m.position);bound.radius=7*m.scale.x
 if(!frustum.intersectsSphere(bound))continue
 t.items.push(m);count+=t.lights.length
 m.updateMatrix()
 }
 const halos=prepare(glow,count)
 let index=0
 for(const {parts,lights,items,tint} of Object.values(templates)){
 for(const part of parts){
 const mesh=prepare(part,items.length)
 for(let i=0;i<items.length;i++)mesh.setMatrixAt(i,items[i].matrix)
 upload(mesh)
 }
 for(const m of items){
 const scale=m.scale.x*(lights.length>1?T.MathUtils.clamp(cam.position.distanceTo(m.position)/48,.09,1):1)
 for(const light of lights){
 pos.copy(light.position).applyMatrix4(m.matrix)
 size.copy(light.scale).multiplyScalar(scale)
 halos.setMatrixAt(index,matrix.compose(pos,cam.quaternion,size))
 halos.setColorAt(index++,tint)
 }
 }
 }
 upload(halos)
 }
}
export function trace(b,dt){
 const pos=b.m.position
 b.history??=[]
 const last=b.history.at(-1)
 if(!last||last.distanceToSquared(pos)>.006)b.history.push(pos.clone())
 if(b.history.length>(b.homing?32:b.damage===38?24:10))b.history.shift()
 if(last&&last.distanceToSquared(pos)>.00001)b.m.lookAt(pos.clone().multiplyScalar(2).sub(last))
 b.m.rotateZ(b.life*6)
}
export function trails(g,shots,project){
 g.save()
 g.lineCap='round';g.globalCompositeOperation='lighter'
 for(let b of shots){
 const list=b.history
 if(!list?.length)continue
 const type=b.m.userData.type
 g.strokeStyle='#'+(colors[type]??0xeaffff).toString(16).padStart(6,'0')
 let [x,y,z]=project(list[0])
 for(let i=1;i<list.length;i++){
 const [u,v,w]=project(list[i]),f=i/list.length
 if(z<1&&w<1&&z>0&&w>0){
 g.globalAlpha=f*.66;g.lineWidth=f*(b.homing?4.5:type==='rail'?6:2.6)
 g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
 }
 x=u;y=v;z=w
 }
 }
 g.restore()
}
