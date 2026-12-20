import {generateRoute,routeSeed,setAlpine,alpine,center,bed,rim,wall,plateau,landscape} from '../canyon.js'
import * as T from 'three'

// Campaign routes are global. Keep the campaign's route intact when building an arena.
function withRoute(seed,fn){
 const prior=routeSeed,wasAlpine=alpine
 try{setAlpine(false);generateRoute(seed||1);return fn()}
 finally{generateRoute(prior);setAlpine(wasAlpine)}
}
export function canyonGrid(seed,N,step){
 return withRoute(seed,()=>{
  const grid=new Int16Array(N*N)
  for(let j=0;j<N;j++){
   const d=800-(j-(N-1)/2)*step, floor=bed(d),mid=center(d)
   for(const s of [-1,1]){
    const lip=rim(d,s)-floor
    // Sample the same wall profile used by landscape, in increasing elevation.
    const profile=[]
    for(let h=0;h<lip;h+=3)profile.push([h,(wall(d,h,s)-mid)*s])
    profile.push([lip,(wall(d,lip,s)-mid)*s])
    for(let i=0;i<N;i++){
     const x=(i-(N-1)/2)*step/3
     if((x-mid)*s<0)continue
     const dist=(x-mid)*s
     let h=0
     if(dist>profile[0][1]){
      const k=profile.findIndex(v=>v[1]>=dist)
      if(k<0)h=plateau(x,d,s)-floor
      else if(k>0){
       const [a,u]=profile[k-1],[b,v]=profile[k]
       h=a+(b-a)*Math.max(0,Math.min(1,(dist-u)/(v-u||1)))
      }
     }
     grid[j*N+i]=Math.round(h*1.2)
    }
   }
  }
  return grid
 })
}
export function canyonLand(scene,seed){
 return withRoute(seed,()=>{
  const root=new T.Group()
  landscape(root,{startAt:0,endAt:1600})
  // Crop the campaign course into the arena and flatten its descending river bed.
  // The same coordinate mapping is used by canyonGrid.
  for(const mesh of [...root.children]){
   const old=mesh.geometry,src=old.index?old.toNonIndexed():old
   const p=src.attributes.position,c=src.attributes.color
   const positions=[],colors=[]
   for(let i=0;i<p.count;i+=3){
    const d=-(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3
    if(d<0||d>1600)continue
    for(let k=i;k<i+3;k++){
     const depth=-p.getZ(k)
     positions.push(p.getX(k)*3,(p.getY(k)-bed(depth))*1.2,800-depth)
     if(c)colors.push(c.getX(k),c.getY(k),c.getZ(k))
    }
   }
   root.remove(mesh);old.dispose();if(src!==old)src.dispose()
   if(!positions.length){mesh.material.dispose();continue}
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
   if(c)g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   g.computeVertexNormals()
   mesh.geometry=g;scene.add(mesh)
  }
 })
}
