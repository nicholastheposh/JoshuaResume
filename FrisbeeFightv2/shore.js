import * as T from 'three'
import {lakes,lakeLength,wall,bed,rim} from './canyon.js'

// Integrate density along the ray inside each drifting bank. The noise field
// is shared across neighbouring volumes so the edges blend as they descend.
export function shoreFog(root){
 const size=32,noise=new Uint8Array(size**3)
 let seed=37
 for(let i=0;i<noise.length;i++)noise[i]=(seed=seed*16807%2147483647)%256
 const tex=new T.Data3DTexture(noise,size,size,size)
 tex.format=T.RedFormat;tex.minFilter=tex.magFilter=T.LinearFilter
 tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping;tex.needsUpdate=true
 const mat=new T.ShaderMaterial({
 transparent:true,depthWrite:false,side:T.DoubleSide,
 uniforms:{cloud:{value:tex},clock:{value:0}},
 vertexShader:`
 varying vec3 world;
 varying vec3 origin;
 varying vec3 radii;
 void main(){
 mat4 transform=modelMatrix*instanceMatrix;
 origin=transform[3].xyz;
 radii=vec3(transform[0].x,transform[1].y,transform[2].z);
 world=(transform*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`,
 fragmentShader:`
 uniform highp sampler3D cloud;
 uniform float clock;
 varying vec3 world;
 varying vec3 origin;
 varying vec3 radii;
 void main(){
 vec3 eye=(cameraPosition-origin)/radii;
 vec3 ray=normalize((world-cameraPosition)/radii);
 if(gl_FrontFacing==(dot(eye,eye)<1.))discard;
 float t=-dot(eye,ray);
 float span=sqrt(max(0.,1.-dot(eye+t*ray,eye+t*ray)));
 float start=max(0.,t-span);
 float stepSize=(t+span-start)/6.;
 float density=0.;
 for(int i=0;i<6;i++){
 vec3 local=eye+ray*(start+(float(i)+.5)*stepSize);
 vec3 q=(origin+local*radii+vec3(0.,clock*32.,0.))*.0023;
 float n=texture(cloud,q).r+.45*texture(cloud,3.7*q).r;
 density+=max(0.,n-.37)*(1.-dot(local,local));
 }
 float alpha=1.-exp(-density*stepSize*.79);
 gl_FragColor=vec4(mix(vec3(.34,.57,.65),vec3(.85,.98,1.),min(1.,density*.38)),alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`
 })
 mat.forceSinglePass=true
 const fog=new T.InstancedMesh(new T.SphereGeometry(1,12,8),mat,2*20*6)
 root.add(fog);fog.frustumCulled=false
 const o=new T.Object3D()
 return (d,t)=>{
 const lake=lakes.find(l=>d>l-950&&d<l+lakeLength+950)
 fog.visible=lake!==undefined
 if(!fog.visible)return
 mat.uniforms.clock.value=t
 let i=0
 for(const s of [-1,1])for(let j=0;j<20;j++){
 const z=lake+12+j*24,level=bed(z),height=rim(z,s)-level
 for(let k=0;k<6;k++){
 const u=(t*32/height+k/5+j*.317+s*.16+1)%1
 const pool=k===5
 const h=pool?4+2*Math.sin(t+j):height*(1-u)
 const inward=pool?36+5*Math.sin(j+t):21+u*9+4*Math.sin(j*6+t)
 const r=pool?1:Math.max(.03,Math.min(1,u*7,(1-u)*9))
 o.position.set(wall(z,h,s)-s*inward,level+h,-z)
 o.scale.set(pool?54:29*r,pool?14:47*r,pool?38:30*r)
 o.updateMatrix();fog.setMatrixAt(i++,o.matrix)
 }
 }
 fog.instanceMatrix.needsUpdate=true
 }
}
