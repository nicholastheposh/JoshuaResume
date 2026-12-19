import * as T from 'three'
export function cityBombers(root,city,template){
 const units=[],bombs=[]
 const shellGeo=new T.CapsuleGeometry(.8,1.8,4,10)
 const shellMat=new T.MeshStandardMaterial({color:0x414e58,metalness:.6,roughness:.35})
 const ringGeo=new T.TorusGeometry(8,.18,6,40).rotateX(Math.PI/2)
 const ringMat=new T.MeshBasicMaterial({color:0xffa73c,transparent:true,opacity:.65,depthWrite:false})
 for(let i=0;i<10;i++){
  const model=template.clone(true);root.add(model);model.visible=false
  const u={model,position:model.position,cityUnit:true,kind:'bomber',bomber:true,hp:0,max:0,velocity:new T.Vector3()}
  units.push(u)
  const shell=new T.Mesh(shellGeo,shellMat),ring=new T.Mesh(ringGeo,ringMat)
  root.add(shell,ring);shell.visible=ring.visible=false
  bombs.push({shell,ring,v:new T.Vector3(),age:0})
 }
 let queue=0,active=false,clock=0,origin=new T.Vector3(),dir=1
 function reset(){
  queue=0;active=false;clock=0
  for(const u of units){u.hp=0;u.model.visible=false}
  for(const b of bombs)b.shell.visible=b.ring.visible=false
 }
 function trigger(){queue++}
 function tick(p,velocity,dt,hp,explode){
  if(!active&&queue>0){
   queue--;active=true;clock=0;origin.copy(p)
   dir=velocity.z<=0?1:-1;origin.z-=dir*340
   // Fly the open central lane. Begin above the highest lintel, then
   // descend under the bridge line before crossing the player's path.
   origin.x=Math.max(-6,Math.min(6,p.x))
   for(const [i,u] of units.entries()){
    u.hp=u.max=hp;u.model.visible=true;u.dropped=false
    u.position.set(origin.x+(i-4.5)*7,Math.max(origin.y+330,city.height(origin.x,origin.z)+455),origin.z-dir*(i%2)*25)
   }
  }
  if(active){
   clock+=dt
   for(const [i,u] of units.entries())if(u.hp>0){
    const q=u.position,old=q.clone()
    q.z+=dir*58*dt*(u.pace||1)
    q.x=origin.x+(i-4.5)*7+Math.sin(clock*.8+i)*3
    const floor=city.height(q.x,q.z)+55
    const target=Math.max(origin.y+42,floor)
    q.y=Math.max(floor,q.y+Math.max(-110,Math.min(110,(target-q.y)*1.8))*dt)
    if(city.solid(q)){
     q.y=old.y
     if(city.solid(q)){q.z=old.z;q.y+=dt*65}
    }
    if(u.drift){q.x+=u.drift.x;q.y+=u.drift.y*dt;q.z+=u.drift.z*dt;u.drift.multiplyScalar(Math.exp(-dt*2))}
    while(city.solid(q))q.y+=5
    u.velocity.copy(q).sub(old).multiplyScalar(1/dt)
    u.model.rotation.y+=dt*6
    if(!u.dropped&&clock>3.2+i*.11){
     u.dropped=true;const b=bombs[i]
     b.shell.position.copy(q);b.v.set(0,3,dir*18);b.age=0
     b.shell.visible=b.ring.visible=true
    }
   }
   if(clock>12){active=false;for(const u of units){u.hp=0;u.model.visible=false}}
  }
  for(const b of bombs)if(b.shell.visible){
   b.age+=dt;b.v.y-=42*dt;b.shell.position.addScaledVector(b.v,dt)
   const q=b.shell.position
   b.shell.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),b.v.clone().normalize())
   b.ring.position.set(q.x,city.height(q.x,q.z)+.8,q.z)
   if(q.y<=city.height(q.x,q.z)+1||city.solid(q)||b.age>8){
    b.shell.visible=b.ring.visible=false;explode(q.clone())
   }
  }
 }
 return {setCity:nextCity=>city=nextCity,units,bombs,reset,trigger,tick,get active(){return active},get queued(){return queue}}
}
