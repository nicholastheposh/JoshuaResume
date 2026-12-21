import * as T from 'three'
import {bed,alpine} from './canyon.js'
import {elevation} from './range.js'

export function wreckage(root,raiders){
 const splash=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:0xd8ffff}),225*raiders.length)
 const ringGeometry=new T.RingGeometry(.92,1,48)
 const obj=new T.Object3D()
 splash.frustumCulled=false;splash.count=0;root.add(splash)
 for(const r of raiders){
 const ring=new T.Mesh(ringGeometry,new T.MeshBasicMaterial({color:0xd3ffff,side:T.DoubleSide,transparent:true,depthWrite:false}))
 ring.rotation.x=-Math.PI/2;ring.visible=false;root.add(ring);r.ring=ring
 }
 function tick(dt,onCrash){
 let n=0
 for(const r of raiders){
 if(r.hp>0)continue
 const hull=r.group.children[1]
 if(!r.crashed){
 r.fall+=dt
 if(r.drift){
 r.position.x+=dt*r.drift.x;r.position.z+=dt*r.drift.z
 r.drift.multiplyScalar(Math.exp(-dt*.66))
 }
 r.speed+=dt*17
 r.position.y-=r.speed*dt
 hull.rotation.z=Math.min(.48,r.fall*.18)
 hull.rotation.x=Math.min(.32,r.fall*.13)
 const surface=alpine?elevation(r.position.x,-r.position.z):bed(-r.position.z)
 const keel=r.position.y-(-hull.position.y+2.2+11*Math.sin(hull.rotation.x))*r.group.scale.y
 if(keel<=surface){
 r.crashed=true;r.position.y+=surface-keel
 r.ring.position.set(r.position.x,surface+.22,r.position.z)
 r.ring.visible=true
 onCrash(r.ring.position)
 }
 }else{
 r.age+=dt
 if(alpine){r.ring.visible=false;continue}
 const t=r.age
 const surface=r.ring.position.y-.22
 // Buoyancy damps the initial plunge, leaving a listing wreck.
 r.position.y=surface+11.65+Math.exp(-2*t)*(5.98*Math.cos(5*t)-3.8*Math.sin(5*t))
 hull.rotation.z=.47+.24*Math.sin(t*4)*Math.exp(-t)
 hull.rotation.x=.07+.25*Math.cos(t*4.8)*Math.exp(-1.6*t)
 r.ring.scale.setScalar(4+17*t)
 r.ring.material.opacity=Math.max(0,.84-t*.3)
 r.ring.visible=t<2.8
 if(t>2.5)continue
 for(let i=0;i<225;i++){
 const a=i*2.4,rad=2+t*(5+i%20)
 const h=t*(4+i%24)-12*t*t
 if(h<0)continue
 obj.position.set(r.position.x+Math.cos(a)*rad,surface+h,r.position.z+Math.sin(a)*rad)
 const size=.09+.28*(i%7)/6
 obj.rotation.z=-Math.cos(a)*t
 obj.scale.set(size,size*(1+Math.abs(4+i%24-24*t)*.16),size)
 obj.updateMatrix();splash.setMatrixAt(n++,obj.matrix)
 }
 }
 }
 splash.count=n;splash.instanceMatrix.needsUpdate=true
 }
 return {tick,reset(){splash.count=0
 for(const r of raiders){
 r.age=r.speed=0;r.crashed=r.ring.visible=false
 r.group.children[1].rotation.set(0,0,0)
 }
 }}
}

