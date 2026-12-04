import { test,expect } from '@playwright/test'
import { createServer } from 'node:http'
import { runtime } from '../tests/runtime.mjs'

test.use({serviceWorkers:'allow'})
test('private live contact stays out of caches with an installed service worker',async({page,context,baseURL})=>{
  const app=await runtime()
  // Put the real ephemeral Worker and the built static preview behind one loopback origin.
  const server=createServer(async(req,res)=>{
    try{
      const path=req.url??'/'
      let reply
      if(path.startsWith('/api/')){
        const chunks=[];for await(const chunk of req)chunks.push(chunk)
        const origin='http://'+req.headers.host
        reply=await app.mf.dispatchFetch(origin+path,{method:req.method,headers:req.headers,body:chunks.length?Buffer.concat(chunks):undefined})
      }else reply=await fetch(baseURL+path)
      res.writeHead(reply.status,{'Content-Type':reply.headers.get('Content-Type')??'application/octet-stream','Cache-Control':reply.headers.get('Cache-Control')??'no-cache'})
      res.end(Buffer.from(await reply.arrayBuffer()))
    }catch{res.writeHead(503);res.end()}
  })
  try{
    await app.enable()
    const owner=await app.enroll('fixture-owner','Sample Requester')
    const helper=await app.enroll('fixture-helper','Sample Volunteer')
    const id=await app.post(owner)
    await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve))
    const address=server.address()
    if(!address || typeof address==='string')throw Error('Loopback port unavailable')
    const origin='http://127.0.0.1:'+address.port
    await page.goto(origin+'/app')
    await expect(page.getByRole('button',{name:'Continue with Google'})).toBeEnabled()
    await page.screenshot({path:test.info().outputPath('live-sign-in.png'),fullPage:true})
    await page.evaluate(async()=>{
      await navigator.serviceWorker.ready
      if(!navigator.serviceWorker.controller)await new Promise<void>(resolve=>navigator.serviceWorker.addEventListener('controllerchange',()=>resolve(),{once:true}))
    })
    const firstLogin=await app.login('intro-tester')
    const firstCookie=firstLogin.headers.getSetCookie().find((v:string)=>v.startsWith('__Host-getit_session='))!
    await context.addCookies([{name:'__Host-getit_session',value:firstCookie.split(';')[0].split('=')[1],domain:'127.0.0.1',path:'/',secure:true,httpOnly:true,sameSite:'Lax'}])
    await page.reload()
    await expect(page.getByRole('heading',{name:'Your first pickup'})).toBeVisible()
    await expect(page.getByRole('heading',{name:'How we verify you'})).toBeVisible()
    await page.getByRole('button',{name:'Continue to profile and consent'}).click()
    await expect(page.getByRole('heading',{name:'Profile and consent'})).toBeFocused()
    await page.getByLabel('Display name').fill('Sample New Tester')
    await page.getByLabel('Mobile number (10 digits)').fill('9000000002')
    await page.getByLabel('I consent to using my details for campus pickups.').check()
    await page.getByRole('button',{name:'Save profile'}).click()
    await expect(page.getByRole('heading',{name:'Live pickup board'})).toBeVisible()
    await page.getByRole('button',{name:/What would you do/}).click()
    await expect(page.getByRole('heading',{name:'What would you do?'})).toBeFocused()
    await page.getByRole('button',{name:/Release the pickup now/}).click()
    await expect(page.getByText(/Good call\./)).toBeVisible()
    await page.screenshot({path:test.info().outputPath('live-volunteer.png'),fullPage:true})
    await page.getByRole('button',{name:'Back'}).click()
    await expect(page.getByRole('heading',{name:'Live pickup board'})).toBeVisible()
    await page.getByRole('button',{name:'Profile',exact:true}).click()
    await expect(page.getByText('9000000002',{exact:true})).toBeVisible()
    await page.getByRole('button',{name:'Edit details'}).click()
    await expect(page.getByLabel('Mobile number (10 digits)')).toHaveValue('9000000002')
    await expect(page.getByLabel('Display name')).toHaveValue('Sample New Tester')
    await expect(page.getByLabel(/Digital ID/)).toHaveCount(0)
    await page.getByLabel('Display name').fill('Sample Renamed Tester')
    await page.getByRole('button',{name:'Save profile'}).click()
    await expect(page.getByRole('status')).toHaveText('Profile saved.')
    await expect(page.getByText('Not in this address',{exact:true})).toBeVisible()
    await page.screenshot({path:test.info().outputPath('live-profile.png'),fullPage:true})
    await context.addCookies([{name:'__Host-getit_session',value:helper.split('=')[1],domain:'127.0.0.1',path:'/',secure:true,httpOnly:true,sameSite:'Lax'}])
    await page.reload()
    await expect(page.getByRole('heading',{name:'Live pickup board'})).toBeVisible()
    await page.getByRole('heading',{name:'Sealed meal'}).waitFor()
    await page.screenshot({path:test.info().outputPath('live-board.png'),fullPage:true})
    await page.getByRole('button',{name:/Sealed meal/}).click()
    await page.getByRole('button',{name:'Accept pickup'}).click()
    await page.getByRole('button',{name:'My fetches'}).click()
    await page.getByRole('button',{name:/Sealed meal/}).click()
    await expect(page.getByText('9000000001',{exact:true})).toBeVisible()
    await page.screenshot({path:test.info().outputPath('live-detail.png'),fullPage:true})
    const cached=await page.evaluate(async(id)=>{
      const response=await fetch('/api/requests/'+id)
      const data=await response.json()
      const entries:string[]=[]
      for(const name of await caches.keys()){
        const cache=await caches.open(name)
        for(const key of await cache.keys()){
          const body=await (await cache.match(key))!.text()
          if(body.includes(data.contact.phone)||body.includes('Sample Requester'))throw Error('Contact found in Cache Storage')
          entries.push(new URL(key.url).pathname)
        }
      }
      return {entries,policy:response.headers.get('Cache-Control')}
    },id)
    expect(cached.policy).toContain('no-store')
    expect(cached.entries).toContain('/index.html')
    expect(cached.entries.every(p=>p==='/offline.html'||p==='/index.html'||p==='/manifest.webmanifest'||/^\/icon-(192|512)\.png$/.test(p)||p.startsWith('/assets/'))).toBe(true)
    await context.setOffline(true)
    expect(await page.evaluate(async id=>{try{await fetch('/api/requests/'+id);return true}catch{return false}},id)).toBe(false)
    await page.goto(origin+'/app')
    await expect(page.getByRole('heading',{name:'You’re offline'})).toBeVisible()
    await page.getByRole('link',{name:'Open the fictional demo'}).click()
    await expect(page.getByRole('heading',{name:'Pickup board'})).toBeVisible()
  }finally{server.closeAllConnections();server.close();await app.mf.dispose()}
})
