import {Vector3,MathUtils} from 'three'

// All lanes share a ridge line. Parcels use the narrowest cross section
// over their whole length so a turn doesn't disappear into a tower.
export function avenues(seed,settings,rise){
 let state=seed
 const random=()=> (state=state*16807%2147483647)/2147483647
 const phase=random()*6.28,shift=random()*6.28
 const blend=d=>MathUtils.smoothstep(d,280,580)*(1-MathUtils.smoothstep(d,2240,2490))
 const center=d=>blend(d)*settings.curves*(29*Math.sin(.006*d+phase)+12*Math.sin(.012*d+shift))
 function lane(s,k,d){
  if(!k)return center(d)
  const bend=28*Math.sin(d*.006+phase+s)+15*Math.cos(d*.011+shift+k)
  return s*(165*k+settings.curves*bend*blend(d)+s*center(d)*.74)
 }
 const deck=(s,k,d)=>rise(-d)-94+blend(d)*(k?80+60*Math.sin(.005*d+k+s+phase):26+17*Math.cos(.007*d+shift))
 const point=(s,k,d)=>new Vector3(lane(s,k,d),deck(s,k,d),-d)
 const roads=[],parcels=[],bridges=[]
 const districts=settings.districts,period=2080/districts,first=356+period*(.36+.23*random())
 const peaks=new Map()
 for(const s of [-1,1]){
  for(let k=s===1?0:1;k<=4;k++){
   const path=[]
   for(let d=0;d<=2512;d+=16)path.push(point(s,k,d))
   roads.push(path)
  }
  // Switchbacks connect the radial lanes through shared cross streets.
  const junctions=[510,1130,1760,2250].map(d=>d+random()*70)
  for(const d of junctions){
   for(let k=0;k<4;k++){
    const a=point(s,k,d),b=point(s,k+1,d),path=[]
    for(let i=0;i<=16;i++){
     const t=i/16,q=a.clone().lerp(b,t)
     q.z+=s*10*Math.sin(t*Math.PI);path.push(q)
    }
    roads.push(path)
   }
  }
  for(let k=0;k<4;k++){
   let start=38
   for(let j=0;start<2420;j++){
    const fixed=j<2&&k===0
    const junction=junctions.find(d=>d+25>start)
    if(junction&&junction-start<96){start=junction+26;continue}
    const depth=fixed?156:Math.min((junction??2516)-26-start,82+random()*65)
    const d=start+depth/2,z=-d
    let inner=0,outer=Infinity
    for(let t=start;t<=start+depth+8;t+=8){
     inner=Math.max(inner,k?s*lane(s,k,t)+22:Math.max(52,32+s*center(t)))
     outer=Math.min(outer,s*lane(s,k+1,t)-22)
    }
    if(outer-inner<32){start+=depth+14;continue}
    const w=fixed?38:Math.max(15,Math.min(35+random()*22,(outer-inner)/2))
    const x=s*(fixed?90:inner+w+random()*Math.max(0,outer-inner-2*w))
    const cluster=Math.round((d-first)/period)
    const density=Math.max(0,Math.cos((d-first-cluster*period)*Math.PI/period))**3
    const growth=MathUtils.smoothstep(d,230,2220)
    const h=fixed?195:Math.round(77+growth*128+random()*46+density*(155+growth*117)+k*10)
    const parcel={x,z,w,depth,h,inset:Math.max(0,Math.abs(x)-w-inner),row:k,s,j,phase:random()*6.28}
    parcels.push(parcel)
    if(k===1&&cluster>=0&&cluster<districts){
     const id=s+'/'+cluster
     if(!peaks.has(id)||peaks.get(id).h<h)peaks.set(id,parcel)
    }
    start+=depth+(fixed?0:15+random()*27)
   }
  }
  for(let i=1;i<districts;i++){
   const a=peaks.get(s+'/'+(i-1)),b=peaks.get(s+'/'+i)
   if(a&&b)bridges.push([a,b])
  }
  // Rising turns around the outer ring, tangent to the feeder road.
  for(const d of [665+random()*150,1590+random()*230]){
   const path=[],base=point(s,4,d)
   for(let i=0;i<=80;i++){
    const t=i/80,a=t*Math.PI*2
    path.push(new Vector3(base.x+s*59*(1-Math.cos(a)),base.y+155*t,-d-59*Math.sin(a)))
   }
   path.push(new Vector3(base.x-s*86,base.y+158,-d))
   roads.push(path)
  }
 }
 return {parcels,roads,bridges,center}
}
