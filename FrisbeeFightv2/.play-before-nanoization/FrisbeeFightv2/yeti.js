import {tune,species} from './tuning.js'
import * as T from 'three'
import {elevation,slope,valleyFloor} from './range.js'
const V=T.Vector3
const materials=new Map(),lump=new T.IcosahedronGeometry(1,1)
const fur=0xeaf7ff,blue=0x96b9d0,skin=0x27364d,horn=0xe8c487
function part(parent,color,x,y,z,w,h,d,geo=lump){
 if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,flatShading:true,roughness:.85}))
 const m=new T.Mesh(geo,materials.get(color))
 parent.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);return m
}
function joint(parent,x,y,z){
 const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
}
const width=2*(3.1+1.8)*1.35
const halfView=a=>Math.tan(tune[species(a)].angle*Math.PI/360)
export function reach(a){return width*tune[species(a)].reach}
// The fall line is at constant z. In plan view the wedge opens into the valley.
export function inWedge(a,p){
 const q=a.model.position
 const across=(q.x-p.x)*a.s
 return across>=0&&across<=reach(a)&&Math.abs(q.z-p.z)<=across*halfView(a)
}
export function pounceAim(p,v,seconds,index,rand=Math.random){
 const aim=p.clone().addScaledVector(v,seconds)
 const forward=v.clone().normalize()
 const side=new V(-forward.z,0,forward.x)
 if(side.lengthSq()<.01)side.set(1,0,0)
 aim.addScaledVector(forward,rand()*8-2)
 aim.addScaledVector(side.normalize(),(index%3-1)*2.8+rand()*4-2)
 aim.y+=rand()*10-5
 return aim
}
export function turnToward(model,p,dt){
 const yaw=Math.atan2(p.x-model.position.x,p.z-model.position.z)
 const delta=yaw-model.rotation.y
 const arc=Math.atan2(Math.sin(delta),Math.cos(delta))
 model.rotation.y+=T.MathUtils.clamp(arc,-tune.guard.turn*dt,tune.guard.turn*dt)
 return Math.abs(arc)
}
export function makeYeti(zone,index){
 const model=joint(zone,0,0,0),torso=joint(model,0,5,0),head=joint(torso,0,3.4,1)
 const tuft=new T.ConeGeometry(1,2,7)
 part(torso,blue,0,0,0,3,3.7,2.2)
 part(torso,fur,0,1.2,.35,3.7,2.8,2.4)
 part(head,fur,0,.3,0,2.42,2.55,2.3)
 part(head,skin,0,.25,1.52,1.96,1.61,1.02)
 part(head,0x52647b,0,-.38,2.19,1.27,.7,.65)
 part(head,skin,0,.05,2.6,.64,.36,.37)
 const arms=[],legs=[]
 for(const s of [-1,1]){
 part(head,0xff6a19,s*.81,.61,2.43,.37,.24,.18)
 part(head,fur,s*.94,1.08,2.28,.96,.28,.34).rotation.z=s*.29
 part(head,horn,s*1.97,1.85,0,.67,1.48,.64,tuft).rotation.z=-s*.52
 part(head,horn,s*2.55,3,0,.37,.98,.37,tuft).rotation.z=s*.18
 part(head,0xffffef,s*.8,-.54,2.71,.21,.51,.2,tuft)
 const arm=joint(torso,s*3.1,1.9,0),elbow=joint(arm,0,-3.5,0),hand=joint(elbow,0,-3.1,0)
 arms.push({arm,elbow,hand})
 part(arm,fur,0,-1.3,0,1.8,2.85,1.75)
 part(elbow,blue,0,-1.3,0,1.5,2.41,1.44)
 part(hand,skin,0,0,0,1.41,1.46,1.42)
 for(let j=-1;j<=1;j++)part(hand,0x465472,j*.72,-.6,.61,.47,.94,.53)
 for(let j=0;j<4;j++)part(arm,fur,s*(.9+.26*j),-1.9,.65-j*.36,.65,1.55,.55,tuft).rotation.z=3.5*s
 const leg=joint(model,s*1.6,3.5,0)
 legs.push(leg)
 part(leg,blue,0,-1,0,1.48,2.06,1.39)
 part(leg,skin,0,-2.8,.56,1.49,.86,1.98)
 }
 const ball=part(arms[1].hand,0xffffff,0,-1.3,.55,1.6,1.6,1.6)
 const pack=joint(torso,0,-1,-2.05)
 for(const side of [-1,1])part(pack,0x73432b,side*.85,0,0,1.22,1.1,1)
 part(pack,0xa16a41,0,.54,-.59,1.24,1,1)
 const mud=part(arms[1].hand,0x864928,0,-1,.48,1.6,1.6,1.6)
 const coat=[]
 model.traverse(m=>{if(m.material===materials.get(fur)||m.material===materials.get(blue))coat.push([m,m.material])})
 const dust=new T.InstancedMesh(lump,materials.get(fur),18)
 dust.frustumCulled=false;model.add(dust)
 const tmp=new T.Object3D()
 model.scale.setScalar(1.35)
 return {model,pack,mud,coat,arms,head,torso,legs,ball,dust,tmp,index}
}
const gold=new T.MeshStandardMaterial({color:0xffc420,flatShading:true,roughness:.84})
const ochre=new T.MeshStandardMaterial({color:0xc37d18,flatShading:true,roughness:.82})
export function perch(a,peak,yellow=false){
 a.yellow=yellow&&!a.guard
 a.pack.visible=true;a.mud.visible=false;a.model.rotation.y=0
 for(const [mesh,base] of a.coat)mesh.material=a.yellow?(base===materials.get(fur)?gold:ochre):base
 const {s,x,d,r}=peak
 const home=x-s*r*.18
 Object.assign(a,{fell:false,wallChase:false,rail:0,bound:0,passed:false,s,d,home,x:home,cool:.45,cast:0,slide:0,spent:false,peak,leap:null,land:0,rest:0})
 a.model.position.set(home,groundY(home,-d),-d)
 if(!a.guard){
 a.route=[a.model.position.clone()]
 for(let i=1;i<=60;i++){
 const x=home-s*i*r*.016
 a.route.push(new V(x,groundY(x,-d),-d))
 }
 }
 a.hp=a.max=tune[species(a)].hp;a.position=a.model.position.clone();a.position.y+=6
 a.model.visible=false
}
export function landYeti(a){
 const {model}=a,{x,z}=model.position,d=-z
 model.position.y=groundY(x,z)
 a.wallChase=false;a.leap=null;a.land=.5;a.rest=1;a.cool=1.2;a.bound=a.slide=0
 a.position.copy(model.position)
 if(valleyFloor(x,d)){
 a.hp=0;a.fell=true;model.visible=false;return
 }
 a.pack.visible=true
 if(a.guard)return
 const s=slope(x,d).x>0?-1:1
 Object.assign(a,{d,s,rail:30,home:x,passed:false,spent:false,peak:{x,d,r:120,s}})
 a.route=Array.from({length:61},(_,i)=>{
 const u=x+(30-i)*s*4
 return new V(u,elevation(u,d),z)
 })
}
// Follow connected steep terrain on the same side of the valley.
export function sameWall(q,p){
 const x=q.x,d=-q.z,px=p.x,pd=-p.z
 if(Math.sign(x)!==Math.sign(px)||Math.abs(px-x)>180||Math.abs(pd-d)>220)return false
 const h=elevation(x,d),ph=elevation(px,pd)
 if(valleyFloor(x,d)||valleyFloor(px,pd)||p.y-ph>65||p.y<ph-8)return false
 for(let i=1;i<8;i++){
 const u=i/8,xx=x+(px-x)*u,dd=d+(pd-d)*u
 if(valleyFloor(xx,dd)||elevation(xx,dd)<Math.min(h,ph)-24)return false
 }
 return true
}
// Sample the whole footprint so hands and feet clear convex ridges.
function groundY(x,z){
 let h=elevation(x,-z)
 for(const [dx,dz] of [[3,0],[-3,0],[0,3],[0,-3],[2,2],[-2,-2],[2,-2],[-2,2]])
 h=Math.max(h,elevation(x+dx,-z-dz)-1.5)
 return h
}
function reconnect(a){
 const {x,z}=a.model.position,d=-z,s=slope(x,d).x>0?-1:1
 Object.assign(a,{d,s,rail:30,home:x,passed:false,spent:false,peak:{x,d,r:120,s}})
 a.route=Array.from({length:61},(_,i)=>{
 const u=x+(30-i)*s*4
 return new V(u,groundY(u,z),z)
 })
}
export function followWall(a,p,dt){
 const q=a.model.position,dx=p.x-q.x,dz=p.z-q.z,dist=Math.hypot(dx,dz)
 if(dist>5){
 const step=Math.min(dist-5,tune[species(a)].slide*dt)
 // Short steps avoid cutting through ridges between surface samples.
 const count=Math.max(1,Math.ceil(step/1.5))
 for(let i=0;i<count;i++){
 const x=q.x+dx/dist*step/count,z=q.z+dz/dist*step/count
 if(!sameWall(q,new V(x,groundY(x,z)+6,z)))break
 q.set(x,groundY(x,z),z)
 }
 }
 a.slide=1;a.bound=0
}
export function animateYeti(a,p,air,dt,t,shoot,hit,grab){
 dt*=a.pace||1
 if(!a.hp)return
 const {model,arms,legs,head,torso,ball,dust,tmp,s}=a
 const dist=-model.position.z+p.z
 model.visible=!!(a.guard||a.leap||Math.abs(dist)<540&&Math.abs(p.x-model.position.x)<reach(a)+140)
 if(!model.visible)return
 let near=model.position.distanceTo(p)
 a.rest=Math.max(0,a.rest-dt);a.land=Math.max(0,a.land-dt)
 const cfg=tune[species(a)]
 const phase=t*2.7+a.index
 // Each sentry owns a single fall line on the near face. Its only
 // movement away from that line is the committed ballistic pounce.
 if(!a.guard&&!a.leap&&!a.land&&sameWall(model.position,p)){
 a.wallChase=true;followWall(a,p,dt)
 near=model.position.distanceTo(p)
 if(a.rest<1e-6&&near<32&&p.y>model.position.y+2){
 a.leap={time:-.24,from:model.position.clone()};a.slide=0
 }
 if(near<11&&a.wallChase){air.grip=0;air.cool=.4;hit(10)}
 }else if(!a.guard&&a.wallChase&&!a.leap){
 a.wallChase=false;reconnect(a)
 }
 if(!a.guard&&!a.leap&&!a.spent&&!a.land&&!a.wallChase){
 if(dist< -Math.max(3,Math.abs(p.x-model.position.x)*halfView(a)))a.passed=true
 if(a.passed){a.cast=0;a.slide=0;return}
 const closing=dist<reach(a)*halfView(a)+25&&Math.abs(model.position.x-p.x)<reach(a)+20
 const eta=Math.max(0,dist)/Math.max(1,-air.v.z)
 const cut=air.grip&&eta<2.4&&Math.abs(p.x-a.peak.x)<a.peak.r*1.3
 let score=Infinity,goal=a.rail
 for(let i=0;i<a.route.length;i++){
 const q=a.route[i],range=Math.hypot(dist,p.x-q.x)
 const y=p.y+(closing||cut?-11:Math.min(range*.88,Math.max(19,range*Math.tan(air.pitch+.27))))
 const error=cut?Math.abs(q.x-p.x-air.v.x*eta):Math.abs(q.y-y)
 if(error<score){score=error;goal=i}
 }
 const first=a.route[Math.floor(a.rail)],next=a.route[Math.min(60,Math.floor(a.rail)+1)]
 const pace=goal>a.rail?cfg.slide*(cut?1.4:1):cfg.climb
 const stride=dt*pace/Math.max(.5,first.distanceTo(next))
 const delta=T.MathUtils.clamp(goal-a.rail,-stride,stride)
 a.rail=T.MathUtils.clamp(a.rail+delta,0,60)
 const j=Math.floor(a.rail)
 model.position.lerpVectors(a.route[j],a.route[Math.min(60,j+1)],a.rail-j)
 a.slide=delta>.01?1:0
 a.bound=delta<-.01?Math.abs(Math.sin(t*8)):0
 model.position.y=groundY(model.position.x,model.position.z)+a.bound*6
 near=model.position.distanceTo(p)
 if(a.rest<1e-6&&inWedge(a,p)&&model.position.y<p.y){
 a.bound=0;a.leap={time:-.24,from:model.position.clone()}
 a.cast=a.slide=0
 }
 if(!a.leap&&cut&&near<11){air.grip=0;a.spent=true;air.cool=.4;hit(10)}
 }
 if(a.guard&&!a.leap?.v)a.bearing=turnToward(model,p,dt)
 let spring=a.bound||0,coil=0
 if(a.leap){
 const jump=a.leap
 jump.time+=dt
 coil=T.MathUtils.smoothstep(jump.time,-.33,0)
 if(jump.time>=0){
 if(!jump.v){
 const travel=T.MathUtils.clamp(near/cfg.speed,a.guard?.86:.38,a.guard?3.5:3.2)
 jump.travel=travel
 jump.v=pounceAim(p,air.v,travel,a.index).sub(jump.from).multiplyScalar(1/travel)
 // Commit to a ballistic arc. Even a very high intercept comes back
 // down within one attack cycle. No further steering after takeoff.
 jump.gravity=Math.max(a.guard?72:42,jump.v.y/travel+18)
 jump.v.y+=jump.gravity*travel-(a.guard?13:6)/travel
 jump.yaw=a.guard?model.rotation.y:Math.atan2(jump.v.x,jump.v.z)
 if(a.guard){
 const speed=Math.hypot(jump.v.x,jump.v.z)
 const delta=Math.atan2(jump.v.x,jump.v.z)-jump.yaw
 const heading=jump.yaw+T.MathUtils.clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-.55,.55)
 jump.v.x=speed*Math.sin(heading);jump.v.z=speed*Math.cos(heading)
 }
 }
 const u=jump.time
 coil=1-T.MathUtils.smoothstep(u,0,.1)
 spring=T.MathUtils.smoothstep(u,0,.13)
 model.position.copy(jump.from).addScaledVector(jump.v,u)
 model.position.y-=(jump.gravity||48)*u*u
 const floor=elevation(model.position.x,-model.position.z)
 if(!jump.hit&&!jump.thrown&&model.position.clone().add(new V(0,a.guard?13:6,0)).distanceTo(p)<(a.guard?14:10)){
 jump.hit=grab(a)!==false
 }
 // Pull the packed snow off the belt as the grab closes. Only release
 // after passing the intercept, while descending, and never after a hit.
 if(!jump.hit&&!jump.thrown&&u>=jump.travel-.18){
 a.pack.visible=false;a.mud.visible=true
 if(u>=jump.travel+.045&&jump.v.y<2*jump.gravity*u){
 jump.thrown=true;a.mud.visible=false
 shoot(a.mud.getWorldPosition(new V()),true,!!a.guard,true,species(a))
 }
 }
 if(jump.hit)a.mud.visible=false
 if((u>.08&&model.position.y<=floor)||u>jump.travel+4){
 a.mud.visible=false;a.pack.visible=!!a.guard
 landYeti(a)
 if(!a.hp)return
 }
 }
 }
 a.position.copy(model.position);a.position.y+=a.guard?13:6
 if(!a.leap&&!a.land&&!a.cast&&(a.guard?a.bearing<.55:!a.spent&&near<430&&near>75&&model.position.y>=p.y)&&(a.cool-=dt)<=0)a.cast=.001
 const previous=a.cast
 if(a.cast)a.cast+=dt*(a.guard?2.5:1)
 const wind=T.MathUtils.smoothstep(a.cast,.05,.72),release=T.MathUtils.smoothstep(a.cast,.72,1.03)
 const settle=1-T.MathUtils.smoothstep(a.cast,1.02,1.54)
 const crouch=a.slide?1:Math.max(coil,a.land*2,Math.sin(wind*Math.PI)*.68)
 if(!a.guard)model.rotation.y=a.leap?.yaw??Math.atan2(p.x-model.position.x,p.z-model.position.z)
 torso.position.y=5+.21*Math.sin(phase)-crouch*1.6
 torso.rotation.x=.08+.32*crouch+.79*spring+(.65*release-.26*wind)*settle
 torso.rotation.z=a.slide?.24*Math.sin(phase*4):.05*Math.cos(phase)
 torso.rotation.y=(wind-release*1.65)*settle*.61
 head.rotation.x=-torso.rotation.x*.66+.1*Math.cos(phase)
 head.rotation.y=-torso.rotation.y*.75
 for(const [i,{arm,elbow}] of arms.entries()){
 const side=i?1:-1
 arm.rotation.z=side*(.31+.09*Math.sin(phase)+crouch*.85)
 arm.rotation.x=.14*Math.cos(phase+3*i)+(i?(-wind*3.11+release*2.19)*settle:-wind*.84*settle)-spring*2.08+coil*.75
 elbow.rotation.x=-.54+.16*Math.sin(phase+i)-(i?.9*(wind-release):0)
 if(!i&&a.guard&&a.cast){
 const second=Math.max(0,a.cast-.39)
 const lift=T.MathUtils.smoothstep(second,0,.65),snap=T.MathUtils.smoothstep(second,.65,1.03)
 arm.rotation.x=(-lift*3.1+snap*2.33)*settle
 elbow.rotation.x=-.54-.9*(lift-snap)
 }
 if(i&&a.leap?.v&&!a.leap.hit){
 const scoop=T.MathUtils.smoothstep(a.leap.time-a.leap.travel,-.33,-.18)
 const fling=T.MathUtils.smoothstep(a.leap.time-a.leap.travel,-.18,.045)
 arm.rotation.x+=scoop*3.3-fling*3.7
 elbow.rotation.x+=scoop*1.45-fling*1.85
 }
 legs[i].rotation.x=.13*Math.sin(phase+3*i)+crouch*(i?.5:-.68)-spring*(i?.63:1.12)
 legs[i].rotation.z=side*(.14+crouch*.43)
 }
 ball.visible=a.cast>0&&a.cast<.92
 ball.scale.setScalar(1.65*T.MathUtils.smoothstep(a.cast,0,.43))
 if(previous<.92&&a.cast>=.92&&(a.guard?a.bearing<.75:dist>=0&&model.position.y>=p.y))shoot(ball.getWorldPosition(new V()),true,a.guard,false,species(a))
 if(a.guard){
 a.other.visible=a.cast>.39&&a.cast<1.31
 a.other.scale.setScalar(1.65*T.MathUtils.smoothstep(a.cast,.39,.82))
 if(previous<1.31&&a.cast>=1.31&&a.bearing<.75)shoot(a.other.getWorldPosition(new V()),true,true)
 }
 if(a.cast>1.54){a.cool=cfg.reload;a.cast=0}
 dust.visible=!!(a.slide||a.land)
 if(dust.visible){
 for(let i=0;i<18;i++){
 const u=(t*2+i*.618)%1
 tmp.position.set(Math.sin(i*91)*u*7,u*(6+i%6),-u*11)
 tmp.scale.setScalar(1.3*(1-u));tmp.updateMatrix();dust.setMatrixAt(i,tmp.matrix)
 }
 dust.instanceMatrix.needsUpdate=true
 }
}
