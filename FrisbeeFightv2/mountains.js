export const canopy=(r,h,y)=>mergeGeometries([0,1,2].map(n=>new T.ConeGeometry(r-n,h,6).translate(0,y+n*3,0)))
import {batchParts} from './static-batch.js'
import {fleetInstances} from './fleet-instances.js'
import {fitPlates} from './plating.js'
import {tune} from './tuning.js'
import {snowfall,snowBanks} from './weather.js'
import {summit} from './summit.js'
import {summits as mountainsData,elevation,slope,grade} from './range.js'
import {makeYeti,perch,animateYeti} from './yeti.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const V=T.Vector3
const snow=0xedfaff
// Jagged ridgelines with a broken snowline on each facet.
function peak(seed){
 const pos=[],colors=[]
 function face(a,b,c,tint){
 const col=new T.Color(tint)
 for(const v of [a,b,c]){pos.push(...v);colors.push(...col.toArray())}
 }
 function pt(i,j){
 const a=i%40*Math.PI/20,h=j/12
 const r=(1-h)**.79*(1+.14*Math.cos(5*a+seed)+.08*Math.cos(9*a-h*3)+.045*Math.sin(17*a))
 const noise=.046*Math.sin(a*7+seed+j*.8)+.025*Math.cos(13*a-j)
 return [r*Math.cos(a)+h*.08,h+noise*(1-h)-(j===0?.95:0),r*Math.sin(a)]
 }
 for(let i=0;i<40;i++)for(let j=0;j<12;j++){
 const a=pt(i,j),b=pt(i+1,j),c=pt(i+1,j+1),d=pt(i,j+1)
 const line=6.6+1.1*Math.cos(i*3+seed)
 const stone=[0x4d6078,0x56687e,0x64768b][Math.floor(j*.7+.45*Math.cos(i))%3]||0x52677d
 face(a,d,b,j>line?snow:stone)
 if(j!==11)face(b,d,c,j+.65>line?0xdceffa:stone)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
 return g
}
export function mountains(root,sky,ships){
 const zone=new T.Group(),preview=new T.Group()
 root.add(zone);sky.add(preview)
 const gate=summit(zone),yeti=[],wings=[],drones=[]
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const summits=Array.from({length:5},(_,i)=>peak(i))
 for(let i=-3;i<=3;i++){
 const m=new T.Mesh(summits[i+3<5?i+3:1],mat)
 m.position.set(i*159,-145,-920+Math.abs(i)*18);m.scale.set(234,332+78*Math.cos(i*3),205)
 preview.add(m)
 }
 const fur=new T.MeshStandardMaterial({color:snow,flatShading:true}),dark=new T.MeshStandardMaterial({color:0x19334a})
 const hot=new T.MeshBasicMaterial({color:0xff5928,toneMapped:false})
 const lump=new T.IcosahedronGeometry(1,1)
 function body(parent,x,y,z,w,h,d,m){
 const obj=new T.Mesh(lump,m);obj.position.set(x,y,z);obj.scale.set(w,h,d);parent.add(obj);return obj
 }
 const birdGeo=new T.ConeGeometry(1,1,3)
 for(let i=0;i<20;i++)yeti.push(makeYeti(zone,i))
 const birds=new T.InstancedMesh(birdGeo,dark,120)
 birds.frustumCulled=false;zone.add(birds)
 const tmp=new T.Object3D()
 const flakeGeo=new T.BufferGeometry(),xyz=new T.BufferAttribute(new Float32Array(7200),3)
 flakeGeo.setAttribute('position',xyz)
 const mapCanvas=document.createElement('canvas')
 mapCanvas.width=mapCanvas.height=32
 const ctx=mapCanvas.getContext('2d'),gradient=ctx.createRadialGradient(16,16,0,16,16,16)
 gradient.addColorStop(0,'white');gradient.addColorStop(.55,'#ffffffda');gradient.addColorStop(1,'#ffffff00')
 ctx.fillStyle=gradient;ctx.fillRect(0,0,32,32)
 const map=new T.CanvasTexture(mapCanvas)
 const flakes=new T.Points(flakeGeo,new T.PointsMaterial({map,color:0xf4ffff,size:.21,transparent:true,opacity:.9,depthWrite:false}))
 flakes.frustumCulled=false;zone.add(flakes)
 const blizzardGeo=new T.BufferGeometry()
 const cloudPos=new T.BufferAttribute(new Float32Array(12000),3)
 blizzardGeo.setAttribute('position',cloudPos)
 const blizzard=new T.Points(blizzardGeo,new T.PointsMaterial({map,color:0xffffff,size:1.85,transparent:true,opacity:.77,depthWrite:false}))
 blizzard.frustumCulled=false;zone.add(blizzard)
 const drone=new T.Group()
 body(drone,0,0,0,1.25,.32,1.25,dark)
 body(drone,0,.25,0,.62,.25,.62,hot)
 drone.add(new T.Mesh(new T.TorusGeometry(1.23,.12,6,24).rotateX(Math.PI/2),hot))
 for(let i=0;i<12;i++){
 const model=drone.clone()
 drones.push({model,position:model.position,hp:0})
 }
 for(const r of ships.raiders){
 const kit=new T.Group();r.group.add(kit);r.kit=kit
 const plate=new T.MeshStandardMaterial({color:0x385370,metalness:.54,roughness:.37})
 for(let i=-5;i<=5;i++){
 const z=i*3.27,rad=8.15*Math.sqrt(1-z*z/361)
 const m=new T.Mesh(new T.CylinderGeometry(rad,rad,3.05,24,1,true).rotateX(Math.PI/2),plate)
 m.position.z=z;m.userData.band=i+5;kit.add(m)
 }
 const brass=new T.MeshStandardMaterial({color:0xe8ad56,metalness:.5})
 for(const s of [-1,1]){
 const cap=new T.Mesh(new T.SphereGeometry(1,24,12).scale(5,5,3),plate)
 cap.position.z=s*16.9;cap.userData.band=s<0?0:10;kit.add(cap)
 for(const z of [13,16,18]){
 const band=new T.Mesh(new T.TorusGeometry(z===13?6.2:4.8,.26,6,24),brass)
 band.position.z=s*z;kit.add(band)
 }
 const shield=new T.Mesh(new T.BoxGeometry(.65,4.4,21),plate)
 shield.position.set(s*3.15,-19,0);kit.add(shield)
 for(let i=-4;i<=4;i++){
 const trim=new T.Mesh(new T.BoxGeometry(.24,3.5,.26),brass)
 trim.position.set(s*3.54,-19,i*2.3);kit.add(trim)
 }
 }
 const ropeMaterial=new T.MeshBasicMaterial({color:0xffbe44})
 for(const x of [-3,3])for(const z of [-9,0,9]){
 const rope=new T.Mesh(new T.CylinderGeometry(.14,.14,10,6),ropeMaterial)
 rope.position.set(x,-11,z);kit.add(rope)
 }
 batchParts(kit)
 }
 const skyline=new T.MeshBasicMaterial({color:0x91b4cf,fog:false,toneMapped:false})
 const cityParts=[]
 ships.city.traverse(m=>{if(m.isMesh)cityParts.push([m,m.material])})
 const clouds=[],forest=new T.Group()
 const vapor=new T.MeshBasicMaterial({map,color:0xc6e0f8,transparent:true,opacity:.125,depthWrite:false})
 let bankClock=0
 const banks=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map,transparent:true,opacity:.37,depthWrite:false, fog:true}),20*32)
 banks.frustumCulled=false;banks.count=0;zone.add(banks)
 const bankPoint=new V(),bankSize=new V()
 const shades=[0x58759b,0x8cadca,0xffffff,0xc9ebff].map(c=>new T.Color(c))
 const mist=new T.InstancedMesh(new T.PlaneGeometry(),vapor,75*13)
 mist.instanceMatrix.setUsage(T.DynamicDrawUsage)
 zone.add(mist,forest)
 for(let j=0;j<75;j++)for(let i=-6;i<=6;i++){
 clouds.push({point:new V(i*158+70*Math.cos(j*3.41+i),grade(j*102)+19+10*Math.sin(i*23+j),-j*102+48*Math.cos(i*21)),
 size:new V(330,38+17*Math.sin(j+i),1)})
 }
 const pine=canopy(4,10,4),snowcap=canopy(3.65,9,5)
 const distant=new T.ConeGeometry(4,16,5).translate(0,7,0)
 const frost=new T.ConeGeometry(3.65,15,5).translate(0,8,0)
 const needles=new T.MeshLambertMaterial({color:0x224854}),ice=new T.MeshLambertMaterial({color:0xddefff})
 const drawDrones=fleetInstances(zone,drone,drones,2)
 const cloudBound=new T.Sphere(new V(),169)
 function visibility(view,cam){
 drawDrones(view)
 let visible=0
 snowBanks(bankClock,(x,y,d,i)=>{
  cloudBound.center.set(x,y,-d)
  if(!view.intersectsSphere(cloudBound)||cam.position.distanceToSquared(cloudBound.center)>1450**2)return
  for(let j=0;j<32;j++){
   const a=j*2.4+i+bankClock*(.27+.04*(j%3)),h=Math.sin(a*.8+j)
   const ribbon=j>=23
   bankPoint.set(x+Math.cos(a)*85,y+44*h,-d+Math.sin(a)*67)
   bankSize.set(ribbon?160:115+40*Math.cos(a),ribbon?4+3*Math.sin(a):87+24*h,1)
   banks.setMatrixAt(visible,tmp.matrix.compose(bankPoint,cam.quaternion,bankSize))
   banks.setColorAt(visible++,shades[ribbon?2:h<-.3?0:h<.2?1:3])
  }
 })
 banks.count=visible;banks.instanceMatrix.needsUpdate=true
 if(banks.instanceColor)banks.instanceColor.needsUpdate=true
 let n=0
 for(const {point,size} of clouds){
 cloudBound.center.copy(point).add(mist.position)
 if(!view.intersectsSphere(cloudBound))continue
 mist.setMatrixAt(n++,tmp.matrix.compose(point,cam.quaternion,size))
 }
 mist.count=n;mist.visible=n>0
 if(n){mist.instanceMatrix.needsUpdate=true;mist.computeBoundingSphere()}

 }
 function setup(on){
 gate.reset()
 zone.visible=on;preview.visible=!on;ships.flock.visible=!on
 ships.city.position.set(on?-94:-158,on?181:397,on?-863:-1690)
 for(const [part,material] of cityParts)part.material=on?material:skyline
 for(const r of ships.raiders){
 r.slot=ships.raiders.indexOf(r);fitPlates(r.kit,r.slot);r.kit.visible=on;r.group.scale.setScalar(on?1.55:1)
 const pivot=r.group.children[1]
 pivot.children[0].geometry=on?r.group.userData.heavy:r.group.userData.normal
 pivot.position.y=on?-19:-12
 r.hp=r.max=on?tune.armored.hp:tune.pirate.hp;r.launched=false
 if(on)r.position.copy(r.origin)
 }
 for(const d of drones){d.hp=0;d.model.visible=false}
 if(!on){for(const a of yeti){a.hp=0;a.model.visible=false}return}
 wings.length=0
 const rare=[1+Math.floor(Math.random()*8),9+Math.floor(Math.random()*9)]
 mountainsData.forEach((o,i)=>{
 wings.push(new V(o.x,o.h+8,-o.d))
 perch(yeti[i],o,rare.includes(i))
 })
 forest.traverse(m=>{if(m.isInstancedMesh)m.dispose()})
 forest.clear()
 const cells=new Map()
 let seed=92837
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<870;i++){
 const x0=rand()*1920-960,d0=rand()*7340
 for(let j=0;j<10;j++){
 const x=x0+rand()*76-38,z=d0+rand()*76-38,y=elevation(x,z)
 if(y>940||y-grade(z)>68||slope(x,z).y<.964||Math.abs(x)<30)continue
 const scale=.65+1.32*rand()
 const key=Math.floor(x/320)+100*Math.floor(z/320)
 if(!cells.has(key))cells.set(key,{trees:[],banks:[],bounds:new T.Box3()})
 const cell=cells.get(key),point=new V(x,y,-z)
 cell.bounds.expandByPoint(point)
 const matrix=new T.Matrix4().makeScale(scale,scale,scale).setPosition(point)
 cell.trees.push(matrix)
 if(y>781)cell.banks.push(matrix)
 }
 }
 for(const {trees,banks,bounds} of cells.values()){
 const lod=new T.LOD()
 bounds.getCenter(lod.position)
 function layer(geometry,material,items){
 const mesh=new T.InstancedMesh(geometry,material,items.length)
 items.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix))
 mesh.position.copy(lod.position).negate()
 return mesh
 }
 for(const far of [false,true]){
 const group=new T.Group()
 group.add(layer(far?distant:pine,needles,trees))
 if(banks.length)group.add(layer(far?frost:snowcap,ice,banks))
 lod.addLevel(group,far?530:0,.1)
 }
 forest.add(lod)
 }
 }
 setup(false)
 function tick(p,air,dt,t,shoot,cut,hit,grab){
 const d=-p.z
 air.snow=snowfall(p.y,d,t,air.weather.storm,p.x);bankClock=t
 gate.tick(p,air,dt,t,shoot,hit,grab)
 for(const r of ships.raiders){
 if(!r.hp)continue
 const dist=r.position.distanceTo(p)
 const local=p.clone().sub(r.position).applyQuaternion(r.group.quaternion.clone().invert())
 if(dist<32&&Math.abs(local.x)<6.4&&Math.abs(local.z)<16&&p.y<r.position.y-12&&p.y>r.position.y-23){
 r.kit.visible=false;cut(r);continue
 }
 if(!r.launched&&dist<195){
 r.launched=true
 for(let i=-1;i<=1;i++){
 const b=drones.find(b=>!b.hp);if(!b)break
 b.hp=b.max=tune.drone.hp;b.model.visible=true;b.position.copy(r.position).add(new V(i*7,-29,0))
 b.cd=1.5+i*.35;b.slot=i;b.age=0
 }
 }
 }
 for(const b of drones)if(b.hp){
 b.age+=dt;b.cd-=dt
 if(b.age>12||p.distanceTo(b.position)>265){b.model.visible=false;b.hp=0;continue}
 const dest=p.clone().add(new V(b.slot*17+9*Math.sin(t*2+b.slot),5+6*Math.sin(t),-38))
 b.position.add(dest.sub(b.position).clampLength(0,tune.drone.speed*dt*(b.pace||1)));b.model.rotation.z=.45*Math.sin(4*t+b.slot)
 if(b.cd<=0){shoot(b.position,false);b.cd=tune.drone.reload}
 }
 for(const a of yeti)if(a.index<18)animateYeti(a,p,air,dt,t,shoot,hit,grab)
 }
 const drift=new V()
 function draw(p,t,air){
 ships.city.position.y=220+Math.max(0,grade(7000)-p.y)*.18
 ships.city.position.z=-1360+560*T.MathUtils.smoothstep(-p.z,0,6900)
 mist.position.x=22*Math.sin(t*.19)
 if(!zone.visible)return
 for(let i=0;i<120;i++){
 const b=wings[Math.floor(i/6)],a=t*.42+i*.83
 tmp.position.copy(b).add(new V(29*Math.cos(a),7*Math.sin(a*3),28*Math.sin(a)))
 tmp.rotation.set(.3,a,Math.PI/2+.6*Math.sin(t*9+i));tmp.scale.set(.36,3,.5)
 tmp.updateMatrix();birds.setMatrixAt(i,tmp.matrix)
 }
 birds.instanceMatrix.needsUpdate=true
 const high=T.MathUtils.smoothstep(p.y,570,1190)
 drift.addScaledVector(air.weather.flow,Math.max(0,Math.min(.06,t-(drift.last||0))))
 drift.last=t
 flakeGeo.setDrawRange(0,Math.floor(high*180+2200*(air.snow||0)))
 for(let i=0;i<flakeGeo.drawRange.count;i++)xyz.setXYZ(i,p.x+T.MathUtils.euclideanModulo(i*53.97+drift.x,100)-50,p.y+30-T.MathUtils.euclideanModulo(i*47.2+t*12-drift.y*.5,60),p.z+T.MathUtils.euclideanModulo(i*17.89+drift.z,110)-55)
 xyz.needsUpdate=true
 blizzard.visible=p.y>460||-p.z>1700
 if(blizzard.visible)for(let i=0;i<4000;i++){
 const z=Math.floor(-p.z/349+i%4)*349+87-22*Math.sin(t*.45)+61*Math.sin(i*15.43)
 cloudPos.setXYZ(i,p.x+T.MathUtils.euclideanModulo(i*73.654+drift.x,1180)-590,Math.max(810,grade(z)+580)-(i*26.271+t*17)%Math.min(590,Math.max(0,grade(z)-320)+1),-z)
 }
 if(blizzard.visible)cloudPos.needsUpdate=true
 }
 return {setup,hidePreview:()=>{preview.visible=false;ships.city.visible=false},tick,draw,visibility,drones,yeti,gate}
}
