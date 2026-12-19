import {tune} from './tuning.js'
import {plume} from './plume.js'

// Each burning strand has its own apex, drift and impact point. The same
// samples drive the visible fire and the contact volume.
export function firefall(root){
 const soot=plume(root,600,3),fire=plume(root,3500,4),sparks=plume(root,1450,5)
 const strands=Array.from({length:28},(_,i)=>{
 const a=i*2.39996,r=30+28*(.5+.5*Math.cos(7*i))
 return {x:Math.sin(a)*r,z:Math.cos(a)*r*.74-10,
   rise:7+17*(.5+.5*Math.sin(13*i)),delay:(i%5)*.05}
 })
 let used=false
 function clear(){
 for(const layer of [soot,fire,sparks]){layer.begin();layer.end()}
 used=false
 }
 function draw(p,anchor,lineY,dir,remaining,floor,damage,lift){
 const cfg=tune.bomber
 const age=cfg.duration-remaining,fade=Math.min(1,remaining*2.5)
 let burning=false,top=-Infinity
 for(const layer of [soot,fire,sparks])layer.begin()
 for(const [i,s] of strands.entries()){
 if(i>=cfg.streams)break
 const head=Math.min(1,(age-s.delay)/cfg.fall)
 if(head<=0)continue
 const drop=Math.max(0,age-cfg.fall-.07)*15
 for(let j=0;j<=48;j++){
 const t=head*j/48
 const x=anchor.x+dir*((t-1)*12+s.x*t*cfg.spread)+Math.sin(i*8+t*6)*t*2
 const z=anchor.z+6+s.z*t*cfg.spread+2*Math.cos(i*3+5*t)*t
 const ground=floor(x,z)+1
 const y=Math.max(ground,lineY+34+s.rise*t*2.5-(107+s.rise)*t*t-drop)
 const pulse=Math.sin(31*t-11*age+i*4)+.55*Math.cos(52*t+age*14+i)
 const size=cfg.size*(2.6+1.45*t+.6*pulse)*Math.min(1,.15+age*4)
 const h=size*(1.1+.25*pulse)
 top=Math.max(top,y+h)
 const dx=p.x-x,dz=p.z-z
 if(dx*dx+dz*dz<(size+1)**2&&p.y>y-size&&p.y<y+h+1)burning=true
 const phase=age*3+i+j*.58
 const flicker=(age*2.5+j*.618+i*.27)%1
 fire.add(x+Math.sin(phase)*size*.68,y+size*(.55+flicker*1.7),z,size*(1.1-flicker*.56),phase,0xff5406,.84*(1-flicker)*fade)
 fire.add(x,y,z,size,phase,0xff4306,.87*fade)
 fire.add(x+Math.sin(phase)*.48,y+h*.55,z,size*.8,phase*2,0xff8410,.72*fade)
 sparks.add(x,y-.35,z,size*(j===48?.87:.64),phase, j===48?0xfffee3:0xffbe34,fade*.86)
 if(j%3===0){
 const u=(age*.76+i*.371+j*.159)%1
 const wind=dir*(u*9+Math.sin(i+4*u)*2)
 soot.add(x+wind,y+4+u*31,z+u*4,4+u*6,phase*.22,u<.48?0x140f10:0x252427,Math.min(1,cfg.smoke*fade*(1-u*u)*.88))
 sparks.add(x+wind*.5,y+u*8,z,.46,phase,0xffdd70,fade*(1-u))
 }
 if(y<=ground)break
 }
 }
 for(const layer of [soot,fire,sparks])layer.end()
 if(burning)damage()
 else if(!used&&age>.15&&p.y>top+3&&p.y<top+60&&Math.hypot(p.x-anchor.x,p.z-anchor.z)<cfg.liftRadius){
 used=true;lift()
 }
 }
 return {draw,clear,get used(){return used}}
}
