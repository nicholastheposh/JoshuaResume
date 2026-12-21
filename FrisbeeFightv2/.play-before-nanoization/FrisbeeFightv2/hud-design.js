export const hudStyles=['Aviator','Deco','Arcade']
const themes=[
 {accent:'#79f7df',gold:'#ffd38b',bg:'#071923df',font:'monospace'},
 {accent:'#ffe3a2',gold:'#e6aa57',bg:'#171420e8',font:'Georgia'},
 {accent:'#9efcff',gold:'#ffce55',bg:'#101333df',font:'system-ui'}
]
const clamp=v=>Math.max(0,Math.min(1,v))
function text(g,t,x,y,size,color,align='left',font='monospace'){
 g.font='bold '+size+'px '+font;g.textAlign=align;g.fillStyle=color
 if(font==='Georgia'){
 g.save();g.strokeStyle='#031018be';g.lineWidth=2;g.lineJoin='round';g.strokeText(t,x,y);g.restore()
 }
 g.fillText(t,x,y)
}
function meter(g,x,y,w,h,v,color,segmented=false){
 g.fillStyle='#070d15';g.fillRect(x,y,w,h)
 const n=segmented?12:1
 for(let i=0;i<n;i++){
 const a=clamp(v*n-i)
 g.fillStyle=color;g.shadowColor=color;g.shadowBlur=7
 g.fillRect(x+i*w/n+1,y+1,Math.max(0,(w/n-(segmented?4:2))*a),h-2)
 }
 g.shadowBlur=0
}
function steel(g,x,y,w,h){
 const grad=g.createLinearGradient(x,y,x+w*.35,y+h)
 for(const [at,c] of [[0,'#fbffff'],[.16,'#b8c5c7'],[.32,'#5e727a'],[.47,'#e4ecec'],[.62,'#879ba2'],[.8,'#40545f'],[1,'#d8e5e6']])grad.addColorStop(at,c)
 return grad
}
function bezel(g,x,y,r){
 const metal=g.createLinearGradient(x-r,y-r,x+r,y+r)
 for(const [at,c] of [[0,'#f9ffff'],[.19,'#9babad'],[.34,'#43535e'],[.52,'#dce8e8'],[.70,'#687d85'],[.86,'#24353f'],[1,'#dae5e4']])metal.addColorStop(at,c)
 g.shadowColor='#000a';g.shadowBlur=7;g.strokeStyle=metal;g.lineWidth=5
 g.beginPath();g.arc(x,y,r-2.5,0,Math.PI*2);g.stroke();g.shadowBlur=0
 g.beginPath();g.arc(x,y,r,0,Math.PI*2)
 g.strokeStyle='#d2e1e1';g.lineWidth=1;g.stroke()
 for(let k=0;k<7;k++){
 g.beginPath();g.arc(x,y,r-1.2-k*.42,0,Math.PI*2);g.strokeStyle=k%2?'#15232c77':'#f4ffff44';g.stroke()
 }
 const glass=g.createRadialGradient(x,y,0,x,y,r-5)
 glass.addColorStop(0,'#06151f72');glass.addColorStop(.74,'#06151fa1');glass.addColorStop(1,'#06151fd0')
 g.beginPath();g.arc(x,y,r-5,0,Math.PI*2);g.fillStyle=glass;g.fill();g.strokeStyle='#cb9c55';g.stroke()
 const gleam=g.createLinearGradient(x-r,y-r,x+r,y+r)
 gleam.addColorStop(.15,'#e0ffff31');gleam.addColorStop(.4,'#e0ffff10');gleam.addColorStop(.41,'#e0ffff00')
 g.fillStyle=gleam;g.fill()
}
function decoDial(g,x,y,r,value,max,title,color,unit){
 bezel(g,x,y,r)
 const start=Math.PI*.76,span=Math.PI*1.48
 g.save();g.translate(x,y)
 // Engraved scale with an amber danger sector and a polished pointer.
 for(let i=0;i<=20;i++){
 const a=start+span*i/20,outer=r-9,inner=outer-(i%5===0?7:3)
 g.strokeStyle=i%5===0?'#e8e4cf':'#81969d';g.lineWidth=i%5===0?1.6:.8
 g.beginPath();g.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);g.lineTo(Math.cos(a)*outer,Math.sin(a)*outer);g.stroke()
 if(i>0&&i<20&&i%5===0&&r>=43&&Math.abs(i/20-clamp(value/max))>.05){
 const d=r-21;text(g,Math.round(max*i/20),Math.cos(a)*d,Math.sin(a)*d+3,8,'#cacdc1','center','Georgia')
 }
 }
 g.strokeStyle=color;g.shadowColor=color;g.shadowBlur=5;g.lineWidth=3
 g.beginPath();g.arc(0,0,r-7,start,start+span*clamp(value/max));g.stroke();g.shadowBlur=0
 const a=start+span*clamp(value/max)
 g.rotate(a);g.fillStyle=steel(g,-4,-3,r-11,6)
 g.beginPath();g.moveTo(-8,-2.5);g.lineTo(r-13,0);g.lineTo(-8,2.5);g.closePath();g.fill()
 g.rotate(-a);g.fillStyle='#ebc080';g.beginPath();g.arc(0,0,3,0,Math.PI*2);g.fill()
 g.shadowColor='#000';g.shadowBlur=3;g.shadowOffsetY=1
 text(g,title,0,r*.43,r<45?10:12,'#f0d6a0','center','Georgia')
 text(g,Math.round(value)+unit,0,r*.68,Math.max(11,Math.round(r*.31)),color,'center','Georgia')
 g.restore()
}
function decoPlate(g,x,y,w,h){
 g.save();g.strokeStyle=steel(g,x,y,w,h);g.lineWidth=3;g.fillStyle='#06151f9c';g.beginPath();g.moveTo(x,y+8);g.lineTo(x+8,y);g.lineTo(x+w-8,y);g.lineTo(x+w,y+8);g.lineTo(x+w,y+h-8);g.lineTo(x+w-8,y+h);g.lineTo(x+8,y+h);g.lineTo(x,y+h-8);g.closePath();g.fill();g.stroke()
 g.lineWidth=1;g.strokeStyle='#bd965ebf';g.strokeRect(x+5,y+5,w-10,h-10)
 for(const dx of [3,w-3])for(const dy of [10,h-10]){g.fillStyle='#263840';g.beginPath();g.arc(x+dx,y+dy,1.5,0,Math.PI*2);g.fill()}
 g.restore()
}
export function pilotHUD(g,W,H,style,s){
 const i=Math.max(0,hudStyles.indexOf(style)),t=themes[i]
 const scale=s.preview?1:Math.min(1.22,Math.max(.72,Math.min(W/920,H/550)))
 const w=230,x=16/scale,y=H/scale-101
 const lift=s.lift<=.25?'#ff6454':t.accent
 g.save();g.scale(scale,scale)
 g.shadowBlur=0
 if(i===1){
 decoPlate(g,x,y+64,Math.max(194,82+s.slots*23),23)
 decoDial(g,x+49,y+13,49,s.lift*100,100,'LIFT',lift,'%')
 decoDial(g,x+153,y+20,40,s.boost*100,100,s.flight?'BOOST':'STRIKE',t.gold,'%')
 }else if(i===2){
 g.fillStyle=t.bg;g.beginPath();g.roundRect(x,y-12,w,100,15);g.fill()
 g.lineWidth=3;g.strokeStyle='#5148a9';g.stroke()
 for(const [j,v,c,title] of [[0,s.lift,lift,'LIFT'],[1,s.boost,t.gold,s.flight?'BOOST':'STRIKE']]){
 const cx=x+51+j*113,cy=y+38
 g.lineWidth=9;g.strokeStyle='#30304e';g.beginPath();g.arc(cx,cy,34,Math.PI*.8,Math.PI*2.2);g.stroke()
 g.strokeStyle=c;g.shadowColor=c;g.shadowBlur=8;g.beginPath();g.arc(cx,cy,34,Math.PI*.8,Math.PI*(.8+1.4*clamp(v)));g.stroke();g.shadowBlur=0
 text(g,Math.round(v*100)+'%',cx,cy+5,17,c,'center',t.font)
 text(g,title,cx,cy+29,11,'white','center',t.font)
 }
 }else{
 g.fillStyle=t.bg
 g.beginPath();g.moveTo(x,y-12);g.lineTo(x+w-22,y-12);g.lineTo(x+w,y+10);g.lineTo(x+w,y+88);g.lineTo(x,y+88);g.closePath();g.fill();g.strokeStyle=t.accent;g.stroke()
 text(g,'LIFT',x+12,y+12,16,lift,'left',t.font)
 text(g,Math.round(s.lift*100)+'%',x+w-12,y+14,23,lift,'right',t.font)
 meter(g,x+12,y+20,w-24,21,s.lift,lift,i===0)
 text(g,s.flight?'BOOST':'STRIKE',x+12,y+59,13,t.gold,'left',t.font)
 meter(g,x+83,y+48,w-95,14,s.boost,t.gold,i===0)
 }
 text(g,'SAVIOUR',x+12,y+80,11,t.gold,'left',t.font)
 for(let n=0;n<s.slots;n++){
 const cx=x+86+n*23
 g.fillStyle=n<s.reserve?t.gold:'#41424a';g.beginPath();g.moveTo(cx,y+68);g.lineTo(cx+7,y+75);g.lineTo(cx,y+82);g.lineTo(cx-7,y+75);g.closePath();g.fill()
 }
 const right=W/scale-16
 if(s.stageText){
 const breadth=Math.min(230,(W/scale-55)*.33)
 for(const [px,caption,amount,color] of [[x,s.stageText,s.progress,t.gold],[right-breadth,s.xpText,s.xp,t.accent]]){
 g.fillStyle=t.bg;g.strokeStyle=color;g.lineWidth=i===1?2:1
 g.beginPath()
 if(i===2)g.roundRect(px,9,breadth,47,9)
 else{g.moveTo(px,9);g.lineTo(px+breadth-12,9);g.lineTo(px+breadth,21);g.lineTo(px+breadth,56);g.lineTo(px,56);g.closePath()}
 if(i!==1){g.fill();g.stroke()}
 if(i===1)decoPlate(g,px,9,breadth,47)
 text(g,caption,px+8,28,Math.min(14,(breadth-16)/Math.max(1,caption.length)*1.7),color,'left',t.font)
 meter(g,px+8,37,breadth-16,11,amount,color,i===0)
 }
 }
 if(s.flight&&i===1){
 const top=H/scale-58
 decoDial(g,right-162,top-7,48,s.air,100,'AIR',t.accent,'')
 decoDial(g,right-57,top-7,43,s.ground,100,'GROUND',t.gold,'')
 }else if(s.flight){
 text(g,Math.round(s.air)+'  AIR m/s',right,H/scale-31,24,t.accent,'right',t.font)
 text(g,Math.round(s.ground)+'  GROUND m/s',right,H/scale-10,16,t.gold,'right',t.font)
 }
 g.restore()
}
export function upgradeLayout(W,H,count){
 const w=Math.min(300,(W-28)/count),h=Math.min(143,H*.28),top=Math.max(12,H*.46-h/2)
 return Array.from({length:count},(_,i)=>({x:W/2+(i-(count-1)/2)*w-w/2+4,y:top,w:w-8,h}))
}
export function upgradeHit(W,H,count,x,y){
 return upgradeLayout(W,H,count).findIndex(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h)
}
export function upgradeHUD(g,W,H,style,choices,time,clock,reveal=null,selection=-1){
 const t=themes[Math.max(0,hudStyles.indexOf(style))]
 const layout=upgradeLayout(W,H,choices.length)
 g.save()
 for(const [i,[name,detail]] of choices.entries()){
 const {x,y:top,w:cardWidth,h}=layout[i],w=cardWidth+8
 const selected=reveal?reveal.index===i:selection===i
 g.save()
 if(reveal)g.globalAlpha=selected?clamp((1.45-reveal.age)/.36):clamp(1-reveal.age/.48)
 const shimmer=.6+.4*Math.sin(clock*4+i)
 const gradient=g.createLinearGradient(x,top,x+w,top+h)
 gradient.addColorStop(0,'#403224');gradient.addColorStop(.38,'#112a38');gradient.addColorStop(.72,'#2b283b');gradient.addColorStop(1,'#756044')
 g.shadowColor=selected?'#ffe17d':t.gold;g.shadowBlur=selected?30+shimmer*18:9+shimmer*12;g.fillStyle=gradient
 g.beginPath();g.roundRect(x,top,w-8,h,9);g.fill();g.strokeStyle=t.gold;g.lineWidth=2.5;g.stroke();g.shadowBlur=0
 g.save();g.clip();g.translate(x+w*.5,top+h*.5);g.rotate(-.55)
 const sheen=g.createLinearGradient(-40,0,40,0);sheen.addColorStop(0,'#fff0');sheen.addColorStop(.5,'#fff3');sheen.addColorStop(1,'#fff0')
 g.fillStyle=sheen;g.fillRect(-w+((clock*90+i*40)%(w*2)), -h,80,h*2);g.restore()
 if(selected){
 g.strokeStyle='#fff4b1';g.lineWidth=4;g.stroke()
 g.fillStyle='rgba(255,210,83,'+(.1+shimmer*.16)+')';g.fill()
 }
 text(g,selected?(reveal?(reveal.automatic?'AUTO PICK':'INSTALLED'):'SELECTED  ['+(i+1)+']'):'['+(i+1)+']  '+['◆','✦','✧'][i],x+w/2-4,top+24,Math.min(19,cardWidth*.115),t.gold,'center',t.font)
 text(g,name.toUpperCase(),x+w/2-4,top+51,Math.min(20,w/14),'#fff6db','center',t.font)
 detail.replace(/<strong[^>]*>/g,'').replace(/<\/strong>/g,'').split('<br>').forEach((line,j)=>{
 const value=line.replace(/<[^>]*>/g,'').replace(/WEAPON DAMAGE/i,'DAMAGE').replace(/HORIZONTAL REACH/i,'H REACH').replace(/VERTICAL REACH/i,'V REACH').replace(/STRIKE DAMAGE/i,'STRIKE').toUpperCase()
 text(g,value,x+w/2-4,top+76+j*21,Math.min(14,(w-18)/Math.max(1,value.length)*1.55),j?t.gold:t.accent,'center',t.font)
 })
 if(!reveal)meter(g,x+10,top+h-12,w-28,6,time/6,t.gold)
 g.restore()
 }
 g.restore()
}
export function hudPreview(canvas,style){
 canvas.width=520;canvas.height=240
 const g=canvas.getContext('2d'),gradient=g.createLinearGradient(0,0,0,240)
 gradient.addColorStop(0,'#7fabc2');gradient.addColorStop(1,'#263846');g.fillStyle=gradient;g.fillRect(0,0,520,240)
 g.fillStyle='#a37b59'
 for(const x of [0,430]){g.beginPath();g.moveTo(x,0);g.lineTo(x+90,0);g.lineTo(x+54,205);g.lineTo(x,205);g.fill()}
 g.strokeStyle='#fff';g.beginPath();g.arc(260,85,11,0,Math.PI*2);g.stroke()
 pilotHUD(g,520,240,style,{preview:true,stageText:'III FLOATING CITY',xpText:'LV 4   60 XP',progress:.48,xp:.6,lift:.76,boost:.53,slots:3,reserve:2,flight:true,air:68,ground:81})
}

// Read the effective run bonuses so the list also reflects restarts and stacking.
export function skillHUD(g,W,H,{gear,stats,power,side,vert,dualTime,wings,reward}){
 const items=[]
 const pct=(name,v)=>{if(Math.abs(v)>.0001)items.push(name+(v>0?' +':' ')+Math.round(v*1000)/10+'%')}
 if(gear.filter(Boolean).length>1)items.push(['TWIN','SCATTER','LANCE'].filter((_,i)=>gear[i]).join(' / '))
 if(reward)items.push(reward==='recovery'?'+1 SAVIOUR':'+1 MISSILE')
 if(stats.rack)items.push('+'+stats.rack+' ROCKETS')
 for(const [key,name] of [['cold','FROST'],['wind','GALE'],['arc','ARC BOLT']])if(stats[key])items.push(name)
 pct('MISSILE SPEED',stats.jet-1);pct('SHOT SPEED',stats.slug-1)
 pct('GUN DAMAGE',stats.heavy-1)
 pct('DAMAGE',power-1);pct('ARMOR',1-stats.armor);pct('BOOST SAVED',1-stats.engine)
 pct('LIFT SAVED',1-stats.lift);pct('RELOAD CUT',1-stats.reload)
 pct('TWIN RATE',1/stats.rate-1);pct('SCATTER RATE',1/stats.scatter-1)
 pct('LANCE CHARGE',stats.focus-1);pct('MELEE',stats.strike-1)
 if(side)items.push('REACH +'+Number(side.toFixed(2)))
 if(vert)items.push('HEIGHT +'+Number(vert.toFixed(2)))
 if(dualTime>0)items.unshift('MULTI-GUN '+Math.ceil(dualTime)+' S')
 if(wings>0)items.unshift('WINGS '+Math.ceil(wings)+' S')
 if(!items.length)return
 const top=76,step=Math.min(17,Math.max(11,(H-top-220)/items.length))
 g.save();g.textAlign='right';g.font='bold '+Math.min(13,step-1)+'px monospace'
 g.lineWidth=3;g.strokeStyle='#06121ce8';g.lineJoin='round'
 items.forEach((item,i)=>{
 const y=top+i*step
 g.strokeText(item,W-19,y)
 g.fillStyle=item.endsWith(' S')?'#e8aaff':'#ffe09f'
 g.fillText(item,W-19,y)
 })
 g.restore()
}
