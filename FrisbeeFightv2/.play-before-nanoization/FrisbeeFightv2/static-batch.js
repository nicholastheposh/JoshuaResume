import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
// Merge siblings in local space so rotor pivots remain animated.
export function batchParts(parent){
 const groups=new Map()
 for(const part of [...parent.children]){
 if(!part.isMesh||part.material.transparent||part.userData.band!==undefined)continue
 if(!groups.has(part.material))groups.set(part.material,[])
 part.updateMatrix()
 groups.get(part.material).push(part.geometry.applyMatrix4(part.matrix))
 parent.remove(part)
 }
 for(const [mat,list] of groups)parent.add(new T.Mesh(list.length===1?list[0]:mergeGeometries(list),mat))
}
