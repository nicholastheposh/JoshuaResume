import {Vector3 as V} from 'three'

// Campaign and arena collision share the same facade, deck and arch profiles.
export function structures(facades,blocks=[]){
 // Only test the current street section, including overlapping bridge ends.
 const sectors=new Map(),empty=[]
 for(const b of [...facades,...blocks]){
 const radius=b.d??b.rz??b.r
 for(let i=Math.floor((b.z-radius-5)/96);i<=Math.floor((b.z+radius+5)/96);i++){
 if(!sectors.has(i))sectors.set(i,[])
 sectors.get(i).push(b)
 }
 }
 const nearby=z=>sectors.get(Math.floor(z/96))??empty
 function solid(p){
 return nearby(p.z).some(b=>p.y<b.y&&p.y>b.lo&&(b.w?
 Math.abs(p.z-b.z)<b.d&&Math.abs(p.x-b.x)<b.w:
 ((p.x-b.x)/b.r)**2+((p.z-b.z)/(b.rz??b.r))**2<1))
 }
 function separate(p,v,pad=.85){
 let bounced=false
 for(let pass=0;pass<3;pass++){
 for(const b of nearby(p.z)){
 const w=b.w??b.r,d=b.d??b.rz??b.r
 if(Math.abs(p.x-b.x)>=w+pad||Math.abs(p.z-b.z)>=d+pad||p.y>=b.y+pad||p.y<=b.lo-pad)continue
 const x=p.x-b.x,z=p.z-b.z
 const faces=b.r&&!b.w?[[(1-Math.hypot(x/(w+pad),z/(d+pad)))*Math.min(w+pad,d+pad),new V(x/(w*w),0,z/(d*d)).normalize()], [b.y+pad-p.y,new V(0,1,0)],[p.y-b.lo+pad,new V(0,-1,0)]]:[
 [w+pad-Math.abs(x),new V(Math.sign(x)||1,0,0)],
 [d+pad-Math.abs(z),new V(0,0,Math.sign(z)||1)],
 [b.y+pad-p.y,new V(0,1,0)],[p.y-b.lo+pad,new V(0,-1,0)]]
 if(faces[0][0]<0)continue
 faces.sort((a,b)=>a[0]-b[0])
 const [depth,n]=faces[0];if(!n.lengthSq())n.x=1
 p.addScaledVector(n,depth+.015)
 const into=v.dot(n)
 if(into<0){
  const underside=n.y<-.5
  const glancing=n.y===0&&-into<Math.max(11,v.length()*.46)
  const rebound=glancing?.04:underside&&v.y>0&&-into<18?.08:.34
  v.addScaledVector(n,-into*(1+rebound)+(glancing?0:Math.min(8,Math.max(2,-into*.19))))
  bounced=!glancing
 }
 }
 }
 return bounced
 }
 // Horizontal wall contacts use the same elliptical footprints as solid().
 // Include bridges, terraces and spires so their exposed sides can be ridden.
 function surface(p){
 let gap=Infinity,normal=new V(1,0,0)
 function offer(d,n){
  if(d< -2||d>2||d>=gap||!n.lengthSq())return
  n.normalize()
  // Ignore faces buried inside another overlapping building section.
  const q=p.clone().addScaledVector(n,Math.max(0,-d)+.06)
  if(solid(q))return
  gap=d;normal.copy(n)
 }
 for(const b of nearby(p.z)){
  if(p.y>b.y||p.y<b.lo)continue
  const dx=p.x-b.x,dz=p.z-b.z
  if(b.r&&!b.w){
   const rx=b.r,rz=b.rz??b.r
   const rho=Math.hypot(dx/rx,dz/rz)
   if(rho<1e-6)continue
   const n=new V(dx/(rx*rx),0,dz/(rz*rz)).normalize()
   const edge=new V(dx/rho,0,dz/rho)
   offer((dx-edge.x)*n.x+(dz-edge.z)*n.z,n)
  }else{
   if(Math.abs(dz)<=b.d+.5)offer(Math.abs(dx)-b.w,new V(Math.sign(dx)||1,0,0))
   if(Math.abs(dx)<=b.w+.5)offer(Math.abs(dz)-b.d,new V(0,0,Math.sign(dz)||1))
  }
 }
 return {gap,normal}
 }
 return {surface,solid,separate}
}
