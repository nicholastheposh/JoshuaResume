// Each row defines a label, factory value, slider limits, increment and unit.
const ship={
 turn:['Hull turn rate',8,0,45,.5,'deg/s'],
 hull:['Hull damage taken',30,0,100,1,'%'],
 shield:['Shield strength',90,5,400,1],recharge:['Shield cooldown',4,.2,12,.1,'s'],
 lifeMin:['Min rocket lifetime',4,1,20,.1,'s'],lifeMax:['Max rocket lifetime',10,1,20,.1,'s'],
 blastRadius:['Rocket blast radius',28,2,100,1,'m'],
 speed:['Missile speed',58,20,220,1,'m/s'],damage:['Missile damage',12,1,55,1],
 reload:['Salvo reload',2.8,.4,10,.1,'s'],spacing:['Rocket interval',.09,.05,1,.01,'s'],
 salvo:['Rockets per salvo',12,1,12,1],drift:['Patrol speed',1,0,4,.05,'×']
}
const hunter={
 hp:['Health',28,1,300,1],reach:['Jump reach',30,5,90,1,'widths'],
 speed:['Pounce speed',152,60,320,1,'m/s'],climb:['Climb speed',83,10,180,1,'m/s'],
 slide:['Slide speed',108,10,220,1,'m/s'],angle:['View angle',30,5,120,1,'°'],
 snow:['Snowball speed',84,25,250,1,'m/s'],damage:['Snow damage',10,1,50,1],
 reload:['Throw cooldown',1.9,.1,6,.1,'s'],mud:['Brown snow speed',135,40,300,1,'m/s'],
 slam:['Grab throw',48,5,120,1,'m/s']
}
export const sheets={
 rewards:['Weapons','Reward amounts',{
 jet:['Ramjet speed bonus',20,1,60,1,'%'],slug:['Overdrive speed bonus',18,1,50,1,'%'],heavy:['Heavy round damage',15,1,50,1,'%'],
 frost:['Frost slow',36,1,85,1,'%'],thaw:['Frost duration',1.8,.2,5,.1,'s'],arc:['Arc damage',12,1,50,1],reach:['Arc range',58,10,100,1,'m'],chain:['Arc cooldown',.38,.1,2,.02,'s'],
 gust:['Wind impulse',16,1,40,1,'m/s'],pulse:['Gale cooldown',2,.5,5,.1,'s'],radius:['Gale radius',42,10,85,1,'m'],
 rack:['Boss rack reload saving',20,0,70,1,'%'],damage:['Weapon damage',12.5,0,50,.5,'%'],armor:['Damage reduction',9,0,50,1,'%'],engine:['Boost saving',10,0,50,1,'%'],lift:['Lift saving',10,0,50,1,'%'],reload:['Missile reload saving',10,0,50,1,'%'],focus:['Lance charge bonus',12.5,0,50,.5,'%'],twin:['Twin interval saving',10,0,50,1,'%'],scatter:['Scatter interval saving',10,0,50,1,'%'],strike:['Strike bonus',12.5,0,50,.5,'%'],side:['Horizontal reach',.75,0,4,.05],vert:['Vertical reach',.75,0,4,.05]
 }],
 flight:['Flight','Player disc',{
 mouse:['Mouse sensitivity',1,.1,3,.05,'×'],thrust:['Thrust',26,5,90,1,'m/s²'],top:['Top speed',78,35,160,1,'m/s'],strafe:['Strafe',39,5,110,1,'m/s²'],
 turn:['Steering response',2.65,.3,8,.05],roll:['Roll thrust',65,10,150,1,'m/s²'],
 gravity:['Gravity',16,4,36,.5,'m/s²'],aero:['Aerodynamic lift',1,.2,2,.01,'×'],drag:['Drag',1,.1,3,.05,'×'],
 boost:['Boost force',1,.2,3,.05,'×'],burn:['Boost drain',1,0,3,.05,'×'],
 rise:['Space lift',86,20,200,1,'m/s²'],cost:['Lift drain',18,0,40,.5,'/s'],dive:['Dive force',34,0,120,1,'m/s²'],
 damage:['Damage taken',1,0,3,.05,'×'],inv:['Hit protection',.64,0,3,.01,'s']
 }],
 terrain:['Flight','Grinding & lift',{
 wind:['Wind speed',1,0,3,.05,'×'],sink:['Lake downdraft',1,0,2,.05,'×'],snow:['Snow lift loss',42,0,90,1,'%'],accel:['Grind acceleration',17,0,50,1,'m/s²'],max:['Grind speed',68,25,140,1,'m/s'],jump:['Launch strength',1,.2,3,.05,'×'],
 frigateLift:['Frigate lift per second',13,0,40,1,'%'],frigateTime:['Frigate lift duration',2.5,.5,6,.1,'s'],refund:['Golden grind lift',18,0,100,1,'%'],goldSpeed:['Golden grind speed',61,30,120,1,'m/s'],goldWindow:['Golden launch window',.85,.2,2,.05,'s'],goldDrag:['Late grind speed loss',5,0,20,.5,'m/s²'],bounce:['Wall boost loss',10,0,100,1,'%'],
 low:['Canyon • weak',20,5,100,1,'%'],mid:['Canyon • medium',25,5,100,1,'%'],high:['Canyon • strong',30,5,100,1,'%'],
 mountain:['Mountain updraft',100,10,150,1,'%'],rescue:['Saviour launch',66.67,10,150,.01,'m/s']
 }],
 duel:['Flight','Pursuit & duels',{
 slow:['Pre-strike time scale',.34,.15,1,.01,'×'],carry:['Momentum retention',1.45,.5,2.2,.05,'×'],steer:['Movement force',1,.2,2,.05,'×'],spring:['Center pull',1,0,3,.05,'×'],swing:['Swing arc',1,0,2,.05,'×'],speed:['Attack speed',1,.5,2,.05,'×'],impact:['Collision impulse',1,.7,1.6,.05,'×'],
 stamina:['Strike cost',20,0,60,1],regen:['Strike recharge',5,1,25,1,'/s'],
 pursue:['Pursuit speed',66,25,130,1,'m/s'],dive:['Strike speed',88,35,170,1,'m/s'],height:['Dive advantage',18,5,70,1,'m'],
 dodge:['Dodge impulse',19,5,35,1],protect:['Dodge protection',.36,.05,1,.01,'s'],
 damage:['Melee power',1,.1,4,.05,'×'],counter:['Counter damage',120,5,300,1]
 }],
 twin:['Weapons','Twin shot',{speed:['Bullet speed',148,30,380,1,'m/s'],damage:['Bullet damage',4,1,45,1],reload:['Reload',.15,.04,1,.01,'s'],spread:['Separation',.022,0,.15,.001,'rad']}],
 scatter:['Weapons','Scattergun',{speed:['Pellet speed',148,30,380,1,'m/s'],damage:['Pellet damage',3.1,.1,16,.1],reload:['Reload',.6,.05,3,.01,'s'],count:['Pellets',12,2,32,1],spread:['Spread',.052,.005,.25,.001,'rad'],fall:['Falloff distance',154,20,500,1,'m']}],
 lance:['Weapons','Lance',{speed:['Bolt speed',1080,100,2000,5,'m/s'],base:['Tap damage',22,1,100,1],extra:['Charge bonus',62,0,220,1],charge:['Charge time',.65,.1,3,.05,'s'],reload:['Reload',.3,.05,2,.05,'s']}],
 missile:['Weapons','Missiles',{speed:['Missile speed',104,25,300,1,'m/s'],damage:['Impact damage',20,1,150,1],ship:['Balloon damage',28,1,180,1],reload:['Reload',1.9,.1,6,.05,'s'],lock:['First lock',.7,.05,2,.05,'s'],next:['Next lock',.5,.05,2,.05,'s'],delay:['Launch interval',.105,.02,.5,.005,'s'],range:['Lock range',680,80,1400,10,'m']}],
 skill:['Flight','Enemy skill',{
 scale:['Skill multiplier',1,0,2,.05,'×'],start:['Canyon start',26,0,100,1,'%'],pass:['Mountain start',88,0,100,1,'%'],city:['City approach',97,0,100,1,'%'],final:['City end',100,0,100,1,'%']
 }],
 fighter:['NPCs','Disc fighter',{
 attack:['Duel attack interval',1.15,.2,5,.05,'s'],step:['Duel movement',1,.2,2,.05,'×'],hp:['Base health',100,5,450,1],speed:['Cruise speed',44,5,120,1,'m/s'],turn:['Steering response',2.9,.2,8,.1],evade:['Dodge odds',1,0,2,.05,'×'],
 reload:['Volley reload',1.65,.2,6,.05,'s'],bullet:['Bullet speed',92,20,300,1,'m/s'],damage:['Bullet damage',9,1,50,1],
 missile:['Missile speed',145,20,260,1,'m/s'],impact:['Rocket damage',25,1,80,1],aim:['Aim prediction',1,0,1.5,.05,'×'],melee:['Melee power',1,.1,3,.05,'×']
 }],
 bomber:['NPCs','Bomber',{hp:['Health',80,5,500,1],speed:['Flyby speed',56,10,120,1,'m/s'],warning:['Bomber warning',2.4,1.2,5,.1,'s'],streams:['Fire trails',21,5,28,1],spread:['Fan width',1,.3,2,.05,'×'],fall:['Fall time',1.48,.5,3,.01,'s'],duration:['Burn time',3.65,1,8,.05,'s'],size:['Flame radius',1,.4,2,.05,'×'],smoke:['Smoke density',1,0,2,.05,'×'],liftRadius:['Thermal radius',43,10,100,1,'m'],thermal:['Fire updraft',145,20,220,5,'%'],fire:['Napalm damage',14,1,60,1],bomb:['Bomb damage',13,1,60,1],radius:['Blast radius',165,15,320,5,'m']}],
 pirate:['NPCs','Pirate airship',{hp:['Balloon health',56,5,500,1],...ship}],
 armored:['NPCs','Armored pirate',{...ship,hp:['Balloon health',168,5,700,1],speed:['Missile speed',78,20,260,1,'m/s'],lifeMin:['Min rocket lifetime',3,1,20,.1,'s'],lifeMax:['Max rocket lifetime',8,1,20,.1,'s'],blastRadius:['Rocket blast radius',38,2,100,1,'m'],plates:['Armor bands',8,0,11,1],pattern:['Plate layout',0,0,10,1],resist:['Plate reduction',55,0,95,1,'%']}],
 drone:['NPCs','Escort drone',{hp:['Health',4,1,120,1],speed:['Chase speed',47,5,130,1,'m/s'],reload:['Burst reload',2.7,.2,6,.1,'s'],bullet:['Bullet speed',82,20,240,1,'m/s'],damage:['Bullet damage',4,1,50,1]}],
 rammer:['NPCs','Melee fighter',{
 speed:['Rush speed',67,25,120,1,'m/s'],lead:['Intercept lead',.65,0,1,.05,'×'],skill:['Duel advantage',1.12,1,1.5,.01,'×']
 }],
 bike:['NPCs','Yeti outrider',{
 hp:['Health',34,5,180,1],speed:['Escape speed',19,6,45,1,'m/s'],range:['Keep distance',123,35,220,1,'m'],
 bullet:['Bolt speed',133,50,240,1,'m/s'],damage:['Bolt damage',5,1,30,1],reload:['Burst reload',2.1,.5,6,.1,'s']
 }],
 yeti:['NPCs','Mountain yeti',hunter],
 yellow:['NPCs','Golden yeti',{...hunter,reach:['Jump reach',48,5,90,1,'widths'],speed:['Pounce speed',198,60,350,1,'m/s']}],
 guard:['NPCs','Summit guard',{hp:['Health',145,5,800,1],reach:['Jump reach',72,10,130,1,'widths'],speed:['Pounce speed',235,60,400,1,'m/s'],turn:['Turning speed',2.3,.2,8,.1,'rad/s'],climb:['Ground speed',34,2,80,1,'m/s'],snow:['Snowball speed',112,20,280,1,'m/s'],damage:hunter.damage,mud:hunter.mud,slam:hunter.slam,reload:['Throw cooldown',.59,.1,3,.01,'s'],leap:['Team jump interval',1.84,.6,6,.01,'s']}],
 crown:['NPCs','The Crown',{hp:['Gun health',60,5,300,1],speed:['Shell speed',78,15,230,1,'m/s'],damage:['Shell damage',29,1,85,1],reload:['Gun reload',5,.5,10,.1,'s'],force:['Blast impulse',76,10,170,1,'m/s'],cool:['Blast cooldown',6,1,16,.5,'s'],radius:['Trigger radius',163,20,210,1,'m']}]
}
export const tune={},profiles={},active={}
export const defaults=id=>Object.fromEntries(Object.entries(sheets[id][2]).map(([key,row])=>[key,row[1]]))
const storageKey='frisbee.lab.1'
let saved={}
try{if(typeof window!=='undefined')saved=JSON.parse(localStorage.getItem(storageKey))||{}}catch{}
export function activate(id,i){
 active[id]=i
 tune[id]=profiles[id][i].values
}
function apply(saved){
for(const [id,[group,name,rows]] of Object.entries(sheets)){
 const list=saved.profiles?.[id]
 profiles[id]=[{name,values:defaults(id)}]
 if(Array.isArray(list))list.forEach((item,i)=>{
 if(!item||i&&group!=='NPCs')return
 const values=defaults(id)
 for(const [k,[,base,min,max]] of Object.entries(rows)){
 let n=item.values?.[k]
 if(id==='bike'&&n===82&&k==='range'&&saved.version<3)n=123
 if(id==='lance'&&!saved.version&&(k==='speed'&&n===540||k==='charge'&&n===.8))n=base
 values[k]=Number.isFinite(n)?n:base
 }
 profiles[id][i]={name:i?String(item.name).slice(0,36):name,values}
 })
 const i=saved.active?.[id]
 activate(id,Number.isInteger(i)&&profiles[id][i]?i:0)
}
}
apply(saved)
const bankKey='frisbee.presets.1'
export let bank=[]
try{
 if(typeof window!=='undefined'){
 bank=JSON.parse(localStorage.getItem(bankKey)||'[]')
 if(!Array.isArray(bank))bank=[]
 if(!bank.length&&saved.profiles)storePreset('Previous session')
 }
}catch{}
export function storePreset(name){
 const next=[{name,data:serialize()},...bank]
 localStorage.setItem(bankKey,JSON.stringify(next));bank=next
}
export function loadPreset(text){
 const data=JSON.parse(text)
 if(!data?.profiles?.flight?.[0]?.values||!data.active)throw Error('Invalid preset')
 for(const [id,items] of Object.entries(data.profiles)){
 if(!Object.hasOwn(sheets,id)||!Array.isArray(items)||items.some(i=>!i?.values))throw Error('Invalid sheet')
 }
 apply(data)
 return persist()
}
export function skillAt(progress,stage=1){
 const s=tune.skill,curve=[s.start,s.pass,s.city,s.final]
 const a=curve[stage-1]??100,b=curve[stage]??100
 return Math.min(1,(a+(b-a)*Math.min(1,Math.max(0,progress)))*s.scale/100)
}
export function serialize(){return JSON.stringify({version:3,profiles,active},null,2)}
export function persist(){
 try{localStorage.setItem(storageKey,serialize());return true}catch{return false}
}
export const variantName=(id,fallback)=>active[id]?profiles[id][active[id]].name.toUpperCase():fallback
export const species=a=>a.guard?'guard':a.yellow?'yellow':'yeti'

