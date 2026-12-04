import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('mobile routes expose labelled controls, keyboard focus and pickup status', async ({page}) => {
  test.setTimeout(120000)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link',{name:'Skip to content'})).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
  expect(await page.evaluate(()=>getComputedStyle(document.documentElement).scrollBehavior)).toBe('auto')
  for(const path of ['/','/demo','/demo/create','/demo/profile','/demo/pickup/sample-0','/demo/leaders','/privacy','/terms','/safety','/volunteer','/app']){
    await page.goto(path)
    await expect(page.locator('h1')).toBeVisible()
    const {violations}=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
    expect(violations.map(v=>[v.id,v.nodes.map(n=>n.target)]),path).toEqual([])
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(375)
  }
  await expect(page.getByRole('alert')).toContainText('Live mode is switched off')
  await page.goto('/demo/pickup/sample-0')
  await expect(page.getByRole('list',{name:/Pickup timeline/})).toBeVisible()
  await expect(page.getByRole('status')).toContainText('Pickup status: Open')
  await page.getByRole('navigation',{name:'Project information'}).getByRole('link',{name:'Safety'}).click()
  await expect(page.getByRole('main')).toBeFocused()
})

test('installation instructions match the phone and use an available native prompt',async({browser})=>{
  for(const platform of ['iPhone','Android']){
    const context=await browser.newContext({userAgent:platform,viewport:{width:375,height:812}})
    const page=await context.newPage()
    await page.goto('http://127.0.0.1:4198/')
    const card=page.getByRole('complementary',{name:/home screen/})
    await expect(card).toContainText(platform==='iPhone'?'Safari':'Chrome on Android')
    if(platform==='Android'){
      await page.evaluate(()=>{
        const e=Object.assign(new Event('beforeinstallprompt',{cancelable:true}),{
          prompt:async()=>{},userChoice:Promise.resolve({outcome:'accepted'})
        })
        window.dispatchEvent(e)
      })
      await card.getByRole('button',{name:'Install app'}).click()
      await expect(card.getByRole('status')).toHaveText('Install request accepted.')
    }
    await context.close()
  }
})
