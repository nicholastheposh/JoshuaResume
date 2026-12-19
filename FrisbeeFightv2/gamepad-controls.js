// Standard gamepad layout shared by Xbox-compatible controllers.
export const xbox={a:0,b:1,x:2,y:3,lb:4,rb:5,lt:6,rt:7,back:8,start:9,ls:10,rs:11,up:12,down:13,left:14,right:15}

export function stick(x=0,y=0,deadzone=.18){
 const length=Math.hypot(x,y)
 if(length<=deadzone)return {x:0,y:0,amount:0}
 const amount=Math.min(1,(length-deadzone)/(1-deadzone))
 return {x:x/length*amount,y:-y/length*amount,amount}
}

export function gamepadControls(){
 let previous=[],previousAim=false,previousNav=0,previousHorizontal=0,index=null
 return function poll(pads){
  const connected=Array.from(pads||[]).filter(p=>p&&p.connected!==false)
  const pad=connected.find(p=>p.index===index)||connected.find(p=>p.mapping==='standard')||connected[0]
  if(!pad){
   const disconnected=index!==null
   previous=[];previousAim=false;previousNav=previousHorizontal=0;index=null
   return {connected:false,disconnected}
  }
  if(index!==pad.index){previous=[];previousAim=false;previousNav=previousHorizontal=0;index=pad.index}
  const buttons=Array.from({length:17},(_,i)=>!!pad.buttons[i]?.pressed||(pad.buttons[i]?.value??0)>.35)
  const move=stick(...pad.axes.slice(0,2)),aim=stick(...pad.axes.slice(2,4))
  const aiming=aim.amount>.25
  const nav=buttons[xbox.up]||move.y>.65?-1:buttons[xbox.down]||move.y<-.65?1:0
  const horizontal=buttons[xbox.left]||move.x<-.65?-1:buttons[xbox.right]||move.x>.65?1:0
  const pressed=i=>buttons[i]&&!previous[i],released=i=>!buttons[i]&&!!previous[i]
  const result={connected:true,move,aim,aiming,aimPressed:aiming&&!previousAim,navPressed:nav!==previousNav?nav:0,horizontalPressed:horizontal!==previousHorizontal?horizontal:0,
   held:i=>buttons[i],pressed:buttons.map((_,i)=>pressed(i)),released:buttons.map((_,i)=>released(i)),
   active:buttons.some(Boolean)||move.amount>0||aim.amount>0}
  previous=buttons;previousAim=aiming;previousNav=nav;previousHorizontal=horizontal
  return result
 }
}
