import {chromium} from 'playwright'
import {createServer} from 'vite'
const server=await createServer({server:{host:'127.0.0.1'}})
await server.listen()
let browser
try{
 browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:960,height:540}})
 await page.route('**/game.js',async route=>{
  const response=await route.fetch({headers:{accept:'application/javascript','sec-fetch-dest':'script'}})
  const source=(await server.transformRequest('/game.js')).code.replace('renderer.setAnimationLoop(now=>','window.tick=(now=>')
  await route.fulfill({response,body:source+`
   window.checkController=()=>{
    const check=(ok,message)=>{if(!ok)throw Error(message)}
    const pad={index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({value:0,pressed:false}))}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad],configurable:true})
    const button=(i,pressed)=>pad.buttons[i]={value:+pressed,pressed}
    drill=drills[1];practice();render(.016)
    pad.axes=[.5,-.5,0,-1];updateGamepad()
    check(padActive&&keys.d>0&&keys.d<1&&keys.w>0,'analog movement')
    check(keys.trigger,'right stick fires')
    const aimBefore=padAim.clone()
    onmousemove({movementX:70,movementY:-12,clientX:5,clientY:8})
    onwheel({deltaY:10})
    check(padActive&&padAim.equals(aimBefore),'mouse drift and wheel leave controller in charge')
    const previousAim=lastDuelAim.clone()
    smoothDuelAim(.01)
    check(lastDuelAim.distanceTo(previousAim)>0&&lastDuelAim.y<.95,'aim turns smoothly')
    for(let i=0;i<60;i++)smoothDuelAim(.01)
    clear();fire=0;primary=0;enemyFire=99;combat(.01,true)
    check(shots.some(b=>!b.bad&&b.v.y>.95),'right stick aims actual projectile')
    onkeydown({key:'w',code:'KeyW'})
    updateGamepad()
    check(!padActive,'keyboard takes control while stick is held')
    onkeyup({key:'w'})
    button(xbox.lt,true);updateGamepad()
    check(keys.track,'trigger acquires lock')
    rack.track(e,2,salvo)
    button(xbox.lt,false);updateGamepad()
    check(rack.queue.length>0&&!keys.track,'trigger release launches locked missiles')
    pad.axes=[0,0,0,0];button(xbox.rb,true);updateGamepad()
    check(tap.e,'right shoulder dodge')
    button(xbox.rb,false);updateGamepad()
    onmousedown({button:0,clientX:120,clientY:100})
    check(!padActive&&duelCursor?.x===120,'click reclaims duel aim')
    onmouseup({button:0})
    clear();cam.updateMatrixWorld()
    const [mx,my]=project(p.clone().add(new T.Vector3(-4,0,0)))
    onmousemove({movementX:-4,movementY:0,clientX:mx,clientY:my})
    for(let i=0;i<60;i++)smoothDuelAim(.01)
    shoot(false,false,0,4)
    check(shots.at(-1).v.x<-.95,'mouse aims actual projectile')
    change('close');pilot.v.set(20,0,0);pilot.active=0;p.wind=null;energy=100;enemyFire=99
    for(const k in tap)delete tap[k]
    tap.trigger=true;duel(.01,0,0)
    check(p.wind&&p.wind.x>0,'melee retains incoming momentum')
    drill='';reset();menu.hidden=true
    pad.axes=[0,-1,1,0];button(xbox.ls,true);button(xbox.a,true)
    updateGamepad();const yaw=air.yaw
    update(.01)
    check(air.yaw>yaw&&keys.w===1&&keys.shift&&keys[' '],'flight aim, move, boost and lift')
    pad.axes=[0,0,0,0];button(xbox.ls,false);button(xbox.a,false);updateGamepad()
    let chosen=-1
    const choices=[0,1,2].map(i=>['Test '+i,'Reward',()=>{chosen=i}])
    offer=makeOffer(choices)
    button(xbox.lb,true);updateGamepad()
    check(offer.selected===0&&!tap.q,'shoulder selects card without dodging')
    button(xbox.lb,false);button(xbox.right,true);updateGamepad()
    check(offer.selected===1,'D-pad selects card')
    button(xbox.right,false);button(xbox.up,true);updateGamepad()
    check(!offer&&chosen===1,'D-pad up confirms choice')
    button(xbox.up,false);updateGamepad();useMouse()
    offer=makeOffer(choices)
    const card=upgradeLayout(W,H,3)[2]
    onmousedown({button:0,clientX:card.x+card.w/2,clientY:card.y+card.h/2})
    check(!offer&&chosen===2,'mouse selects rendered card')
    xp=0;killChain.reset();earnXP(50,true);killChain.tick(2);earnXP(50,true)
    check(xp===125&&killChain.count===2,'kill XP chain applied to actual progression')
    p.set(center(lakes[0]),bed(lakes[0])+80,-lakes[0]+100)
    check(activeHazardWarnings(true,[]).some(w=>w.title==='DOWNDRAFT LAKE'),'early lake warning')
    render(.016)
    chosen=-1
    panel('CONTROLLER','MENU','',[['First',''],['Second','']],i=>chosen=i)
    button(xbox.down,true);updateGamepad()
    check(document.activeElement===menu.querySelectorAll('button')[1],'gamepad menu focus')
    button(xbox.down,false);updateGamepad()
    button(xbox.a,true);updateGamepad()
    check(chosen===1,'gamepad confirms menu item')
    return true
   }
  `})
 })
 await page.goto(server.resolvedUrls.local[0])
 await page.waitForFunction(()=>typeof window.checkController==='function')
 await page.evaluate(()=>window.checkController())
 console.log('Simulated Xbox controller and mouse duel aiming passed in the browser')
}finally{await browser?.close();await server.close()}
