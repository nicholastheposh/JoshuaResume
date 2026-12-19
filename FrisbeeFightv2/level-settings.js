const definitions={
 width:['Canyon Width',1,.85,1.8,.05,'Clearance between canyon walls on the next launch.',1],
 bends:['River Bends',1,.4,1.3,.05,'Lateral travel of river bends on the next launch.',1],
 peaks:['Mountain Height',1,.6,1.6,.05,'Peak height above the valley floor on the next ascent.',2],
 valley:['Valley Width',1,.8,2,.05,'Width of the safe pass between peaks on the next ascent.',2],
 districts:['Tower Clusters',3,2,5,1,'Number of tall districts separated by low neighborhoods on the next visit.',3],
 curves:['Road Curvature',1,.35,1.3,.05,'Scales bends in elevated roads on the next visit.',3],
 assistance:['Retry Assist %',5,0,10,1,'Damage and lift savings per repeat death in the same area, capped at 25%. Set to zero to disable.'],

 defense:['Boss Interception %',67,0,90,1,'Expected missile losses at full lock range. Move closer or use faster rockets to penetrate.'],
 warhead:['Boss Missile Damage %',82,40,100,1,'Fraction of normal missile damage that gets through boss armor.'],
 confusion:['Dodge Radius',90,25,150,5,'Meters within which dodging deflects incoming missiles. Closer rockets turn farther.'],
 rarity:['Power-up Frequency',1,0,2,.1,'Scales rare pickups per route on restart. Canyon has about 1, mountains 3, city 6.'],
 draft:['Updraft Strength',1,.65,1.6,.05,'Adjusts launch speed for ordinary and powered columns.'],
 spacing:['Updraft Spacing',172,110,320,2,'Distance in meters between normal thermals.'],
 drifts:['Snowdrift Count',9,0,20,1,'Moving ice clouds along the high pass. Their dense cores reduce lift.',2],
 motion:['Drift Speed',1,.25,2,.05,'Scales the sweeping movement of snow banks across the pass.',2],
 whiteout:['Drift Intensity',1,.5,1.4,.05,'Scales how much snow enters your slipstream inside each moving bank.',2],
 lake:['Lake Downdraft',1,0,2,.05,'Scales the downward force over open water.',1],
 bullets:['Bullet Speed Growth',20,0,50,1,'Percentage of base bullet speed added per level.'],
 barrage:['Frigate Recharge',25,3,90,1,'Seconds before a frigate can fire another triggered barrage.',[1,2]],
 rockets:['Enemy Rocket Pace',1,.5,2,.05,'Scales fighter and pirate rocket travel speed.']
}
export const levelRows=definitions
export const levelRules=Object.fromEntries([1,2,3].map(n=>[n,Object.fromEntries(Object.entries(definitions).map(([k,v])=>[k,v[1]]))]))
try{const saved=JSON.parse(localStorage.discLevelRules||'{}');for(const n of [1,2,3])for(const k of Object.keys(definitions))if(Number.isFinite(saved[n]?.[k]))levelRules[n][k]=saved[n][k]}catch{}
export function saveLevelRules(){try{localStorage.discLevelRules=JSON.stringify(levelRules)}catch{}}
export function resetLevelRules(n){for(const [k,v] of Object.entries(definitions))levelRules[n][k]=v[1];saveLevelRules()}

// Retry help belongs to a run. Fade across sector boundaries instead of
// changing the handling abruptly at a checkpoint.
export function retryHistory(){
 const losses=new Map()
 function record(stage,z){
  const key=stage+'/'+Math.round(z/(stage===3?300:600))
  losses.set(key,(losses.get(key)||0)+1)
 }
 function benefit(stage,z){
  const u=z/(stage===3?300:600),k=Math.round(u)
  let weight=0
  for(let i=k-1;i<=k+1;i++){
   const count=losses.get(stage+'/'+i)||0
   weight=Math.max(weight,(count-1)*Math.min(1,1.5-Math.abs(u-i)))
  }
  return Math.min(.25,weight*levelRules[stage].assistance/100)
 }
 return {record,benefit,clear:()=>losses.clear()}
}
