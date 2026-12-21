const CACHE='canasta-v2.0.0'
const assets=['./','index.html','app.js','sync.js','model.js','styles.css','manifest.webmanifest','icon.svg']
const urls=assets.map(path=>new URL(path,self.registration.scope).href)
self.addEventListener('install',event=>event.waitUntil(
  caches.open(CACHE).then(cache=>cache.addAll(urls.map(url=>new Request(url,{cache:'reload'}))))
))
self.addEventListener('activate',event=>event.waitUntil(
  caches.keys().then(keys=>Promise.all(keys.filter(k=>/^canasta-v[\d.]+$/.test(k)&&k!==CACHE).map(k=>caches.delete(k))))
))
self.addEventListener('fetch',event=>{
  if(event.request.method==='GET'&&urls.includes(event.request.url))
    event.respondWith(caches.open(CACHE).then(cache=>cache.match(event.request)).then(hit=>hit||fetch(event.request)))
})
