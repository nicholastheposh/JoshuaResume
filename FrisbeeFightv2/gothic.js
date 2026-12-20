import * as T from 'three'

// Shared masonry profiles, batched by the city's instancing pass.
export function gothicDistricts({root,part,dummy,facades,blocks,height,rise,seed}){
 const slate=0x29305a,ash=0x7483b4,trim=0xc49451,lit=0xffbd65,basalt=0x393b62
 const cube=new T.BoxGeometry(),pier=new T.CylinderGeometry(1,1,1,8)
 const needle=new T.ConeGeometry(1,1,6),jewel=new T.OctahedronGeometry()
 const ring=new T.TorusGeometry(1,.105,5,24)
 const put=(geo,c,...args)=>part(root,geo,c,...args)
 function profile(draw){
  const shape=new T.Shape();draw(shape)
  return new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false,curveSegments:12}).translate(0,0,-.5)
 }
 const arch=profile(s=>{
  s.moveTo(-1,0);s.lineTo(1,0);s.lineTo(1,-1)
  s.quadraticCurveTo(.96,-.44,0,-.09);s.quadraticCurveTo(-.96,-.44,-1,-1);s.closePath()
 })
 const lancet=profile(s=>{
  s.moveTo(-1,0);s.lineTo(1,0);s.lineTo(1,.62)
  s.quadraticCurveTo(.97,.85,0,1);s.quadraticCurveTo(-.97,.85,-1,.62);s.closePath()
 })
 const sail=profile(s=>{
  s.moveTo(0,0);s.lineTo(.34,.72);s.lineTo(1,1)
  s.lineTo(.84,.47);s.lineTo(1,.25);s.lineTo(.51,.28);s.lineTo(.45,.06);s.closePath()
 })
 const pennant=profile(s=>{s.moveTo(-1,0);s.lineTo(1,0);s.lineTo(1,-.72);s.lineTo(0,-1);s.lineTo(-1,-.72);s.closePath()})
 function banner(x,y,z,w,h){
  put(pennant,trim,x,y,z,w,h,.45)
  put(pennant,0x811b38,x,y,z+.4,w*.89,h*.95,.45)
  put(jewel,trim,x,y-h*.39,z+.88,w*.42,h*.24,.55)
  put(jewel,trim,x,y-h*.39,z+.88,w*.74,h*.052,.55)
 }
 const gable=profile(s=>{s.moveTo(-1,0);s.lineTo(1,0);s.lineTo(0,1);s.closePath()})
 function finial(x,y,z,r,h){
  put(needle,slate,x,y+h/2,z,r,h,r)
  put(jewel,trim,x,y+h,z,r*.115,r*.45,r*.115)
  put(needle,trim,x,y+h+r*.42,z,.48,r*.85,.48)
 }
 function gargoyle(x,y,z,side){
  put(cube,ash,x,y-1,z,4,1.5,8)
  put(jewel,basalt,x,y+2,z,2.6,4,3)
  put(jewel,ash,x,y+5,z+2*side,2.1,2.1,2.5)
  put(cube,basalt,x,y+4.5,z+4*side,2.3,1.2,3)
  for(const sign of [-1,1]){
   put(needle,ash,x+sign*1.4,y+7,z+side,1,3,1)
   put(jewel,lit,x+sign*.9,y+5.6,z+side*3.5,.37,.29,.55)
   dummy.rotation.y=sign*side*.42
   put(sail,basalt,x,y+1,z,sign*7,9,.8)
   dummy.rotation.set(0,0,0)
  }
 }
 // A ribbed nave with a rose window on the axis and pointed side bays.
 function nave(x,z,r,lo,y,kind){
  const h=y-lo,bays=Math.max(1,Math.floor(h/45)),step=h/bays
  put(pier,basalt,x,(lo+y)/2,z,r,h,r)
  facades.push({x,z,r,lo,y})
  for(let i=0;i<8;i++){
   const a=(i+.5)*Math.PI/4,u=Math.sin(a),v=Math.cos(a),w=r*.305
   const face=(geo,c,dx,dy,d,width,t,depth)=>{
    dummy.rotation.y=a
    put(geo,c,x+u*d+v*dx,dy,z+v*d-u*dx,width,t,depth)
    dummy.rotation.set(0,0,0)
   }
   for(let j=0;j<bays;j++){
    const bottom=lo+j*step
    face(arch,ash,0,bottom+step,r*.95,r*.39,step*.64,1.55)
    face(lancet,slate,0,bottom+step*.11,r*.94,w,step*.78,.65)
    for(const sign of [-1,1])face(lancet,(i+j+kind)%5===0?0x556298:lit,sign*w*.45,bottom+step*.16,r*.968,w*.34,step*.48,.36)
    face(ring,trim,0,bottom+step*.71,r*.995,w*.44,w*.44,.7)
    face(jewel,lit,0,bottom+step*.71,r*.997,w*.3,w*.3,.45)
   }
   const px=x+r*Math.sin(a-Math.PI/8),pz=z+r*Math.cos(a-Math.PI/8)
   put(pier,ash,px,(lo+y)/2,pz,1.5,h,1.5)
   finial(px,y,pz,2.6,r*.86)
   if(r>24&&i%2===0)gargoyle(px,y-5,pz,Math.sign(v))
  }
  for(const b of [lo+h*.5,y])put(pier,trim,x,b,z,r+1.3,1.2,r+1.3)
 }
 // Long crossing halls have a steep nave, side aisles, and a pierced
 // frontispiece. The buttresses leave the side passages open at low level.
 function minster(x,z,r,lo,y){
  const w=r*.77,d=r*1.43,h=y-lo
  put(cube,basalt,x,(lo+y)/2,z,w*2,h,d*2)
  facades.push({x,z,w,d,lo,y})
  put(gable,slate,x,y,z,w*1.12,w*1.46,2*d+1)
  for(let i=0;i<6;i++)blocks.push({x,z,w:w*(1-i/6),d,lo:y+w*i*.245,y:y+w*(i+1)*.245})
  for(const side of [-1,1]){
   const front=z+side*(d+1)
   put(gable,ash,x,y,z+side*d,w,w*1.4,2)
   const center=y-w*.12
   for(const scale of [.72,.59,.21])put(ring,scale===.59?lit:trim,x,center,front+side*.6,w*scale,w*scale,1)
   for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    dummy.rotation.z=-a
    put(jewel,i%3===0?0x91b5fb:lit,x+Math.sin(a)*w*.389,center+Math.cos(a)*w*.389,front+side*.8,w*.088,w*.186,1)
    dummy.rotation.set(0,0,0)
   }
   for(let i=-1;i<=1;i++){
    const length=Math.min(h*.72,92)
    put(lancet,ash,x+i*w*.51,y-w-length,front,w*.24,length,1)
    put(lancet,lit,x+i*w*.51,y-w-length,front+side,w*.18,length*.91,.65)
    put(cube,basalt,x+i*w*.51,y-w-length*.59,front+side*1.5,.9,length*.82,.5)
   }
   for(let j=-2;j<=2;j++){
    const pos=z+j*d*.46,outer=x+side*w*1.64
    put(pier,ash,outer,lo+h*.335,pos,3,h*.67,3)
    blocks.push({x:outer,z:pos,r:3,lo,y:lo+h*.67+18})
    finial(outer,lo+h*.67,pos,4,21)
    for(let k=0;k<2;k++){
     const dy=h*.13,dx=w*.64
     dummy.rotation.z=side*Math.atan2(dx,dy)
     put(cube,ash,x+side*w*1.32,lo+h*(.725-.23*k),pos,2.8,Math.hypot(dx,dy),4)
     dummy.rotation.set(0,0,0)
    }
    dummy.rotation.y=Math.PI/2
    const bay=d*.148,base=lo+h*.4
    put(lancet,ash,x+side*(w+.3),base,pos,bay,h*.53,1)
    put(lancet,slate,x+side*(w+.9),base,pos,bay*.89,h*.51,.55)
    for(const sign of [-1,1]){
     const v=pos+sign*bay*.41
     put(lancet,lit,x+side*(w+1.34),base+2,v,bay*.355,h*.399,.48)
     put(cube,basalt,x+side*(w+1.65),base+h*.18,v,.37,h*.36,.4)
    }
    for(let b=1;b<6;b++)put(cube,basalt,x+side*(w+1.7),base+h*b*.062,pos,bay*1.66,.52,.42)
    for(let n=0;n<4;n++){
     const a=n*Math.PI*.5
     put(ring,trim,x+side*(w+1.43),base+h*.429+Math.cos(a)*bay*.3,pos+Math.sin(a)*bay*.3,bay*.265,bay*.265,1)
     put(jewel,lit,x+side*(w+1.4),base+h*.429+Math.cos(a)*bay*.3,pos+Math.sin(a)*bay*.3,bay*.22,bay*.22,.52)
    }
    dummy.rotation.set(0,0,0)
    put(pier,ash,x+side*(w+1.45),lo+h*.63,pos+bay,1.2,h*.71,1.2)
    if(j%2===0){
     dummy.rotation.y=side*Math.PI/2
     put(pennant,0x811b38,x+side*(w+2.1),lo+h*.89,pos+bay*1.48,bay*.41,41,.52)
     put(jewel,trim,x+side*(w+2.53),lo+h*.89-15,pos+bay*1.48,2,8,.5)
     dummy.rotation.set(0,0,0)
    }
   }
   for(const end of [-1,1]){
    const u=x+w*side,v=z+end*d,cap=y+w*(end===1?1.38:.38)
    put(pier,ash,u,(cap+lo)/2,v,w*.205,cap-lo,w*.205)
    finial(u,cap,v,w*.29,w*(end===1?2.42:1.27))
    blocks.push({x:u,z:v,r:w*.21,lo,y:cap+w*(end===1?1.98:1)})
    if(end===1){banner(u,y-6,v+w*.22,4,39);gargoyle(u,y-3,v+w*.3,1)}
   }
  }
 }
 function abbey(x,z,r,h,grand){
  const kind=Math.floor(Math.abs(Math.sin(x*37+z*3+seed)*173))%4
  const lo=height(x,z)-6,top=lo+h
  if(r===31||r===39||r===27&&kind===1||r===22&&!grand&&kind===2){
   minster(x,z,r,lo,top);return
  }
  const y=top-(kind===0?0:Math.min(h*.38,r*1.85))
  nave(x,z,r,lo,y,kind)
  if(kind===0){
   const cap=r*(grand?3.1:1.35)
   finial(x,y,z,r*1.07,cap)
   for(let j=0;j<6;j++)blocks.push({x,z,r:r*(1-j/6),lo:y+j*cap/6,y:y+(j+1)*cap/6})
  }else if(kind===1){
   // An open bell chamber with four corner pinnacles.
   const w=r*.7
   for(const side of [-1,1]){
    for(const sign of [-1,1]){
     const u=x+side*w,v=z+sign*w
     put(pier,ash,u,(y+top)/2,v,r*.18,top-y,r*.18)
     blocks.push({x:u,z:v,r:r*.18,lo:y,y:top})
     finial(u,top,v,r*.26,r*(grand?1.9:1.1))
    }
    for(let j=-3;j<=3;j++){
     const f=j/3,depth=(top-y)*(.09+.75*(1-Math.sqrt(1-f*f)))
     blocks.push({x:x+f*w,z:z+side*w,w:w/6,d:1.5,lo:top-depth,y:top})
     blocks.push({x:x+side*w,z:z+f*w,w:1.5,d:w/6,lo:top-depth,y:top})
    }
    put(arch,ash,x,top,z+side*w,w,top-y,3)
    dummy.rotation.y=Math.PI/2
    put(arch,ash,x+side*w,top,z,w,top-y,3)
    dummy.rotation.set(0,0,0)
   }
   put(pier,slate,x,top,z,r*1.17,3,r*1.17)
   blocks.push({x,z,r:r*1.14,lo:top-2,y:top+2})
  }else{
   // Gabled transept, stepped pairs of spires and a gilded wheel.
   if(kind===3)dummy.rotation.y=Math.PI/2
   put(gable,slate,x,y,z,r,top-y,r*1.47)
   dummy.rotation.set(0,0,0)
   for(let i=0;i<4;i++){
    const w=r*(1-i/4)
    blocks.push({x,z,w:kind===3?r*.74:w,d:kind===3?w:r*.74,lo:y+(top-y)*i/4,y:y+(top-y)*(i+1)/4})
   }
   for(const side of [-1,1]){
    const tx=x+(kind===2?side*r*.81:0),tz=z+(kind===3?side*r*.81:0)
    const h=(top-y)*(side===1?1.12:.78)
    put(pier,ash,tx,y+h/2,tz,r*.225,h,r*.225)
    finial(tx,y+h,tz,r*.315,r*1.76)
    blocks.push({x:tx,z:tz,r:r*.22,lo:y,y:y+h+r*1.3})
    const u=x+(kind===3?side*r*.75:0),v=z+(kind===2?side*r*.75:0)
    if(kind===3)dummy.rotation.y=Math.PI/2
    put(ring,trim,u,y+r*.42,v,r*.37,r*.37,1)
    for(let k=0;k<8;k++){
     const a=k*Math.PI/4,d=r*.202*Math.sin(a)
     put(jewel,lit,u+(kind===2?d:0),y+r*(.42+.202*Math.cos(a)),v+(kind===3?d:0),r*.074,r*.079,.6)
    }
    dummy.rotation.set(0,0,0)
   }
  }
 }
 function bridge(z,offset){
  const y=rise(z)+offset
  for(const sign of [-1,1])abbey(sign*157,z,22,y-height(157,z)+85,true)
  put(arch,ash,0,y,z,145,137,22)
  for(const sign of [-1,1]){
   for(let i=0;i<6;i++){
    const x=sign*(52+i*16),h=10+6*i
    put(lancet,basalt,x,y-6-h,z+11.35,5.7,h,1)
    put(lancet,lit,x,y-5-h,z+12,3.9,h*.85,.5)
    put(cube,slate,x,y-5-h*.62,z+12.45,.76,h*.75,1)
   }
   banner(sign*128,y-1,z+13,8,61)
   gargoyle(sign*128,y+1,z+14,1)
  }
  put(cube,slate,0,y,z,294,4,25)
  // Sample the same quadratic intrados used for the stone mesh.
  for(let i=0;i<32;i++){
   const t=i/32,b=(i+1)/32
   const X=t=>145*(1.92*t-.92*t*t),Y=t=>137*(.09+.7*t+.21*t*t)
   for(const side of [-1,1]){
    const x=side*(X(t)+X(b))/2,h=(Y(t)+Y(b))/2
    blocks.push({bridge:true,x,z,w:(X(b)-X(t))/2+.01,d:12.5,lo:y-h,y:y+2})
    dummy.rotation.z=-side*Math.atan2(Y(b)-Y(t),X(b)-X(t))
    put(cube,trim,x,y-h+1,z,Math.hypot(X(b)-X(t),Y(b)-Y(t))+.1,1.6,23)
    dummy.rotation.set(0,0,0)
   }
  }
  for(let i=-11;i<=11;i++){
   const x=i*12
   put(arch,slate,x,y+8,z,6,6,1.5)
   put(pier,ash,x-6,y+5,z,1,8,1)
   if(i%3===0){
    put(pier,ash,x,y+7,z,1.65,14,1.65)
    put(lancet,lit,x,y+14,z,1.35,5,2)
    finial(x,y+19,z,2.2,7)
    if(i)gargoyle(x,y-4,z+13,1)
   }
  }
 }
 minster(-129,-160,39,height(-129,-160)-7,155)
 return {bridge,abbey}
}
