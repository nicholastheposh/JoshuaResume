import {chromium} from 'playwright'
import {createServer} from 'vite'

const server=await createServer({server:{host:'127.0.0.1'}})
await server.listen()
let browser
try{
 browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 await page.goto(server.resolvedUrls.local[0])
 await page.getByRole('button',{name:/Sound studio/i}).click()
 const knob=page.getByRole('slider',{name:'Overall volume'})
 await knob.focus()
 for(let i=0;i<24;i++)await page.keyboard.press('ArrowLeft')
 const volume=await page.evaluate(()=>JSON.parse(localStorage.getItem('frisbee.audio.v1')).masterVolume)
 if(volume!==76)throw Error(`Master volume was ${volume}`)
 await page.getByLabel('Mute music').check()
 await page.getByRole('button',{name:'Close'}).click()
 await page.getByRole('button',{name:/Sound studio/i}).click()
 if(await knob.getAttribute('aria-valuenow')!=='76')throw Error('Master volume did not persist')
 if(!await page.getByLabel('Mute music').isChecked())throw Error('Music mute did not persist')
 await page.getByLabel('Mute music').uncheck()
 await page.getByRole('button',{name:'Preview'}).nth(6).click()
 await page.waitForTimeout(100)
 if(errors.length)throw Error(errors.join('; '))
 console.log('Sound studio controls, persistence, and music preview passed')
}finally{await browser?.close();await server.close()}
