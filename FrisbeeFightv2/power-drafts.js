import * as T from 'three'
import {alpine,center,bed,shelf} from './canyon.js'
import {elevation,pathX} from './range.js'
import {levelRules} from './level-settings.js'
const V=T.Vector3
export function powerDrafts(scene){
 const root=new T.Group(),drafts=[]
 scene.add(root)
 const beam=new T.CylinderGeometry(11,22,64,24,1,true)
 const circle=new T.TorusGeometry(16,.65,8,48).rotateX(Math.PI/2)
 const ornaments=[]
 const colors={salvo:0xff7859,wings:0x87edff,multi:0xdf84ff}
 for(let i=0;i<10;i++){
 const kind=i>=6?'multi':i%2?'wings':'salvo',group=new T.Group(),color=colors[kind]
 const material=new T.MeshBasicMaterial({color,transparent:true,opacity:.19,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})
 const column=new T.Mesh(beam,material);group.add(column)
 const rings=[]
 for(let j=0;j<4;j++){
 const ring=new T.Mesh(circle,new T.MeshBasicMaterial({color,toneMapped:false,transparent:true,opacity:.82}))
 group.add(ring);rings.push(ring)
 }
 const jewel=new T.Mesh(new T.OctahedronGeometry(2.2),new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:1.7,metalness:.55,roughness:.2}))
 group.add(jewel)
 const shards=new T.Group();group.add(shards)
 for(let k=0;k<6;k++){
 const a=k*Math.PI/3
 const shard=new T.Mesh(new T.OctahedronGeometry(.65),new T.MeshBasicMaterial({color,toneMapped:false}))
 shard.position.set(Math.cos(a)*4,Math.sin(a*2)*2,Math.sin(a)*4);shard.scale.y=2;shards.add(shard)
 }
 ornaments.push({jewel,shards})
 root.add(group);drafts.push({kind,group,color,rings,position:group.position,used:false})
 }
 const wings=new T.Group()
 const feathers=new T.MeshBasicMaterial({color:0xeaffff,transparent:true,opacity:.83,toneMapped:false,side:T.DoubleSide})
 for(const side of [-1,1])for(let i=0;i<8;i++){
 const shape=new T.Shape()
 shape.moveTo(0,0);shape.quadraticCurveTo(side*(.9+i*.09),.25,side*(1.7-i*.1),-.65-i*.08)
 shape.quadraticCurveTo(side*.6,-.12,0,-.18);shape.closePath()
 const m=new T.Mesh(new T.ShapeGeometry(shape),feathers)
 m.position.set(side*.28,0,.2-i*.075);m.rotation.x=-Math.PI*.44;wings.add(m)
 }
 // Wing orientation follows the flight direction independently of spinning disc.
 scene.add(wings);wings.visible=false
 function reset(stage,city){
 const specials=new Set()
 for(const [i,d] of drafts.entries()){
 if((d.kind==='multi'||d.kind==='salvo')&&specials.has(d.kind)){d.used=true;d.group.visible=false;continue}
 if(d.kind==='multi'||d.kind==='salvo')specials.add(d.kind)
 if((d.kind==='multi'||d.kind==='salvo')&&Math.random()>Math.min(1,levelRules[stage].rarity*.8)){
 d.used=true;d.group.visible=false;continue
 }
 const z=-(d.kind==='multi'?990+(i-6)*1540:stage===3?340+i*350:750+i*980)
 const x=stage===3?0:alpine?pathX(-z):center(-z)
 const y=stage===3?city.height(x,z)+150:d.kind==='multi'?(alpine?elevation(x,-z)+169:shelf(-z)+132):alpine?elevation(x,-z)+90:bed(-z)+38
 d.position.set(x,y,z);d.used=false;d.group.visible=true
 }
 wings.visible=false
 }
 function tick(p,air,time,activate){
 for(const d of drafts){
 if(d.used)continue
 const o=ornaments[drafts.indexOf(d)];o.jewel.rotation.y=time*1.5;o.shards.rotation.y=time*.9
 for(const [i,r] of d.rings.entries()){
 const t=(time*.52+i*.25)%1
 r.position.y=-30+60*t;r.scale.setScalar(.67+.42*(1-t))
 }
 if(Math.hypot(p.x-d.position.x,p.z-d.position.z)<17&&Math.abs(p.y-d.position.y)<35){
 d.used=true;d.group.visible=false;activate(d.kind)
 }
 }
 }
 function draw(air,p){
 wings.visible=air.wings>0
 if(wings.visible){
 wings.position.copy(p);wings.quaternion.setFromUnitVectors(new V(0,0,-1),air.aim)
 }
 }
 function clear(){for(const d of drafts)d.group.visible=false;wings.visible=false}
 return {drafts,reset,tick,draw,clear}
}
