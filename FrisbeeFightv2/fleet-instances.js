import * as T from 'three'

// Keep individual transforms for targeting and wrecks. Only the shared
// rigid parts are submitted to the renderer, once per material.
export function fleetInstances(parent,template,units,radius){
 const parts=template.children.map(part=>{
 part.updateMatrix()
 const mesh=new T.InstancedMesh(part.geometry,part.material,units.length)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.count=0
 parent.add(mesh)
 return {mesh,local:part.matrix}
 })
 const matrix=new T.Matrix4(),sphere=new T.Sphere()
 return view=>{
 let count=0
 for(const {model} of units){
 if(!model.visible)continue
 sphere.center.copy(model.position)
 sphere.radius=radius*model.scale.x
 if(!view.intersectsSphere(sphere))continue
 model.updateMatrix()
 for(const {mesh,local} of parts)mesh.setMatrixAt(count,matrix.multiplyMatrices(model.matrix,local))
 count++
 }
 for(const {mesh} of parts){
 mesh.visible=count>0;mesh.count=count
 if(!count)continue
 mesh.instanceMatrix.needsUpdate=true
 mesh.computeBoundingSphere()
 }
 }
}
