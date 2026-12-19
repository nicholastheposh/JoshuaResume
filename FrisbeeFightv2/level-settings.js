const definitions={
 rarity:['Special Draft Frequency',1,.1,3,.1,'Controls how often multi-weapon drafts appear.'],
 lake:['Lake Downdraft',1,0,2,.05,'Scales the downward force over open water.'],
 bullets:['Bullet Speed Growth',20,0,50,1,'Percentage of base bullet speed added per level.'],
 barrage:['Frigate Recharge',25,3,90,1,'Seconds before a frigate can fire another triggered barrage.'],
 rockets:['Enemy Rocket Pace',1,.5,2,.05,'Scales fighter and pirate rocket travel speed.']
}
export const levelRows=definitions
export const levelRules=Object.fromEntries([1,2,3].map(n=>[n,Object.fromEntries(Object.entries(definitions).map(([k,v])=>[k,v[1]]))]))
try{const saved=JSON.parse(localStorage.discLevelRules||'{}');for(const n of [1,2,3])for(const k of Object.keys(definitions))if(Number.isFinite(saved[n]?.[k]))levelRules[n][k]=saved[n][k]}catch{}
export function saveLevelRules(){try{localStorage.discLevelRules=JSON.stringify(levelRules)}catch{}}
export function resetLevelRules(n){for(const [k,v] of Object.entries(definitions))levelRules[n][k]=v[1];saveLevelRules()}
