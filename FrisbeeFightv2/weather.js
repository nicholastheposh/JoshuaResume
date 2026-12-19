import {tune} from './tuning.js'
import {elevation,grade,pathX} from './range.js'
import * as T from 'three'
import {routeSeed,alpine,lakes,lakeLength,center,shelf,width,ventCenter,vent,bed} from './canyon.js'
const {smoothstep}=T.MathUtils

export function snowfall(y,d,t,storm=0){
 const high=smoothstep(y,570,1190)
 return high*Math.max(storm*.75,smoothstep(Math.sin(d*.018+Math.sin(t*.45)*.4),.29,.9))
}

// Weather is seeded at run start. Re-entering a lake keeps the same prevailing wind.
export class Weather{
 constructor(random=Math.random){
 this.directions=lakes.map(()=>random()*Math.PI*2)
 this.used=new Set()
 this.t=0
 this.flow=new T.Vector3()
 }
 power(d){
 if(alpine)return tune.terrain.mountain/100
 const index=Math.round((d-100)/172)
 return tune.terrain[['low','mid','high'][((routeSeed||0)+index*2)%3]]/100
 }
 consume(p){
 const d=ventCenter(-p.z)
 if(this.used.has(d)||d<0||d>7000||(!alpine&&!vent(d)))return false
 const x=alpine?pathX(d):center(d)
 const y=alpine?elevation(x,d):bed(d)
 if(Math.abs(p.z+d)>17||Math.abs(x-p.x)>16||p.y-y>38||p.y-y<-.5)return false
 this.used.add(d)
 return this.power(d)
 }
 step(d,dt,p){
 this.t+=dt
 if(alpine&&p){
 const x=p.x,y=p.y,t=this.t
 const high=smoothstep(y,160,1820),ground=elevation(x,d)
 const gust=.5+.28*Math.sin(t*.75+d*.008)+.22*Math.cos(.029*x+t*1.7)
 const bearing=this.directions[0]+Math.sin(d*.0016+t*.15)*1.2
 const raw=6+high*12+gust*6
 let vx=raw*Math.sin(bearing),vz=-raw*Math.cos(bearing)
 const left=elevation(x-64,d),right=elevation(x+64,d)
 const front=elevation(x,d+64),back=elevation(x,d-64)
 const squeeze=smoothstep(Math.min(elevation(x-142,d),elevation(x+142,d))-y,-90,160)
 const near=1-smoothstep(y-ground,28,325)
 const gx=(right-left)/128,gz=(back-front)/128
 const uphill=vx*gx+vz*gz
 // Deflect the flow along ridges, lift on windward faces, sink in lee.
 const bend=uphill*near/(.35+gx*gx+gz*gz)
 vx-=gx*bend;vz-=gz*bend
 const channel=(pathX(d+30)-pathX(d-30))/60
 const jet=(9+8*squeeze)*smoothstep(d,0,320)*near
 vx+=jet*channel;vz-=jet
 const thermal=near*(6+gust*6+4*squeeze)
 const vy=T.MathUtils.clamp(thermal+uphill*near*.78,-6,23)
 this.flow.lerp(new T.Vector3(vx,vy,vz).multiplyScalar(tune.terrain.wind),1-Math.exp(-dt*3.8))
 this.storm=T.MathUtils.clamp(.11+high*(.46+.4*Math.sin(d*.005+t*.23))+.16*gust,0,1)
 return this.flow
 }
 const i=lakes.findIndex(l=>d>l-85&&d<l+lakeLength+85)
 const l=lakes[i]
 const exposure=i<0?0:smoothstep(d,l-85,l+45)*(1-smoothstep(d,l+lakeLength-45,l+lakeLength+85))
 const gust=Math.sin(this.t*1.36+d*.007)*.65+Math.cos(this.t*2.51)*.35
 let angle=.8*Math.sin(d*.016)+.6*gust
 if(i>=0){
 const turn=this.directions[i]-angle
 angle+=Math.atan2(Math.sin(turn),Math.cos(turn))*exposure
 }
 const speed=(3+gust+exposure*(17+gust*4))*tune.terrain.wind
 this.flow.set(Math.sin(angle)*speed,0,-Math.cos(angle)*speed)
 return this.flow
 }
}

export function windLines(scene,root){
 // Rising chevrons mark the lift corridor, including above the waterfall lips.
 const markers=new T.InstancedMesh(new T.BoxGeometry(2.4,.15,.15),new T.MeshBasicMaterial({color:0x8bffef,transparent:true,opacity:.69,depthWrite:false}),96)
 markers.frustumCulled=false;root.add(markers)
 const piece=new T.Object3D()
 const n=100
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=32
 const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(128,32)
 for(let y=0;y<32;y++)for(let x=0;x<128;x++){
 const i=(y*128+x)*4,u=(x-63.5)/63.5,v=(y-15.5)/15.5
 pixels.data.set([219,244,255,Math.round(255*Math.exp(-4*u*u-5*v*v)*(1-u*u)*(1-v*v))],i)
 }
 ctx.putImageData(pixels,0,0)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const wisps=Array.from({length:n},()=>{
 const m=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,opacity:.1}))
 scene.add(m);m.frustumCulled=false;return m
 })
 const offset=new T.Vector3()
 const wrap=(x,k)=>x-k*Math.floor(x/k+.5)
 return (p,weather,enabled,dt)=>{
 markers.visible=root.visible;for(const m of wisps)m.visible=root.visible&&enabled
 if(!root.visible)return
 let count=0
 for(let j=-1;j<=2;j++){
 const d=ventCenter(-p.z)+j*172
 if(weather.used.has(d)||d<0||d>7000||!alpine&&!vent(d))continue
 const floor=(alpine?elevation(pathX(d),d):bed(d))+1,height=37
 const strength=weather.power(d),rows=alpine?6:Math.min(6,Math.max(2,Math.round(strength*20)-1))
 for(let i=0;i<rows;i++){
 const u=(i/rows+weather.t*(5+strength*6)/height)%1
 for(const side of [-1,1])for(const wing of [-1,1]){
 piece.position.set((alpine?pathX(d):center(d))+side*14+wing,floor+u*height,-d)
 piece.rotation.z=-wing*.5;piece.updateMatrix()
 markers.setMatrixAt(count++,piece.matrix)
 }
 }
 }
 markers.count=count;markers.instanceMatrix.needsUpdate=true
 if(!enabled)return
 const flow=weather.flow,speed=flow.length()
 offset.addScaledVector(flow,dt)
 const strength=smoothstep(speed,3,24)
 const angle=Math.atan2(flow.y,flow.x)
 for(let i=0;i<n;i++){
 const m=wisps[i];m.visible=enabled&&speed>1
 const x=p.x+wrap(i*129.36+offset.x-p.x,88)
 const y=p.y+wrap(i*56.27+Math.sin(i+weather.t)-p.y,42)
 const z=p.z+wrap(i*107.71+offset.z-p.z,106)
 m.position.set(x,y,z)
 m.scale.set((5+i%7)*(.5+strength),.42+i%4*.13,1)
 m.material.rotation=angle+.12*Math.sin(i)
 m.material.opacity=(.045+.13*strength)*(.55+.45*Math.sin(i+weather.t*2)**2)
 }
 }
}

// An independent slab well inside the narrows, or off the main carrier lane.
export const platforms=[]
export function placePlatforms(){
 const [a,b,c]=lakes
 const stops=[274,520,a+105,a+380,a+660,2290,2800,b+70,b+390,b+680,4590,4980,5540,c+110,c+360,6860]
 stops.forEach((d,i)=>{
 const side=i%2?1:-1
 let clearance=Infinity
 for(let z=d-22;z<=d+22;z+=2)clearance=Math.min(clearance,width(z)+side*(center(z)-center(d)))
 const x=center(d)+side*Math.min(82,Math.max(14,clearance-29))
 const p=platforms[i]??=new T.Vector3()
 p.set(x,shelf(d)+45+i%3*11,-d)
 p.platform=true
 return p
})

}
placePlatforms()
