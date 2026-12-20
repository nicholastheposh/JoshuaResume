// Advance a single visual clock for pilots, cameras and ordnance.
// Tick timestamps survive packet bursts and multiple simulation ticks per frame.
export function sample(frames,clock,dt){
 const end=frames.at(-1),goal=end.time-.08
 if(clock.time==null||Math.abs(clock.time-goal)>.3)clock.time=goal
 else{
  const drift=goal-(clock.time+dt)
  clock.time+=dt*(1+Math.max(-.12,Math.min(.12,drift*2)))
 }
 const time=clock.time
 let i=0
 while(i+1<frames.length&&frames[i+1].time<=time)i++
 const a=frames[i],b=frames[i+1]||a
 const t=b===a?0:Math.max(0,(time-a.time)/(b.time-a.time))
 const extra=Math.max(0,Math.min(.06,time-end.time))
 function pose(s,next){
  const out={...s}
  for(const key of ['x','y','z','vx','vy','vz','pitch','bank','dodge']){
   if(next&&Number.isFinite(next[key])&&Number.isFinite(s[key]))out[key]+=t*(next[key]-s[key])
  }
  if(next&&s.yaw!==undefined){
   const d=next.yaw-s.yaw
   out.yaw+=t*Math.atan2(Math.sin(d),Math.cos(d))
  }
  if(extra){out.x+=extra*s.vx;out.y+=extra*s.vy;out.z+=extra*s.vz}
  return out
 }
 const players=a.players.map(p=>{
  const next=b.players.find(q=>q.id===p.id&&q.life===p.life&&q.dead===p.dead)
  return {...p,state:pose(p.state,next?.state)}
 })
 const shots=a.shots.map(s=>pose(s,b.byId.get(s.id)))
 return {players,shots}
}
