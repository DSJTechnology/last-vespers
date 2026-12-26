const {open} = require('./open.cjs')
const fs = require('node:fs')
const readline = require('node:readline')

;(async () => {
  const {app,p} = await open(process.argv[2]||'Gleam','blind-visitor')
  p.removeAllListeners('console')
  p.removeAllListeners('pageerror')
  const lines = readline.createInterface({input:process.stdin, terminal:false})
  const out = 'review/visitor'
  const start = Date.now()
  let n = 0
  const shot = async () => {
    const name = String(++n).padStart(3,'0')+'.jpg'
    await p.screenshot({path:out+'/'+name, quality:91})
    console.log('SHOT '+name+' @ '+((Date.now()-start)/1000).toFixed(1))
  }
  try {
    fs.mkdirSync(out,{recursive:true})
    await p.waitForTimeout(1100)
    await shot()
    console.log('READY')
    for await (const line of lines) {
      if (line.trim() === 'quit') break
      try {
        for (const action of line.trim().split(/\s*;\s*/)) {
          const [op,a,b,c,d,t] = action.split(/\s+/)
          if (op === 'click') await p.mouse.click(+a,+b,{delay:60})
          else if (op === 'move') await p.mouse.move(+a,+b)
          else if (op === 'wheel') await p.mouse.wheel(0,+a)
          else if (op === 'drag') {
            await p.mouse.move(+a,+b)
            await p.mouse.down({button:'right'})
            await p.mouse.move(+c,+d,{steps:+t||10})
            await p.mouse.up({button:'right'})
          }
          else if (op === 'wait') await p.waitForTimeout(+a)
          else if (op === 'hold') {
            for (const key of a.split('+')) await p.keyboard.down(key)
            await p.waitForTimeout(+b)
            for (const key of a.split('+')) await p.keyboard.up(key)
          }
          else if (op === 'down') await p.keyboard.down(a)
          else if (op === 'up') await p.keyboard.up(a)
          else if (op === 'shot') await shot()
          else if (op) await p.keyboard.press(op,{delay:65})
        }
        await p.waitForTimeout(180)
        await shot()
      } catch(err) {console.error(err.message)}
      console.log('READY')
    }
  } finally {
    lines.close()
    await app.close()
    console.log('CLOSED')
  }
})().catch(e=>{console.error(e.message);process.exitCode=1})
