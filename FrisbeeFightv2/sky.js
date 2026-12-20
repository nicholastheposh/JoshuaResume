import * as T from 'three'

// Sun, layered haze and wind-swept clouds evaluated in view direction.
export function atmosphere(scene){
 const material=new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{night:{value:0},clock:{value:0},storm:{value:0}},
 vertexShader:`varying vec3 ray;
 void main(){
 ray=position;
 gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
 gl_Position.z=gl_Position.w;
 }`,
 fragmentShader:`varying vec3 ray;
 uniform float clock,storm,night;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){
 vec2 a=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
 }
 float clouds(vec2 p){
 float n=0.;
 for(int i=0;i<5;i++){n+=noise(p)*(.52/exp2(float(i)));p=mat2(1.7,1.16,-1.16,1.7)*p+2.;}
 return n;
 }
 void main(){
 vec3 v=normalize(ray),sun=normalize(vec3(-.34,.39,-1.));
 float light=max(0.,dot(v,sun)),h=max(v.y,0.);
 vec3 sky=mix(vec3(1.,.75,.47),vec3(.075,.28,.49),smoothstep(.0,.67,h));
 sky+=vec3(1.,.69,.32)*(.46*pow(light,14.)+1.5*pow(light,420.)+2.*smoothstep(.9985,.999,light));
 vec2 uv=v.xz/(h+.055)*1.6+vec2(clock*.014,0.);
 float n=clouds(uv);
 float density=smoothstep(.45,.59,n)*smoothstep(.015,.21,h);
 vec3 cloud=mix(vec3(.42,.5,.55),vec3(1.,.91,.72),smoothstep(.44,.69,n+(.5-clouds(uv+.115))*.4));
 sky=mix(sky,cloud+vec3(.7,.45,.24)*pow(light,7.),density);
 if(night>.5){
  vec3 dusk=mix(vec3(.078,.091,.33),vec3(.016,.014,.164),smoothstep(0.,.5,h));
  float moon=max(dot(v,normalize(vec3(.3,.46,-1.))),0.);
  vec3 cell=floor(v*340.);
  float stars=step(.997,fract(sin(dot(cell,vec3(8.42,21.57,37.1)))*39582.));
  sky=dusk+vec3(.3,.44,.8)*pow(moon,92.)+vec3(.96,.95,.84)*smoothstep(.998,.9984,moon)+stars*.52*smoothstep(.08,.6,h);
  sky=mix(sky,vec3(.055,.082,.35),density*.42);
 }
 gl_FragColor=vec4(mix(sky,sky*vec3(.25,.32,.45),storm),1.);
 #include <colorspace_fragment>
 }`
 })
 const sky=new T.Mesh(new T.SphereGeometry(1,32,16),material)
 sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky)
 return (clock,storm,night=false)=>{material.uniforms.night.value=+night;material.uniforms.clock.value=clock;material.uniforms.storm.value=storm}
}
