import * as T from 'three'
import {wall,bed} from './canyon.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export function railway(scene,stack){
 const track=new T.Group(),cars=[]
 scene.add(track)
 const r=43,end=wall(r,8-bed(r),1)-7
 const path=new T.CurvePath()
 const pt=(x,z)=>new T.Vector3(x,8,z)
 path.add(new T.LineCurve3(pt(0,160),pt(0,0)))
 path.add(new T.CubicBezierCurve3(pt(0,0),pt(0,-24),pt(19,-r),pt(r,-r)))
 path.add(new T.LineCurve3(pt(r,-r),pt(end+75,-r)))
 const length=path.getLength()
 const at=d=>path.getPoint((160+d)/length)
 const sets=new Map()
 function part(geo,color,p,yaw=0){
 geo.rotateY(yaw);geo.translate(...p)
 if(!sets.has(color))sets.set(color,[])
 sets.get(color).push(geo)
 }
 const iron=0x263c42,bronze=0xbd7840
 for(let d=-148;d<end+27;d+=2){
 const a=at(d),b=at(d+2),yaw=Math.atan2(a.x-b.x,a.z-b.z)
 const beam=(x,y,w,h,l,c)=>part(new T.BoxGeometry(w,h,l),c,[a.x+x*Math.cos(yaw),y,a.z-x*Math.sin(yaw)],yaw)
 beam(0,1.55,13,.52,1.15,0x613929)
 for(const side of [-1,1]){
 beam(side*4.3,2.05,.48,.6,2.8,bronze)
 beam(side*4.3,.9,1.2,1.25,2.8,iron)
 if(d%14===0)beam(side*4.3,-4,1.85,10,1.85,iron)
 }
 }
 // Recessed portal and cut-stone arch. The canyon collision surface stays sealed.
 for(const [radius,x,color] of [[13,end,iron],[11.8,end-.32,bronze],[11,end-.58,0x060f16]]){
 part(new T.CylinderGeometry(radius,radius,1,36).rotateZ(Math.PI/2),color,[x,8,-r])
 part(new T.BoxGeometry(1,11,radius*2),color,[x,2.5,-r])
 }
 for(let j=0;j<=16;j++){
 const a=j*Math.PI/16
 part(new T.BoxGeometry(2,2.4,2.16).rotateX(a),0x876451,[end-.55,8+12.7*Math.cos(a-Math.PI/2),-r-12.7*Math.cos(a)])
 }
 for(const [c,geos] of sets)track.add(new T.Mesh(mergeGeometries(geos),new T.MeshStandardMaterial({color:c})))
 for(let i=0;i<5;i++){
 const g=new T.Group();scene.add(g);cars.push(g)
 for(const [y,w,h,d,c] of [[-.4,11,10,18,iron],[1,11.1,3,16,0xffcb73],[4.8,12,.7,19,bronze],[-5,11.5,.7,18,bronze]]){
 const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c}));m.position.y=y;g.add(m)
 }
 for(let z=-8;z<=8;z+=2){
 const m=new T.Mesh(new T.BoxGeometry(11.2,3,.31),new T.MeshStandardMaterial({color:iron}))
 m.position.set(0,1,z);g.add(m)
 }
 }
 const portal=end+25
 return t=>{
 track.visible=t>=0
 for(const [i,m] of [stack,...cars].entries()){
 const d=t*27-(i?i*20+12:0)
 m.visible=t>=0&&d<portal+(i?10:22)
 if(!m.visible)continue
 m.position.copy(at(d))
 const ahead=at(d+1)
 m.rotation.y=Math.atan2(m.position.x-ahead.x,m.position.z-ahead.z)
 }
 }
}
