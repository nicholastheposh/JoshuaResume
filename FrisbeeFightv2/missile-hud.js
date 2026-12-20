const sprites=new Map()
function icon(ready,loaded,kind){
 const key=(+ready+2*loaded)+(kind||"standard")
 if(sprites.has(key))return sprites.get(key)
 const canvas=document.createElement('canvas')
 canvas.width=168;canvas.height=72
 const c=canvas.getContext('2d')
 c.scale(3,3)
 const hull=new Path2D('M3 12 Q9 6 17 7 L32 7 L41 2 L47 2 L45 8 L51 8 L51 16 L45 16 L47 22 L41 22 L32 17 L17 17 Q9 18 3 12Z')
 c.strokeStyle=ready?'#68ffad':'#68849a';c.lineWidth=2
 c.shadowColor=c.strokeStyle;c.shadowBlur=ready?7:0;c.stroke(hull);c.shadowBlur=0
 const metal=c.createLinearGradient(0,6,0,18)
 for(const [t,v] of [[0,'#526477'],[.28,'#ffffff'],[.5,'#aec6de'],[.85,'#45536b'],[1,'#b6eaff']])metal.addColorStop(t,v)
 c.fillStyle=metal;c.fill(hull);c.clip(hull)
 c.fillStyle=loaded?'#ffc34d':kind==='fast'?'#4de4ee':kind==='storm'?'#bd7aff':'#c64237';c.fillRect(0,4,13,16)
 c.fillStyle='#263749';for(const x of [13,18,33,45,48])c.fillRect(x,6,1.5,12)
 c.fillStyle='#f6b959';c.fillRect(20,6,3,12)
 c.fillStyle='#4a6479';c.fillRect(34,11,18,2)
 c.fillStyle='#fff9';c.fillRect(8,9,32,1)
 sprites.set(key,canvas);return canvas
}
export function missileRack(g,x,y,count,charge,locked=0,specials=[]){
 const width=Math.min(48,Math.max(18,(x-12)/count,0),330/count),h=width*.47
 g.save()
 for(let i=0;i<count;i++){
  const left=x-width*(i+1),progress=Math.max(0,Math.min(1,charge*count-i))
  g.globalAlpha=.4;g.drawImage(icon(false,false),left,y-h,width,h)
  g.globalAlpha=1
  if(progress>0){
   g.save();g.beginPath();g.rect(left+width*(1-progress),y-h,width*progress,h);g.clip()
   g.drawImage(icon(progress>=1,i<locked,specials[i]),left,y-h,width,h);g.restore()
  }
 }
 g.restore()
}
