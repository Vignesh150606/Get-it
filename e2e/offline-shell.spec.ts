import { test,expect } from '@playwright/test'
import { createServer } from 'node:http'

test.use({serviceWorkers:'allow'})
test('the installed offline shell still opens pages behind Cloudflare style HTML redirects',async({page,baseURL})=>{
  // Cloudflare static assets answer /name.html with a redirect. Vite preview does not, so copy that here.
  const redirects:Record<string,string>={'/index.html':'/','/offline.html':'/offline'}
  const server=createServer(async(req,res)=>{
    const path=req.url??'/'
    if(redirects[path]){res.writeHead(307,{Location:redirects[path]});res.end();return}
    try{
      const reply=await fetch(baseURL+(path==='/offline'?'/offline.html':path))
      res.writeHead(reply.status,{'Content-Type':reply.headers.get('Content-Type')??'application/octet-stream','Cache-Control':'no-cache'})
      res.end(Buffer.from(await reply.arrayBuffer()))
    }catch{res.writeHead(503);res.end()}
  })
  const stop=()=>new Promise<void>(resolve=>{server.close(()=>resolve());server.closeAllConnections()})
  try{
    await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve))
    const address=server.address()
    if(!address || typeof address==='string')throw Error('Loopback port unavailable')
    const origin='http://127.0.0.1:'+address.port
    await page.goto(origin+'/')
    await page.evaluate(async()=>{
      await navigator.serviceWorker.ready
      if(!navigator.serviceWorker.controller)await new Promise<void>(resolve=>navigator.serviceWorker.addEventListener('controllerchange',()=>resolve(),{once:true}))
    })
    for(const path of ['/','/demo']){
      await page.goto(origin+path)
      await expect(page.locator('h1')).toBeVisible()
    }
    await stop()
    await page.goto(origin+'/demo')
    await expect(page.locator('h1')).toBeVisible()
    await page.goto(origin+'/app')
    await expect(page.locator('h1')).toContainText(/offline/i)
  }finally{if(server.listening)await stop()}
})
