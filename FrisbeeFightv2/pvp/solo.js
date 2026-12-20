import {mapId,arena,spawn,terrainHit,VERSION} from './shared.js'
import {tick} from './simulation.js'

// The offline practice transport runs the same authoritative tick as the socket server.
export class SoloSession {
 constructor(count,mode,deliver,map){
  map=mapId(map)
  this.deliver=deliver;this.acc=0;this.last=0;this.seq=0;this.human={};this.input={}
  const seed=(Math.random()*1e7)|0,world=arena(seed,null,map)
  this.room={map,code:'LOCAL',owner:null,phase:'match',mode,seed,world,time:0,tick:0,round:1,
   shots:[],runs:[],poses:[],pairs:new Map(),baselines:new Map(),players:new Map()}
  for(let i=0;i<=count;i++){
   const id=i?'bot'+i:'local',state=spawn(i,world),ws=i?{}:this.human
   if(i){state.y=Math.max(state.y,spawn(0,world).y+12);state.yaw=-Math.PI/2}
   state.shield=2
   this.room.players.set(id,{id,ws,life:1,state,input:{},queue:[],seq:-1,received:Date.now(),
    score:0,rounds:0,dead:false,ready:true,name:i?'Target '+i:'You'})
  }
  deliver({type:'joined',id:'local',code:'LOCAL'})
  deliver({type:'start',map,seed,checksum:world.checksum,version:VERSION,round:1,mode})
 }
 send(m){
  const p=this.room.players.get('local')
  if(m.type==='input'&&p&&m.life===p.life){
   p.queue.push({at:Date.now(),life:p.life,seq:m.seq,input:m.input,fire:m.input.fire,bomb:m.input.bomb,cancel:m.input.cancel})
   if(Number.isSafeInteger(m.ack)&&m.ack>=0)p.ack=m.ack
  }
  if(m.type==='lobby')this.deliver({type:'localExit'})
 }
 advance(now){
  if(!this.last)this.last=now
  this.acc+=Math.min(.05,(now-this.last)/1000);this.last=now
  while(this.acc>=1/60&&this.room.phase==='match'){
   this.acc-=1/60
   const human=this.room.players.get('local')
   for(const p of this.room.players.values())if(p.id!=='local'&&!p.dead){
    const s=p.state,t=human.state,dx=t.x-s.x,dy=t.y-s.y,dz=t.z-s.z,d=Math.hypot(dx,dz)||1
    const wave=Math.sin(this.room.time*.8+Number(p.id.slice(3))*2)
    const yaw=Math.atan2(dx,-dz)+wave*.18
    const pitch=Math.max(-1,Math.min(1,Math.atan2(dy,d)+.08*wave))
    p.input={yaw,pitch,forward:d>45?1:0,side:wave*.65,boost:d>130,lift:s.y<this.room.world.height(s.x,s.z)+28,
     fire:!human.dead&&d<300&&!terrainHit(s,t,this.room.world)&&wave>-.5,weapon:0,
     dodge:0,lock:!human.dead&&d<250&&wave>.7}
    p.received=Date.now()
   }
   tick(this.room,{
    send:(ws,m)=>{if(ws===this.human)this.deliver(m)},
    broadcast:(_r,m)=>this.deliver(m)
   })
  }
 }
}
