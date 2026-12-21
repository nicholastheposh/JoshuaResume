import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {gamepadControls,stick,xbox} from './gamepad-controls.js'
import {strikeDirection} from './duel-controls.js'

const poll=gamepadControls()
const pad={index:0,connected:true,mapping:'standard',axes:[0,0,0,0],
 buttons:Array.from({length:17},()=>({value:0,pressed:false}))}
const button=(index,value)=>{pad.buttons[index]={value,pressed:value===1}}
assert.equal(stick(.08,-.05).amount,0)
assert.equal(poll([pad]).active,false)
pad.axes=[.6,-.8,-1,0]
button(xbox.lt,.7)
let input=poll([pad])
assert.ok(input.move.x>0&&input.move.y>0)
assert.equal(input.aim.x,-1)
assert.equal(input.aimPressed,true)
assert.equal(input.pressed[xbox.lt],true)
input=poll([pad])
assert.equal(input.aimPressed,false)
assert.equal(input.pressed[xbox.lt],false)
button(xbox.lt,0);pad.axes=[0,0,0,0]
assert.equal(poll([pad]).released[xbox.lt],true)
assert.equal(poll([]).disconnected,true)

const back=new Vector3(-1,0,0)
assert.ok(strikeDirection(new Vector3(),back).distanceTo(back)<.001)
const moving=new Vector3(20,0,0)
const redirected=strikeDirection(moving,back)
assert.ok(redirected.x>0&&redirected.y>0)
assert.equal(moving.x,20)
console.log('Xbox mapping, analog deadzone, trigger release and momentum-limited strikes passed')
