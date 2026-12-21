import {Vector3,Ray,Box3} from 'three'
import {tune} from './tuning.js'

// Spread gaps between plates and stagger the weak spots from ship to ship.
export function covered(band,ship,cfg=tune.armored){
 return ((band*7+ship*3+cfg.pattern)%11)<cfg.plates
}
export function fitPlates(kit,ship,cfg=tune.armored){
 for(const part of kit.children)if(part.userData.band!==undefined)
 part.visible=covered(part.userData.band,ship,cfg)
}
const box=new Box3(),ray=new Ray(),end=new Vector3(),point=new Vector3()
export function hullContact(r,from,to,extra){
 const pivot=r.group.children[1]
 const scale=r.group.scale.x
 const inverse=r.group.quaternion.clone().invert()
 const local=v=>v.sub(r.position).applyQuaternion(inverse).divideScalar(scale).sub(pivot.position)
 local(ray.origin.copy(from));local(end.copy(to))
 const length=end.distanceTo(ray.origin)
 ray.direction.subVectors(end,ray.origin).normalize()
 let nearest=Infinity
 for(const bridge of [false,true]){
 if(bridge){box.min.set(-2.9,.55,1.4);box.max.set(2.9,3.65,10.6)}
 else{box.min.set(-3.56,-2.1,-12);box.max.set(3.56,2.1,12)}
 box.expandByScalar(extra/scale)
 if(box.containsPoint(ray.origin))return from.clone()
 if(ray.intersectBox(box,point))nearest=Math.min(nearest,point.distanceTo(ray.origin))
 }
 return nearest<=length?from.clone().lerp(to,nearest/length):null
}
