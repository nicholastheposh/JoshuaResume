import * as T from 'three'
import {falls,wall,bed} from './canyon.js'

// Reuse one spray field at the nearest waterfall.
export function cascadeMist(root){
 const count=1350,points=new T.BufferGeometry()
 const xyz=new T.BufferAttribute(new Float32Array(count*3),3)
 points.setAttribute('position',xyz)
 const cloud=new T.Points(points,new T.PointsMaterial({
 size:1.2,color:0xd0fafa,transparent:true,opacity:.46,depthWrite:false
 }))
 root.add(cloud);cloud.frustumCulled=false
 const frac=x=>x-Math.floor(x)
 return (d,time)=>{
 const lip=falls.reduce((a,b)=>Math.abs(d-a)<Math.abs(d-b)?a:b)
 cloud.visible=Math.abs(d-lip)<330
 if(!cloud.visible)return
 const left=wall(lip,0,-1),right=wall(lip,0,1)
 for(let i=0;i<count;i++){
 const phase=frac(i*.618+time*(.62+.32*frac(i*.427)))
 const u=frac(i*.3721)
 const x=left+(right-left)*u
 if(i%3===0){
 const l=lip+15*phase
 xyz.setXYZ(i,x,bed(l)+.9+frac(i*.921),-l)
 }else{
 const amp=2+frac(i*.779)*10
 xyz.setXYZ(i,x+Math.sin(i)*phase*4,bed(lip+15)+4*amp*phase*(1-phase),-lip-14-phase*amp*1.65)
 }
 }
 xyz.needsUpdate=true
 }
}
