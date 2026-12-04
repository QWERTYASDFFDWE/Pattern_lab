'use strict';
// Change this version whenever app files change. Keep old caches for open older tabs.
const CACHE='pattern-lab-pwa-0.43.1';
const ASSETS=['index.html','pwa.js','manifest.webmanifest','icon-192.png','icon-512.png'];
const base=self.registration.scope;
const url=name=>new URL(name,base).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);try{await cache.addAll(ASSETS.map(name=>new Request(url(name),{cache:'reload'})));}catch(e){await caches.delete(CACHE);throw e;}})()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('message',event=>{if(event.data?.type==='PATTERN_LAB_ACTIVATE')event.waitUntil(self.skipWaiting());});
self.addEventListener('fetch',event=>{const r=event.request;if(r.method!=='GET'||!r.url.startsWith(base))return;const path=new URL(r.url).pathname,root=new URL(base).pathname;if(r.mode==='navigate'&&(path===root||path===root+'index.html')){event.respondWith((async()=>{const c=await caches.open(CACHE);return await c.match(url('index.html'))||fetch(r);})());return;}if(ASSETS.some(a=>r.url===url(a))){event.respondWith((async()=>{const c=await caches.open(CACHE);return await c.match(r)||fetch(r);})());}});
