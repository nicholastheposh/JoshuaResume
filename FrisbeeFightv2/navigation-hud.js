const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export function compass(g,W,H,p,yaw,enemies,time){
 const width=Math.min(420,W*.47)
 for(let rear=0;rear<2;rear++){
 const y=rear?H-116:105
 const project=a=>Math.sin(a)*width/2
 g.save();g.translate(W/2,y)
 for(const e of enemies){
 if(!e?.position||!(e.hp>0))continue
 const dx=e.position.x-p.x,dz=e.position.z-p.z,d=Math.hypot(dx,dz)
 if(d<1||d>1600)continue
 let a=wrap(Math.atan2(dx,-dz)-yaw)
 if((Math.abs(a)>Math.PI/2)!==!!rear)continue
 if(rear)a=wrap(a-Math.PI)
 const x=project(a),heat=Math.max(.16,1-d/1800)
 g.fillStyle='rgba(255,100,55,'+(.35+.6*heat)+')'
 g.fillRect(x-2,-5-heat*13,4,6+heat*13)
 }
 for(let deg=0;deg<360;deg+=5){
 const a=wrap(deg*Math.PI/180-yaw-(rear?Math.PI:0))
 if(Math.abs(a)>Math.PI/2)continue
 const x=project(a),major=deg%30===0
 g.beginPath();g.moveTo(x,0);g.lineTo(x,major?9:4)
 g.strokeStyle='#101820';g.lineWidth=3;g.stroke()
 g.strokeStyle='white';g.lineWidth=1;g.stroke()
 if(major&&Math.abs(a)<1.53){
 g.font='bold 12px monospace';g.textAlign='center'
 g.strokeStyle='#101820';g.lineWidth=3;g.fillStyle='white'
 g.strokeText(deg+'°',x,21);g.fillText(deg+'°',x,21)
 }
 }
 g.fillStyle='#ffe0a0';g.beginPath();g.moveTo(-5,-11);g.lineTo(5,-11);g.lineTo(0,-4);g.fill()
 g.font='bold 11px monospace';g.textAlign='center';g.strokeStyle='#101820';g.lineWidth=3
 g.strokeText(rear?'REAR':'FWD',0,-16);g.fillStyle='white';g.fillText(rear?'REAR':'FWD',0,-16)
 g.restore()
 }
}
export function grindDial(g,x,y,air,cfg,height){
 const r=28,start=Math.PI*.75,span=Math.PI*1.5
 const speed=air.v.length(),angle=s=>start+span*Math.min(1,Math.max(0,s/cfg.goldSpeed))
 g.save();g.translate(x,y)
 function arc(a,b,c,w){
 g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(0,0,r,a,b);g.stroke()
 }
 arc(start,start+span,'#345159',5)
 arc(angle(cfg.goldSpeed*.92),angle(cfg.goldSpeed),'#ff5030',7)
 const a=angle(speed)
 arc(start,a,air.goldReady?'#ff6b3c':'#78e9ed',3)
 g.fillStyle='#fff1c7';g.beginPath();g.arc(Math.cos(a)*r,Math.sin(a)*r,3.5,0,Math.PI*2);g.fill()
 g.textAlign='center';g.font='bold 11px monospace';g.fillStyle='#fff0c6'
 g.fillText(Math.round(speed)+' m/s',0,3)
 g.font='bold 11px monospace';g.fillStyle=air.goldReady?'#ffb453':'#c0e5e2'
 g.fillText(air.goldReady?'LAUNCH +'+cfg.refund+'%':air.goldSpent?'WINDOW PASSED':'TARGET '+cfg.goldSpeed,0,45)
 g.fillText('~'+Math.round(height)+'m RISE',0,57)
 g.restore()
}
export function warningPulse(g,W,H,time,text){
 const pulse=.55+.45*Math.sin(time*9)**2
 g.save();g.globalAlpha=pulse
 g.strokeStyle='#ff7755';g.lineWidth=3
 for(const s of [-1,1]){
 const x=W/2+s*(115+12*(1-pulse))
 g.beginPath();g.moveTo(x+s*10,43);g.lineTo(x,54);g.lineTo(x+s*10,65);g.stroke()
 }
 g.font='bold 12px monospace';g.textAlign='center';g.fillStyle='#ff9b76'
 g.fillText(text,W/2,39)
 g.restore()
}
