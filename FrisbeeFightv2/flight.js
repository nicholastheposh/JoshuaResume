import {tune as defaultTune} from './tuning.js'
import {wallContact} from './grind.js'
import {ImprovedNoise} from 'three/addons/math/ImprovedNoise.js'
const turbulence=new ImprovedNoise()
import {alpine} from './canyon.js'
import {rideSlope,elevation,grade} from './range.js'
import {hullSection} from './contact.js'
import {Weather,platforms} from './weather.js'
import * as T from 'three'
import {center,bed,wall,vent,shelf,lakeAt,rim,plateau,boundaryWind} from './canyon.js'
const {clamp,damp}=T.MathUtils
const V=T.Vector3
export const tank=50,liftCapacity=25,wingDuration=3.6

// Rates are in tank units per second. Use full velocity so dives also cost more.
export function thrustRates(speed,turbo,rise,tune=defaultTune){
 const fraction=clamp(speed/tune.flight.top,0,1)
 const combined=turbo&&rise?1.4:1
 return {
 acceleration:turbo?(56-32*fraction)*tune.flight.boost:0,
 boostCost:turbo?(8+8*fraction)*combined*tune.flight.burn:0,
 liftCost:rise?tune.flight.cost*combined:0
 }
}
export function climbEfficiency(altitude){
 const over=Math.max(0,altitude)
 return 1/(1+over/65)
}
export class Flight{
 constructor(arena=null,settings=defaultTune){
 this.arena=arena;this.settings=settings
 this.v=new V(0,0,-26)
 this.yaw=this.pitch=this.bank=this.grip=this.chain=this.cool=0
 this.weather=arena?{flow:new V()}:new Weather();this.liftG=0;this.above=false;this.hulls=[];this.hull=null;this.down=false;this.limit=40;this.recovery=0;this.rising=false;this.grindLaunch=false
 this.aim=new V(0,0,-1)
 this.right=new V(1,0,0)
 this.arm=0;this.armRate=0;this.cameraTime=0;this.lastSpeed=26
 }
 autoRecover(bonus=this.settings.terrain.rescue/100){
 this.chain=0;this.face=null;this.rescue=2.6;this.launchSpeed=100*bonus
 this.down=false;this.grip=0;this.cool=.5
 this.recovery=0;this.recoverySpeed=0
 this.v.y=this.launchSpeed;this.pitch=Math.max(0,this.pitch)
 }
 get groundSpeed(){return Math.hypot(this.v.x,this.v.z)}
 get airspeed(){const w=this.weather.flow;return Math.hypot(this.v.x-w.x,this.v.z-w.z)}
 step(p,k,dt,boost,lift,roll,pursuing=false,climbing=false){
 const {arena,settings:tune}=this,mountain=!!arena||alpine
 const pullout=this.down&&this.shotDown&&k.shift&&boost>0
 if(this.down)k={a:k.a,d:k.d,w:k.w,s:k.s,c:k.c,shift:pullout}
 let v=this.v,d=-p.z,h=arena?0:p.y-bed(d)
 let strafe=Number(k.d||0)-Number(k.a||0)
 let dir=this.aim.set(Math.sin(this.yaw)*Math.cos(this.pitch),Math.sin(this.pitch),-Math.cos(this.yaw)*Math.cos(this.pitch))
 let right=this.right.set(Math.cos(this.yaw),0,Math.sin(this.yaw))
 const flow=arena?this.weather.flow.copy(arena.wind(p.x,p.y,p.z)):this.weather.step(d,dt,p)
 if(this.wings>0){
 this.wings=Math.max(0,this.wings-dt)
 this.down=this.shotDown=false;this.grip=0;this.rescue=this.recovery=0
 v.copy(dir).multiplyScalar(92).addScaledVector(right,strafe*14)
 p.addScaledVector(v,dt)
 if(arena){
  arena.structures?.separate(p,v)
  const ground=arena.height(p.x,p.z)
  if(p.y<ground+1){p.y=ground+1;v.y=Math.max(8,v.y)}
 }else if(this.city){this.city.separate(p,v);const ground=this.city.height(p.x,p.z);if(p.y<ground+1){p.y=ground+1;v.y=Math.max(8,v.y)}}
 else{
 const distance=-p.z,ground=alpine?elevation(p.x,distance):bed(distance)
 if(p.y<ground+1){p.y=ground+1;v.y=Math.max(8,v.y)}
 if(!alpine&&p.y<rim(distance,Math.sign(p.x-center(distance))||1))p.x=clamp(p.x,wall(distance,p.y-bed(distance),-1)+1,wall(distance,p.y-bed(distance),1)-1)
 }
 this.above=true;this.liftG=1
 return {stall:false,wind:false,turbo:true,rise:false,rates:{boostCost:0,liftCost:0},bottom:false,water:false}
 }
 const lake=arena||this.city?undefined:lakeAt(d)
 const crossing=lake!==undefined
 // A wall launch uses the grind's momentum. Require a fresh press for powered lift.
 if(!k[' '])this.grindLaunch=false
 if(this.grip&&k[' '])this.grindLaunch=true
 let speed=v.length(),turbo=!pursuing&&k.shift&&boost>0,rise=k[' ']&&lift>0&&!this.grindLaunch
 const rates=thrustRates(speed,turbo,rise,tune)
 if(pullout)rates.boostCost*=1.6
 const floor=arena?arena.height(p.x,p.z):this.city?120+this.city.rise(p.z):alpine?elevation(p.x,d):shelf(d)
 const efficiency=climbEfficiency(p.y-(this.city?270+this.city.rise(p.z):mountain?floor+275:rim(d,Math.sign(p.x-center(d))||1)))
 this.recovery=Math.max(0,this.recovery-dt)
 if(rise&&!this.rising&&!this.grip)v.y+=efficiency*Math.max(10,16-v.y)
 this.rising=!!rise
 let stall=this.down||speed<13,wind=false
 this.limit=Math.max(23,this.limit-dt*.52)
 // Redirect momentum gradually. Thrust and gravity change its magnitude.
 const horizontalSpeed=Math.hypot(v.x,v.z)
 const thrust=Number(k.w||0)-Number(k.s||0)
 const drive=dir.clone().multiplyScalar(Math.sign(thrust)||1)
 const alignment=thrust||turbo?v.dot(drive)/Math.max(1,speed):1
 const control=clamp(horizontalSpeed/24,.28,1)
 if(this.down){
 if(thrust){v.x+=dt*16*drive.x*Math.abs(thrust);v.z+=dt*16*drive.z*Math.abs(thrust)}
 if(pullout){
 // Vector the remaining thrust up and forward. A low dive can still hit terrain.
 const thrustStep=dt*rates.acceleration
 v.x+=thrustStep*Math.sin(this.yaw)*.62
 v.z-=thrustStep*Math.cos(this.yaw)*.62
 v.y+=thrustStep*(1.85+.4*Math.max(0,dir.y))
 if(v.y>=5&&this.groundSpeed>=15){
 this.down=this.shotDown=stall=false
 this.pitch=Math.max(this.pitch,.12)
 }
 }
 }else if(!pursuing&&!this.grip&&(thrust||turbo)){
 let projected=v.dot(drive)
 let lateral=v.clone().addScaledVector(drive,-projected)
 v.addScaledVector(lateral,-dt*(stall?.42:tune.flight.turn*control))
 v.addScaledVector(drive,dt*(Math.max(0,Math.min(tune.flight.thrust,(this.limit+.32*flow.dot(drive)-projected)*2))*(turbo?1:Math.abs(thrust))+rates.acceleration))
 }
 v.addScaledVector(right,dt*((this.grip?0:strafe*tune.flight.strafe)+roll*tune.flight.roll))
 v.multiplyScalar(Math.exp(-dt*(.025+.000034*speed*speed)*tune.flight.drag))
 // Dynamic pressure, bank loss, induced drag and energy spent in a climb.
 // Airspeed above trim produces extra lift, with a loss in steep banks.
 const airspeed=this.airspeed
 const tailwind=(v.x*flow.x+v.z*flow.z)/Math.max(1,this.groundSpeed)
 const fast=T.MathUtils.smoothstep(airspeed,43,68)
 let support=this.down?0:clamp(((.65*airspeed**2+.35*horizontalSpeed**2)-36)/448,0,1)*Math.cos(this.bank*.72)
 if(!this.grip&&!pursuing){
 const drag=(Math.max(0,v.y)*.009+(1-alignment)*.09)*dt
 v.x*=1-drag;v.z*=1-drag

 }
 const aboveShelf=p.y-floor
 const liftForce=tune.flight.aero*support*(1-tune.terrain.snow/100*(this.snow||0))*(14.25-clamp(tailwind*.34,-6,6)+fast*(6+15*Math.max(0,drive.y)))
 this.liftG=liftForce/tune.flight.gravity
 const ceiling=mountain?810+fast*490:104+fast*149
 const thinAir=this.down?0:clamp((aboveShelf-ceiling)*.6,0,40)
 const verticalAcceleration=(-tune.flight.gravity+liftForce-support*1.05*v.y-thinAir+(rise?tune.flight.rise*efficiency:0)+(this.down?0:mountain?flow.y*.9:0)-(k.c?tune.flight.dive:0))
 v.y+=dt*verticalAcceleration*(this.easy&&v.y>0&&verticalAcceleration<0&&!k.c&&!this.down?.65:1)
 if(!this.grip){const drag=dt*(.22+.05*support);v.addScaledVector(flow,drag);if(this.down)v.y-=flow.y*drag}
 const sink=crossing&&!turbo&&!this.grip&&!climbing
 this.exposure=!crossing||this.grip?0:Math.max(-1.6,(this.exposure||0)+(sink?dt:-dt*2))
  if(sink){
 // Sheltered approach to the broadside, exposed headwind over open water.
 const exposed=T.MathUtils.smoothstep(d-lake,95,170)
 const sustained=T.MathUtils.smoothstep(this.exposure,4.2,5.25)
 const lakeForce=(this.lakeScale??1)*T.MathUtils.lerp(.5,1,T.MathUtils.smoothstep(h,2,28))
 if(!this.down)v.y-=dt*tune.terrain.sink*lakeForce*(12+exposed*8+Math.max(0,drive.y*8)+sustained*12)
 const loss=Math.exp(-dt*exposed*(this.down?.55:.15+sustained*.65))
 v.x*=loss;v.z*=loss
 }
 if(this.recovery>0)v.y=Math.max(v.y,this.recoverySpeed*this.recovery)
 if(v.y<0&&!this.grip){
 let horizontal=new V(v.x,0,v.z).normalize()
 v.addScaledVector(horizontal,-dt*v.y*.76)
 }
 
 if(!this.rescue)v.clampLength(0,pursuing?Math.max(96,tune.duel.dive*1.1,tune.duel.pursue):tune.flight.top)
 if(this.rescue>0){
 v.y=this.launchSpeed*this.rescue/2.6
 this.rescue=Math.max(0,this.rescue-dt)
 }
 p.addScaledVector(v,dt)
 if(!arena&&!alpine&&!this.city){
 boundaryWind(p,v,dt)
 const side=Math.sign(p.x-center(d))||1
 const lip=wall(d,rim(d,side)-bed(d),side)
 if((p.x-lip)*side>0){
 const surface=plateau(p.x,d,side)+.8
 if(p.y<surface){p.y=surface;v.y=Math.max(3,v.y);this.plateauImpact=true}
 }
 }
 d=-p.z;h=arena?0:p.y-bed(d)
 if(!arena&&d< -90){p.z=90;v.z=-Math.abs(v.z)*.7}
 if(!this.rescue&&!climbing&&p.y>floor+ceiling&&v.y>0){
 v.y*=Math.exp(-dt*clamp((p.y-floor-ceiling)*.75,0,18))
 }
 if(arena?.structures){
 const {gap,normal}=arena.structures.surface(p)
 if(gap<2||arena.city){
  this.cool=Math.max(0,this.cool-dt)
  const contact=wallContact(this,normal,gap,k,dt)
  if(gap<.85&&gap> -2)p.addScaledVector(normal,.85-gap)
  if(arena.structures.separate(p,v)&&!this.grip){contact.bounce=true;this.cool=.22}
  this.bank=damp(this.bank,this.grip?this.grip*1.12:clamp(-v.dot(right)*.028-strafe*.24,-.78,.78),6,dt)
  return {...contact,sink,stall,wind,turbo,rise,rates,bottom:p.y<floor+.6,water:false}
 }
 arena.structures.separate(p,v)
 }
 if(arena){
 this.above=p.y>floor+210
 return {sink,stall,wind,turbo,rise,rates,above:this.above,...rideSlope(this,p,k,dt,arena)}
 }
 if(this.city){
 this.above=true
 const ground=this.city.height(p.x,p.z)
 const {gap,normal}=this.city.surface(p)
 this.cool=Math.max(0,this.cool-dt)
 const contact=wallContact(this,normal,gap,k,dt)
 if(gap<.85&&gap> -2)p.addScaledVector(normal,.85-gap)
 if(this.city.separate(p,v)&&!this.grip){contact.bounce=true;this.cool=.22}
 this.bank=damp(this.bank,this.grip?this.grip*1.12:clamp(-v.dot(right)*.028-strafe*.24,-.78,.78),6,dt)
 return {...contact,sink:false,stall,wind,turbo,rise,rates,bottom:p.y<ground+.6,water:p.y<ground+22&&this.recovery<=0&&!this.rescue}
 }
 let water=h<=1.8&&this.recovery<=0&&!this.rescue,bottom=h<=.62||!!this.plateauImpact
 this.plateauImpact=false
 if(h<.62){p.y=bed(d)+.62;v.y=Math.max(4,-v.y*.45)}
 let s=Math.sign(p.x-center(d))||1
 // The two broadside rails use the same contact solver as the cliffs.
 const slab=platforms.find(o=>Math.abs(p.z-o.z)<20&&Math.abs(p.y-o.y)<9.8&&Math.abs(p.x-o.x)<4.1)
 const hull=slab||this.hulls.find(o=>{
 const z=p.z-o.z
 if(Math.abs(z)>128)return false
 const {L,height,width,offset}=hullSection(o,z)
 return (z<L||z<L+2.8&&Math.abs(p.x-o.x)>width*.52)&&z>-1.27*L&&Math.abs(p.y-o.y-offset)<height+.44&&Math.abs(p.x-o.x)<width+1.65
 })
 if(this.hull&&!hull&&this.grip){this.grip=0;this.cool=.2;v.y=Math.max(v.y,9)}
 this.hull=hull
 if(alpine&&!hull){
 this.above=p.y>floor+210
 const contact=rideSlope(this,p,k,dt)
 return {sink,lake,stall,wind,turbo,rise,rates,above:this.above,...contact}
 }
 const crest=rim(d,s),lip=wall(d,crest-bed(d),s)
 const outside=(p.x-lip)*s>0
 const wasAbove=this.above
 this.above=p.y>crest+.5||outside&&wasAbove
 if(this.above&&!hull){
 if(outside&&p.y<crest+.65){
 p.y=crest+.65
 v.y=Math.max(2,v.y)
 v.x-=s*dt*22
 }
 if(this.grip){this.cool=.4;v.y=Math.max(10,v.y)}
 this.grip=0;this.chain=0
 this.bank=damp(this.bank,clamp(-v.dot(right)*.028-strafe*.24,-.78,.78),6,dt)
 return {sink,lake,water,bottom,stall,wind,turbo,rise,rates,above:true,exit:false}
 }
 if(hull)s=p.x<hull.x?1:-1
 const boundary=l=>hull?hull.x-(slab?2.66:hullSection(hull,-l-hull.z).width)*s:wall(l,p.y-bed(l),s)
 let gap=s*(boundary(d)-p.x),slope=(boundary(d+.1)-boundary(d-.1))*5
 let inward=new V(-s,0,-s*slope).normalize()
 // Shear along either shore breaks cliff contact, even under boost.
 // Floating slabs and broadside rails remain usable.
 const shore=crossing&&!hull
 const downdraft=shore?1-T.MathUtils.smoothstep(gap,8,55):0
 if(shore){
 this.grip=0;this.chain=0
 v.y-=dt*62*downdraft*tune.terrain.sink
 }
 this.cool=Math.max(0,this.cool-dt)
 const contact=wallContact(this,inward,gap,k,dt,!shore)
 const clearance=hull&&!slab?.86:.76
 if(gap<clearance)p.x=boundary(d)-s*clearance
 if(this.grip&&!k.track){
 const heading=Math.atan2(v.x,-v.z)
 this.yaw+=Math.atan2(Math.sin(heading-this.yaw),Math.cos(heading-this.yaw))*(1-Math.exp(-4*dt))
 }
 this.bank=damp(this.bank,this.grip?this.grip*1.12:clamp(-v.dot(right)*.028-strafe*.24,-.78,.78),6,dt)
 return {sink,lake,water,bottom,stall,wind,turbo,rise,rates,downdraft,...contact}
 }
 camera(cam,p,dt,options={},boosting=false){
 const speed=this.v.length(),fast=T.MathUtils.smoothstep(speed,25,80)
 const acceleration=clamp((speed-this.lastSpeed)/Math.max(.001,dt),-65,85)
 this.lastSpeed=speed
 const lag=options.lag??1
 const stretch=lag*clamp(.8*fast+.013*acceleration+(boosting?.26:0),-.36,1.88)
 // Damped arm in view space keeps horizontal aim immediate.
 for(let left=dt;left>0;left-=1/120){
 const h=Math.min(1/120,left)
 this.armRate+=((stretch-this.arm)*104-16*this.armRate)*h
 this.arm+=this.armRate*h
 }
 if(!lag)this.arm=this.armRate=0
 let eye=p.clone().addScaledVector(this.aim,-5.3-this.arm)
 eye.y+=1.46+this.arm*.14
 if(this.arena)eye.y=Math.max(eye.y,this.arena.height(eye.x,eye.z)+.45)
 else{
 const d=-eye.z,h=eye.y-bed(d)
 if(!this.city)eye.y=Math.max((alpine?elevation(eye.x,d):bed(d))+.45,eye.y)
 if(!this.above)eye.x=clamp(eye.x,wall(d,h,-1)+.32,wall(d,h,1)-.32)
 }
 // Keep the chase camera on the player's side of buildings and bridges.
 const obstacles=this.arena?.structures??this.city
 if(obstacles?.solid){
  const arm=eye.clone().sub(p),length=arm.length(),count=Math.ceil(length/.3)
  for(let i=1;i<=count;i++){
   const probe=p.clone().addScaledVector(arm,i/count)
   if(obstacles.solid(probe)){
    eye.copy(p).addScaledVector(arm,Math.max(0,(i-2)/count))
    break
   }
  }
 }
 cam.position.copy(eye)
 cam.lookAt(p.clone().addScaledVector(this.aim,13).add(new V(0,2.35,0)))
 cam.rotateZ(this.bank*.085)
 this.cameraTime+=dt
 if(options.shake!==false&&fast>0){
 const sample=i=>turbulence.noise(this.cameraTime*24,i*11.81,2.36)*fast*(this.grip?1.35:1)
 cam.translateX(sample(1)*.048);cam.translateY(sample(2)*.042)
 cam.rotateX(sample(3)*.004);cam.rotateY(sample(4)*.003);cam.rotateZ(sample(5)*.006)
 }
 const widen=clamp((speed-18)/66,0,1)+(boosting?.12:0)+(this.grip?.06:0)
 cam.fov=damp(cam.fov,Math.min(104,(options.baseFov??66)+(options.fov??26)*widen),5,dt)
 cam.updateProjectionMatrix()
 }
}







