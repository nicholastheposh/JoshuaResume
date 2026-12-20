import * as T from 'three'

// A tileable volume is sampled in world space. Hardware trilinear filtering
// keeps the billows continuous as the pilot turns or enters a cloud.
function turbulence(){
 const size=48,data=new Uint8Array(size**3)
 let seed=3513
 for(let i=0;i<data.length;i++){
  seed=seed*16807%2147483647
  data[i]=seed%256
 }
 const tex=new T.Data3DTexture(data,size,size,size)
 tex.format=T.RedFormat
 tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping
 tex.minFilter=tex.magFilter=T.LinearFilter
 tex.needsUpdate=true
 return tex
}
export function nightClouds(renderer,depth){
 const target=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const vectors=()=>Array.from({length:4},()=>new T.Vector3())
 const uniforms={
  terrain:{value:depth},field:{value:turbulence()},eye:{value:new T.Vector3()},
  inverseVP:{value:new T.Matrix4()},clock:{value:0},
  lamps:{value:vectors()},axes:{value:vectors()}
 }
 const material=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
 vertexShader:`varying vec2 uv0;
 void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 precision highp sampler3D;
 uniform sampler3D field;
 uniform sampler2D terrain;
 uniform vec3 eye,lamps[4],axes[4];
 uniform float clock;
 uniform mat4 inverseVP;
 varying vec2 uv0;
 float fieldAt(vec3 p){
  return .57*texture(field,p).r+.28*texture(field,p*2.18).r+
         .11*texture(field,p*4.72).r+.04*texture(field,p*10.17).r;
 }
 void main(){
  float depth=texture2D(terrain,uv0).r;
  vec4 hit=inverseVP*vec4(vec3(uv0,depth)*2.-1.,1.);
  vec3 delta=hit.xyz/hit.w-eye;
  vec3 dir=normalize(delta);
  float end=min(length(delta),2280.);
  float shift=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  vec4 sum=vec4(0.);
  const int steps=48;
  float moon=pow(max(0.,dot(dir,normalize(vec3(.3,.46,-1.)))),18.);
  for(int i=0;i<steps;i++){
   float f=(float(i)+shift)/float(steps);
   float distanceAlong=end*f*f;
   vec3 pos=eye+dir*distanceAlong;
   float ground=360.*smoothstep(200.,2530.,-pos.z);
   float level=pos.y-ground;
   bool high=level>360.;
   float alt=high?(level-740.)/245.:(level+48.)/76.;
   if(abs(alt)>1.4||distanceAlong<6.)continue;
   vec3 p=(pos+clock*vec3(high?-9.:-4.,0.,1.8))*vec3(.84,1.46,1.)/(high?7900.:3350.);
   float shape=fieldAt(p);
   float density=smoothstep(.36,.66,shape-.24*alt*alt);
   if(density<.002)continue;
   float rim=fieldAt(p+vec3(.003,.016,-.006));
   float shade=clamp(.5+alt*.43+(shape-rim)*1.9,0.,1.);
   vec3 light=mix(vec3(.029,.033,.158),vec3(.33,.44,.98),shade);
   if(high)light*=.25+moon*.82;
   else light+=vec3(.06,.044,.11);
   for(int j=0;j<4;j++){
    vec3 rel=pos-lamps[j];
    float d=dot(rel,axes[j]);
    if(d>0.){
     float beam=1.-smoothstep(.035,.12,length(rel-axes[j]*d)/d);
     light+=vec3(1.,.63,.21)*beam*.47;
    }
   }
   float stepSize=2.*f*end/float(steps);
   float fade=high?1.:1.-smoothstep(390.,950.,distanceAlong);
   float a=1.-exp(-stepSize*fade*density*(high?.0016:.007)*smoothstep(6.,57.,distanceAlong));
   sum+=vec4(light,1.)*(1.-sum.a)*a;
   if(sum.a>.98)break;
  }
  gl_FragColor=sum;
 }`})
 scene.add(new T.Mesh(new T.PlaneGeometry(2,2),material))
 return {texture:target.texture,draw(cam,watch,size,dt){
  const scale=Math.min(.4,580/size.x)
  target.setSize(Math.max(1,Math.round(size.x*scale)),Math.max(1,Math.round(size.y*scale)))
  uniforms.clock.value+=dt
  uniforms.eye.value.copy(cam.position)
  uniforms.eye.value.z-=watch.offset||0
  uniforms.inverseVP.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse)
  if(watch.offset)uniforms.inverseVP.value.premultiply(new T.Matrix4().makeTranslation(0,0,-watch.offset))
  watch.lights.forEach((l,i)=>{
   uniforms.lamps.value[i].copy(l.origin)
   const axis=uniforms.axes.value[i]
   if(l.off)axis.set(0,0,0)
   else axis.subVectors(l.spot.target.position,l.origin).normalize()
  })
  renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,camera)
 }}
}
