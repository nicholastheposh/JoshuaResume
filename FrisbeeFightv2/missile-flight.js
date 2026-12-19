import * as T from 'three'
const V=T.Vector3,up=new V(0,1,0)

// Blend back to pure pursuit inside the terminal envelope.
export function steerMissile(b,target,dt){
 const pos=b.m.position,delta=target.clone().sub(pos),range=delta.length()
 if(range<.001)return
 const direct=delta.normalize(),side=direct.clone().cross(up)
 if(side.lengthSq()<.001)side.set(1,0,0)
 side.normalize()
 const vertical=side.clone().cross(direct),phase=b.phase
 const weight=T.MathUtils.smoothstep(range,7,46)
 const aim=direct.clone()
 if(b.path===1){
 const velocity=target.clone().sub(b.previous).multiplyScalar(1/dt).clampLength(0,b.rate*.78)
 b.estimate.lerp(velocity,1-Math.exp(-18*dt))
 aim.addScaledVector(b.estimate,.95*weight/b.rate)
 aim.addScaledVector(side,Math.sign(b.fan||1)*.58*weight*Math.exp(-b.life*2.9))
 }else if(b.path===2){
 const wave=phase+b.life*12
 aim.addScaledVector(side,Math.cos(wave)*.76*weight)
 aim.addScaledVector(vertical,Math.sin(wave)*.76*weight)
 }
 b.previous.copy(target)
 const spread=weight*(1-T.MathUtils.smoothstep(b.life,.045,.32))
 aim.addScaledVector(side,b.fan*1.6*spread).addScaledVector(vertical,Math.sin(phase)*.85*spread)
 b.v.lerp(aim.normalize(),1-Math.exp(-dt*(18+62*(1-weight)))).normalize()
}

// A fixed ring of world-space exhaust segments survives missile destruction.
// Expand each ribbon across the view, leaving depth testing to the scene.
export function exhaust(scene){
 const capacity=8192,geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry())
 const attr=(name,n)=>{
 const a=new T.InstancedBufferAttribute(new Float32Array(capacity*n),n)
 a.setUsage(T.DynamicDrawUsage);geo.setAttribute(name,a);return a
 }
 const start=attr('originPoint',3),end=attr('tipPoint',3),born=attr('born',1)
 const clock={value:0}
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
 uniforms:{clock},vertexShader:`
 attribute vec3 originPoint,tipPoint;
 attribute float born;
 uniform float clock;
 varying vec2 ribbon;
 varying float age,visibility;
 void main(){
 age=clamp((clock-born)/1.55,0.,1.);
 vec3 a=(viewMatrix*vec4(originPoint,1.)).xyz;
 vec3 b=(viewMatrix*vec4(tipPoint,1.)).xyz;
 vec2 dir=(b-a).xy;
 dir/=max(.0001,length(dir));
 vec3 q=mix(a,b,uv.x);
 q.xy+=(vec2(-dir.y,dir.x)*position.y+dir*position.x*.32)*(.52+age*1.55);
 visibility=smoothstep(3.,19.,-q.z);
 ribbon=position.xy*2.;
 gl_Position=projectionMatrix*vec4(q,1.);
 }`,fragmentShader:`
 varying vec2 ribbon;
 varying float age,visibility;
 void main(){
 float soft=exp(-3.3*ribbon.y*ribbon.y);
 float alpha=.59*visibility*soft*(1.-age)*(1.-smoothstep(.82,1.,abs(ribbon.x))*.45);
 gl_FragColor=vec4(mix(vec3(1.),vec3(.60,.76,.89),age),alpha);
 #include <colorspace_fragment>
 }`})
 const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;scene.add(mesh)
 let head=0,last=-2,dirty=false
 geo.instanceCount=0
 return {
 clear(){head=geo.instanceCount=0;last=-2;clock.value=0},
 advance(dt){clock.value+=dt;if(clock.value-last>1.55)head=geo.instanceCount=0},
 add(a,b){
 start.setXYZ(head,a.x,a.y,a.z);end.setXYZ(head,b.x,b.y,b.z)
 born.setX(head,clock.value);last=clock.value
 head=(head+1)%capacity;geo.instanceCount=Math.min(capacity,geo.instanceCount+1);dirty=true
 },
 draw(){
 if(dirty){start.needsUpdate=end.needsUpdate=born.needsUpdate=true;dirty=false}
 }
 }
}

export function missileCamera(){
 let subject=null,elapsed=0
 const eye=new V(),focus=new V(),forward=new V()
 return (cam,shots,held,dt,blocked)=>{
 if(!held){subject=null;return}
 if(!subject||!shots.includes(subject)||subject.bad||!subject.guided){
 subject=shots.find(b=>b.guided&&!b.bad&&b.homing&&b.mark?.hp>0)
 if(!subject)return
 elapsed=0;forward.copy(subject.v)
 }
 const pos=subject.m.position,target=subject.mark.position
 forward.lerp(subject.v,1-Math.exp(-dt*7)).normalize()
 const side=forward.clone().cross(up).normalize()
 const desired=pos.clone().addScaledVector(forward,-6).addScaledVector(side,2.2)
 desired.y+=1.4
 const aim=target.clone().sub(pos).clampLength(0,10).multiplyScalar(.55).add(pos)
 if(!elapsed){eye.copy(desired);focus.copy(aim)}
 eye.lerp(desired,1-Math.exp(-dt*22));focus.lerp(aim,1-Math.exp(-dt*20))
 elapsed+=dt
 for(let i=1;i<=6;i++)if(blocked(pos.clone().lerp(eye,i/6)))return
 cam.position.copy(eye);cam.lookAt(focus)
 cam.rotateZ(2*Math.PI*T.MathUtils.smoothstep(elapsed,.05,1.5))
 return subject
 }
}
