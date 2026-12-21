import * as T from 'three'
const {clamp,damp}=T.MathUtils
export function cabin(train,gates){
 const v=new T.Vector3(),look=new T.Vector3(),right=new T.Vector3()
 let yaw,pitch,lane,picked,blocked,mouseX,mouseY
 const walls=[]
 for(const car of train.children.slice(0,4)){
 // Use the actual furniture and bulkhead bounds before the meshes are merged.
 for(const b of car.userData.bounds)walls.push(b)
 }
 function begin(p){
 p.set(0,3,0);v.set(0,0,-9);yaw=pitch=mouseX=mouseY=0;look.set(0,0,-1)
 lane=1;picked=-1;train.visible=true
 gates.forEach(g=>g.visible=true)
 }
 function aim(x,y,relative){
 if(relative){yaw+=x*.0026;pitch=clamp(pitch-y*.0023,-1.18,1.18);mouseX=mouseY=0}
 else{mouseX=x;mouseY=y}
 }
 function step(p,dt,t,k){
 yaw+=mouseX*Math.abs(mouseX)*dt*2.6
 if(mouseY)pitch=damp(pitch,mouseY,5,dt)
 look.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
 right.set(Math.cos(yaw),0,Math.sin(yaw))
 const strafe=Number(k.d||0)-Number(k.a||0),thrust=Number(k.w||0)-Number(k.s||0)
 const wish=look.clone().multiplyScalar(thrust*(k.shift?32:18)).addScaledVector(right,strafe*10)
 if(!thrust)wish.z-=4
 wish.y+=(+!!k[' ']-+!!k.c)*9
 v.lerp(wish,1-Math.exp(-dt*(thrust||strafe||k.c||k[' ']?5:.99)))
 blocked=false
 const parts=Math.max(1,Math.ceil(v.length()*dt/.18))
 for(let i=0;i<parts;i++)for(const axis of ['x','y','z']){
 const old=p[axis];p[axis]+=v[axis]*dt/parts
 if(p[axis]===old)continue
 if((p.z<-143.3&&Math.hypot(p.x/1.73,(p.y-3)/1.54)>1)||Math.abs(p.x)>10.1||p.y<.4||p.y>9||p.z>6.9||walls.some(b=>b.containsPoint(p))){
 p[axis]=old;v[axis]=0;blocked=true
 }
 }
 train.userData.travel(t)
 lane=clamp(1+Math.round(p.x/3.55),0,2)
 for(let [i,g] of gates.entries()){
 g.rotation.z=t*(i===lane?1.6:.4)
 g.scale.setScalar(i===lane?1:.9)
 if(picked<0&&Math.abs(p.z-g.position.z)<.63&&Math.hypot(p.x-g.position.x,p.y-g.position.y)<1.64){
 picked=i;gates.forEach(g=>g.visible=false)
 }
 }
 if(picked<0&&p.z<gates[0].position.z){p.z=gates[0].position.z;v.z=Math.max(v.z,0);blocked=true}
 return {picked,lane,blocked,speed:v.length(),bank:clamp(-v.dot(right)*.035,-.45,.45),launch:p.z<=-149.2&&Math.hypot(p.x,p.y-3)<3.2}
 }
 function camera(cam,p){
 const offset=look.clone().multiplyScalar(-3.4);offset.y+=.95
 const ray=new T.Ray(p,offset.clone().normalize()),hit=new T.Vector3()
 let dist=offset.length()
 for(const box of walls)if(ray.intersectBox(box,hit))dist=Math.min(dist,p.distanceTo(hit)-.05)
 cam.position.copy(p).addScaledVector(ray.direction,Math.max(.42,dist))
 cam.position.x=clamp(cam.position.x,-10.25,10.25);cam.position.y=clamp(cam.position.y,.3,9.2)
 cam.lookAt(p.clone().addScaledVector(look,6).add(new T.Vector3(0,.36,0)))
 }
 return {begin,aim,step,camera}
}
