import {wyrm} from './wyrm.js'
import * as T from 'three'
import {alpine,bed} from './canyon.js'
import {elevation} from './range.js'
const V=T.Vector3
export function columns(root){
 const list=[],ball=new T.SphereGeometry(1,10,8),tube=new T.CylinderGeometry(.58,1,1,16),ring=new T.TorusGeometry(9,.45,6,32).rotateX(Math.PI/2)
 const fire=new T.MeshBasicMaterial({color:0xff8031,toneMapped:false}),hot=new T.MeshBasicMaterial({color:0xffaf36,transparent:true,opacity:.62,blending:T.AdditiveBlending,depthWrite:false})
 function add(q,velocity){
 const m=new T.Mesh(velocity?ball:tube,velocity?fire:hot)
 m.position.copy(q);root.add(m)
 const warning=velocity?new T.Mesh(ring,fire):null
 if(warning)root.add(warning)
 list.push({m,velocity,warning,t:0})
 }
 const clear=()=>{for(const a of list){root.remove(a.m);if(a.warning)root.remove(a.warning)}list.length=0}
 return {clear,get hazards(){return list},blast:q=>add(q),drop(q,p,v){
 const dir=p.clone().addScaledVector(v,.65).sub(q);dir.y=0
 add(q,dir.clampLength(0,42).setY(-10))
 },tick(dt,p,hit){
 for(const a of [...list]){
 a.t+=dt
 const q=a.m.position
 if(a.velocity){
 a.velocity.y-=38*dt;q.addScaledVector(a.velocity,dt)
 const floor=alpine?elevation(q.x,-q.z):bed(-q.z)
 a.warning.position.set(q.x,floor+1,q.z)
 if(q.y>floor&&q.distanceTo(p)>6&&a.t<9)continue
 root.remove(a.warning);add(q)
 }else{
 const h=Math.min(115,a.t*245),r=10*Math.min(1,(1.2-a.t)*3)
 a.m.scale.set(r,h,r);q.y+=Math.min(dt*245,Math.max(0,115-(a.t-dt)*245))*.5
 if(Math.abs(p.y-q.y)<h/2+1&&Math.hypot(q.x-p.x,q.z-p.z)<r)hit()
 if(a.t<1.2)continue
 }
 root.remove(a.m);list.splice(list.indexOf(a),1)
 }
 }}
}
export function citadel(scene){
 const root=new T.Group(),castle=new T.Group(),blocks=[],dummy=new T.Object3D()
 scene.add(root);root.add(castle);root.visible=false
 const stone=0xe3c19a,roof=0x276071,gold=0xe89e39,rock=0x434358
 const cube=new T.BoxGeometry(),spire=new T.ConeGeometry(1,1,8),round=new T.CylinderGeometry(1,1,1,8)
 const batches=new Map(),walls=[],detail=[]
 let faceBatch=null

 function part(parent,geo,c,x,y,z,w,h,d){
 const key=[parent.id,geo.id,c,faceBatch?.id].join('/')
 if(!batches.has(key))batches.set(key,{parent,geo,c,items:[],faceBatch})
 dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix()
 batches.get(key).items.push(dummy.matrix.clone())
 }
 function tower(parent,x,y,z,r,h){
 part(parent,round,stone,x,y+h/2,z,r,h,r)
 for(let i=1;i<4;i++)part(parent,round,i===3?gold:roof,x,y+h*i/3,z,r*1.12,1.6,r*1.12)
 part(parent,spire,roof,x,y+h+r,z,r*1.19,r*2,r*1.19)
 part(parent,spire,gold,x,y+h+2*r,z,r*.18,r,r*.18)
 for(let j=0;j<8;j++)part(parent,cube,rock,x+Math.sin(j*.785)*r,y+h*.84,z+Math.cos(j*.785)*r,1.6,h*.16,1.6)
 }
 // Five long avenues, separated by cross streets and open sky below.
 // Reuse a gilded fan-and-chevron panel across the street fronts.
 const panel=document.createElement('canvas');panel.width=256;panel.height=512
 const ink=panel.getContext('2d')
 ink.fillStyle='#10343c';ink.fillRect(0,0,256,512)
 ink.strokeStyle='#ffca65';ink.lineWidth=6
 ink.strokeRect(7,7,242,498);ink.strokeRect(18,18,220,476)
 for(let i=-5;i<=5;i++){
 const a=i*.25
 ink.beginPath();ink.moveTo(128,183);ink.lineTo(128+107*Math.sin(a),183-127*Math.cos(a));ink.stroke()
 }
 for(let i=0;i<4;i++){
 ink.beginPath();ink.moveTo(24,141+i*23);ink.lineTo(128,214+i*23);ink.lineTo(232,141+i*23);ink.stroke()
 }
 for(let i=-4;i<=4;i++)ink.fillStyle=i%2?'#b88946':'#ffce78',ink.fillRect(124+i*22,300-Math.abs(i)*14,8,161-Math.abs(i)*4)
 const map=new T.CanvasTexture(panel);map.colorSpace=T.SRGBColorSpace
 const plaques=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map,side:T.DoubleSide}),512)
 plaques.count=0;root.add(plaques)
 function plaque(x,y,z,w,angle){
 dummy.position.set(x,y,z);dummy.rotation.set(0,angle,0);dummy.scale.set(w,w*2,1);dummy.updateMatrix()
 plaques.setMatrixAt(plaques.count++,dummy.matrix);dummy.rotation.set(0,0,0)
 }
 const facades=[]
 const rise=z=>360*T.MathUtils.smoothstep(-z,200,2530)
 const height=(x,z)=>rise(z)-105-52*(x/760)**2
 // Roads wander across each district and reconnect near the castle gates.
 const roadOffset=z=>(42*Math.sin(z*.0031)+18*Math.sin(z*.007))*T.MathUtils.smoothstep(-z,160,480)*(1-T.MathUtils.smoothstep(-z,2200,2530))
 // A continuous rock shelf, with the approach road climbing toward the inner gates.
 const terrain=[],trim=[]
 function quad(out,a,b,c,d){out.push(...a,...b,...c,...c,...d,...a)}
 for(let i=0;i<132;i++){
 const z=140-i*26,next=z-26
 for(let j=-10;j<10;j++){
 const x=j*76,u=x+76
 const a=[x,height(x,z),z],b=[u,height(u,z),z],c=[u,height(u,next),next],d=[x,height(x,next),next]
 quad(terrain,a,b,c,d)
 if(j===-10||j===9){
 const [l,r]=j===9?[b,c]:[d,a]
 quad(terrain,l,r,[r[0]*.45,-395,r[2]],[l[0]*.45,-395,l[2]])
 }
 }
 for(const x of [-33,-25,25,33]){
 const a=x+roadOffset(z),b=x+roadOffset(next)
 const y=height(a,z)+1,t=height(b,next)+1
 quad(trim,[a,y,z],[a+1,y,z],[b+1,t,next],[b,t,next])
 }
 }
 for(const [vertices,color] of [[terrain,0x453d48],[trim,gold]]){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.computeVertexNormals()
 root.add(new T.Mesh(geo,new T.MeshStandardMaterial({color,side:T.DoubleSide,flatShading:true})))
 }
 function deco(x,z,y,w,h,d){
 const crown=0x18434c
 for(let k=0;k<4;k++){
 const a=y+k*h/4
 part(root,cube,crown,x,a+h/8,z,w-k*w*.18,h/4,d-k*d*.18)
 part(root,cube,gold,x,a+h/4,z,w-k*w*.18+1,1.5,d-k*d*.18+1)
 }
 for(const s of [-1,1])for(let k=-2;k<=2;k++){
 const a=h*(1-.19*Math.abs(k))
 part(root,cube,gold,x+s*(w*.5+1),y+a/2,z+k*4,1.5,a,1.5)
 }
 part(root,spire,gold,x,y+h+9,z,2,23,2)
 blocks.push({bridge:true,x,z,w:w/2,d:d/2,y:y+h,lo:y})
 }
 // The gates are paired bastions with a high lintel and a clear flight lane.
 for(const z of [-1620,-2210,-2450]){
 const y=rise(z)
 for(const side of [-1,1]){
 const x=side*107
 part(root,cube,rock,x,y+64,z,106,346,49)
 deco(x,z,y+237,105,80,45)
 plaque(x,y+92,z+27,43,0);plaque(x,y+92,z-27,43,Math.PI)
 blocks.push({bridge:true,x,z,w:53,d:25,lo:y-109,y:y+237})
 for(let j=-3;j<=3;j++){
 const h=240-Math.abs(j)*27
 part(root,cube,gold,x+j*12,y+h/2-23,z+25,3,h,2)
 }
 }
 part(root,cube,roof,0,y+199,z,120,22,26)
 for(const k of [-1,1])part(root,cube,gold,0,y+199+k*10,z,120,2,28)
 blocks.push({bridge:true,x:0,z,w:60,d:14,lo:y+188,y:y+210})
 }

 for(let row=0;row<4;row++)for(const s of [-1,1]){
 const avenue=s*(90+row*170)
 for(let j=0;j<16;j++){
 const z=-116-j*156+(j<2?0:18*Math.sin(j*4.7+row*2)),depth=j<2?156:108+26*(.5+.5*Math.cos(j*3+row))
 const phase=j*4.71+s*2+row*6.71
 const w=row?36+11*Math.cos(phase):38
 const x=avenue+(j<2?0:roadOffset(z))+(row?44*Math.sin(phase*.48)+20*Math.cos(z*.003+row):s*(j<2?0:Math.floor(j/3)%2*18))
 const tier=rise(z)
 const district=.5+.5*Math.cos((j-5)*Math.PI/4)
 const h=Math.max(j<2&&row===0?220:80,95+row*18+Math.round(92*j/15+district*(130+row*28)+35*Math.sin(phase)))
 const base=Math.min(tier-132,height(x,z)-8),top=h+base
 const color=[0xd9bc92,0x883d32,0xb68452,0x65928c][(j+row+(s+1))%4]
 // Mirror the flared terrace towers across the main avenue.
 if((j===2||j===8||j===13)&&row===0||row>0&&(j+row)%5===2){
 const floors=22
 for(let n=0;n<floors;n++){
 const f=n/(floors-1),y=base+h*n/floors
 const cx=x+s*(15-27*Math.pow(2*f-1,2)),r=30+5*Math.cos(f*6.28)
 part(root,round,0x185069,cx,y+h/floors*.5,z,r,h/floors,r*1.42)
 part(root,round,0xffefcf,cx,y,z,r+3,2.4,r*1.42+3)
 if(n%4===0)part(root,round,0x54865c,cx,y+1.8,z,r+2,1.4,r*1.42+2)
 blocks.push({x:cx,z,r:r+3,rz:r*1.42+3,lo:y-1.2,y:y+h/floors})
 }
 part(root,round,gold,x-s*12,top,z,39,3,51)
 blocks.push({x:x-s*12,z,r:39,rz:51,lo:top-1.5,y:top+1.5})
 continue
 }
 part(root,cube,color,x,base+h/2,z,w*2,h,depth)
 part(root,cube,rock,x,base-7,z,w*2,14,depth)
 part(root,cube,roof,x,top+2,z,w*2,4,depth)
 part(root,cube,gold,x,top+4,z,w*2,1,depth)
 for(const end of [-1,1]){
 for(let k=-3;k<=3;k++){
 part(root,cube,roof,x+k*9,base+h*.52,z+end*depth/2,4,h*.65,.32)
 part(root,cube,gold,x+k*9,base+h*.83,z+end*depth/2,4,1,.48)
 }
 }
 for(const face of [-1,1]){
 const u=x+face*(w-1)
 part(root,cube,rock,u,tier-14,z,2,6,depth)
 for(let k=-2;k<=2;k++){
 const a=z+k*depth/5
 part(root,cube,roof,u,top+7,a,2,6,6)
 part(root,cube,gold,u,top+10,a,2.4,1,6)
 }
 }
 // Elevated wings project from the building, leaving room to fly below.
 if((j+row)%4===1&&row>0){
 const span=30+row*7,wingX=x-s*(w+span/2),wingY=tier+110+(j%3)*38
 part(root,cube,color,wingX,wingY,z,span,38,62)
 part(root,cube,gold,wingX,wingY+19,z,span+1,2,63)
 part(root,cube,roof,wingX,wingY-19,z,span+1,2,63)
 facades.push({x:wingX,z,w:span/2,d:31,lo:wingY-19,y:wingY+20})
 }
 // Offset street wings and setbacks leave a continuous route around the core.
 const wing=7+Math.floor(13*(1+Math.sin(phase*1.72)))
 const edge=x-s*w,thickness=Math.min(wing,Math.abs(edge)-49)
 const wy=tier+26+53*Math.cos(phase),wz=z+Math.sin(phase)*24
 if(thickness>5){
 const wx=edge-s*thickness/2
 part(root,cube,rock,wx,wy-33,wz,thickness,144,56)
 for(let k=0;k<4;k++){
 part(root,cube,roof,wx,wy+45+10*k,wz,thickness-k,12,56-k*10)
 part(root,cube,gold,wx,wy+50+10*k,wz,thickness-k+.5,1,56-k*10)
 }
 facades.push({x:wx,z:wz,w:thickness/2,d:28,y:wy+81,lo:wy-105})
 plaque(edge-s*(thickness+.12),wy,wz,30,-s*Math.PI/2)
 }
 for(const side of [-1,1]){
 const u=x+side*(w+.5)
 plaque(u,tier+64+Math.sin(phase)*23,z+depth*.31,19,side*Math.PI/2)
 for(let k=-1;k<=1;k++){
 const fluting=85-Math.abs(k)*17
 part(root,cube,gold,u,tier+24,z-depth*.31+k*4,1.1,fluting,1.2)
 }
 }
 walls.push({x,z,w,d:depth/2,lo:base,y:top})
 const box={x,z,w,d:depth/2,y:top+4.5,lo:base-14}
 facades.push(box)
 for(const face of [-1,1]){
 const side=x+face*w
 faceBatch={id:detail.length,box:new T.Box3(
 new V(side-1,base,z-depth/2),new V(side+1,top,z+depth/2))}
 detail.push(faceBatch)
 for(let k=0;k<17;k++){
 const y=base+(k+1)*h/18
 part(root,cube,roof,side,y,z,.25,7,depth-4)
 for(let n=-4;n<=4;n+=2)if((n+j+k+row)%3===0)part(root,cube,0xffcb65,side+face*.1,y,z+(n+.5)*depth/11,.14,4,4)
 part(root,cube,gold,side,y-3,z,.34,.65,depth-4)
 }
 for(let k=-5;k<=5;k++)part(root,cube,color,side,base+h/2,z+k*depth/11,.42,h,2)
 for(let k=-2;k<=2;k++)part(root,cube,rock,side,base+h/2,z+k*depth/5,.6,h,1.4)
 faceBatch=null
 }
 // Stepped crowns and lantern spires break up the street silhouette.
 if((j+row+s+2)%3===0){
 const extra=48+6*j
 for(let n=0;n<4;n++){
 const half=w*(.87-.16*n),a=top+5+n*extra/4
 part(root,cube,color,x,a+extra/8,z,half*2,extra/4,depth*.67)
 part(root,cube,gold,x,a+extra/4,z,half*2+1,2,depth*.68)
 facades.push({x,z,w:half,d:depth*.335,lo:a,y:a+extra/4})
 }
 }else if(j%4===0){
 tower(root,x,top+4,z,16,40+j*5)
 blocks.push({x,z,r:16,lo:top+4,y:top+78+j*5})
 }
 // Staggered roof gardens above the transit decks.
 if(j%2===1){
 part(root,cube,0x537c54,x,top+5,z,62,1,depth-14)
 for(let k=-3;k<=3;k++){
 part(root,round,0x64442e,x+19*s,top+8,z+k*14,1,6,1)
 part(root,spire,0x23574e,x+19*s,top+16,z+k*14,6,15,6)
 }
 }
 if(j%2===0){
 deco(x,z,top+4,52,45+row*23+32*Math.cos(phase),76)
 }
 if(row&&j%3!==1){
 const a=x-s*(w+14),b=z+36*Math.sin(phase),h=90+65*Math.sin(phase)
 part(root,cube,rock,a,tier-103+h/2,b,28,h,58)
 blocks.push({bridge:true,x:a,z:b,w:14,d:29,y:tier-103+h,lo:tier-103})
 deco(a,b,tier-103+h,28,57,57)
 }else{
 for(const end of [-1,1])for(let k=-2;k<=2;k++){
 const length=65-Math.abs(k)*12
 part(root,cube,gold,x+end*(w+.3),top-length/2,z+6*k,1,length,2)
 }

 }
 if(row===0&&s===1||row>0){
 const span=row?94:2*(Math.abs(x)-w),middle=row?x-85*s:0
 for(const [level,offset] of [[-74,-33],[10,24],[201,-6]]){
 if((j+row+level)%3!==0)continue
 const y=rise(z+offset)+level+(row?row*16:0),depth=level>100?20:10
 part(root,cube,rock,middle,y,z+offset,span,7,depth)
 part(root,cube,gold,middle,y+3,z+offset,span,1,depth+1)
 for(const side of [-1,1])part(root,cube,roof,middle,y+5,z+offset+side*(depth/2-1),span,3,1)
 if(level<0){
 for(let k=-2;k<=2;k++)part(root,cube,0xab3824,middle+k*16,y+7,z+offset,15,6,6)
 }
 blocks.push({bridge:true,x:middle,w:span/2,d:depth/2,y:y+(level<0?10:7),lo:y-4,z:z+offset})
 }
 }
 }
 }
 // Long terraced buttresses leave the castle's orbit and return avenue clear.
 for(const side of [-1,1])for(let row=0;row<3;row++)for(let i=0;i<4;i++){
 const x=side*(178+row*95),z=-2560-i*154-row*39
 const lo=263+row*40,top=442+row*60+(i%2)*38
 const width=24+row*6,depth=119
 part(root,cube,rock,x,(lo+top)/2,z,width,top-lo,depth)
 facades.push({x,z,w:width/2,d:depth/2,y:top,lo})
 for(const edge of [-1,1]){
 const face=x+edge*width/2
 for(let k=0;k<4;k++){
 const y=lo+18+k*(top-lo-32)/3
 part(root,cube,roof,face,y,z,.45,13,depth)
 part(root,cube,gold,face,y+6,z,.7,1.5,depth)
 }
 for(const dz of [-52,-46,46,52])part(root,cube,gold,face,(top+lo)/2,z+dz,.7,top-lo,1.4)
 }
 part(root,cube,gold,x,top-1,z,width+1,2,depth+1)
 part(root,cube,roof,x,lo+1,z,width+1,2,depth+1)
 }
 // Three high passageways leave both street level and the roofs navigable.
 for(const z of [-475,-1210,-1970]){
 const y=rise(z)+246
 for(const x of [-175,0,175]){
 const span=x===0?124:98
 part(root,cube,0x155369,x,y,z,span,33,38)
 for(let k=-2;k<=2;k++)part(root,cube,k===-2?gold:stone,x,y+k*8,z,span+2,1.6,39)
 blocks.push({bridge:true,x,z,w:span/2+1,d:20,lo:y-17,y:y+17})
 }
 }
 // Sweeping roof canopies carried on slim pylons.
 for(const side of [-1,1])for(const z of [-350,-1080,-1850,-2340]){
 const x=side*430,y=rise(z)+325
 for(let j=-7;j<=7;j++){
 const u=x+j*9,a=y+17*Math.sin(j*.33)
 part(root,cube,0xffe6ad,u,a,z,9.2,7,105)
 part(root,cube,roof,u,a-4,z,9.2,2,103)
 blocks.push({bridge:true,x:u,z,w:4.6,d:52.5,lo:a-5,y:a+3.5})
 }
 part(root,round,gold,x,y-70,z,11,140,11)
 blocks.push({x,z,r:11,lo:y-140,y})
 }
 // Curving elevated ramps form two rising spiral routes around the districts.
 for(const side of [-1,1])for(const start of [-720,-1550]){
 const points=[]
 for(let i=0;i<=96;i++){
 const t=i/96,a=t*Math.PI*3,centerZ=start-420*t
 points.push(new V(side*(160+50*Math.cos(a))+roadOffset(centerZ),rise(centerZ)+45+175*t,centerZ+40*Math.sin(a)))
 }
 for(let i=1;i<points.length;i++){
 const a=points[i-1],b=points[i],mid=a.clone().add(b).multiplyScalar(.5)
 const direction=b.clone().sub(a),length=direction.length()
 const deck=new T.Mesh(new T.BoxGeometry(16,2,length+1),new T.MeshStandardMaterial({color:roof,metalness:.4,roughness:.45}))
 deck.position.copy(mid);deck.quaternion.setFromUnitVectors(new V(0,0,1),direction.normalize());root.add(deck)
 const box=new T.Box3().setFromObject(deck),c=box.getCenter(new V()),size=box.getSize(new V())
 blocks.push({bridge:true,x:c.x,z:c.z,w:size.x/2,d:size.z/2,lo:box.min.y,y:box.max.y})
 }
 }
 // A second skyline of stacked lanterns and open triangular gateways.
 for(const side of [-1,1])for(let j=0;j<22;j++){
 const z=-82-j*122,y=rise(z)-110,x=side*(728+23*Math.sin(j))
 const h=185+j*12+82*Math.sin(j*4+side)
 for(let k=0;k<3;k++){
 const span=36-7*k,a=y+k*h/3
 part(root,round,k===1?roof:rock,x,a+h/6,z,span,h/3,span)
 for(let n=1;n<=5;n++)part(root,round,n===5?gold:stone,x,a+h*n/15,z,span+.5,1.6,span+.5)
 blocks.push({x,z,r:span,lo:a,y:a+h/3})
 }
 if(j%3!==1)continue
 const mid=side*870
 for(const sign of [-1,1])for(let i=0;i<20;i++){
 const cx=mid+sign*(95-5*i),base=y+i*21
 part(root,cube,roof,cx,base+10.5,z,40,21,78)
 part(root,cube,gold,cx,base+20,z,41,2,79)
 for(const end of [-1,1])part(root,cube,stone,cx+end*16,base+10,z,2,21,79)
 facades.push({x:cx,z,w:20,d:39,lo:base,y:base+21})
 }
 }
 // Suspended grind rails leave the central chain lane clear.
 for(const side of [-1,1])for(let i=0;i<6;i++){
 const x=side*(i%2?142:128),z=-2540-i*108,y=375+42*((i+(side+1))%4)
 part(root,cube,roof,x,y,z,15,48,82)
 for(const off of [-23,0,23])part(root,cube,gold,x,y+off,z,15.6,1.4,83)
 for(const off of [-26,26]){
 part(root,round,rock,x,y-26,z+off,8,5,8)
 part(root,round,0x55ffee,x,y-29,z+off,7,2,7)
 }
 facades.push({x,z,w:7.8,d:41,lo:y-24,y:y+24})
 }
 // Outer districts wrap around the airborne arena.
 for(let j=0;j<26;j++){
 const a=j*Math.PI*2/26,x=470*Math.sin(a),z=-2830+470*Math.cos(a)
 if(Math.abs(x)<230&&z>-2830)continue
 part(root,round,rock,x,336,z,56,44,56)
 tower(root,x,358,z,32,102+45*Math.sin(j*3))
 blocks.push({x,z,r:34,lo:314,y:524+45*Math.sin(j*3)})
 }
 function surface(p){
 let gap=Infinity,normal=new V(1,0,0)
 for(const b of facades){
 if(p.y>b.y||p.y<b.lo)continue
 const dx=p.x-b.x,dz=p.z-b.z
 if(Math.abs(dz)<=b.d+.5){
 const d=Math.abs(dx)-b.w
 if(d>=-2&&d<gap){gap=d;normal.set(Math.sign(dx)||1,0,0)}
 }
 if(Math.abs(dx)<=b.w+.5){
 const d=Math.abs(dz)-b.d
 if(d>=-2&&d<gap){gap=d;normal.set(0,0,Math.sign(dz)||1)}
 }
 }
 return {gap,normal}
 }
 part(root,round,rock,0,307,-2830,116,106,116)
 part(root,round,gold,0,360,-2830,116,2,116)
 blocks.push({x:0,z:-2830,r:116,y:361,lo:254})
 part(castle,round,rock,0,0,0,56,16,56)
 part(castle,round,gold,0,7,0,57,3,57)
 const turrets=[]
 for(const x of [-32,32])for(const z of [-32,32]){
 const model=new T.Group();castle.add(model);model.position.set(x,7,z)
 tower(model,0,0,0,12,41)
 for(let k=0;k<8;k++){
 const a=k*Math.PI/4
 part(model,cube,gold,12*Math.sin(a),43,12*Math.cos(a),4,8,4)
 }
 const beacon=new T.Mesh(new T.OctahedronGeometry(6),new T.MeshBasicMaterial({color:0xff6c24,toneMapped:false}))
 beacon.position.y=53;model.add(beacon)
 turrets.push({model,position:new V(),castle:true,turret:true,beacon,hp:0,max:174,radius:15})
 }
 tower(castle,0,6,0,22,76)
 const heart=new T.Mesh(new T.OctahedronGeometry(14),new T.MeshBasicMaterial({color:0xff5424,toneMapped:false}))
 castle.add(heart);heart.position.set(0,24,52)
 // Keep a single GPU batch per finish. Each facade owns a contiguous
 // range so we only repack on transitions across the visibility boundary.
 const strips=new Map()
 for(const {parent,geo,c,items,faceBatch} of batches.values()){
 if(faceBatch){
 if(!strips.has(c))strips.set(c,{parent,geo,c,items:[],ranges:[]})
 const strip=strips.get(c)
 strip.ranges.push({face:faceBatch,start:strip.items.length,count:items.length})
 strip.items.push(...items)
 }
 }
 for(const {parent,geo,c,items,faceBatch,ranges} of [...batches.values(),...strips.values()]){
 if(faceBatch)continue
 // Instance-local fluting follows the castle through takeoff and banking.
 const finish=new T.MeshStandardMaterial({color:c,metalness:c===gold?.62:.16,roughness:c===gold?.24:.53})
 finish.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 facadePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 facadePoint=mat3(instanceMatrix)*position;
 `)
 shader.fragmentShader='varying vec3 facadePoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 fp=facadePoint;
 float rib=(fp.x+fp.z)*.38;
 float detail=1.-smoothstep(.12,.55,fwidth(rib));
 float bevel=smoothstep(.65,1.,cos(rib*6.283185))*detail;
 float brass=smoothstep(.42,.67,diffuseColor.r-diffuseColor.b);
 float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
 float sweep=pow(max(0.,cos(fp.y*.059+normalize(vViewPosition).y*5.)),10.);
 outgoingLight*=1.-.21*bevel;
 outgoingLight+=vec3(.06,.24,.30)*grazing*(1.-brass);
 outgoingLight+=vec3(1.,.55,.13)*brass*(.16+.31*sweep+.38*grazing);
 #include <opaque_fragment>
 `)
 }
 const m=new T.InstancedMesh(geo,finish,items.length)
 items.forEach((a,i)=>m.setMatrixAt(i,a));parent.add(m)
 if(ranges){
 m.computeBoundingSphere()
 m.instanceMatrix.setUsage(T.DynamicDrawUsage)
 strips.set(c,{mesh:m,source:m.instanceMatrix.array.slice(),ranges})
 }
 }
 batches.clear()
 // A solid wall hides a panel only if every corner projects inside
 // that wall at the same depth. The convex shadow then covers all of it.
 function hidden(eye,{min,max}){
 for(const wall of walls){
 const dx=wall.x-eye.x,dz=wall.z-eye.z
 const across=Math.abs(dx)>Math.abs(dz)
 const depth=across?dx:dz
 const a=(across?min.x-eye.x:min.z-eye.z),b=(across?max.x-eye.x:max.z-eye.z)
 if(depth===0||(depth>0?a<=depth:b>=depth))continue
 const start=across?eye.z:eye.x,mid=across?wall.z:wall.x,r=across?wall.d:wall.w
 const low=(across?min.z:min.x)-start,high=(across?max.z:max.x)-start
 const inside=t=>start+low*t>mid-r&&start+high*t<mid+r&&
 eye.y+(min.y-eye.y)*t>wall.lo&&eye.y+(max.y-eye.y)*t<wall.y
 if(inside(depth/a)&&inside(depth/b))return true
 }
 return false
 }
 function visibility(eye,view){
 let changed=false
 for(const face of detail){
 const distance=face.box.distanceToPoint(eye)
 const show=distance<(face.show?1000:925)&&view.intersectsBox(face.box)&&!hidden(eye,face.box)
 if(show!==face.show){face.show=show;changed=true}
 }
 if(!changed)return
 for(const {mesh,source,ranges} of strips.values()){
 let used=0
 for(const {face,start,count} of ranges)if(face.show){
 mesh.instanceMatrix.array.set(source.subarray(start*16,(start+count)*16),used*16)
 used+=count
 }
 mesh.count=used;mesh.visible=used>0
 mesh.instanceMatrix.clearUpdateRanges()
 if(used){mesh.instanceMatrix.addUpdateRange(0,used*16);mesh.instanceMatrix.needsUpdate=true}
 }
 }

 const chains=[-1,1].map(side=>{
 const count=62
 const links=new T.InstancedMesh(new T.TorusGeometry(2.8,.79,7,16),new T.MeshStandardMaterial({color:0x433541,metalness:.48,roughness:.37}),count)
 const weight=new T.Mesh(new T.IcosahedronGeometry(10,1),new T.MeshStandardMaterial({color:0x332939,flatShading:true}))
 const band=new T.Mesh(new T.TorusGeometry(10,.88,7,24),new T.MeshBasicMaterial({color:0xff9b21}))
 weight.add(band);links.frustumCulled=false;root.add(links,weight)
 const ring=new T.Mesh(new T.TorusGeometry(14,.65,6,48).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:0xff4b22,transparent:true,opacity:.85,depthWrite:false}))
 root.add(ring)
 return {links,weight,side,ring,count,goal:new V(),cycle:-1}
 })
 const up=new V(0,1,0)
 let chainWarning=false
 function swing(c,p,v,dt,hit,launch){
 const {links,weight,side,goal,ring}=c
 const clock=age-1.5-(side===1?3:0)
 if(clock<0)return
 const cycle=Math.floor(clock/6),t=clock%6
 const anchor=castle.localToWorld(new V(side*43,36,14))
 if(c.cycle!==cycle){
 c.cycle=cycle;c.hit=false
 c.haul=returning&&!escaped&&castle.position.z< -180
 if(c.haul){
 goal.set(side*14,0,castle.position.z+150)
 goal.y=goal.x**2+(goal.z+2830)**2<116**2?368:height(goal.x,goal.z)+7
 }else goal.copy(p).addScaledVector(v,1.5)
 goal.sub(anchor).clampLength(0,420).add(anchor)
 }
 // Commit to the strike before the downswing so a late strafe clears it.
 ring.position.copy(goal);ring.visible=t<1.85
 ring.scale.setScalar(1+.15*Math.sin(17*t))
 if(ring.visible&&(!c.haul||goal.distanceTo(p)<100))chainWarning=true
 const fall=T.MathUtils.smootherstep(t,1.12,2.06),reel=T.MathUtils.smootherstep(t,2.35,5.1)
 const delta=goal.clone().sub(anchor),range=Math.hypot(delta.x,delta.z)
 const az=Math.atan2(delta.x,delta.z)+side*(1-T.MathUtils.smoothstep(t,0,1.45))*.8
 const pitch=T.MathUtils.lerp(1.22,Math.atan2(delta.y,range)-.48,fall)+reel*1.55
 let length=T.MathUtils.lerp(46,Math.min(440,delta.length()+20),T.MathUtils.smootherstep(t,0,1.22)*(1-reel))
 const dir=new V(Math.sin(az)*Math.cos(pitch),Math.sin(pitch),Math.cos(az)*Math.cos(pitch))
 if(c.haul){
 const lock=fall*(1-T.MathUtils.smootherstep(t,4.8,5.65))
 const tip=dir.multiplyScalar(length).lerp(delta,lock)
 length=tip.length();dir.normalize()
 if(t>=2.06&&t-dt<2.06)launch(goal.clone(),.4)
 }
 const n=links.count=Math.min(c.count,Math.ceil(length/7.2))
 for(let i=0;i<n;i++){
 const f=(i+.5)/n
 dummy.position.copy(anchor).addScaledVector(dir,length*f)
 dummy.position.y-=Math.sin(f*Math.PI)*(5+reel*14)
 dummy.quaternion.setFromUnitVectors(up,dir);if(i%2)dummy.rotateY(Math.PI/2)
 dummy.scale.set(1,1.58,1);dummy.updateMatrix();links.setMatrixAt(i,dummy.matrix)
 if(!c.hit&&t>1.12&&t<2.22&&dummy.position.distanceToSquared(p)<49){c.hit=true;hit(true)}
 }
 links.instanceMatrix.needsUpdate=true;links.visible=weight.visible=true
 weight.position.copy(anchor).addScaledVector(dir,length);weight.rotation.set(age*2,age,age*.4)
 if(t>=1.68&&t-dt<1.68)launch(weight.position)
 if(!c.hit&&t>1.12&&t<2.22&&weight.position.distanceTo(p)<12){c.hit=true;hit(true)}
 }
 const arrows=new T.InstancedMesh(new T.ConeGeometry(.54,7,5).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:0x281628}),420)
 arrows.frustumCulled=false;root.add(arrows)
 const target={position:new V(),model:heart,castle:true,max:315,radius:14}
 const dragon=wyrm(root,height,solid)
 const sources=turrets.map(()=>new V())
 let unleashed=false,volley=[]
 const remaining=()=>turrets.filter(t=>t.hp>0)
 const exposed=()=>escaped&&!remaining().length&&!unleashed
 function damage(amount,part){
 if(!part?.hp||part===target&&!exposed())return
 part.hp=Math.max(0,part.hp-amount)
 if(part.hp)return
 part.model.visible=false
 if(part===target){
 unleashed=true;castle.visible=false;chainWarning=false;arrows.count=0
 for(const c of chains)c.links.visible=c.weight.visible=c.ring.visible=false
 dragon.emerge(castle.position)
 }
 }
 let returning,escaped,age,wait,aim=new V(),time=0
 function reset(){
 unleashed=false;dragon.reset();castle.visible=true
 for(const t of turrets){t.hp=0;t.model.visible=true}
 returning=escaped=false;chainWarning=false;castle.scale.setScalar(1)
 for(const c of chains){c.cycle=-1;c.haul=false;c.links.visible=c.weight.visible=c.ring.visible=false}
 root.visible=true;castle.rotation.y=0;castle.position.set(0,368,-2830);arrows.count=age=time=0;wait=3;target.hp=0;heart.visible=false
 }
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
 if(age&&!unleashed){
 const h=(p.y-castle.position.y)/castle.scale.x,d=Math.hypot(p.x-castle.position.x,p.z-castle.position.z)/castle.scale.x
 if(h>=-8&&h<8&&d<55||h>=8&&h<81&&d<22)return true
 }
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
 if(into<0){v.addScaledVector(n,-into+Math.min(12,Math.max(3,-into*.32)));bounced=true}
 }
 }
 if(age&&!unleashed&&Math.abs(p.y-castle.position.y)<81*castle.scale.x&&Math.hypot(p.x-castle.position.x,p.z-castle.position.z)<56*castle.scale.x){
 const dx=p.clone().sub(castle.position),h=dx.y
 dx.y=0
 if(dx.lengthSq()<1)dx.x=1
 const n=dx.normalize()
 p.addScaledVector(n,Math.max(1,56*castle.scale.x+pad-Math.hypot(p.x-castle.position.x,p.z-castle.position.z)))
 if(v.dot(n)<0)v.addScaledVector(n,-1.4*v.dot(n))
 bounced=true
 }
 return bounced
 }
 function tick(p,v,dt,hit,launch,lift=()=>{}){
 if(unleashed){dragon.tick(p,v,dt,hit,launch,lift);return}
 if(!age&&p.z>-2460)return
 if(!age){target.hp=target.max;for(const t of turrets)t.hp=t.max;launch(castle.position.clone())}
 age+=dt;wait-=dt
 const u=T.MathUtils.smootherstep(age,0,3)
 if(remaining().length<=2)returning=true
 if(!returning){
 castle.position.set(92*Math.sin(age*.46)*u,368+u*(65+20*Math.sin(age)), -2830+u*(80+52*Math.cos(age*.6)))
 }else{
 const z=castle.position.z
 const lead=z-p.z
 // Pull only while a planted weight is under tension.
 let pull=0
 for(const c of chains)if(c.haul){
 const phase=(age-1.5-(c.side===1?3:0))%6
 if(phase>2.06&&phase<4.8)pull+=Math.sin((phase-2.06)*Math.PI/2.74)
 }
 const rate=(lead>315?0:lead>190?26:lead>50?48:65)*pull
 castle.position.z=Math.min(-180,z+dt*rate)
 const lane=T.MathUtils.smoothstep(z,-2730,-2540)
 castle.scale.setScalar(1-.33*lane)
 castle.position.x=T.MathUtils.damp(castle.position.x,Math.sin(age*.57)*7,2,dt)
 const overtake=1-T.MathUtils.smoothstep(Math.abs(lead),45,145)
 const cruise=rise(z)+83+16*Math.sin(z*.008)
 castle.position.y=T.MathUtils.damp(castle.position.y,Math.min(rise(z)+99,Math.max(cruise,(p.y+46)*overtake)),1.6,dt)
 if(z>=-660&&p.z>=-880&&p.distanceTo(castle.position)<270)escaped=true
 }
 castle.rotation.y=Math.atan2(p.x-castle.position.x,p.z-castle.position.z)+(exposed()?0:.7*Math.sin(age*.7))
 for(const t of turrets){
 t.beacon.rotation.y+=dt*2
 t.beacon.scale.setScalar(1+Math.max(0,1-wait)*.6)
 t.position.set(0,37,0);t.model.localToWorld(t.position)
 }
 heart.visible=exposed()
 heart.rotation.y+=dt*2;heart.getWorldPosition(target.position)
 chainWarning=false
 for(const c of chains)swing(c,p,v,dt,hit,launch)
 if(wait<=0&&remaining().length){
 volley=remaining()
 wait=4.7;time=0;aim.copy(p).addScaledVector(v,1.3)
 volley.forEach((t,i)=>sources[i].copy(t.position))
 arrows.count=volley.length*105;launch(sources[0].clone())
 }
 if(!arrows.count)return
 time+=dt
 if(time>2.6){arrows.count=0;return}
 for(let i=0;i<arrows.count;i++){
 const a=(i%15-7),b=Math.floor(i%105/15)-3,t=Math.max(0,(time-(i%7)*.055)/1.3)
 const q=dummy.position.lerpVectors(sources[Math.floor(i/105)],aim,t)
 q.x+=a*(.45+5*t);q.y+=b*(.45+5*t)+210*t*(1-t);q.z+=Math.sin(i*13)*12*t
 dummy.scale.setScalar(1);dummy.lookAt(aim.x+a*5,aim.y+b*5-210*t*t,aim.z)
 dummy.updateMatrix();arrows.setMatrixAt(i,dummy.matrix)
 if(q.distanceToSquared(p)<8)hit()
 }
 arrows.instanceMatrix.needsUpdate=true
 }
 return {target,root,visibility,reset,tick,solid,surface,separate,rise,height,
 get arrowCount(){return arrows.count},get returning(){return returning},get vulnerable(){return escaped},
 get progress(){return T.MathUtils.clamp((castle.position.z+2700)/2040,0,1)},
 damage,dragon,turrets,
 get parts(){return unleashed?dragon.wings.filter(w=>w.hp):exposed()?[target]:remaining()},
 get unleashed(){return unleashed},get exposed(){return exposed()},
 get focus(){return unleashed?dragon.focus:castle.position},
 get chainWarning(){return chainWarning},get warning(){return age&&!unleashed&&remaining().length&&wait<1.1},get active(){return age>0}}
}
