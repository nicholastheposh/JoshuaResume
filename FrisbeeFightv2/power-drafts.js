import * as T from 'three'
import {alpine,center,bed,shelf} from './canyon.js'
import {elevation,pathX} from './range.js'
import {levelRules} from './level-settings.js'
const V=T.Vector3
export function powerDrafts(scene){
 const root=new T.Group(),drafts=[]
 scene.add(root)
 // One open cylinder per thermal. Helical streamers and traveling
 // chevrons share the same phase and accelerate with the actual launch.
 const beam=new T.CylinderGeometry(13,17,1,48,1,true)
 const colors={salvo:0xff7859,wings:0x87edff,multi:0xdf84ff,normal:0x55edc6}
 function column(){
 const material=new T.ShaderMaterial({
 transparent:true,side:T.DoubleSide,depthWrite:false,
 uniforms:{clock:{value:0},power:{value:1},tint:{value:new T.Color()}},
 vertexShader:`varying vec2 coord;
 void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 coord;uniform float power,clock;uniform vec3 tint;
 void main(){
 float y=coord.y, t=clock*(0.34+0.38*power);
 float u=coord.x*8.;
 float helix=fract(u*.5-y*1.55+t);
 float stream=smoothstep(.68,1.,helix);
 float tip=abs(fract(u)-.5);
 float stripe=abs(fract(y*3.0-t+tip*.54)-.5);
 float chevron=(1.-smoothstep(.027,.052,stripe))*(1.-smoothstep(.29,.38,tip));
 float edge=smoothstep(0.,.12,y)*(1.-smoothstep(.78,1.,y));
 float alpha=edge*(.055+stream*.32+chevron*.82)*(.66+.34*power);
 gl_FragColor=vec4(mix(tint,vec3(1.),chevron*.46),alpha);
 #include <colorspace_fragment>
 }`
 })
 const m=new T.Mesh(beam,material);root.add(m);m.visible=false
 return m
 }
 function show(m,color,h,strength){
 m.scale.y=h;m.visible=true
 m.material.uniforms.tint.value.setHex(color)
 m.material.uniforms.power.value=Math.min(2,strength)
 }
 const normals=Array.from({length:12},column)
 const gem=new T.OctahedronGeometry(2.3),halo=new T.TorusGeometry(4,.21,6,32)
 for(let i=0;i<12;i++){
 const group=new T.Group(),beam=column(),finish=new T.MeshBasicMaterial({toneMapped:false})
 const jewel=new T.Mesh(gem,finish),orbit=new T.Mesh(halo,finish)
 jewel.scale.y=1.6;jewel.add(orbit);group.add(beam,jewel);root.add(group)
 group.visible=false;drafts.push({group,beam,jewel,position:group.position,used:true})
 }
 let stage,city,active=false
 const used=new Set()
 const wings=new T.Group()
 const feathers=new T.MeshBasicMaterial({color:0xeaffff,transparent:true,opacity:.83,toneMapped:false,side:T.DoubleSide})
 for(const side of [-1,1])for(let i=0;i<8;i++){
 const shape=new T.Shape()
 shape.moveTo(0,0);shape.quadraticCurveTo(side*(.9+i*.09),.25,side*(1.7-i*.1),-.65-i*.08)
 shape.quadraticCurveTo(side*.6,-.12,0,-.18);shape.closePath()
 const m=new T.Mesh(new T.ShapeGeometry(shape),feathers)
 m.position.set(side*.28,0,.2-i*.075);m.rotation.x=-Math.PI*.44;wings.add(m)
 }
 // Wing orientation follows the flight direction independently of spinning disc.
 scene.add(wings);wings.visible=false
 function reset(n,layout){
 stage=n;city=layout;active=true;used.clear()
 const cfg=levelRules[n],count=Math.min(12,Math.floor([0,1.25,3.35,6.25][n]*cfg.rarity+Math.random()))
 const kinds=['multi','wings','salvo'],offset=Math.floor(Math.random()*3)
 for(const [i,d] of drafts.entries()){
 d.used=i>=count;d.group.visible=!d.used
 if(d.used)continue
 d.kind=kinds[(offset+i)%3];d.color=colors[d.kind]
 d.strength=(.87+n*.17+Math.random()*.22)*cfg.draft
 d.bonus=Math.max(.85,d.strength)
 const z=-(stage===3?280:590)-(i+.25+Math.random()*.5)*(stage===3?2160:5860)/count
 const x=stage===3?0:alpine?pathX(-z):center(-z)
 const y=stage===3?city.rise(z)+62:alpine?elevation(x,-z)+(d.kind==='multi'?169:90):shelf(-z)+(d.kind==='multi'?132:50)
 d.position.set(x,y,z)
 d.jewel.material.color.setHex(d.color)
 show(d.beam,d.color,68,d.strength)
 }
 wings.visible=false
 }
 function tick(p,air,time,activate,launch=()=>{}){
 if(!active)return
 const cfg=levelRules[stage],weather=air.weather
 for(const [i,m] of normals.entries()){
 const d=(stage===3?Math.round(-p.z/cfg.spacing)*cfg.spacing:weather.center(-p.z))+(i-4)*cfg.spacing
 m.visible=stage===3?d>0&&d<2850&&!used.has(d):weather.available(d)
 if(!m.visible)continue
 const x=stage===3?0:alpine?pathX(d):center(d)
 const y=stage===3?city.rise(-d)+38:alpine?elevation(x,d)+19:bed(d)+19
 const strength=stage===3?.78*cfg.draft:weather.power(d)
 show(m,colors.normal,38,strength)
 m.position.set(x,y,-d);m.material.uniforms.clock.value=time
 if(stage===3&&Math.abs(p.y-y)<19&&Math.hypot(p.x-x,p.z+d)<16){
 used.add(d);m.visible=false;launch(strength)
 }
 }
 for(const d of drafts){
 if(d.used)continue
 d.jewel.rotation.set(.35*Math.sin(time*2),time*1.5,.45)
 d.jewel.position.y=1.45*Math.sin(time*2)
 d.beam.material.uniforms.clock.value=time
 if(Math.hypot(p.x-d.position.x,p.z-d.position.z)<17&&Math.abs(p.y-d.position.y)<35){
 d.used=true;d.group.visible=false
 launch(Math.max(.32,d.strength*[0,.34,.75,.85][stage]))
 activate(d.kind,d.bonus)
 }
 }
 }
 function draw(air,p){
 wings.visible=air.wings>0
 if(wings.visible){
 wings.position.copy(p);wings.quaternion.setFromUnitVectors(new V(0,0,-1),air.aim)
 }
 }
 function clear(){active=false;for(const m of normals)m.visible=false;for(const d of drafts)d.group.visible=false;wings.visible=false}
 function arenaDraw(layout,air,p,time){
  let normal=0,special=0
  for(const d of layout){
   const angel=d.kind==='wings',item=angel?drafts[special++]:null
   const m=angel?item.beam:normals[normal++]
   const group=angel?item.group:m
   group.visible=!(angel?air.wingCD:air.draftCD)
   if(!group.visible)continue
   group.position.copy(d)
   show(m,colors[d.kind],angel?70:84,angel?1.15:.78)
   m.material.uniforms.clock.value=time
   if(item){
    item.jewel.material.color.setHex(colors.wings)
    item.jewel.rotation.set(.35*Math.sin(time*2),time*1.5,.45)
    item.jewel.position.y=Math.sin(time*2)*1.45
   }
  }
  draw(air,p)
 }
 return {drafts,reset,tick,draw,clear,arenaDraw,wings}
}
