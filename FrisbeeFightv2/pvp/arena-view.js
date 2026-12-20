import {canyonLand} from './canyon-route.js'
import * as T from 'three'
import {citadel} from '../city.js'
import {nightWatch} from '../night-watch.js'
import {powerDrafts} from '../power-drafts.js'
import {warship} from '../fleet.js'
import {canopy} from '../mountains.js'
import {cityOffset} from './shared.js'

export function arenaView(scene,world){
 const night=world.map==='gothic',powers=powerDrafts(scene)
 let town,lights
 const shift=new T.Matrix4().makeTranslation(0,0,cityOffset)
 const eye=new T.Vector3(),projection=new T.Matrix4(),frustum=new T.Frustum()
 if(world.city){
  town=citadel(scene,world.seed||1,night,'view')
  town.root.position.z=cityOffset
  scene.fog.color.setHex(night?0x414e91:0x95bcdc)
  scene.fog.density=.00104
  if(night){
   lights=nightWatch(town.root,town,false)
   lights.offset=cityOffset
   scene.environmentIntensity=.14
  }
 }else if(world.map==='canyon'){
  // Reuse the campaign's sandstone, water, strata and waterfall meshes.
  canyonLand(scene,world.seed)
  const hull=warship()
  for(const site of world.frigates){
   const m=hull.clone();m.position.copy(site);scene.add(m)
  }
  scene.fog.color.setHex(0xe9c49e)
 }else{
  const trees=new T.InstancedMesh(canopy(4,10,4),new T.MeshLambertMaterial({color:0x234956}),500)
  const snow=new T.InstancedMesh(canopy(3.65,9,5),new T.MeshLambertMaterial({color:0xddefff}),500)
  let count=0
  for(let i=0;i<950&&count<500;i++){
   const x=740*Math.sin(world.seed+i*17.2),z=740*Math.cos(i*5.61),y=world.height(x,z)
   if(y>world.base+103||world.normal(x,z).y<.91)continue
   const m=new T.Matrix4().makeTranslation(x,y-1,z)
   trees.setMatrixAt(count,m);snow.setMatrixAt(count++,m)
  }
  trees.count=snow.count=count;scene.add(trees,snow)
 }
 const others=new Map()
 return {night,lights,draw(cam,view,p,players,watched,time,dt){
  if(town){
   eye.copy(cam.position);eye.z-=cityOffset
   projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).multiply(shift)
   town.visibility(eye,frustum.setFromProjectionMatrix(projection))
   lights?.tick(null,dt)
  }
  const direction=s=>new T.Vector3(Math.sin(s.yaw)*Math.cos(s.pitch),Math.sin(s.pitch),-Math.cos(s.yaw)*Math.cos(s.pitch))
  powers.arenaDraw(world.drafts,{...view,aim:direction(view)},p,time)
  for(const m of others.values())m.visible=false
  for(const pilot of players){
   if(pilot.id===watched||pilot.dead||!pilot.state.wings)continue
   let m=others.get(pilot.id)
   if(!m){m=powers.wings.clone();scene.add(m);others.set(pilot.id,m)}
   m.visible=true;m.position.copy(pilot.state)
   m.quaternion.setFromUnitVectors(new T.Vector3(0,0,-1),direction(pilot.state))
  }
 }}
}
