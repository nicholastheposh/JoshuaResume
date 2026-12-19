// Shared stations for the armour plating and grind contact surface.
export function hullProfile(carrier){
 const length=carrier?99:60,beam=carrier?14.36:11.96,height=carrier?19.125:12.75
 const width=z=>beam-1.1*(z/length)**2
 return {length,beam,height,width}
}
export const profiles=[hullProfile(false),hullProfile(true)]
// Muzzle locations match the ten deck guns built in fleet.js.
export function deckMuzzles(){
 const {length:L,height:H}=profiles[0],unit=1.65
 return [-1,1].flatMap(s=>Array.from({length:5},(_,j)=>{
  const i=j-2
  return [s*4*unit,H+1.9*unit,i*L*.37-6*unit]
 }))
}
