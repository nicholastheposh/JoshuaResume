// Time to reach a target travelling at constant velocity.
export function intercept(from,to,velocity,speed,skill=1){
 const offset=to.clone().sub(from)
 const a=speed*speed-velocity.lengthSq()*skill*skill,b=offset.dot(velocity)*skill
 const seconds=a>0?(b+Math.sqrt(b*b+a*offset.lengthSq()))/a:offset.length()/speed
 return {seconds,direction:offset.addScaledVector(velocity,seconds*skill).normalize()}
}
export const responseTime=.8
export function provoke(r){
 if(!r.close)r.alert=Math.max(r.alert,responseTime-.14)
 r.provoked=5
}
