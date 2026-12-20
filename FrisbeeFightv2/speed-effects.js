import {nightClouds} from './night-clouds.js'
import * as T from 'three'

// The depth buffer reconstructs scenery motion. Moving meshes write their own
// screen velocities using the previous frame's camera and model transforms.
export function speedEffects(renderer){
 const hdr=renderer.extensions.has('EXT_color_buffer_float')
 const color=new T.WebGLRenderTarget(1,1,{
 type:hdr?T.HalfFloatType:T.UnsignedByteType,depthTexture:new T.DepthTexture(1,1),
 samples:Math.min(2,renderer.capabilities.maxSamples)
 })
 const motion=new T.WebGLRenderTarget(1,1,{minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 const objects=new T.Scene(),history=new WeakMap()
 objects.background=new T.Color(0)
 const vp=new T.Matrix4(),prev=new T.Matrix4(),size=new T.Vector2()
 let clouds,patrol,elapsed
 const uniforms={
 haze:{value:null},gothic:{value:false},nearZ:{value:0},
 frame:{value:color.texture},depthMap:{value:color.depthTexture},velocity:{value:motion.texture},
 transform:{value:new T.Matrix4()},amount:{value:0},rush:{value:0},split:{value:0},
 resolution:{value:size},origin:{value:new T.Vector2()}
 }
 const velocity=new T.ShaderMaterial({
 uniforms:{prior:{value:new T.Matrix4()},protect:{value:0},resolution:uniforms.resolution,depthMap:uniforms.depthMap},
 side:T.DoubleSide,
 vertexShader:`
 uniform mat4 prior;
 varying vec4 previous;
 void main(){
   previous=prior*vec4(position,1.);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
 fragmentShader:`
 uniform sampler2D depthMap;
 uniform vec2 resolution;
 uniform float protect;
 varying vec4 previous;
 void main(){
   vec2 uv=gl_FragCoord.xy/resolution;
   if(gl_FragCoord.z>texture2D(depthMap,uv).r+.000002)discard;
   vec2 delta=uv-(previous.xy/max(previous.w,.0001)*.5+.5);
   gl_FragColor=vec4(clamp(.5+delta*6.,0.,1.),1.,protect);
 }`
 })
 const screen=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const shader=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
 vertexShader:`varying vec2 coord;
 void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 varying vec2 coord;
 uniform sampler2D frame,velocity,depthMap,haze;
 uniform bool gothic;
 uniform float nearZ;
 uniform mat4 transform;
 uniform vec2 resolution,origin;
 uniform float amount,rush,split;
 void main(){
   vec2 uv=coord;
   vec4 object=texture2D(velocity,uv);
   float z=texture2D(depthMap,uv).r;
   vec4 old=transform*vec4(vec3(uv,z)*2.-1.,1.);
   vec2 delta=uv-(old.xy/max(old.w,.00001)*.5+.5);
   if(object.b>.5)delta=(object.rg-.5)/6.;
   vec2 ray=uv-origin;
   float edge=smoothstep(.13,.68,length(uv-.5));
   float mask=1.-step(.5,object.b)*step(.5,object.a);
   vec2 travel=delta*amount*(.27+.73*edge)+ray*edge*rush*.044;
   travel*=mask*min(1.,25./max(.01,length(travel*resolution)));
   vec3 sum=texture2D(frame,uv).rgb*2.;
   float w=2.;
   if(length(travel*resolution)>.65){
     for(int i=1;i<=7;i++){
       float t=float(i)/7.;
       vec2 q=uv-travel*t;
       vec4 other=texture2D(velocity,q);
       float weight=(1.-.55*t)*(1.-step(.5,other.b)*step(.5,other.a));
       sum+=texture2D(frame,q).rgb*weight;w+=weight;
     }
   }
   vec3 rgb=sum/w;
   if(split>0.&&edge>0.){
     vec2 offset=ray*edge*split*5./resolution;
     rgb.r=mix(rgb.r,texture2D(frame,uv+offset).r,.54*mask);
     rgb.b=mix(rgb.b,texture2D(frame,uv-offset).b,.54*mask);
   }
   if(gothic){
    vec4 mist=texture2D(haze,uv);
    float dist=nearZ/max(1.-z,.000001);
    rgb+=mask*smoothstep(7.,52.,dist)*(mist.rgb-rgb*mist.a);
    // Amber light from the surrounding stained glass spills onto the stone.
    vec3 glow=vec3(0.);
    for(int k=0;k<8;k++){
     float a=float(k)*2.39996;
     vec3 l=texture2D(frame,uv+vec2(cos(a),sin(a))*(2.+float(k)*1.6)/resolution).rgb;
     glow+=max(vec3(0.),l-.82);
    }
    rgb+=glow*vec3(.019,.027,.015)*mask;
   }
   gl_FragColor=vec4(rgb*(1.-rush*edge*edge*.47*mask),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`})
 screen.add(new T.Mesh(new T.PlaneGeometry(2,2),shader))
 let frame=0,active=false,boost=0,flow=0,clock=0,lastFlight
 function begin(cam,air,options,dt,turbo,flight,chaseShot,watch=null){
 patrol=flight&&watch;elapsed=dt
 uniforms.gothic.value=!!patrol
 uniforms.nearZ.value=cam.near
 if(air!==lastFlight){lastFlight=air;active=false;boost=0}
 const speed=chaseShot?chaseShot.rate:air.v.length()
 flow=flight?T.MathUtils.smoothstep(speed,24,76):0
 boost=flight?T.MathUtils.damp(boost,turbo?1:0,10,dt):0
 clock+=dt*(.48+speed*.019)
 const strength=Math.min(1,flow+boost*.32)
 const dir=(chaseShot?.v||air.v).clone().normalize().applyQuaternion(cam.quaternion.clone().invert())
 uniforms.origin.value.set(.5+dir.x*.24,.5+dir.y*.24)
 const enabled=flight&&strength>.012&&(options.blur||options.radial||boost>.01&&options.fringe)
 if(!enabled&&!patrol){active=false;return}
 renderer.getDrawingBufferSize(size)
 if(size.x!==color.width||size.y!==color.height){
 color.setSize(size.x,size.y);motion.setSize(size.x,size.y);active=false
 }
 uniforms.amount.value=options.blur*strength*Math.min(1.5,.0167/Math.max(.001,dt))
 uniforms.rush.value=options.radial*strength
 uniforms.split.value=options.fringe?boost:0
 cam.updateMatrixWorld()
 vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
 if(!active){prev.copy(vp);frame++}
 uniforms.transform.value.copy(vp).invert().premultiply(prev)
 renderer.setRenderTarget(color)
 active=true
 }
 function finish(cam,player,roots){
 if(!active)return
 frame++
 objects.clear()
 for(const root of roots){
 if(!root?.visible)continue
 root.traverseVisible(m=>{
 if(!m.isMesh||m.isInstancedMesh||m.material.transparent)return
 let proxy=history.get(m)
 if(!proxy){
 proxy=new T.Mesh(m.geometry,velocity)
 proxy.matrixAutoUpdate=false
 proxy.old=new T.Matrix4();proxy.prior=new T.Matrix4()
 proxy.onBeforeRender=()=>{
 velocity.uniforms.prior.value.copy(proxy.prior)
 velocity.uniforms.protect.value=root===player?1:0
 velocity.uniformsNeedUpdate=true
 }
 history.set(m,proxy)
 }
 proxy.geometry=m.geometry
 proxy.matrix.copy(m.matrixWorld)
 proxy.matrixWorldNeedsUpdate=true
 proxy.prior.multiplyMatrices(prev,proxy.last===frame-1?proxy.old:proxy.matrix)
 proxy.old.copy(proxy.matrix);proxy.last=frame
 objects.add(proxy)
 })
 }
 renderer.setRenderTarget(motion);renderer.clear();renderer.render(objects,cam)
 if(patrol){
  clouds??=nightClouds(renderer,color.depthTexture)
  clouds.draw(cam,patrol,size,elapsed)
  uniforms.haze.value=clouds.texture
 }
 renderer.setRenderTarget(null);renderer.clear();renderer.render(screen,camera)
 prev.copy(vp)
 }
 function streaks(ctx,w,h){
 const power=Math.min(1,flow+boost*.45)
 if(power<.05)return
 ctx.save();ctx.shadowBlur=0
 const x=uniforms.origin.value.x||.5,y=1-(uniforms.origin.value.y||.5)
 for(let i=0;i<62;i++){
 const t=(i*.61803+clock*(.81+i%5*.09))%1
 const theta=i*2.4,r=.29+.52*t*t
 const dx=Math.cos(theta)*w,dy=Math.sin(theta)*h
 const length=(.014+.105*t*t)*power
 ctx.globalAlpha=.45*power*Math.sin(t*Math.PI)**2
 ctx.fillStyle=i%3?'#fffae1':'#98fff9'
 ctx.beginPath()
 ctx.moveTo(w*x+dx*(r-length),h*y+dy*(r-length))
 ctx.lineTo(w*x+dx*r+dy*.001,h*y+dy*r-dx*.0007)
 ctx.lineTo(w*x+dx*r-dy*.001,h*y+dy*r+dx*.0007)
 ctx.fill()
 }
 ctx.restore()
 }
 return {begin,finish,streaks}
}
