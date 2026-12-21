// Orthographic sun projection onto the horizontal plane. These coordinates
// stay fixed in canyon space even when a duel rebases the scenery.
export function bake(root){
 const width=1536,height=8192
 const depth=new Float32Array(width*height).fill(-Infinity)
 const casters=root.children.filter(m=>m.isMesh&&m.userData.static)
 const point=(a,i,o)=>{
 const y=a.getY(i)+o.y
 return [(a.getX(i)+o.x+y*81/207)*1.18+1024,500-a.getZ(i)-o.z-y/3,y]
 }
 for(const mesh of casters){
 const a=mesh.geometry.attributes.position
 for(let i=0;i<a.count;i+=3){
 const [x,y,h]=point(a,i,mesh.position)
 const [u,v,b]=point(a,i+1,mesh.position)
 const [w,z,c]=point(a,i+2,mesh.position)
 const det=(u-x)*(z-y)-(w-x)*(v-y)
 if(Math.abs(det)<.001)continue
 const left=Math.max(0,Math.ceil(Math.min(x,u,w))),right=Math.min(width-1,Math.max(x,u,w))
 const top=Math.max(0,Math.ceil(Math.min(y,v,z))),bottom=Math.min(height-1,Math.max(y,v,z))
 for(let j=top;j<=bottom;j++)for(let k=left;k<=right;k++){
 const s=((k-x)*(z-y)-(j-y)*(w-x))/det
 const t=((j-y)*(u-x)-(k-x)*(v-y))/det
 if(s<0||t<0||s+t>1)continue
 const index=j*width+k
 depth[index]=Math.max(depth[index],h+s*(b-h)+t*(c-h))
 }
 }
 }
 for(const m of casters){
 if(!m.userData.terrain)continue
 const {position,color}=m.geometry.attributes
 for(let i=0;i<position.count;i++){
 const [x,y,h]=point(position,i,m.position)
 let shade=0
 for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
 const other=depth[(Math.round(y)+dy)*width+Math.round(x)+dx]
 if(other>h+4)shade+=Math.min(1,(other-h-4)/7)/9
 }
 color.setXYZ(i,color.getX(i)*(1-.57*shade),color.getY(i)*(1-.46*shade),color.getZ(i)*(1-.26*shade))
 }
 color.needsUpdate=true
 }
}
