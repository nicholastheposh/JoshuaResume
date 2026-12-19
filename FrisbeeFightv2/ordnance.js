import * as T from 'three'
const colors={missile:0x66ffed,hostile:0xff4935,twin:0x7ffff7,scatter:0xffbf45,rail:0xc29bff,flak:0xff6531,orb:0xff4141}
const templates={}
const canvas=document.createElement('canvas')
canvas.width=canvas.height=64
const ctx=canvas.getContext('2d'),glow=ctx.createRadialGradient(32,32,0,32,32,32)
glow.addColorStop(0,'white');glow.addColorStop(.28,'#ffffff80');glow.addColorStop(1,'#ffffff00')
ctx.fillStyle=glow;ctx.fillRect(0,0,64,64)
const halo=new T.CanvasTexture(canvas)
function build(type){
 const group=new T.Group(),tint=colors[type]
 const solid=new T.MeshBasicMaterial({color:tint,toneMapped:false})
 const core=new T.MeshBasicMaterial({color:0xfff6da,toneMapped:false})
 const shell=new T.MeshStandardMaterial({color:0x415861,metalness:.52,roughness:.4})
 function add(geo,mat,z){
 const m=new T.Mesh(geo,mat)
 m.position.z=z;group.add(m);return m
 }
 const missile=type==='missile'||type==='hostile'
 if(missile){
 for(const [w,h] of [[4,4],[11,.55]]){
 const flare=new T.Sprite(new T.SpriteMaterial({map:halo,color:tint,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
 flare.position.z=-.86;flare.scale.set(w,h,1);group.add(flare)
 }
 add(new T.CylinderGeometry(.092,.118,.63,10).rotateX(Math.PI/2),shell,0)
 add(new T.ConeGeometry(.103,.25,10).rotateX(Math.PI/2),solid,.42)
 for(let i=0;i<4;i++){
 const a=i*Math.PI/2
 const fin=add(new T.BoxGeometry(.18,.033,.23),solid,-.23)
 fin.rotation.z=a;fin.position.x=.14*Math.cos(a);fin.position.y=.14*Math.sin(a)
 }
 add(new T.ConeGeometry(.102,.65,8).rotateX(-Math.PI/2),core,-.61)
 }else{
 const radius={rail:.12,scatter:.22,twin:.19,orb:.23,flak:.42}[type]
 const length={rail:3.4,scatter:.36,twin:.75,orb:.28,flak:.72}[type]
 add(new T.SphereGeometry(radius,10,8).scale(1,1,length/radius),type==='orb'?solid:core,0)
 if(type==='rail')for(let i of [-1,1])add(new T.BoxGeometry(.032,.032,5),solid,-1).position.x=i*.18
 }
 const light=new T.Sprite(new T.SpriteMaterial({map:halo,color:tint,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
 light.scale.setScalar(missile?1.38:type==='flak'?2.5:type==='rail'?1.65:1.48)
 light.position.z=missile?-.44:0;group.add(light)
 return group
}
export function projectile(type,origin){
 templates[type]??=build(type)
 const m=templates[type].clone()
 m.position.copy(origin);m.userData.type=type
 return m
}
export function trace(b,dt){
 const pos=b.m.position
 b.history??=[]
 const last=b.history.at(-1)
 if(!last||last.distanceToSquared(pos)>.006)b.history.push(pos.clone())
 if(b.history.length>(b.homing?32:b.damage===38?24:10))b.history.shift()
 if(last&&last.distanceToSquared(pos)>.00001)b.m.lookAt(pos.clone().multiplyScalar(2).sub(last))
 b.m.rotateZ(b.life*6)
}
export function trails(g,shots,project){
 g.save()
 g.lineCap='round';g.globalCompositeOperation='lighter'
 for(let b of shots){
 const list=b.history
 if(!list?.length)continue
 const type=b.m.userData.type
 g.strokeStyle='#'+(colors[type]??0xeaffff).toString(16).padStart(6,'0')
 let [x,y,z]=project(list[0])
 for(let i=1;i<list.length;i++){
 const [u,v,w]=project(list[i]),f=i/list.length
 if(z<1&&w<1&&z>0&&w>0){
 g.globalAlpha=f*.66;g.lineWidth=f*(b.homing?4.5:type==='rail'?6:2.6)
 g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
 }
 x=u;y=v;z=w
 }
 }
 g.restore()
}
