import {tune} from './tuning.js'
import {profiles} from './hull.js'
import {wreckage} from './wreck.js'
import {autoShield} from './shield.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {center,shelf,lakes,bed,wall} from './canyon.js'

// Hull-local cannon mouths are shared by both gondolas and the firing code.
const broadside=[-6,-4,-2,0],mouthX=4.04,mouthY=-12.85
export function pirateMuzzle(ship,side,index){
 const hull=ship.hull
 const muzzle=new T.Vector3(side*mouthX,mouthY,broadside[index%broadside.length])
 // Stay in flight coordinates even as the duel camera shifts the valley.
 for(let node=hull;node&&node!==ship.group.parent;node=node.parent){
  muzzle.multiply(node.scale).applyQuaternion(node.quaternion).add(node.position)
 }
 return muzzle
}
const brass=0xce9b4f,iron=0x253137,olive=0x49553b,canvas=0xf1dfac
// Bake static parts into one vertex-coloured mesh per assembly.
function model(build){
 const parts=[]
 function add(g,c,x,y,z,rot=[0,0,0]){
 const col=new T.Color(c)
 g.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]).translate(x,y,z)
 const a=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
 for(let i=0;i<a.count;i++)a.setXYZ(i,col.r,col.g,col.b)
 g.setAttribute('color',a)
 g.deleteAttribute('uv')
 parts.push(g.index?g.toNonIndexed():g)
 }
 const box=(x,y,z,w,h,d,c,r)=>add(new T.BoxGeometry(w,h,d),c,x,y,z,r)
 const tube=(x,y,z,a,b,h,c,r)=>add(new T.CylinderGeometry(a,b,h,12),c,x,y,z,r)
 const line=(a,b,r,c)=>{
 let v=new T.Vector3(...b).sub(new T.Vector3(...a))
 const geo=new T.CylinderGeometry(r,r,v.length(),6)
 geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()))
 add(geo,c,...a.map((n,i)=>(n+b[i])/2))
 }
 build({add,box,tube,line})
 const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.64,metalness:.23,side:T.DoubleSide}))
 mesh.castShadow=mesh.receiveShadow=true
 return mesh
}
export function warship(carrier=false,far=false){
 const {length:L,height:H,width}=profiles[+carrier]
 const unit=carrier?2:1.65
 return model(({box,tube,add,line})=>{
 // Build a sweeping cross section with a chamfered keel and a tapered prow.
 const nose=L*.27,stations=far?12:48
 const section=[[-.53,-1.3],[.53,-1.3],[.96,-1],[1,-.84],[1,.88],[.91,1],[-.91,1],[-1,.88],[-1,-.84],[-.96,-1]]
 const shell=[],trim=[]
 const point=(i,j)=>{
 const z=i<=stations?L-2*L*i/stations:-L-(i-stations)*nose/8
 const t=Math.max(0,(i-stations)/8)
 const [x,y]=section[j%section.length]
 return [x*width(z)*(1-.94*t*t),y*H*(1-.28*t*t)+t*t*H*.12,z]
 }
 for(let i=0;i<stations+8;i++)for(let j=0;j<section.length;j++){
 const a=point(i,j),b=point(i,j+1),c=point(i+1,j+1),d=point(i+1,j)
 const list=[0,1,5,9].includes(j)?trim:shell
 list.push(...a,...b,...c,...a,...c,...d)
 }
 for(let i of [0,stations+8])for(let j=1;j<section.length-1;j++)shell.push(...point(i,0),...point(i,j),...point(i,j+1))
 for(const [list,color] of [[shell,olive],[trim,iron]]){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(list,3))
 geo.computeVertexNormals()
 add(geo,color,0,0,0)
 }
 for(let n of [-1,0,1]){
 const x=n*4.05*unit,y=-H*.22
 if(far){tube(x,y,L+.4,1.55*unit,1.55*unit,.6,0xffb54f,[Math.PI/2,0,0]);continue}
 add(new T.TorusGeometry(1.61*unit,.24*unit,8,32),brass,x,y,L+.27)
 for(const [r,z,c] of [[1.47,.24,iron],[.94,.45,0x9d4523],[.69,.67,0xffb54f]])
 add(new T.CylinderGeometry(r*unit,r*unit,.27,32),c,x,y,L+z,[Math.PI/2,0,0])
 }
 for(let i=-5;i<=5;i++)box(i*unit,H*.59,L+.1,.78*unit,.58*unit,.25,canvas)
 for(const s of [-1,1]){
 if(!far)for(const y of [-.84,-.6,.22,.84]){
 for(let j=0;j<24;j++){
 const z=L*(1-j/12),next=z-L/12
 line([s*width(z),y*H,z],[s*width(next),y*H,next],.21*unit,brass)
 }
 }
 if(!far)for(let i=-8;i<=8;i++){
 const z=i*L/8,x=width(z)
 box(x*s,0,z,.38,1.72*H,.42,0x343e30)
 if(i<8){
 const mid=z+L/16
 box(width(mid)*s,.54*H,mid,.26,.64*unit,1.55*unit,canvas)
 if(i%2===0)add(new T.TorusGeometry(.65*unit,.12*unit,6,20),brass,s*(width(mid)+.12),-.2*H,mid,[0,Math.PI/2,0])
 }
 }
 for(let i=-2;i<=2;i++){
 const z=i*L*.37,x=s*4*unit
 if(far){box(x,H+unit,z,3*unit,2*unit,4*unit,iron);box(.75*x,-1.46*H,z,3*unit,.5*H,3*unit,olive);continue}
 tube(x,H+.65*unit,z,1.7*unit,2.26*unit,1.6*unit,iron)
 add(new T.SphereGeometry(1.7*unit,14,8),olive,x,H+unit,z)
 line([x,H+1.2*unit,z],[x,H+1.9*unit,z-6*unit],.31*unit,iron)
 tube(.75*x,-1.46*H,z,1.65*unit,.95*unit,.5*H,olive)
 tube(.75*x,-1.72*H,z,1.1*unit,unit,.12*H,brass)
 }
 }
 box(0,H*1.4,L*.33,6*unit,.8*H,11*unit,olive)
 box(0,H*1.86,L*.33,6.5*unit,.16*H,8*unit,iron)
 for(let i=-2;i<=2;i++)box(i*unit,H*1.86,L*.33-4*unit,.74*unit,.55*unit,.33,canvas)
 for(const z of [-.27*L,.42*L]){
 tube(0,H*2.2,z,.12*unit,.38*unit,H*2.8,iron)
 for(const s of [-1,1])line([s*6*unit,H,z],[0,H*3.2,z],.1,iron)
 box(0,H*2.8,z,5*unit,.18*unit,.25*unit,brass)
 }
 })
}

function clothSurface(add,point,cols,rows,color){
 const vertices=[]
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
 const a=point(i/cols,j/rows),b=point((i+1)/cols,j/rows)
 const c=point((i+1)/cols,(j+1)/rows),d=point(i/cols,(j+1)/rows)
 vertices.push(...a,...b,...c,...a,...c,...d)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.computeVertexNormals();add(geo,color,0,0,0)
}
function pirate(heavy=false,far=false){
 const bag=model(({add,box,tube,line})=>{
 add(new T.SphereGeometry(1,far?16:32,far?8:16).scale(7.5,7.5,19),0xa4572d,0,0,0)
 if(!far)for(let z=-16;z<=16;z+=4){
 const r=7.63*Math.sqrt(1-z*z/361)
 add(new T.TorusGeometry(r,.13,5,32),z%8?iron:brass,0,0,z)
 }
 if(!far)for(let i=0;i<12;i++){
 let a=i*Math.PI/6
 for(let z=-18;z<18;z+=3){
 const pt=l=>[7.77*Math.sin(a)*Math.sqrt(1-l*l/361),7.77*Math.cos(a)*Math.sqrt(1-l*l/361),l]
 line(pt(z),pt(z+3),.07,iron)
 }
 }
 // Swept spars carry paired ochre and ivory panels with scalloped edges.
 for(const s of [-1,1])for(const z of [-10,5,15])for(const sign of [-1,1]){
 const tail=z===15,w=tail?7.7:10.6,h=tail?5.2:7.7
 function sail(u,v){
 const billow=Math.sin(Math.PI*u)*Math.sin(Math.PI*v)
 return [s*((tail?5.6:8.3)+3.7*v+1.24*billow),
 sign*(.24+v*(h-1.35*Math.sin(Math.PI*u)-1.3*u)),
 z-2.7+u*w*(1-.2*v)+v*(tail?5:1.9)-u*.92*Math.sin(v*Math.PI)]
 }
 for(const [lo,hi,color] of [[0,.61,0xefbb32],[.61,1,0xfff1d2]])
 clothSurface(add,(u,v)=>sail(lo+(hi-lo)*u,v),far?2:5,far?2:6,color)
 if(far)continue
 for(const u of [0,.61,1])for(let j=0;j<6;j++)line(sail(u,j/6),sail(u,(j+1)/6),.065,iron)
 for(const v of [0,.32,.68,1])for(let i=0;i<8;i++)line(sail(i/8,v),sail((i+1)/8,v),v===0?.12:.047,iron)
 line([s*3,0,z],sail(0,0),.17,iron)
 line(sail(0,1),[s*3,sign*3,z-4],.055,iron)
 line(sail(1,1),[s*2,sign*3,z+3],.055,iron)
 }
 if(!far)for(const z of [-18.7,18.7]){
 tube(0,0,z,1.34,1.34,1.25,iron,[Math.PI/2,0,0])
 add(new T.TorusGeometry(1.04,.2,6,18),brass,0,0,z+Math.sign(z)*.63)
 }
 })
 const gondola=model(({add,box,tube,line})=>{
 if(!heavy)for(let s of [-1,1])for(let z of [-9,0,9])line([s*4,-4,z],[s*2,-11,z],.115,iron)
 if(far){
 add(new T.SphereGeometry(1,12,6).scale(3,2,12),0x34515d,0,-12,0)
 box(0,-10,6,5.6,3,9,0x53727a)
 box(0,-8.49,6,5.9,.24,9.48,brass)
 return
 }
 const gold=0xf6cc57
 function hull(t,a){
 const z=t*24-12,u=Math.abs(2*t-1),bow=Math.pow(1-t,6)
 return [3*Math.sin(a)*(1-.22*u**4-.69*bow),-12+1.38*bow+.32*u**3+1.89*Math.cos(a)*(1-.48*bow),z]
 }
 clothSurface(add,(u,v)=>hull(u,v*Math.PI*2),32,20,0x34515d)
 for(const end of [0,1])clothSurface(add,(u,v)=>{
 const [x,y,z]=hull(end,u*2*Math.PI)
 return [x*v,y+(1-v)*(-12+end*-0.1-y),z]
 },20,1,iron)
 for(const s of [-1,1]){
 for(const angle of [.85,1.82,2.56])for(let i=0;i<24;i++)
 line(hull(i/24,s*angle),hull((i+1)/24,s*angle),.11,gold)
 for(let i=0;i<5;i++){
 const z=2.35+i*1.74
 box(s*2.77,-9.48,z,.18,1.2,1.52,0x1d3547)
 line([s*2.88,-10.1,z-.88],[s*2.88,-8.68,z+.05],.12,gold)
 line([s*2.88,-8.68,z+.05],[s*2.88,-10.1,z+.85],.12,gold)
 }
 for(const z of broadside){
 tube(s*(mouthX-.7),mouthY,z,.27,.32,1.46,iron,[0,0,Math.PI/2])
 add(new T.TorusGeometry(.29,.063,5,12),brass,s*mouthX,mouthY,z,[0,Math.PI/2,0])
 }
 line([s*2,-10.48,-6],[s*.18,-9.67,-13.35],.13,gold)
 }
 box(0,-10,6,5.6,3,9,0x53727a)
 box(0,-8.49,6,5.9,.24,9.48,gold)
 box(0,-10.01,-2,3.75,1.25,6,0x526d7c)
 for(const s of [-1,1])for(let i=0;i<5;i++)box(s*1.9,-9.84,-4.4+i*1.15,.11,.52,.76,canvas)
 for(let y of [-8.5,-10.6,-13.3])box(0,y,10.68,5.75,.23,.38,brass)
 for(let x of [-2,-1,0,1,2])box(x,-9.6,10.6,.15,2.2,.25,brass)
 for(let x of [-1.55,0,1.55]){
 add(new T.TorusGeometry(.59,.12,6,14),brass,x,-12,11.56)
 tube(x,-12,11.63,.43,.43,.2,iron,[Math.PI/2,0,0])
 }
 for(let s of [-1,1]){
 tube(s*1.45,-8,3,.49,.5,3,iron)
 tube(s*1.45,-6.5,3,.63,.63,.55,brass)
 line([s*2.48,-10.8,10],[s*5,-4,13],.07,iron)
 }
 for(let s of [-1,1]){
 for(let z=-8;z<=10;z+=2){
 const [x,y]=hull((z+12)/24,s*1.38)
 add(new T.TorusGeometry(.4,.1,5,12),gold,x,-.02+y,z,[0,Math.PI/2,0])
 tube(x,y,z,.33,.33,.12,canvas,[0,0,Math.PI/2])
 }
 for(let y of [-10.6,-9])box(2.86*s,y,6,.24,.25,10,brass)
 }
 })
 return {bag,gondola}
}
function capital(){
 return model(({box,tube,add})=>{
 tube(0,-35,0,176,52,70,iron);tube(0,0,0,184,173,12,0x5c6869)
 for(let i=0;i<155;i++){
 const a=i*2.4,r=Math.sqrt(i/155)*161,x=r*Math.cos(a),z=r*Math.sin(a)
 const h=22+(1-r/190)*(75+52*Math.cos(i*7.1))
 box(x,h/2,z,14,h,15,i%3?0x697677:0xb7a98b)
 tube(x,h+7,z,0,12,19,0x33485a)
 if(i%6===0)tube(x,h+28,z,.35,2,47,brass)
 }
 tube(0,103,0,20,35,206,0xb8a789)
 add(new T.SphereGeometry(24,18,12),0x476060,0,208,0)
 tube(0,246,0,.7,7,74,brass)
 for(let s of [-1,1])for(let k of [-1,1]){
 for(let j=0;j<34;j++){
 const geo=new T.TorusGeometry(8,2.1,6,12).scale(.74,1.28,1)
 geo.rotateY(j%2?1.35:0).rotateZ(s*.34)
 add(geo,iron,s*(114+4.8*j),-14*j,86*k)
 }
 }
 })
}
// Fit the full broadside and bow into the bend, including room for a grind.
export function berth(d,offset){
 let best,clearance=-Infinity
 for(const delta of [0,-20,20,-40,40,-60,60,-80,80]){
 const z=d+delta,y=shelf(z)+29
 let left=-Infinity,right=Infinity
 for(let l=z-60;l<=z+76;l+=4)for(let h=-13;h<=13;h+=6.5){
 left=Math.max(left,wall(l,y+h-bed(l),-1))
 right=Math.min(right,wall(l,y+h-bed(l),1))
 }
 const space=(right-left)*.5
 if(space<=clearance)continue
 clearance=space
 const x=space>=18?T.MathUtils.clamp(center(z)+offset,left+18,right-18):(left+right)/2
 best=new T.Vector3(x,y,-z)
 if(space>=18)break
 }
 return best
}
export function fleet(root,skyScene){
 const ship=warship(),carrier=warship(true)
 const distant=[warship(false,true).geometry,warship(true,true).geometry]
 const low=pirate(false,true),freighters=[]
 const heavy=pirate(true),{bag,gondola}=pirate(),raiders=[],hulls=[]
 for(let i=0;i<8;i++){
 const m=ship.clone()
 m.userData.static=true;root.add(m);freighters.push(m);hulls.push(m.position)
 const group=new T.Group()
 const pivot=new T.Group(),hull=gondola.clone()
 pivot.position.y=-12;hull.position.y=12;pivot.add(hull)
 group.add(bag.clone(),pivot);group.userData.balloon=bag.geometry;group.userData.heavy=heavy.gondola.geometry;group.userData.normal=gondola.geometry
 root.add(group)
 const r={group,hull,position:group.position,origin:group.position.clone()}
 r.shield=autoShield(r);raiders.push(r)
 }
 for(let i=0;i<lakes.length;i++){
 const m=carrier.clone();m.position.carrier=true
 m.userData.static=true;root.add(m);freighters.push(m)
 hulls.push(m.position)
 }
 // Keep the original mesh identity for deck triggers, grinding and crashes.
 function detail(eye){
 for(const m of freighters){
 const i=+!!m.position.carrier
 const far=eye.distanceTo(m.position)>(m.geometry===distant[i]?470:525)
 m.geometry=far?distant[i]:(i?carrier:ship).geometry
 }
 for(const {group,position} of raiders){
 const envelope=group.children[0],hull=group.children[1].children[0]
 const far=eye.distanceTo(position)>(envelope.geometry===low.bag.geometry?295:335)*group.scale.x
 envelope.geometry=far?low.bag.geometry:bag.geometry
 hull.geometry=far?low.gondola.geometry:group.scale.x>1?group.userData.heavy:group.userData.normal
 }
 }
 function place(){
 for(const m of freighters)m.geometry=(m.position.carrier?carrier:ship).geometry
 const [a,b,c]=lakes
 const ships=[185,a-217,a+820,2730,b-190,4400,5350,6830]
 const raids=[652,a-132,a+1000,2990,b+780,4820,c-420,6710]
 ships.forEach((d,i)=>{
 hulls[i].copy(berth(d,i%2?16:9))
 const z=raids[i]
 raiders[i].origin.set(center(z)+(i%2?-12:12),shelf(z)+49,-z)
 })
 lakes.forEach((l,i)=>{
 const d=l+240
 hulls[i+ships.length].set(center(d),bed(d)+46,-d)
 })
 }
 place()
 const wrecks=wreckage(root,raiders)
 const city=capital()
 city.position.set(-94,253,-863)
 city.castShadow=false;skyScene.add(city)
 const flock=new T.InstancedMesh(new T.ConeGeometry(1,1,3),new T.MeshStandardMaterial({color:0x262833}),72)
 flock.frustumCulled=false;root.add(flock)
 const dummy=new T.Object3D()
 let driftTime=0
 function reset(){
 wrecks.reset()
 for(const r of raiders){
 r.shield.reset()
 r.gust=null;r.altitude=r.bombTime=r.bombUntil=0;r.position.copy(r.origin);r.group.rotation.set(0,0,0)
 r.group.visible=r.group.children[0].visible=true
 r.time=r.volley=0;r.hp=r.max=tune.pirate.hp;r.delay=.65;r.fall=0
 }
 }
 reset()
 function update(p,t,dt){
 for(let i=0;i<36;i++){
 const l=Math.floor(i/12),j=i%12
 const d=Math.floor((-p.z+100-l*140)/480)*480+190+l*140+j*3
 for(let s of [-1,1]){
 dummy.position.set(center(d)+29*Math.sin(t*.26+l)+Math.abs(j-6)*2+s*.58,shelf(d)+36+17*l+Math.cos(j*7+t),-d+14*Math.sin(t*.55))
 dummy.rotation.set(.4,0,s*(Math.PI/2+Math.sin(8*t+j)*.53))
 dummy.scale.set(.24,1.48,.4);dummy.updateMatrix();flock.setMatrixAt(i*2+(s+1)/2,dummy.matrix)
 }
 }
 flock.instanceMatrix.needsUpdate=true
 }
 return {place,detail,reset,update,raiders,hulls,flock,tick(dt,onCrash){
 const previous=driftTime;driftTime+=dt
 hulls.forEach((h,i)=>{
 h.z+=12*(Math.sin(driftTime*.26+i)-Math.sin(previous*.26+i))
 h.y+=2*(Math.sin(driftTime*.4+i)-Math.sin(previous*.4+i))
 })
 for(const r of raiders)if(r.hp){
 r.time+=dt*(r.pace||1)*(r.kit?.visible?tune.armored:tune.pirate).drift
 const t=r.time,dir=r.origin.z%3?-1:1
 r.position.copy(r.origin)
 r.position.z+=dir*20*Math.sin(.21*t)
 r.position.x+=6*Math.sin(.34*t)
 if(r.gust)r.position.add(r.gust.multiplyScalar(Math.exp(-dt*1.6)))
 r.position.y+=(r.altitude||0)+2.6*Math.sin(.53*t)
 r.group.rotation.z=.035*Math.sin(.58*t)
 }
 for(const r of raiders)r.shield.tick(dt)
 wrecks.tick(dt,onCrash)
 },city}
}

