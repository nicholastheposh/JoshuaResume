import {levelRules} from './level-settings.js'
﻿import {wallContact} from './grind.js'
import * as T from 'three'

// The rendered triangles are also the collision surface.
const step=10,nx=281,nz=821
let heights
export const summits=[]
const {clamp,smoothstep}=T.MathUtils
// Ascend from the foothills to a high saddle. The longitudinal grade
// eases at both ends and is shared by fog banks, flight and terrain.
export function grade(d){
 const t=clamp(d/6620,0,1)
 return 1460*(.31*t+.69*t*t*(3-2*t))
}
export function pathX(d){
 return (95*Math.sin(d*.004)+54*Math.sin(d*.0083))*
 smoothstep(d,0,600)*(1-smoothstep(d,5760,6450))
}
export function elevation(x,d){
 if(!heights)return 0
 const u=clamp((x+1400)/step,0,nx-1.001),v=clamp((d+400)/step,0,nz-1.001)
 const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=j*nx+i
 const h=heights[o],r=heights[o+1],f=heights[o+nx],q=heights[o+nx+1]
 return a+b<=1?h+(r-h)*a+(f-h)*b:q+(f-q)*(1-a)+(r-q)*(1-b)
}
export function slope(x,d){
 return new T.Vector3((elevation(x-4,d)-elevation(x+4,d))/8,1,(elevation(x,d+4)-elevation(x,d-4))/8).normalize()
}
export function buildRange(root,seed){
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 heights=new Float32Array(nx*nz);summits.length=0
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
 const x=i*step-1400,d=j*step-400
 const ridge=Math.abs(Math.sin(x*.041+Math.sin(d*.036)*1.7)+.47*Math.cos(d*.072-x*.029))
 const talus=26*Math.max(0,1-ridge*2.3)**1.5*smoothstep(Math.abs(x),34,150)
 heights[j*nx+i]=talus+7+4*Math.cos(x*.016+d*.008)+2*Math.sin(d*.034-x*.01)
 }
 function massif(x,d,r,h){
 const angle=rand()*6,stretch=.88+rand()*.45
 for(let i=Math.max(0,Math.floor((x-r*1.4+1400)/step));i<nx&&i*step<x+1400+r*1.4;i++){
 for(let j=Math.max(0,Math.floor((d-r*1.8+400)/step));j<nz&&j*step<d+400+r*1.8;j++){
 const u=i*step-1400-x,w=(j*step-400-d)/stretch
 const a=Math.atan2(w,u),l=Math.hypot(u,w)/r
 const ridges=.13*Math.cos(5*a+angle)+.07*Math.cos(9*a-l*3)+.04*Math.sin(a*17)
 const z=h*Math.max(0,1-l*(1+ridges))**1.28
 const k=j*nx+i
 heights[k]=Math.max(heights[k],z+Math.min(z/12,1)*rand()*4)
 }
 }
 }
 for(let side of [-1,1])for(let j=0;j<28;j++){
 const d=-160+j*284+rand()*150
 massif(side*(1120+rand()*200),d,340+rand()*220,1220+rand()*1210)
 massif(side*(570+rand()*235),d+90,162+rand()*140,520+rand()*735)
 }
 for(let i=0;i<20;i++){
 const d=310+i*348+Math.round(rand()*6)*10,s=i%2?1:-1
 const x=s*(180+Math.round(rand()*12)*10),r=195+rand()*64,h=462+rand()*308+d*.036
 massif(x,d,r,h)
 summits.push({x,d,s,h,r})
 if(i%3===1)massif(-s*195,d-70,151,391+rand()*217)
 if(i%4===2)massif(-s*70,d+170,126,185+rand()*109)
 }
 // Keep several routes through the spurs and a wide cirque at the gate.
 for(let sign of [-1,1]){
 massif(sign*485,6850,398,1550)
 massif(sign*284,7100,222,1060)
 }
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
 const x=i*step-1400,d=j*step-400,k=j*nx+i
 const distance=Math.abs(x-pathX(d))
 const saddle=smoothstep(d,6150,6450)
 const width=levelRules[2].valley*(32+17*Math.sin(d*.009))+146*saddle
 const ramp=clamp((distance-width)/105,0,1)
 // A circular 70 degree transition from the valley into each flank.
 const arc=(1-Math.sqrt(1-(ramp*.94)**2))/.65883
 const relief=T.MathUtils.lerp(arc,smoothstep(ramp,.65,1),smoothstep(ramp,.83,1))
 const shelf=8+4*Math.sin(.024*d+x*.006)+2*Math.cos(x*.035)+saddle*(3+3*Math.cos(x*.061+d*.045))
 const strata=Math.sin(.026*d+.045*x)+.45*Math.sin(.085*d-.04*x)
 const rock=levelRules[2].peaks*heights[k]*(1+.048*strata)
 heights[k]=grade(d)+T.MathUtils.lerp(shelf,rock,relief)
 }
 // Perch on the actual crest, even where the route cuts into a spur.
 for(const o of summits){
 let x=o.x,h=elevation(x,o.d)
 for(let u=o.x-120;u<=o.x+120;u+=10){
 const y=elevation(u,o.d)
 if(y>h){x=u;h=y}
 }
 o.x=x;o.h=h
 }
 const material=new T.MeshLambertMaterial({vertexColors:true,flatShading:true})
 // Thin, undulating strata wrap the faces in world space. Fade fine
 // lines to prevent shimmer as their spacing approaches a single pixel.
 material.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 rockPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n rockPoint=position;')
 shader.fragmentShader='varying vec3 rockPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 vec3 p=rockPoint;
 float f=p.y*.081+sin(p.z*.038)*.63+sin(p.x*.091+p.z*.021)*.32+sin(p.x*.014+p.y*.023)*1.25;
 float aa=fwidth(f);
 float strata=1.-smoothstep(.028,.077+aa*.4,abs(fract(f)-.5));
 float face=1.-abs(normalize(cross(dFdx(p),dFdy(p))).y);
 float ledge=smoothstep(.29,.94,face);
 diffuseColor.rgb*=1.-.31*strata*ledge*(1.-smoothstep(.2,.65,aa));
 float seam=.5+.5*sin(f*1.13+sin(p.y*.047));
 diffuseColor.rgb*=1.-.17*ledge*seam;
 // Wind-scoured snow, strongest at the high saddle.
 float snow=smoothstep(880.,1120.,p.y)*(1.-ledge);
 float path=abs(p.x+13.*sin(p.z*.023)+5.*sin(p.z*.042));
 float frost=sin(p.z*.23+p.x*.062+sin(p.x*.068)*2.)*.04+.96;
 // Cool reflected skylight in the slate and broken blue ice on high faces.
 float iceLine=p.x*.21+p.z*.16+p.y*.31+sin(p.z*.31+p.y*.1)*.5;
 float iceAA=fwidth(iceLine);
 float vein=(1.-smoothstep(.01,.09+iceAA*.3,abs(fract(iceLine)-.5)))*(1.-smoothstep(.12,.5,iceAA));
 float iceMask=smoothstep(670.,1100.,p.y)*smoothstep(-.1,.8,sin(p.x*.08+p.y*.035)+cos(p.z*.067));
 diffuseColor.rgb*=mix(vec3(.77,.93,1.14),vec3(.94,1.,1.07)*frost,snow);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.68,.92),iceMask*.24);
 diffuseColor.rgb+=vec3(.22,.38,.49)*iceMask*vein;
 float track=(1.-smoothstep(2.,4.,abs(path-8.)))*smoothstep(6370.,6620.,-p.z);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.52,.65),snow*track*.59);
 `)
 }
 for(let j=0;j<nz-1;j+=40){
 const pts=[],colors=[],ids=[]
 for(let row=0;row<=Math.min(40,nz-1-j);row++)for(let i=0;i<nx;i++){
 const d=(j+row)*step-400,x=i*step-1400,y=heights[(j+row)*nx+i]
 pts.push(x,y,-d)
 const normal=slope(x,d)
 const stripe=8*Math.sin(.045*d+.036*x)+6*Math.sin(.082*x)
 const relative=y-grade(d)
 const line=895+stripe*4+163*(1-normal.y)+72*Math.cos(x*.021+d*.009)
 const rock=new T.Color(0x39485e).lerp(new T.Color(0x8491a5),.5+.35*Math.cos(.17*y+stripe*.07))
 const frost=new T.Color(0xabcbe0).lerp(new T.Color(0xfffaff),clamp(normal.y*.94+.08,0,1))
 const cover=smoothstep(y,line-64,line+28)
 rock.lerp(new T.Color(0x544743),.38*(1-cover))
 rock.lerp(new T.Color(0x497342),smoothstep(normal.y,.4,.95)*(1-cover)*.99)
 // Striated slate and snow cornices follow the contours.
 const bands=.5+.5*Math.cos(relative*.27+stripe*.14)
 rock.lerp(new T.Color(0x27304a),.34*(1-normal.y))
 const c=rock.lerp(frost,cover*(.11+.89*smoothstep(normal.y+.07*Math.cos(stripe),.15,.64)))
 c.multiplyScalar(1-.23*bands*(1-normal.y))
 if(relative<27&&Math.abs(x-pathX(d))<9)c.lerp(new T.Color(y>835?0x72c2dc:0xc39465),.58)
 if(relative<24)c.lerp(new T.Color(y>850?0x6c98ae:0x66753f),.35+.2*Math.sin(x*.043+d*.018))
 c.multiplyScalar(.85+.15*rand())
 c.lerp(new T.Color(0xadcbe1),(.08+.34*cover)*(1-smoothstep(relative,4,48)))
 colors.push(c.r,c.g,c.b)
 if(row&&i){
 const k=row*nx+i
 ids.push(k-nx-1,k-nx,k-1,k-1,k-nx,k)
 }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(ids);g.computeVertexNormals()
 const mesh=new T.Mesh(g,material);mesh.userData.land=true;root.add(mesh)
 }
}
export const valleyFloor=(x,d,n=slope(x,d),ground=elevation(x,d))=>n.y>.84&&ground-grade(d)<37
export function rideSlope(air,p,k,dt,arena=null){
 const d=-p.z,ground=arena?arena.height(p.x,p.z):elevation(p.x,d),gap=p.y-ground
 const n=arena?arena.normal(p.x,p.z):slope(p.x,d),v=air.v,was=air.grip
 air.cool=Math.max(0,air.cool-dt)
 if(!arena&&Math.abs(p.x)>1050)v.x-=Math.sign(p.x)*dt*(Math.abs(p.x)-1050)*.9
 // Only the floor of the valley can spend a tank or end the run.
 const floor=arena?n.y>.84&&ground-(arena.valley?.(p.x,p.z)??0)<37:valleyFloor(p.x,d,n,ground)
 let contact={exit:!!was}
 if(floor){
 air.grip=air.chain=0;air.face=null
 }else{
 const space=gap*n.y
 contact=wallContact(air,n,space,k,dt,n.y<.94)
 if(space<.83){
 p.addScaledVector(n,.84-space)
 p.y=Math.max(p.y,(arena?arena.height(p.x,p.z):elevation(p.x,-p.z))+.45)
 }
 }
 air.bank=T.MathUtils.damp(air.bank,air.grip?air.grip*.95:clamp(-v.dot(air.right)*.03,-.85,.85),6,dt)
 const bottom=floor&&gap<=.58
 const water=floor&&gap<=1.8&&!air.rescue&&air.recovery<=0
 return {water,bottom,...contact}
}
