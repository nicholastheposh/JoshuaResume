import * as T from 'three'
import {makeYeti} from './yeti.js'
import {tune} from './tuning.js'
import {elevation,pathX} from './range.js'
import {alpine,center,shelf,bed,wall,rim} from './canyon.js'
import {terrainHit,separate} from './contact.js'

const V=T.Vector3
export function outrider(root,slot=0){
 const model=new T.Group(),fans=[]
 root.add(model)
 const p=model.position,velocity=new V()
 const target={bike:true,model,position:p,hp:0}
 const steel=new T.MeshStandardMaterial({color:0x9cabbc,metalness:.65,roughness:.34})
 const dark=new T.MeshStandardMaterial({color:0x242935,metalness:.32})
 const red=new T.MeshStandardMaterial({color:0xb42f22})
 const lamp=new T.MeshBasicMaterial({color:0xff8b24,toneMapped:false})
 function mesh(parent,geo,material,x=0,y=0,z=0){
 const m=new T.Mesh(geo,material)
 m.position.set(x,y,z);parent.add(m);return m
 }
 const pipe=(r,mat,...pts)=>mesh(model,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>new V(...a))),18,r,8),mat)
 const oval=(x,y,z,w,h,d,mat)=>mesh(model,new T.SphereGeometry(1,16,10).scale(w,h,d),mat,x,y,z)
 for(const [x,z] of [[0,3],[-2.27,-1.64],[2.27,-1.64]]){
 const pod=new T.Group(),fan=new T.Group()
 pod.position.set(x,-.34,z);model.add(pod);pod.add(fan);fans.push(fan)
 mesh(pod,new T.CylinderGeometry(1.47,1.38,.56,32,1,true),steel)
 for(const y of [-.28,.28])mesh(pod,new T.TorusGeometry(1.43,.11,8,32),dark,0,y).rotation.x=Math.PI/2
 mesh(pod,new T.CylinderGeometry(.27,.32,.67,14),dark)
 mesh(pod,new T.CylinderGeometry(.15,.15,.1,14),lamp,0,.36)
 for(let i=0;i<10;i++){
 const a=i*Math.PI/5
 const blade=mesh(fan,new T.BoxGeometry(.36,.065,1.12),steel,.8*Math.sin(a),0,.8*Math.cos(a))
 blade.rotation.set(0,a,.42,'YXZ')
 }
 }
 oval(0,.05,-.3,.78,.6,2.55,dark)
 oval(0,.53,-1.72,1.08,.85,1.29,steel)
 oval(0,.46,.06,.7,.25,.88,red)
 for(const s of [-1,1]){
 pipe(.19,steel,[s*3.67,-.14,-1.85],[s*2.6,.64,-1.7],[s*1.5,.76,-1.65],[s*.75,.07,-.34],[s*.74,.12,1.55],[s*1.35,0,2.55])
 pipe(.095,red,[s*.69,.12,1.1],[s*.44,.96,1.56],[s*.76,1.12,1.68])
 pipe(.09,dark,[s*.53,1.12,1.68],[s*.74,1.12,1.68],[s*.96,1.12,1.68])
 pipe(.15,dark,[s*.68,.2,-.54],[s*.98,1,-1.1],[s*1.02,1.98,-1.9],[s*.98,2.15,-2.46])
 pipe(.1,steel,[s*1.45,0,3],[s*.97,.81,3.36],[0,1.16,3.42])
 for(const z of [-1.1,-.73,-.36])oval(s*.87,.04,z,.18,.26,.13,steel)
 oval(s*.75,.1,.98,.24,.14,.46,steel)
 oval(s*.85,.41,.85,.09,.12,.17,lamp)
 for(let j=0;j<3;j++)oval(s*.77,.22,-.64+j*.29,.085,.16,.08,lamp)
 }
 const cannon=new T.Group();model.add(cannon);cannon.position.set(0,1.44,-2.2);cannon.rotation.y=Math.PI
 mesh(cannon,new T.CylinderGeometry(.25,.36,1.4,12),dark,0,0,.53).rotation.x=Math.PI/2
 const muzzle=mesh(cannon,new T.TorusGeometry(.23,.069,6,14),lamp,0,0,1.25)
 const rider=makeYeti(model,0)
 rider.model.scale.setScalar(.23);rider.model.position.set(0,-.09,.05)
 rider.dust.visible=rider.ball.visible=rider.mud.visible=rider.pack.visible=false
 rider.torso.rotation.x=.31;rider.head.rotation.x=-.19
 for(const [i,{arm,elbow}] of rider.arms.entries()){
 arm.rotation.x=-.92;elbow.rotation.x=-1.04
 rider.legs[i].rotation.x=-.93;rider.legs[i].rotation.z=i?.48:-.48
 }
 let next,burst,cool,clock
 const mountainPatrols=slot===0?[740,2170,4140,5320]:[]
 const canyonPatrols=[[2550],[4820],[5900]][slot]
 function reset(){next=0;model.visible=false;target.hp=0}
 reset()
 function tick(player,dt,ships,fire){
 const d=-player.z,cfg=tune.bike,patrols=alpine?mountainPatrols:canyonPatrols
 if(d>=(alpine?6320:6550)){model.visible=false;target.hp=0;return}
 if(!target.hp){
 while(next<patrols.length&&d>patrols[next]+280)next++
 if(next>=patrols.length||d<patrols[next])return
 next++;clock=burst=0;cool=1.1
 p.set(T.MathUtils.lerp(player.x,alpine?pathX(d+98):center(d+98),.32),player.y+7,player.z-98)
 p.y=Math.max(p.y,(alpine?elevation(p.x,-p.z):shelf(-p.z))+12)
 target.catches=0;target.hp=target.max=cfg.hp;model.visible=true;velocity.set(0,0,-9)
 }
 clock+=dt;cool-=dt
 const away=p.clone().sub(player),distance=away.length()
 if(distance>355||p.z>player.z+170){target.hp=0;model.visible=false;return}
 away.y=0;away.normalize()
 const closing=T.MathUtils.clamp((cfg.range-distance)/22,-.86,1)
 const desired=away.clone().multiplyScalar(closing)
 desired.addScaledVector(new V(-away.z,0,away.x),Math.sin(clock*1.5+slot)*.57)
 const ahead=p.clone().addScaledVector(desired,cfg.speed)
 const ground=alpine?elevation(p.x,-p.z):shelf(-p.z)
 const hill=alpine?elevation(ahead.x,-ahead.z):shelf(-ahead.z)
 if(hill>p.y+10){
 desired.x+=T.MathUtils.clamp(((alpine?pathX(-p.z):center(-p.z))-p.x)*.05,-1,1)
 desired.z*=.3
 }
 desired.y=T.MathUtils.clamp((Math.max(player.y+4+5*Math.sin(clock*2),ground+13,Math.min(hill+12,ground+33))-p.y)/18,-.66,.86)
 velocity.lerp(desired.clampLength(0,1).multiplyScalar(cfg.speed),1-Math.exp(-dt*3))
 p.addScaledVector(velocity,dt)
 separate(p,velocity,ships,3.6)
 p.y=Math.max(p.y,(alpine?elevation(p.x,-p.z):bed(-p.z))+6)
 if(!alpine)for(const side of [-1,1]){
 for(const dz of [-4,0,4]){
 const d=-p.z+dz
 if(p.y>rim(d,side)+5)continue
 const edge=wall(d,p.y-bed(d),side)-side*5
 if((p.x-edge)*side>0){p.x=edge;if(velocity.x*side>0)velocity.x=0}
 }
 }
 model.rotation.set(.05*Math.sin(clock*3),Math.atan2(player.x-p.x,player.z-p.z),-.2*Math.sin(clock*1.5),'YXZ')
 rider.torso.rotation.x=.32+.05*Math.sin(clock*6)
 fans.forEach((fan,i)=>fan.rotation.y+=dt*(i===1?-31:31))
 cannon.lookAt(player)
 if(cool<=0&&distance<Math.max(200,cfg.range+55)&&!terrainHit(p,player)){
 fire(muzzle.getWorldPosition(new V()))
 burst=(burst+1)%3;cool=burst?.145:cfg.reload
 }
 }
 return {target,tick,reset,animate(dt,p){fans.forEach((fan,i)=>fan.rotation.y+=dt*(i===1?-31:31));cannon.lookAt(p)}}
}
