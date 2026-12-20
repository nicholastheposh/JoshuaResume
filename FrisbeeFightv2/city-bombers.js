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
 let pass=0,queue=0,active=false,clock=0,origin=new T.Vector3(),dir=1
 function reset(){
  pass=queue=0;active=false;clock=0
  for(const u of units){u.hp=0;u.model.visible=false}
  for(const b of bombs)b.shell.visible=b.ring.visible=false
 }
 function trigger(){queue++}
 function tick(p,velocity,dt,hp,explode){
  if(!active&&queue>0){
   queue--;active=true;pass=1;clock=0;origin.copy(p)
   dir=velocity.z<=0?1:-1;origin.z-=dir*340
   // Fly the open central lane. Begin above the highest lintel, then
   // descend under the bridge line before crossing the player's path.
   origin.x=p.x
   for(const [i,u] of units.entries()){
    u.hp=u.max=hp;u.model.visible=true;u.dropped=false
    u.position.set(origin.x+(i-4.5)*7,Math.max(origin.y+330,city.height(origin.x,origin.z)+455),origin.z-dir*(i%2)*25)
   }
  }
  if(active){
   clock+=dt
   if(pass===1&&clock>=9){
    pass=2;dir=-dir;clock=0
    origin.copy(p)
    for(const u of units)u.dropped=false
   }
   for(const [i,u] of units.entries())if(u.hp>0){
    const q=u.position,old=q.clone()
    const turn=pass===2?T.MathUtils.smootherstep(clock,0,1.4):1
    const lane=(i-4.5)*8
    const track=clock<3.2&&pass===1||pass===2&&clock<2.4
    const tx=(track?p.x+velocity.x*1.2:origin.x)+lane
    if(track)origin.copy(p)
    q.x+=T.MathUtils.clamp(tx-q.x,-48,48)*dt+Math.sin(Math.PI*turn)*Math.sign(lane)*36*dt
    // A pilot can travel hundreds of metres between passes. Lead the
    // return flight into bomb range instead of crossing the old drop site.
    const remaining=Math.max(.65,4-clock)
    const closing=dir*(p.z+velocity.z*remaining-q.z)/remaining
    const speed=pass===2&&clock<4?T.MathUtils.clamp(closing,76,238):76
    q.z+=dir*(2*turn-1)*speed*dt*(u.pace||1)
    const floor=city.height(q.x,q.z)+48
    const target=Math.max(origin.y+47,floor)+(clock>6?(clock-6)*95:0)
    q.y=Math.max(floor,q.y+T.MathUtils.clamp((target-q.y)*2,-155,145)*dt)
    if(u.drift){q.addScaledVector(u.drift,dt);u.drift.multiplyScalar(Math.exp(-dt*2))}
    for(let n=0;n<180&&city.solid(q);n++)q.y+=5
    u.velocity.copy(q).sub(old).multiplyScalar(1/dt)
    u.model.rotation.y+=dt*6;u.model.rotation.z=Math.sin(Math.PI*turn)*Math.sign(lane)*.72
    if(!u.dropped&&clock>2.5+i*.12){
     u.dropped=true;const b=bombs[i]
     b.shell.position.copy(q);b.age=0
     const flight=Math.sqrt(Math.max(1,q.y-city.height(p.x,p.z))/21)
     const aim=p.clone().addScaledVector(velocity,Math.min(1.6,flight*.58))
     aim.x+=lane;aim.z+=dir*(i%3-1)*16
     b.v.copy(aim).sub(q).setY(0).multiplyScalar(1/flight).clampLength(0,125)
     b.shell.visible=b.ring.visible=true
    }
   }
   if(pass===2&&clock>10){active=false;for(const u of units){u.hp=0;u.model.visible=false}}
  }
  for(const b of bombs)if(b.shell.visible){
   b.age+=dt;b.v.y-=42*dt;b.shell.position.addScaledVector(b.v,dt)
   const q=b.shell.position
   b.shell.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),b.v.clone().normalize())
   const eta=(b.v.y+Math.sqrt(b.v.y*b.v.y+84*Math.max(0,q.y-city.height(q.x,q.z))))/42
   const x=q.x+b.v.x*eta,z=q.z+b.v.z*eta
   b.ring.position.set(x,city.height(x,z)+.8,z)
   if(q.y<=city.height(q.x,q.z)+1||city.solid(q)||b.age>8){
    b.shell.visible=b.ring.visible=false;explode(q.clone())
   }
  }
 }
 return {setCity:nextCity=>city=nextCity,units,bombs,reset,trigger,tick,get pass(){return pass},get active(){return active},get queued(){return queue}}
}
