import * as T from 'three'
import {outrider} from './outrider.js'
import {tune} from './tuning.js'
const V=T.Vector3
export function exposure(light,dt){
 if(light.off)return 0
 light.seconds=Math.min(10,light.seconds+dt)
 const due=light.seconds>=10-1e-7?100:Math.floor(Math.min(9,light.seconds)*20/9+1e-7)
 const count=due-light.sent
 light.sent=due;light.off=due===100
 return count
}
// Bake the actual outrider into one vertex-coloured mesh for the night patrol.
function swarm(root){
 const bike=outrider(new T.Group()).target.model
 bike.updateMatrixWorld(true)
 const vertices=[],colors=[]
 bike.traverse(o=>{
  if(!o.isMesh||!o.geometry.attributes.position)return
  const geo=o.geometry,a=geo.attributes.position,v=new V(),c=o.material.color||new T.Color(0xabbccc)
  for(let i=0;i<(geo.index?.count??a.count);i++){
   v.fromBufferAttribute(a,geo.index?geo.index.getX(i):i).applyMatrix4(o.matrixWorld)
   vertices.push(v.x,v.y,v.z);colors.push(c.r,c.g,c.b)
  }
 })
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
 const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial({vertexColors:true}),400)
 mesh.count=0;mesh.frustumCulled=false;root.add(mesh)
 return mesh
}
export function nightWatch(root,city,patrol=true){
 const lights=[],units=[],fleet=patrol?swarm(root):null,up=new V(0,1,0)
 const iron=new T.MeshStandardMaterial({color:0x121e43,metalness:.36,emissive:0x0e1542,fog:false}),brass=new T.MeshStandardMaterial({color:0xab8250,emissive:0x926326,fog:false})
 const lamp=new T.MeshBasicMaterial({color:0xffd584,fog:false})
 function add(group,geo,mat,x,y,z){
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);group.add(m);return m
 }
 for(let i=0;i<4;i++){
  const z=-320-i*700,ship=new T.Group(),side=i%2?1:-1
  ship.position.set(side*580,city.rise(z)+1110,z);ship.rotation.y=side*1.24;ship.scale.set(1.15,1,1.24);root.add(ship)
  add(ship,new T.SphereGeometry(1,36,18),iron,0,0,0).scale.set(106,100,345)
  for(let j=-4;j<=4;j++){
   const r=Math.sqrt(1-(j/5)**2)
   add(ship,new T.TorusGeometry(102*r,3,6,48),brass,0,0,j*69).scale.x=1.06
  }
  for(let j=0;j<4;j++){
   const a=j*Math.PI/4
   const rail=add(ship,new T.TorusGeometry(100,1.25,4,48),brass,0,0,0)
   rail.scale.set(3.45,1,1)
   rail.rotation.set(0,Math.PI/2,a,'ZXY')
  }
  for(let k=-10;k<=10;k++){
   for(const sign of [-1,1])add(ship,new T.BoxGeometry(4,15,7),lamp,sign*38,-104,k*13)
  }
  for(const sign of [-1,1]){
   add(ship,new T.BoxGeometry(11,184,115),brass,sign*36,0,256).rotation.z=sign*.45
   add(ship,new T.BoxGeometry(65,6,293),lamp,sign*12,-101,0)
  }
  add(ship,new T.BoxGeometry(74,37,310),iron,0,-98,0)
  const origin=ship.position.clone();origin.y-=118
  const cone=add(root,new T.CylinderGeometry(1,.025,1,48,1,true),new T.ShaderMaterial({
   transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
   vertexShader:`varying float edge;
   void main(){
    vec4 q=modelViewMatrix*vec4(position,1.);
    edge=abs(dot(normalize(normalMatrix*normal),normalize(q.xyz)));
    gl_Position=projectionMatrix*q;
   }`,
   fragmentShader:`varying float edge;
   void main(){
    float fade=1.-smoothstep(600.,2300.,gl_FragCoord.z/gl_FragCoord.w);
    gl_FragColor=vec4(1.,.85,.54,.105*edge*fade);
   }`
  }),0,0,0)
  const spot=new T.SpotLight(0xffe6b5,3400000,1800,.111,.28,2)
  spot.position.copy(origin);root.add(spot,spot.target)
  const ring=add(root,new T.RingGeometry(1,1.025,64),lamp,0,0,0);ring.rotation.x=-Math.PI/2
  lights.push({origin,z,cone,spot,ring,seconds:0,sent:0,off:false})
 }
 let alert=0,clock=0
 function reset(){
  clock=alert=fleet.count=units.length=0
  for(const l of lights){l.sent=l.seconds=0;l.off=false;l.spot.visible=l.cone.visible=l.ring.visible=true}
 }
 function deploy(p){
  const slot=units.length,a=slot*2.39996,r=98+slot%8*12,model=new T.Object3D()
  model.position.set(p.x+Math.sin(a)*r,p.y+45+slot%9*8,p.z+Math.cos(a)*r)
  while(city.solid(model.position))model.position.y+=18
  units.push({model,position:model.position,velocity:new V(),hp:tune.bike.hp,max:tune.bike.hp,cityUnit:true,bike:true,kind:'bike',patrol:true,catches:0,cool:1+slot%23*.17,slot})
 }
 function tick(p,dt,fire){
  clock+=dt;alert=0
  for(const l of lights){
   if(l.off)continue
   const t=clock*.245-l.z*.003,x=170*Math.sin(t),z=l.z+237*Math.sin(t*.65)
   const end=l.spot.target.position.set(x,city.height(x,z)+2,z)
   const axis=end.clone().sub(l.origin),len=axis.length();axis.normalize()
   l.cone.position.lerpVectors(l.origin,end,.5);l.cone.scale.set(len*.111,len,len*.111)
   l.cone.quaternion.setFromUnitVectors(up,axis)
   l.ring.position.copy(end);l.ring.scale.setScalar(len*.111)
   if(!patrol)continue
   const rel=p.clone().sub(l.origin),along=rel.dot(axis)
   if(along<=0||along>len||rel.addScaledVector(axis,-along).length()>along*.111)continue
   alert=10-l.seconds
   const count=exposure(l,dt)
   for(let n=0;n<count;n++)deploy(p)
   if(l.off)l.spot.visible=l.cone.visible=l.ring.visible=false
  }
  if(!patrol)return
  let count=0
  for(const u of units){
   if(u.hp<=0)continue
   const q=u.position,a=u.slot*2.39996+clock*.32,r=54+u.slot%9*8
   const dest=new V(p.x+Math.sin(a)*r,p.y+10+u.slot%7*8,p.z+Math.cos(a)*r)
   u.velocity.lerp(dest.sub(q).clampLength(0,tune.bike.speed),1-Math.exp(-dt*3))
   q.addScaledVector(u.velocity,dt);city.separate(q,u.velocity,2)
   q.y=Math.max(city.height(q.x,q.z)+6,q.y)
   u.cool-=dt
   if(u.cool<=0&&q.distanceToSquared(p)<225**2){fire(u);u.cool=3.5+u.slot%7*.24}
   u.model.rotation.y=Math.atan2(p.x-q.x,p.z-q.z);u.model.updateMatrix()
   fleet.setMatrixAt(count++,u.model.matrix)
  }
  fleet.count=count;fleet.instanceMatrix.needsUpdate=true
 }
 return {units,lights,reset,tick,get alert(){return alert}}
}
