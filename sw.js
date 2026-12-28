'use strict';
const VERSION='bv-voyage-quest-1.0.0',ROOT=new URL('./',self.location.href);
const urls=['./','index.html','launch.html','install.html','manifest.webmanifest','config.js','data.js','engine.js','app.js','style.css','hero.webp','thumbnail.jpg','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','icons/apple-touch-icon.png','launch.js','install.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll(urls.map(p=>new Request(new URL(p,ROOT).href,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('bv-voyage-quest-')&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const req=e.request,u=new URL(req.url);if(req.method!=='GET'||u.origin!==ROOT.origin||!u.pathname.startsWith(ROOT.pathname)||u.pathname.endsWith('/health.txt'))return;
 const key=u.pathname.slice(ROOT.pathname.length)||'./';
 if(!urls.includes(key)&&key!=='./')return;
 if(req.mode==='navigate'){e.respondWith(fetch(req).catch(async()=>{const c=await caches.open(VERSION);return await c.match(new URL(key,ROOT).href)||await c.match(new URL('index.html',ROOT).href)}));return}
 e.respondWith(caches.open(VERSION).then(async c=>{const canonical=new URL(key,ROOT).href;const hit=await c.match(canonical);if(hit)return hit;const res=await fetch(req);if(res.ok)await c.put(canonical,res.clone());return res}));
});
