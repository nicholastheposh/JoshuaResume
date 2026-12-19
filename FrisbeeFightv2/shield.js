import {tune} from './tuning.js'
import * as T from 'three'
const pole=new T.Vector3(0,1,0)
export function autoShield(r){
 const field=new T.Group(),cap=new T.Group()
 field.scale.set(9.4,9.4,21.4);field.add(cap);r.group.add(field)
 const skin=new T.MeshBasicMaterial({color:0x36eaff,transparent:true,opacity:.23,depthWrite:false,side:T.DoubleSide})
 const edge=new T.MeshBasicMaterial({color:0x7fffff,toneMapped:false,transparent:true,opacity:.85,depthWrite:false})
 cap.add(new T.Mesh(new T.SphereGeometry(1,32,14,0,Math.PI*2,0,1.18),skin))
 for(const a of [.36,.72,1.18]){
 const loop=new T.Mesh(new T.TorusGeometry(Math.sin(a),a===1.18?.019:.006,5,40),edge)
 loop.rotation.x=Math.PI/2;loop.position.y=Math.cos(a);cap.add(loop)
 }
 const direction=new T.Vector3(),bearing=new T.Vector3()
 let age=0,hp=0,cool=0
 function orient(){
 direction.copy(bearing).applyQuaternion(r.group.quaternion.clone().invert()).divide(field.scale).normalize()
 cap.quaternion.setFromUnitVectors(pole,direction)
 }
 return {
 reset(){age=hp=cool=0;field.visible=false},
 tick(dt){
 cool=Math.max(0,cool-dt)
 if(age>0){
 orient()
 }
 if(age>0)age+=dt
 field.visible=age>0&&r.hp>0
 skin.opacity=.21+.06*Math.sin(8*age)
 },
 blocks(origin,damage=0,lance=false){
 if(cool>0)return false
 const cfg=r.kit?.visible?tune.armored:tune.pirate
 const world=origin.clone().sub(r.position).normalize()
 const from=world.clone().applyQuaternion(r.group.quaternion.clone().invert()).divide(field.scale).normalize()
 if(age>0){
 orient()
 if(direction.dot(from)<=Math.cos(1.18))return false
 hp=lance?0:Math.max(0,hp-damage)
 if(!hp){age=0;cool=cfg.recharge;field.visible=false}
 return true
 }
 r.opened=true;hp=cfg.shield;age=6;bearing.copy(world);direction.copy(from);cap.quaternion.setFromUnitVectors(pole,direction)
 field.visible=true
 return false
 },
 get active(){return age>0},get hp(){return hp}
 }
}
