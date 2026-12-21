import {locomotive} from './firebox.js'
import {landscape} from './canyon.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export const renderer=new T.WebGLRenderer({antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(65,1,.06,2400)
document.body.prepend(renderer.domElement)
scene.background=new T.Color(0xbfd6d2)
scene.fog=new T.FogExp2(0xedcf9e,.022)
scene.add(new T.HemisphereLight(0xffefd5,0x987567,1.36))
const sun=new T.DirectionalLight(0xffdfac,2.3)
sun.position.set(-5,8,4);scene.add(sun)
export {sun}
const iron=0x243a40,wood=0x733e2c,gold=0xd79a51,cream=0xffedc2,green=0x326061
let parent=scene
function mesh(g,c,x,y,z,lit=false){
 const m=new T.Mesh(g,lit?new T.MeshBasicMaterial({color:c}):new T.MeshToonMaterial({color:c}))
 parent.add(m);m.position.set(x,y,z);return m
}
const box=(x,y,z,w,h,d,c,l)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z,l)
const cyl=(x,y,z,r,h,c,l)=>mesh(new T.CylinderGeometry(r,r,h,40),c,x,y,z,l)
const pipe=(x,y,z,r,h,c,l)=>{let m=cyl(x,y,z,r,h,c,l);m.rotation.x=Math.PI/2;return m}
function batch(group){
 let sets={}
 for(let m of [...group.children]){
 m.updateMatrix()
 let key=m.material.type+m.material.color.getHex()
 let a=sets[key]??={mat:m.material,g:[]}
 a.g.push(m.geometry.applyMatrix4(m.matrix));group.remove(m)
 }
 for(let a of Object.values(sets))group.add(new T.Mesh(mergeGeometries(a.g),a.mat))
}
export const train=new T.Group()
scene.add(train)
// Passenger saloon, with open window bays and a flexible gangway between cars.
const walnut=0x562e22,brass=0xd39244,velvet=0x962f39,linen=0xffdfa4
for(let i=0;i<4;i++){
 const car=parent=new T.Group();train.add(car);car.position.z=-41*i
 if(i===3){train.userData.fire=locomotive(car);continue}
 const seat=i%2?green:velvet
 box(0,-.23,-11,23,.46,38,walnut)
 box(0,10,-11,23,.5,38,wood)
 box(0,.02,-11,9,.05,38,0x154347)
 for(let s of [-1,1]){
 for(let x of [4.05,4.29])box(s*x,.056,-11,.065,.02,38,brass)
 for(let x=5;x<=11;x++)box(s*x,.01,-11,.055,.02,38,iron)
 box(s*11,1,-11,.6,2,38,wood)
 box(s*11,8.85,-11,.6,2,38,wood)
 for(let h of [.35,1.81,7.94,9.4])box(s*10.64,h,-11,.42,.19,38,brass)
 box(s*8.5,8.45,-11,5.8,.42,38,walnut)
 box(s*5.65,8.51,-11,.17,.54,38,brass)
 for(let j=0;j<5;j++){
 const z=4.2-j*7.6
 box(s*10.9,5,z,.11,6,.13,brass)
 box(s*10.9,6.9,z,.14,.14,7.6,brass)
 box(s*9,8.04,z,4,.11,7.4,linen)
 for(let a of [-1,1]){
 box(s*10.59,5,z+a*3.34,.48,6,.88,seat)
 box(s*10.34,4,z+a*3.34,.1,.38,.9,brass)
 // Upholstered banquettes facing each other across a table.
 const back=z+a*2.92
 box(s*7.94,.64,z+a*2.26,4.87,1.28,1.9,walnut)
 box(s*7.94,1.4,z+a*2.12,4.9,.48,1.97,seat)
 box(s*7.94,2.31,back,4.94,2.95,.49,walnut).rotation.x=a*.09
 for(let k=0;k<6;k++){
 const x=s*(5.96+k*.79)
 box(x,2.63,back-a*.32,.75,2.05,.37,seat).rotation.x=a*.09
 }
 box(s*7.94,3.77,back+a*.14,5,.15,.56,brass)
 box(s*5.49,1.78,z+a*2.17,.25,.31,1.98,brass)
 }
 box(s*7.99,.15,z,4,.25,1.31,iron)
 cyl(s*7.99,1.1,z,.21,2.2,brass)
 box(s*7.99,2.24,z,4.87,.24,1.95,wood)
 box(s*7.99,2.38,z,4.91,.08,1.97,linen)
 cyl(s*9,2.98,z,.085,1.12,brass)
 mesh(new T.CylinderGeometry(.32,.54,.59,12),0xffcf79,s*9,3.58,z,true)
 cyl(s*6.34,2.46,z,.36,.06,cream)
 cyl(s*6.34,2.67,z,.21,.39,cream)
 cyl(s*6.34,2.87,z,.16,.025,walnut)
 box(s*10.8,5,z-3.8,.88,10,.38,walnut)
 box(s*10.3,5,z-3.8,.12,9,.1,brass)
 box(s*6.5,8.22,z,1.3,.1,4.1,0xffdf95,true)
 }
 for(let z of [7.8,-29.8]){
 box(s*7.58,4.9,z,7.64,9.8,.41,green)
 box(s*3.84,4,z,.47,8,.7,walnut)
 box(s*3.56,4,z,.12,8,.74,brass)
 box(s*7.55,4.7,z+.24,5,5.3,.08,brass)
 box(s*7.55,4.7,z+.3,4.72,5.01,.08,walnut)
 box(s*5.1,5,z+.4,.52,1.7,.4,0xffe295,true)
 }
 }
 for(let j=0;j<5;j++){
 const z=4.2-j*7.6
 box(0,9.51,z-3.8,22,.46,.33,walnut)
 cyl(0,9.19,z,.11,1.38,brass)
 cyl(0,8.55,z,1.22,.26,brass)
 cyl(0,8.31,z,.99,.27,0xffedb8,true)
 for(let a of [-1,1])box(a*.52,.06,z,.065,.02,1.51,brass).rotation.y=a*.76
 }
 for(let z of [7.8,-29.8]){
 box(0,8.8,z,10,2.1,.5,green)
 box(0,7.7,z,8,.22,.77,brass)
 }
 box(0,0,-31.5,8,.32,3,iron)
 for(let j=0;j<6;j++){
 for(let s of [-1,1])box(s*3.62,4,-30-j*.5,.29,8,.32,iron)
 box(0,7.57,-30-j*.5,7.52,.4,.32,iron)
 }
 car.userData.bounds=car.children.map(m=>{
 m.updateMatrix()
 m.geometry.computeBoundingBox()
 return m.geometry.boundingBox.clone().applyMatrix4(m.matrix).translate(car.position).expandByVector(new T.Vector3(.29,.14,.29))
 }).filter(b=>b.max.y>.3&&b.min.y<9.2&&b.max.x>-10.2&&b.min.x<10.2)
 batch(car)
 for(const m of car.children)if(m.material.isMeshToonMaterial)m.material=new T.MeshStandardMaterial({color:m.material.color,roughness:.74,metalness:m.material.color.getHex()===brass?.54:0})
}
// Scenery scrolls independently of the passenger moving down the aisle.
const trackside=parent=new T.Group()
for(let s of [-1,1]){
 box(s*50,-12,-80,94,3,160,0x358795)
 for(let j=0;j<20;j++){
 const z=-4-j*8
 const h=14+9*Math.sin(j*1.21+s)+5*Math.cos(j*2.7)
 const x=s*(38+9*Math.sin(j*.78))
 let bottom=-11
 for(const [k,c] of [0x673e39,0x9e553b,0xc67749,0xe0a16a].entries()){
 const height=(h+11)*[.35,.39,.19,.07][k]
 mesh(new T.CylinderGeometry(10-k,12-k,height,7),c,x,bottom+height/2,z)
 bottom+=height
 }
 if(j%3===0)mesh(new T.CylinderGeometry(9,24,55+2*h,6),0xaa6951,s*74,9,z)
 if(j%4===0){
 box(s*15,5,z,.39,16,.45,walnut)
 box(s*15,7,z,4,.27,.3,walnut)
 }
 }
}
batch(trackside)
const strips=[trackside.clone(),trackside,trackside.clone(),trackside.clone()]
train.add(...strips)
train.userData.travel=t=>{train.userData.fire(t);strips.forEach((strip,i)=>strip.position.z=(t*34)%160-(i-1)*160)}
train.userData.travel(0)
parent=scene

export const valley=parent=new T.Group();scene.add(valley)
landscape(valley);parent=scene
export function disk(enemy=false){
 const d=parent=new T.Group();scene.add(d)
 const paint=enemy?0xa02f24:0x127e83,light=enemy?0xff572b:0x76fff2
 for(let [y,r,h,c,l] of [[0,.5,.12,iron],[.055,.49,.045,gold],[.09,.45,.045,paint],[.12,.29,.04,iron],[.15,.22,.035,gold],[.18,.155,.04,light,true],[-.042,.51,.035,light,true]])cyl(0,y,0,r,h,c,l)
 for(let i=0;i<12;i++){
 let a=i*Math.PI/6
 box(.37*Math.sin(a),.12,.37*Math.cos(a),.046,.023,.12,i%3?gold:cream).rotation.y=a
 }
 batch(d);d.children.forEach(m=>{m.castShadow=m.receiveShadow=true})
 if(!enemy){
 const body=d.children.find(m=>m.material.color.getHex()===paint)
 const glow=d.children.find(m=>m.material.color.getHex()===light)
 if(body)body.material=body.material.clone()
 if(glow)glow.material=glow.material.clone()
 const paints=[[paint,light],[0xa65b22,0xffb04a],[0x6645a2,0xd9a3ff],[0xb51c3b,0xff405e],[0x238552,0x56ef91],[0xe1e5ef,0xf4f4ff]]
 d.userData.paint=(i,part)=>{
 const [base,lit]=paints[i]||paints[0]
 if(body&&part!=='ring')body.material.color.setHex(base)
 if(glow&&part!=='top')glow.material.color.setHex(lit)
 }
 }
 parent=scene;return d
}


