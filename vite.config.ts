import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { brand } from './src/config/brand'

function offlineShell():Plugin {
  return {name:'static-campus-shell',apply:'build',enforce:'post',generateBundle(_,bundle){
    const files=['/index.html','/offline.html','/manifest.webmanifest','/icon-192.png','/icon-512.png',...Object.keys(bundle).filter(f=>f.startsWith('assets/')).map(f=>'/'+f)]
    this.emitFile({type:'asset',fileName:'manifest.webmanifest',source:JSON.stringify({
      name:brand.name+' campus volunteers',short_name:brand.name,id:'/',start_url:'/',scope:'/',display:'standalone',
      theme_color:brand.colors.crimson,background_color:brand.colors.paper,
      icons:[192,512].map(size=>({src:'/icon-'+size+'.png',sizes:size+'x'+size,type:'image/png',purpose:'any maskable'}))
    })})
    // Only the build can populate this cache. Runtime responses are never written.
    this.emitFile({type:'asset',fileName:'sw.js',source:`
const files = ${JSON.stringify(files)};
const cacheName = 'get-it-static-v2-' + ${JSON.stringify(files.find(f=>f.endsWith('.js')))};
// Cloudflare redirects /index.html and /offline.html. A browser rejects a redirected response for a page load, so store a clean copy.
async function store(cache, file) {
  const r = await fetch(file);
  if (!r.ok) throw new Error('Could not cache ' + file);
  await cache.put(file, r.redirected ? new Response(await r.blob(), {status: r.status, headers: r.headers}) : r);
}
self.addEventListener('install', e => e.waitUntil(caches.open(cacheName).then(c => Promise.all(files.map(f => store(c, f)))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith('get-it-static-') && key !== cacheName) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname === '/api' || url.pathname.startsWith('/api/')) return;
  const shell = e.request.mode === 'navigate' && (url.pathname === '/' || url.pathname === '/demo' || url.pathname.startsWith('/demo/'));
  if (!shell && e.request.mode === 'navigate' && url.pathname !== '/offline.html') {
    e.respondWith(fetch(e.request).catch(() => caches.open(cacheName).then(c => c.match('/offline.html'))));
    return;
  }
  if (url.search && !shell) return;
  const path = shell ? '/index.html' : url.pathname;
  if (!files.includes(path)) return;
  e.respondWith(caches.open(cacheName).then(c => c.match(path)).then(hit => hit || fetch(e.request)));
});`})
  }}
}
export default defineConfig({plugins:[react(),tailwind(),offlineShell()]})
