const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
export class KillChain{
 constructor(){this.reset()}
 reset(){this.clock=0;this.last=-Infinity;this.count=0;this.total=0;this.events=[]}
 tick(dt){this.clock+=dt;this.events=this.events.filter(event=>this.clock-event.time<2.4)}
 get remaining(){return Math.max(0,4-(this.clock-this.last))}
 get multiplier(){return Math.min(3,1+.5*Math.max(0,this.count-1))}
 award(base){
  if(!this.remaining){this.count=0;this.total=0}
  this.count++;this.last=this.clock
  const multiplier=this.multiplier,amount=Math.round(base*multiplier)
  this.total+=amount
  this.events.push({time:this.clock,amount,multiplier,count:this.count})
  return amount
 }
}

export function drawKillFeedback(g,W,H,chain){
 if(!chain.events.length&&!chain.remaining)return
 const width=Math.min(220,W*.26),x=18
 const warningLeft=(W-Math.min(530,W*.72))/2
 const y=x+width>warningLeft-8?Math.max(68,H*.20+75):Math.max(68,H*.115)
 const event=chain.events.at(-1)
 g.save();g.textAlign='center';g.shadowColor='#100a08';g.shadowBlur=5
 if(chain.remaining>0){
  g.fillStyle='#09232ae8';g.strokeStyle='#d9b25a';g.lineWidth=1.5
  g.beginPath();g.roundRect(x,y,width,54,7);g.fill();g.stroke()
  g.fillStyle='#ffe09b';g.font='bold '+Math.min(17,width*.085)+'px monospace'
  g.fillText(chain.count+' KILL'+(chain.count===1?'':'S')+'  ×'+chain.multiplier.toFixed(1),x+width/2,y+21)
  g.fillStyle='#d6eeea';g.font='bold 11px monospace'
  g.fillText(chain.total+' XP  •  '+chain.remaining.toFixed(1)+'S LEFT',x+width/2,y+36)
  g.fillStyle='#523f26';g.fillRect(x+8,y+43,width-16,4)
  g.fillStyle='#ffe09b';g.fillRect(x+8,y+43,(width-16)*chain.remaining/4,4)
 }
 if(event){
  const age=chain.clock-event.time,alpha=clamp((2.4-age)/.5,0,1)
  const yy=y+84+Math.min(1,age)*17
  g.globalAlpha=alpha;g.fillStyle='#fff0a7';g.shadowColor='#c89138';g.shadowBlur=11
  g.font='bold '+Math.round(Math.min(width*.20,34)*(1+.13*Math.exp(-age*8)))+'px monospace'
  g.fillText('+'+event.amount+' XP',x+width/2,yy)
  g.font='bold 11px monospace';g.shadowBlur=2;g.fillStyle='#fff6dc'
  g.fillText(event.count>1?'CHAIN BONUS ×'+event.multiplier.toFixed(1):'ENEMY DOWN',x+width/2,yy+18)
 }
 g.restore()
}

export function drawHazardWarnings(g,W,H,warnings,time,choosing=false){
 if(!warnings.length)return
 const visible=warnings.slice(0,4)
 const width=Math.min(310,W*.34),left=12
 const top=Math.max(65,H*(choosing?.19:.22))
 g.save();g.textAlign='left';g.shadowColor='#071018';g.shadowBlur=4
 let y=top
 for(const [i,w] of visible.entries()){
 const color=w.urgent?'#ff795e':'#ffd17e',height=i===0?52:25
 g.globalAlpha=i===0?1:.82
 g.fillStyle='#14212bdc';g.beginPath();g.roundRect(left,y,width,height,5);g.fill()
 g.fillStyle=color;g.fillRect(left,y+3,3,height-6)
 const size=Math.min(i===0?18:13,(width-28)/(w.title.length*.62))
 g.font='bold '+size+'px monospace';g.fillText('▲ '+w.title,left+10,y+(i===0?21:17))
 if(i===0){
 g.fillStyle='#f7eee1';g.font='bold '+Math.min(12,(width-20)/(w.action.length*.62))+'px monospace'
 g.fillText(w.action,left+10,y+39)
 }
 y+=height+3
 }
 g.restore()
}
