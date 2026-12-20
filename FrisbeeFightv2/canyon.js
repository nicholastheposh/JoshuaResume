import {levelRules} from './level-settings.js'
import {buildRange} from './range.js'
import * as T from 'three'
const {smoothstep}=T.MathUtils
// One seed drives both collision queries and the rendered canyon. Keep the
// locomotive's turn and the boss basin anchored at the ends of the course.
export const lakes=[],falls=[]
export let routeSeed,alpine=false
export function setAlpine(value){alpine=value}
const bends=[],spans=[]
export function generateRoute(seed=Math.floor(Math.random()*2147483646)+1){
 routeSeed=seed
 let n=seed
 const settings=levelRules[1]
 const random=()=>((n=n*16807%2147483647)/2147483647)
 const shift=range=>5*Math.round((2*random()-1)*range/5)
 lakes.splice(0,3,1110+shift(70),3430+shift(90),6020+shift(80))
 const [a,b,c]=lakes
 falls.splice(0,9,195,a-305+shift(40),a+525+shift(20),2270+shift(170),
 b-300+shift(45),b+530+shift(25),5050+shift(175),c-270+shift(40),c+510+shift(15))
 let x=0
 for(let i=0;i<36;i++){
 const turn=(random()<.5?-1:1)*(35+random()*73)
 x=T.MathUtils.clamp(x+turn,-108,108)
 bends[i]=x*settings.bends
 spans[i]=(54+random()*41)*settings.width
 }
}
generateRoute()
function sample(values,d){
 const u=T.MathUtils.clamp(d/215,0,34),i=Math.floor(u)
 return T.MathUtils.lerp(values[i],values[i+1],smoothstep(u-i,0,1))
}
const mixRoute=d=>smoothstep(d,190,490)*(1-smoothstep(d,6580,6870))


export const lakeLength=480
export const lakeAt=d=>!alpine?lakes.find(l=>d>=l&&d<=l+lakeLength):undefined
export const lakeWidth=d=>alpine?0:lakes.reduce((n,l)=>n+smoothstep(d,l-80,l+80)*(1-smoothstep(d,l+400,l+560)),0)
const oldRoute=d=>48*Math.sin(d*.008)-20*Math.sin(d*.016)+13*Math.sin(d*.023)
const route=d=>T.MathUtils.lerp(oldRoute(d),sample(bends,d)+12*Math.sin(d*.016),mixRoute(d))
export function center(d){
 const start=lakes.find(l=>d>=l-80&&d<=l+560)
 return start?T.MathUtils.lerp(route(d),route(start+240),lakeWidth(d)):route(d)
}

export const bed=d=>alpine?0:-d*.017-falls.reduce((a,l,i)=>a+3*(30+i%3*8)*smoothstep(d,l,l+15),0)
// The rim descends more slowly than the river. It stays continuous over each lip.
export const shelf=d=>alpine?bed(d):-d*.017-falls.reduce((a,l,i)=>a+(3*(30+i%3*8)-4)*smoothstep(d,l+20,l+295),0)
export const bossLake=d=>smoothstep(d,6870,7080)*(1-smoothstep(d,7500,7730))
export const width=d=>alpine?1140:242*bossLake(d)+240*lakeWidth(d)+T.MathUtils.lerp(56+12*Math.sin(d*.013)+8*Math.cos(d*.021)+10*Math.sin(d*.006),sample(spans,d)+7*Math.sin(d*.021),mixRoute(d))
export function wall(d,h,s){
 const y=h+bed(d)-shelf(d)
 const ledge=7*Math.sin(y*.095+d*.013+s)+4*Math.sin(y*.18-d*.02)
 return center(d)+s*(width(d)+ledge+7*Math.sin(d*.038+s*4)+.002*y*y)
}
export const rim=(d,s)=>shelf(d)+151+71*(.18*Math.sin(d*.042+s)+.26*Math.sin(d*.017))
// Match the rolling surface beyond each canyon lip.
export function plateau(x,d,s){
 const lip=wall(d,rim(d,s)-bed(d),s),offset=Math.max(0,(x-lip)*s)
 const blend=T.MathUtils.smoothstep(offset,0,195)
 const ridges=26*Math.sin(.011*d+.012*x)+34*Math.cos(.014*d-.017*x)+11*Math.cos(.04*d+.033*x)
 return T.MathUtils.lerp(rim(d,s),shelf(d)+146+ridges,blend)+T.MathUtils.smoothstep(offset,220,950)*140
}
export function boundaryWind(p,v,dt){
 const d=-p.z
 for(const s of [-1,1]){
 const edge=wall(d,rim(d,s)-bed(d),s)
 const outside=(p.x-edge)*s
 // A broad, increasing crosswind permits exploration over the lip.
 const strength=T.MathUtils.smoothstep(outside,250,1150)
 if(strength>0)v.x-=s*dt*strength*(85+Math.max(0,s*v.x)*2.5)
 if(outside>1500){p.x=edge+s*1500;v.x=-s*Math.abs(v.x)*.4}
 }
}
export const ventCenter=d=>100+172*Math.round((d-100)/172)
export const vent=d=>d>135&&!lakeAt(d)&&Math.abs(d-ventCenter(d))<19
export function landscape(root,{startAt=-400,endAt=8000}={}){
 for(const mesh of [...root.children])if(mesh.userData.land){
 root.remove(mesh);mesh.geometry.dispose();mesh.material.dispose()
 }
 if(alpine){buildRange(root,routeSeed);return}
 let seed=routeSeed
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let start=startAt;start<endAt;start+=400){
 const shapes={}
 function add(geo,x,y,z,c){
 let a=shapes[c]??=[]
 a.push(geo.translate(x,y,z))
 }
 let pos=[],colors=[]
 function quad(a,b,c,d,tint,f=1){
 const col=new T.Color(tint).multiplyScalar(f)
 for(let v of [a,b,c,a,c,d]){pos.push(...v);colors.push(...col.toArray())}
 }
 for(let d=start;d<start+400;d+=5){
 const point=(l,h,s,off=0)=>{
 const y=h>80?h+(h-80)*(.18*Math.sin(l*.042+s)+.26*Math.sin(l*.017)):h
 return [wall(l,y+shelf(l)-bed(l),s)+off,shelf(l)+y,-l]
 }

 for(let s of [-1,1]){
 let heights=Array.from({length:49},(_,i)=>-233+i*8)
 let palette=alpine?[0,0,0x465572,0x596f87,0x50627c,0x697d99,0x374963,0x4b6178,0x7189a5,0x627993,0x475777,0x788ba2,0x3f526c]:[0x403c40,0x59494a,0x92523c,0xcb8554,0xae6344,0x754637,0xb1694b,0xc48961,0x91563c,0xe0ab78,0xb16d51,0xbf7957,0xcf9162]
 for(let i=0;i<heights.length-1;i++){
 let a=heights[i],b=heights[i+1]
 quad(point(d,a,s),point(d+5,a,s),point(d+5,b,s),point(d,b,s),alpine&&a>68+18*Math.sin(d*.039+s)?0xe3f6ff:palette[2+((i+11)*7%11)],(.9+.12*rand())*(s===1?.74:1)*(.62+.42*smoothstep(a,-70,90)))
 }
 for(let h of [-65,-33,-9,15,39,71,95])quad(point(d,h,s,-s*.32),point(d+5,h,s,-s*.32),point(d+5,h+.14,s,-s*.32),point(d,h+.14,s,-s*.32),alpine?0x9edbf4:0xffbd54)
 // Extend the tops past the visible horizon so the terrain remains solid above the rim.
 const edge=(l,offset)=>{
 const blend=smoothstep(offset,0,195)
 const x=wall(l,rim(l,s)-bed(l),s)+s*offset
 const ridges=26*Math.sin(.011*l+.012*x)+34*Math.cos(.014*l-.017*x)+11*Math.cos(.04*l+.033*x)
 const y=T.MathUtils.lerp(rim(l,s),shelf(l)+146+ridges,blend)+smoothstep(offset,220,950)*140
 return [x,y,-l]
 }
 const bands=[0,5,27,84,135,205,295,405,530,675,840,1020,1280,1650]
 const tints=[0xe2aa71,0xb87955,0x9a7654,0x91664d,0x957451,0xa76446,0x8b5946,0x795341,0x825842,0x815340,0x835547,0x784940,0x925748]
 for(let k=0;k<bands.length-1;k++){
 const near=bands[k],far=bands[k+1]
 quad(edge(d,near),edge(d,far),edge(d+5,far),edge(d+5,near),alpine?0xd8edff:tints[k])
 }
 if(!alpine&&d%75===0){
 for(let i=0;i<5;i++){
 const off=210+i*135+47*Math.cos(d*.04+i)
 const [x,y,z]=edge(d,off)
 const h=120+135*(.5+.5*Math.sin(d*.083+i*13))
 add(new T.CylinderGeometry(16+13*Math.cos(i+d),58,h,7),x,y+h*.5-105,z,0x925c49)
 }
 }
 if(!alpine&&d%25===0){
 let h=120+rand()*150
 add(new T.CylinderGeometry(12+rand()*24,46,h,7),center(d)+s*(width(d)+59+rand()*65),shelf(d)+h/2-25,-d,0xae7053)
 }
 }
 const cascade=!alpine&&falls.some(l=>d>=l&&d<l+15)
  const waterPoint=(l,u)=>[T.MathUtils.lerp(wall(l,0,-1),wall(l,0,1),u/36),bed(l),-l]
 for(let i=0;i<36;i++)quad(waterPoint(d,i),waterPoint(d,i+1),waterPoint(d+5,i+1),waterPoint(d+5,i),alpine?0x90bfd1:cascade?0x75c7cd:lakeAt(d)||bossLake(d)?0x266387:0x246975)
 if(cascade){
 for(let j=0;j<110;j++){
 const x=center(d)+(rand()-.5)*width(d)*2,w=.12+rand()*.8
 quad([x,bed(d)+.35,-d],[x+w,bed(d)+.35,-d],[x+w,bed(d+5)+.35,-d-5],[x,bed(d+5)+.35,-d-5],j%3?0xc8ffff:0x5fa5af)
 }
 if(falls.includes(d))for(let j=0;j<65;j++){
 const x=center(d)+(rand()-.5)*width(d)*2
 for(const l of [d,d+15])add(new T.SphereGeometry(1,7,4).scale(2.5,rand()*1.8,2),x,bed(l),-l,0xdbf7ec)
 }
 }
 for(let i=0;i<(lakeAt(d)?55:16);i++){
 let x=center(d)+(rand()-.5)*width(d)*1.8
 quad([x,bed(d)+.1,-d],[x+.09,bed(d)+.1,-d],[x+.09,bed(d+4)+.1,-d-4],[x,bed(d+4)+.1,-d-4],0x8acebc)
 }

 }
 let geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 const cliffs=new T.Mesh(geo,new T.MeshToonMaterial({vertexColors:true,side:T.DoubleSide}))
 // Rock and river share the same draw call. Select the warm cliffs by tint.
 if(!alpine)cliffs.material.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 canyonPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n canyonPoint=position;')
 shader.fragmentShader='varying vec3 canyonPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 vec3 cp=canyonPoint;
 float rockWeight=smoothstep(.0,.07,diffuseColor.r-diffuseColor.b);
 float fold=cp.y*.28+sin(cp.z*.057+cp.x*.023)*.62+sin(cp.x*.12-cp.z*.016)*.31;
 float bands=sin(fold*1.4)+.42*sin(fold*3.17);
 float fine=1.-smoothstep(.08,.45,fwidth(fold));
 float seam=1.-smoothstep(.01,.075+fwidth(fold)*.5,abs(fract(fold)-.5));
 vec3 ochre=vec3(1.08,.94,.84)+bands*vec3(.09,.105,.11)-.31*seam*fine;
 float ripple=cp.z*1.8+sin(cp.x*.7+cp.z*.19)*2.3+sin(cp.x*.21);
 float glint=smoothstep(.85,1.,cos(ripple))*(1.-smoothstep(.5,2.,fwidth(ripple)));
 diffuseColor.rgb*=mix(vec3(.82,1.08,1.19)+glint*.32,ochre,rockWeight);
 `)
 }
 cliffs.userData.land=cliffs.userData.static=cliffs.userData.terrain=true;root.add(cliffs)
 for(let [color,list] of Object.entries(shapes)){
 let vertices=[]
 for(let geo of list)vertices.push(...geo.toNonIndexed().attributes.position.array)
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.computeVertexNormals()
 const rock=new T.Mesh(g,new T.MeshLambertMaterial({color:Number(color),flatShading:true}))
 rock.userData.land=rock.userData.static=true;root.add(rock)
 }
 }
}



