// Run the shipped client and server against a throwaway multiplayer save.
// No browser hooks are shipped to players or exposed by the game server.
import { launchBrowser } from './browser-engine.js'
import { DatabaseSync } from 'node:sqlite'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
import { Game } from '../engine.js'

export async function session(prepare, run) {
  const file = join(mkdtempSync(join(tmpdir(), 'meridian-test-')), 'encounters.sqlite')
  const db = new DatabaseSync(file)
  const game = new Game(db)
  const add = (name, room, bag, x, z, color = 0) => {
    const p = game.join(() => {})
    game.enter(p, room)
    Object.assign(p.d, { name, bag, x, z, color, angle: 0 })
    return p.key
  }
  const keys = prepare(game, add)
  game.save()
  db.close()
  const server = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, DB: file, PORT: '0' },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  let browser
  try {
    const [out] = await once(server.stdout, 'data')
    const url = out.toString().match(/http:\/\/[^\s]*/)[0]
    browser = await launchBrowser()
    const problems = []
    async function open(index, width, height, touch = false, inspect) {
      const p = await browser.newPage({ isMobile: touch, hasTouch: touch, viewport: { width, height } })
      p.setDefaultTimeout(11000)
      p.on('pageerror', (e) => problems.push(e.stack || e.message))
      p.on('console', (m) => {
        if (m.type() === 'error' || /NaN|WebGL: INVALID|WebGL context lost/.test(m.text()))
          problems.push(m.text().slice(0, 178))
      })
      p.events = []
      p.on('websocket', (ws) =>
        ws.on('framereceived', ({ payload }) => {
          const m = JSON.parse(payload)
          if (['fx', 'line', 'voyage', 'moment'].includes(m.t)) p.events.push(m)
        }),
      )
      await p.addInitScript((key) => {
        if (key) sessionStorage.meridian = key
        window.lines = []
        window.takes = []
        // Identify speech by the downloaded recording, even when a noise buffer has the same length.
        const clips = new WeakMap()
        const bytes = Response.prototype.arrayBuffer
        Response.prototype.arrayBuffer = async function (...args) {
          const buffer = await bytes.apply(this, args)
          const match = this.url.match(/\/voice\/(\w+)\.mp3$/)
          if (match) clips.set(buffer, match[1])
          return buffer
        }
        const decode = AudioContext.prototype.decodeAudioData
        AudioContext.prototype.decodeAudioData = async function (...args) {
          const clip = clips.get(args[0])
          const buffer = await decode.apply(this, args)
          if (clip) clips.set(buffer, clip)
          return buffer
        }
        const start = AudioBufferSourceNode.prototype.start
        AudioBufferSourceNode.prototype.start = function (...args) {
          const clip = clips.get(this.buffer)
          if (clip) {
            const rec = {
              clip,
              duration: this.buffer.duration,
              ended: false,
              delay: args[0] - this.context.currentTime,
              offset: args[1] ?? 0,
            }
            takes.push(rec)
            this.addEventListener('ended', () => (rec.ended = true))
          }
          return start.apply(this, args)
        }
        document.addEventListener('DOMContentLoaded', () => {
          new MutationObserver(() => {
            for (const el of document.querySelectorAll('.subtitle:not([hidden])')) {
              if (el.textContent && el.textContent !== lines.at(-1)?.text)
                lines.push({ text: el.textContent, t: performance.now() })
            }
          }).observe(document.querySelector('#tags'), {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['hidden'],
          })
        })
      }, keys[index])
      await p.route('**/view.js', async (r) => {
        const response = await r.fetch()
        await r.fulfill({
          response,
          body:
            (await response.text()) +
            `
            window.finiteModels=()=>{
              for(const tree of [world,cabinet]){
                tree.traverseVisible(o=>{
                  if(!o.matrixWorld.elements.every(Number.isFinite)||!o.position.toArray().every(Number.isFinite)||!o.scale.toArray().every(Number.isFinite))
                    throw Error('Non-finite transform: '+o.name+' in '+(o.parent?.name||o.parent?.type))
                })
              }
              return true
            }
            window.glassOK=k=>!!active&&active.k===k&&selected.visible&&typeof selected.study==='function'&&cabinet.children.filter(o=>o.isGroup&&o.visible).length===1&&finiteModels()
            window.wheelStop=()=>({angle:sceneArt.stone.root.getObjectByName('wheelDisc').rotation.z,visible:sceneArt.stone.root.getObjectByName('wheelNumber').visible})
            window.stands=()=>sceneArt.parts.floats.map(o=>({index:o.i,k:o.k,show:o.q.visible}))
            window.litGlobes=()=>roomData.device.globes.length
            window.resources=()=>({...engine.info.memory})
            window.displayAt=(page)=>{
              const stand=sceneArt.dispatch?.stands.find(a=>a.page===page)
              if(!stand)return
              const point=stand.g.localToWorld(new (eye.position.constructor)(0,stand.top*.66,.26)).project(eye)
              return {x:(1+point.x)*innerWidth/2,y:(1-point.y)*innerHeight/2}
            }
            window.cast=()=>[...players.values()].filter(a=>!a.p.afar).map(a=>({zleen:a.zleen,ghost:a.ghost,visible:a.root.visible}))
            window.onStage=(name)=>{
              // Children can be constructed several seconds before their
              // parent becomes visible. Check the entire scene graph path.
              let o=world.getObjectByName(name)
              if (!o) return false
              for (;o;o=o.parent) if (!o.visible || o.scale.x<=.0001) return false
              return true
            }
          `,
        })
      })
      p.wake = async () => {
        assert.equal(await p.getAttribute('#audio', 'aria-pressed'), 'true')
        if (touch) {
          await p.tap('#help')
          await p.tap('#close')
        } else await p.keyboard.press('Shift')
      }
      p.act = async (sel) => (touch ? p.tap(sel) : p.click(sel))
      p.command = async (text) => {
        await p.keyboard.press('Enter')
        await p.fill('#command', text)
        await p.press('#command', 'Enter')
      }
      p.snap = async (tag) =>
        p.screenshot({ path: join(tmpdir(), 'resort-field' + tag + '.jpg'), quality: 92 })
      p.at = async (id) => {
        await p.waitForFunction((id) => window.locationShown?.(id), id)
        await p.waitForSelector('#passage', { state: 'hidden' })
      }
      p.site = async () => {
        await p.act('#look')
        await p.act('[data-op=site]')
      }
      await p.route('**/main.js', async (r) => {
        const response = await r.fetch()
        const hooks = `
          window.locationShown=id=>S.room?.id===id && document.querySelector('#title').textContent===S.room.title
          window.refreshRoom=()=>send({t:'resync'})
          window.sampleShot=take=>{
            if(S.room.id!==332)throw Error('Only scrub in the cinema')
            const room=structuredClone(S.room)
            room.received=performance.now()/1000
            room.device.frame=take?.frame
            room.device.detail=take?.title
            room.device.screening=take
            room.device.projection=take?{until:-take.frame,elapsed:take.elapsed}:undefined
            deliver(room)
          }
          window.inspectLift=()=>({x:S.pos.x,z:S.pos.z,room:S.pos.room,riding:S.pack.riding,guide:S.pack.guide,
            cab:S.room.device.cab,yaw:S.yaw,token:S.token})
          window.dropOnce=(kind,id)=>{
            const handle=ws.onmessage
            ws.onmessage=e=>{
              const data=JSON.parse(e.data)
              if(data.t===kind && (data.room??data.id)===id){
                ws.onmessage=handle
                return
              }
              handle(e)
            }
          }
          window.delayArrival=(id=351,visitor)=>{
            const handle=ws.onmessage,packets=[]
            ws.onmessage=e=>{
              const data=JSON.parse(e.data)
              const ready=visitor ? data.t==='frame' && data.room===id && data.visitors.some(p=>p.name===visitor)
                : data.t==='room' && data.id===id
              if(packets.length || ready){
                if(!packets.length && visitor){
                  // Split the effect and the new visitor roster across two frames.
                  requestAnimationFrame(()=>requestAnimationFrame(()=>{window.heldRoster=deliverArrival()}))
                }
                packets.push(e)
              } else handle(e)
            }
            window.deliverArrival=()=>{
              ws.onmessage=handle
              for(const e of packets)handle(e)
              return packets.length
            }
          }
        `
        await r.fulfill({ response, body: (await response.text()) + hooks })
      })
      if (inspect) await inspect(p)
      await p.goto(url)
      await p.waitForSelector('#cover', { state: 'hidden' })
      return p
    }
    try {
      await run({ open, url })
    } catch (error) {
      if (problems.length) console.error('Browser errors', problems.slice(0, 4))
      throw error
    }
    assert.deepEqual(problems, [])
  } finally {
    await browser?.close()
    server.kill()
  }
}
