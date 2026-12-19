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
