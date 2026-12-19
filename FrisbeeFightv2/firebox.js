import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Backhead sits several metres ahead of the last gangway. The fire door
// opens into a lined combustion chamber with hot gases at three depths.
export function locomotive(car){
 const iron=0x252c30,steel=0x465054,copper=0xb26439,brass=0xe6a957,red=0xbb3520
 const sets=new Map(),bounds=car.userData.bounds=[]
 function part(g,c,x,y,z,rot=[0,0,0]){
 const key=String(c)
 if(!sets.has(key))sets.set(key,[])
 g.rotateX(rot[0]);g.rotateY(rot[1]);g.rotateZ(rot[2]);g.translate(x,y,z)
 sets.get(key).push(g.index?g.toNonIndexed():g)
 }
 function box(x,y,z,w,h,d,c,solid=false){
 part(new T.BoxGeometry(w,h,d),c,x,y,z)
 if(solid)bounds.push(new T.Box3().setFromCenterAndSize(new T.Vector3(x,y,z).add(car.position),new T.Vector3(w+.58,h+.28,d+.58)))
 }
 const pipe=(c,r,...pts)=>part(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),pts.length*6,r,10,false),c,0,0,0)
 const ring=(x,y,z,r,w,c)=>part(new T.TorusGeometry(r,w,8,48),c,x,y,z)
 const stud=(x,y,z,r,c)=>part(new T.CylinderGeometry(r,r,.13,6),c,x,y,z,[Math.PI/2,0,0])
 function valve(x,y,z,r){
 ring(x,y,z,r,.066,red)
 for(let i=0;i<3;i++)part(new T.BoxGeometry(2*r,.07,.09),red,x,y,z,[0,0,i*Math.PI/3])
 stud(x,y,z,.14,brass)
 }
 box(0,-.21,-11,20,.45,39,iron)
 box(0,10,-11,20,.62,39,iron)
 for(let j=-19;j<=19;j++)box(j*.49,.034,-11,.034,.034,38,steel)
 for(const s of [-1,1]){
 box(s*6.7,4.8,7.8,6.4,10,.54,iron,true)
 box(s*9.5,1.3,-11,.55,3,38,iron,true)
 box(s*9.5,8.6,-11,.55,2.4,38,iron,true)
 box(s*9.5,5,-19,.55,5,22,steel,true)
 box(s*9.5,5,-.5,.55,5,.28,brass,true)
 for(let i=0;i<7;i++){
 const z=7.2-i*5.9
 box(s*9,5,z,.45,10,.4,iron,true)
 box(0,9.45,z,18,.5,.45,steel)
 pipe(i%2?copper:steel,.22,[s*8.8,6,z],[s*8,8,z],[s*6,9.1,z],[0,9.1,z])
 }
 for(const x of [2,3.4,5.3,7.3])pipe(x>4?steel:copper,.17,[s*x,8.69,7],[s*x,8.69,-12],[s*x,8.3,-18],[s*x,6,-21])
 box(s*7,4.7,-25,5.4,9.8,.5,iron,true)
 box(s*7.4,1.7,-17,3.4,3.4,9,steel,true)
 for(let i=0;i<5;i++){
 const x=s*(5.98+i*.67)
 pipe(i%2?steel:copper,.19,[x,3,-16],[x,3.8,-15],[x,4.5,-16],[x,4.5,-20],[x,6,-23])
 valve(x,4,-14.8,.32)
 }
 for(let i=0;i<3;i++){
 const x=s*(3.58+.55*i),y=4.8+i*.66
 pipe(i===1?copper:steel,.17,[x,0,-20],[x,2,-20],[x,y,-20.6],[s*2.85,y+.5,-21.25],[s*1.5,6.9+i*.36,-21.6])
 valve(x,y,-20.22,.46)
 for(let j=1;j<=3;j++)part(new T.CylinderGeometry(.259,.259,.15,12),brass,x,j,-20)
 }
 box(s*3.88,2.66,-25.6,3.48,5.6,8,iron,true)
 for(let i=0;i<4;i++)box(s*2.86,.9+i*.89,-21.43,1.41,.18,.21,steel)
 // Sliding steel doors and their inclined operating rods.
 part(new T.BoxGeometry(2.24,1.28,.35),steel,s*2.95,4.25,-20.98,[0,0,-s*.56])
 pipe(brass,.105,[s*3.41,4,-20.65],[s*2.22,5,-20.65],[s*.65,5,-20.65])
 }
 box(0,8.7,7.8,7.2,2.6,.6,iron,true)
 box(0,7.47,-25.6,9,5.02,8,iron,true)
 box(0,.5,-25.6,5,1,8,iron,true)
 // Arched boiler casing and rows of fasteners.
 for(let i=0;i<4;i++)ring(0,3.65,-21.35-i*.15,4.87-i*.26,.22,i===0?copper:iron)
 for(let i=0;i<=36;i++){
 const a=i*Math.PI/36
 stud(4.54*Math.cos(a),3.65+4.54*Math.sin(a),-21.05,.109,brass)
 }
 for(let i=-9;i<=9;i++)for(const y of [.65,5.42])stud(i*.44,y,-21.31,.105,steel)
 for(let i=-1;i<=1;i++){
 const x=i*1.69,y=i?6.33:6.84,r=i?.59:.92
 pipe(copper,.093,[x,5.62,-21.06],[x,y,-21.06],[x,y+.65,-21.5])
 stud(x,y,-20.9,r,iron);ring(x,y,-20.78,r,.1,brass)
 part(new T.CircleGeometry(r*.92,36),'dial',x,y,-20.74)
 for(let j=-9;j<=9;j++){
 const a=j*.258
 part(new T.BoxGeometry(.04,j%3?.095:.2,.045),j>6?red:iron,x+r*.74*Math.sin(a),y+r*.74*Math.cos(a),-20.7,[0,0,-a])
 }
 }
 const needles=[]
 for(let i=-1;i<=1;i++){
 const n=new T.Mesh(new T.BoxGeometry(.053,i?.48:.79,.05).translate(0,i?.14:.26,0),new T.MeshBasicMaterial({color:0x631d0e}))
 n.position.set(i*1.69,i?6.33:6.84,-20.62);car.add(n);needles.push(n)
 }
 // Deep brick throat with iron hoops and an oval fire door.
 for(let i=0;i<11;i++){
 const g=new T.TorusGeometry(2.19,.19,8,40).scale(1,.87,1)
 part(g,i===0?brass:i<3?iron:0x87391e,0,3,-21.06-i*.85)
 }
 for(let i=0;i<24;i++){
 const a=i*Math.PI/12
 stud(2.51*Math.cos(a),3+2.17*Math.sin(a),-20.97,.087,brass)
 }
 for(const [key,list] of sets){
 const mat=key==='dial'?new T.MeshBasicMaterial({color:0xffe4ad}):new T.MeshStandardMaterial({color:Number(key),roughness:.42,metalness:.56})
 car.add(new T.Mesh(mergeGeometries(list),mat))
 }
 const clock={value:0}
 for(let i=0;i<3;i++){
 const mat=new T.ShaderMaterial({
 uniforms:{clock,layer:{value:i}},transparent:i>0,depthWrite:i===0,
 vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 st;uniform float clock,layer;
 float hash(vec2 q){return fract(sin(dot(q,vec2(41.13,73.79)))*13891.41);}
 float noise(vec2 p){vec2 q=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(q),hash(q+vec2(1,0)),u.x),mix(hash(q+vec2(0,1)),hash(q+1.),u.x),u.y);}
 float gas(vec2 p){return .53*noise(p)+.29*noise(p*2.13)+.14*noise(p*4.7)+.07*noise(p*9.5);}
 void main(){
 vec2 q=st*vec2(6.,3.8)+layer*13.;q.y-=clock*(2.7+layer*.6);
 float a=gas(q+gas(q*.8+clock*.6)*3.);
 float h=1.14-st.y+a*.94-.46-layer*.115;
 vec3 c=mix(vec3(.19,.023,.008),vec3(1.,.24,.014),smoothstep(.01,.46,h));
 c=mix(c,vec3(1.,.91,.41),smoothstep(.4,.86,h));
 gl_FragColor=vec4(c,layer==0.?1.:smoothstep(.27,.5,h)*.91);
 }`})
 const flame=new T.Mesh(new T.PlaneGeometry(4.58,4.16),mat)
 flame.position.set(0,3,-29.7+i*3.37);car.add(flame)
 }
 const glow=new T.PointLight(0xff6815,100,14,1.55);glow.position.set(0,2.92,-20);car.add(glow)
 const sparks=new T.InstancedMesh(new T.OctahedronGeometry(.033),new T.MeshBasicMaterial({color:0xffda65}),56)
 const obj=new T.Object3D();car.add(sparks);sparks.frustumCulled=false
 return t=>{
 clock.value=t
 glow.intensity=88+18*Math.sin(19*t)+10*Math.sin(33*t)+12*Math.sin(10*t)
 needles.forEach((n,i)=>n.rotation.z=.65-i*.87+.08*Math.sin(t*11+i*4))
 for(let i=0;i<56;i++){
 const u=(i*.618+t*(.51+i%5*.13))%1
 obj.position.set(Math.sin(i*35)*1.6+.25*Math.sin(t*7+i),1.34+3.6*u,-22+u*(i%6))
 obj.scale.setScalar(1-u);obj.scale.y*=2.7;obj.updateMatrix();sparks.setMatrixAt(i,obj.matrix)
 }
 sparks.instanceMatrix.needsUpdate=true
 }
}
