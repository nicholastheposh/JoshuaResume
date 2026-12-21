import * as T from 'three'

// Camera-facing soft particles with scalloped edges and individual opacity.
export function plume(parent,count,order=3){
 const geo=new T.PlaneGeometry(2,2)
 const alpha=new T.InstancedBufferAttribute(new Float32Array(count),1)
 geo.setAttribute('fade',alpha)
 const mat=new T.ShaderMaterial({
 transparent:true,depthWrite:false,
 vertexShader:`attribute float fade; varying vec2 st; varying vec4 tint;
 void main(){
 st=uv*2.-1.; tint=vec4(instanceColor,fade);
 vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
 center.xy+=mat2(instanceMatrix)*position.xy;
 gl_Position=projectionMatrix*center;
 }`,
 fragmentShader:`varying vec4 tint; varying vec2 st;
 void main(){
 float r=length(st)+.061*sin(st.x*11.+st.y*9.)+.059*sin(st.y*15.-st.x*6.);
 float a=1.-smoothstep(.23,1.,r);
 gl_FragColor=vec4(tint.rgb*(1.+st.y*.32),a*tint.a);
 #include <colorspace_fragment>
 }`
 })
 const mesh=new T.InstancedMesh(geo,mat,count)
 const dummy=new T.Object3D(),col=new T.Color()
 mesh.setColorAt(0,col);mesh.frustumCulled=false;mesh.count=0;mesh.renderOrder=order;parent.add(mesh)
 return {
 begin(){mesh.count=0},
 add(x,y,z,r,angle,color,opacity){
 if(mesh.count>=count||opacity<=0)return
 dummy.position.set(x,y,z);dummy.rotation.z=angle;dummy.scale.setScalar(r);dummy.updateMatrix()
 const i=mesh.count++
 mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,col.set(color));alpha.setX(i,opacity)
 },
 end(){
 if(mesh.count){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;alpha.needsUpdate=true}
 }
 }
}
