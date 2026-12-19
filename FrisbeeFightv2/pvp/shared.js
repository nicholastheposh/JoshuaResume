export const VERSION=1,DT=1/120,R=800
export const rules={lift:25,rocketSpeed:88,rocketDamage:8,move:42,gravity:12,respawn:3}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export function arena(seed){
 const peaks=[[0,0,200,410]]
 for(let i=0;i<12;i++){const a=i*2.399+seed;const r=310+i%3*100;peaks.push([Math.cos(a)*r,Math.sin(a)*r,85+i%4*18,110+i%5*35])}
 for(let i=0;i<32;i++){const a=i*Math.PI/16;peaks.push([Math.cos(a)*850,Math.sin(a)*850,150,450+i%4*24])}
 function raw(x,z){let h=0;for(const [a,b,r,y] of peaks){let d=Math.hypot(x-a,z-b)/r;h=Math.max(h,y*Math.max(0,1-d)**1.2)}return h+8+4*Math.sin(x*.035+z*.021)}
 const step=10,N=205,grid=new Int16Array(N*N)
 for(let j=0;j<N;j++)for(let i=0;i<N;i++)grid[j*N+i]=Math.round(raw((i-102)*step,(j-102)*step))
 function height(x,z){let u=clamp(x/step+102,0,N-1.001),v=clamp(z/step+102,0,N-1.001),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=j*N+i,h=grid[k],r=grid[k+1],s=grid[k+N],t=grid[k+N+1];return a+b<=1?h+(r-h)*a+(s-h)*b:t+(s-t)*(1-a)+(r-t)*(1-b)}
 return {height,grid,N,step,seed}
}
export function spawn(i,world){let a=i*Math.PI/4,x=Math.cos(a)*620,z=Math.sin(a)*620;return {x,y:world.height(x,z)+85,z,vx:0,vy:0,vz:0,yaw:a,pitch:0,lift:25,boost:50,grind:false,stall:false,dodge:0,cd:0,bomb:20,lock:0}}
export function step(s,input,w,dt=DT){
 const yaw=Number.isFinite(input.yaw)?input.yaw:s.yaw,pitch=clamp(input.pitch||0,-1.2,1.2)
 s.yaw=yaw;s.pitch=pitch
 const f=clamp(input.forward||0,-1,1),side=clamp(input.side||0,-1,1),dx=Math.sin(yaw),dz=-Math.cos(yaw)
 s.dodge=Math.max(0,s.dodge-dt);s.cd=Math.max(0,s.cd-dt);s.bomb=Math.max(0,s.bomb-dt)
 if(input.dodge&&s.cd===0){s.dodge=.32;s.cd=1;s.vx+=Math.cos(yaw)*22*(input.dodge<0?-1:1);s.vz+=Math.sin(yaw)*22*(input.dodge<0?-1:1)}
 let speed=Math.hypot(s.vx,s.vz),h=w.height(s.x,s.z),rim=Math.hypot(s.x,s.z)
 s.vx+=(dx*f*23+Math.cos(yaw)*side*19-s.vx*.22)*dt
 s.vz+=(dz*f*23+Math.sin(yaw)*side*19-s.vz*.22)*dt
 if(input.boost&&s.boost>0){s.vx+=dx*30*dt;s.vz+=dz*30*dt;s.boost=Math.max(0,s.boost-18*dt)}else s.boost=Math.min(50,s.boost+4*dt)
 s.vy+=(-12+Math.min(18,speed*.32)*(s.lift>0?1:0))*dt
 if(input.lift&&s.lift>0){s.vy+=25*dt;s.lift=Math.max(0,s.lift-5*dt)}
 if(rim>690){let k=clamp((rim-690)/110,0,1);s.vy-=35*k*dt;s.vx-=s.x/rim*22*k*dt;s.vz-=s.z/rim*22*k*dt}
 const nx=s.x+s.vx*dt,nz=s.z+s.vz*dt,ny=s.y+s.vy*dt,ground=w.height(nx,nz)+1
 s.grind=false
 if(ny<=ground&&s.vy<0){
  if(speed>13&&input.grind!==false){s.grind=true;s.vy=Math.max(2,s.vy*.15);s.lift=Math.min(25,s.lift+3*dt);if(input.lift){s.vy=24;s.grind=false}}
  else return 'crash'
 }
 s.x=nx;s.z=nz;s.y=Math.max(ground,ny);s.stall=s.lift<=0
 return null
}
export function sweep(a,b,p,r){let dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy+(p.z-a.z)*dz)/(dx*dx+dy*dy+dz*dz||1),0,1);return Math.hypot(a.x+t*dx-p.x,a.y+t*dy-p.y,a.z+t*dz-p.z)<=r}
