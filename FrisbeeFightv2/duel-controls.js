import {alpine} from './canyon.js'
import {elevation} from './range.js'
import {Vector3} from 'three'
import {center,bed,shelf,wall,lakeAt} from './canyon.js'
import {platforms} from './weather.js'

export function motion(v,x,y,fallback){
 if(v.lengthSq()>1)return v.clone().normalize()
 if(x||y)return new Vector3(x,y,0).normalize()
 return fallback.normalize()
}

// Aiming changes the swing's direction within the disc's current momentum.
// Braking or coming to rest restores full directional control.
export function strikeDirection(velocity,aim){
 const direction=aim.clone().setZ(0).normalize()
 const speed=velocity.length()
 if(speed<2||!direction.lengthSq())return direction
 const heading=Math.atan2(velocity.y,velocity.x)
 const desired=Math.atan2(direction.y,direction.x)
 const delta=Math.atan2(Math.sin(desired-heading),Math.cos(desired-heading))
 const limit=Math.PI*(1-.68*Math.min(1,(speed-2)/13))
 const angle=heading+Math.max(-limit,Math.min(limit,delta))
 return new Vector3(Math.cos(angle),Math.sin(angle),0)
}

// Reconstruct both world paths from the moving duel plane.
export function obstructed(p,r,pilot,rival,cruise,hulls,raiders,dx,dy,lift=0,drift){
 for(const [disc,body] of [[p,pilot],[r,rival]]){
 for(let i=0;i<=5;i++){
 const t=i*.14,d=-disc.z+cruise*t
 const x=(dx??center(d))+disc.x+(body.v.x+(drift?.x??0))*t
 const y=(dy??(shelf(d)+24))+lift+disc.y+(body.v.y+(drift?.y??0))*t
 const h=y-(alpine?elevation(x,d):bed(d))
 if(d>=7000||h<1||x<wall(d,h,-1)+1||x>wall(d,h,1)-1)return true
 for(const o of hulls){
 const big=lakeAt(-o.z)!==undefined
 if(Math.abs(o.z+d)<(big?101:63)&&Math.abs(x-o.x)<(big?16:13)&&Math.abs(y-o.y)<(big?22:15))return true
 }
 for(const o of platforms)if(Math.abs(o.z+d)<22&&Math.abs(x-o.x)<4&&Math.abs(y-o.y)<12)return true
 for(const a of raiders){
 const o=a.position
 if(a.hp&&Math.abs(o.z+d)<21&&Math.abs(x-o.x)<11&&y>o.y-16&&y<o.y+9)return true
 }
 }
 }
 return false
}
