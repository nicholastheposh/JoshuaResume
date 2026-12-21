import * as T from 'three'
export function motionPips(){
 const history=new WeakMap()
 function sample(targets,dt){
  if(!(dt>0&&dt<.2))return
  for(const t of new Set(targets)){
   if(!t?.position||!(t.hp>0)||t.model?.visible===false||t.visible===false){if(t)history.delete(t);continue}
   const p=t.position,old=history.get(t)
   if(!old||old.p.distanceTo(p)>Math.max(30,dt*300)){
    history.set(t,{p:p.clone(),v:new T.Vector3()});continue
   }
   const measured=p.clone().sub(old.p).multiplyScalar(1/dt).clampLength(0,250)
   old.v.lerp(measured,1-Math.exp(-dt*12));old.p.copy(p)
  }
 }
 function predict(t,origin,speed){
  const v=history.get(t)?.v||new T.Vector3(),point=t.position.clone()
  let seconds=0
  for(let i=0;i<4;i++){
   seconds=Math.min(2,origin.distanceTo(point)/Math.max(1,speed))
   point.copy(t.position).addScaledVector(v,seconds)
  }
  return point
 }
 return {sample,predict}
}
