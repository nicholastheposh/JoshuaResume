import * as T from 'three'
import {atmosphere} from './sky.js'
export function lighting(renderer,scene,sun){
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.08
 sun.position.set(-81,207,-69)
 const dome=new T.Scene()
 atmosphere(dome)(0,0)
 const hdr=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType})
 new T.CubeCamera(.1,10,hdr).update(renderer,dome)
 const filter=new T.PMREMGenerator(renderer)
 scene.environment=filter.fromCubemap(hdr.texture).texture
 scene.environmentIntensity=.68
 filter.dispose();hdr.dispose()
}
