"use strict";
const CACHE="reading-room-shell-v2.0.13",ASSETS=["./","./index.html","./style.css?v=0.2.13","./core.js?v=0.2.13","./storage.js?v=0.2.13","./app.js?v=0.2.13","./phase2.js?v=0.2.13","./manifest.webmanifest","./icon.svg","./icon-180.png","./icon-192.png","./icon-512.png"];
const COVER_CACHE="reading-room-covers-v1",MAX_COVERS=240;
let coverTail=Promise.resolve();
function isCoverURL(url){try{const u=new URL(url);if(u.protocol!=="https:"||u.username||u.password||u.port||u.hash)return false;if(u.hostname==="covers.openlibrary.org")return /^\/b\/(isbn|id|olid)\/[\w-]+-[SML]\.jpg$/.test(u.pathname)&&(!u.search||u.search==="?default=false");if(["books.google.com","books.googleusercontent.com"].includes(u.hostname))return ["/books/content","/books"].includes(u.pathname)&&/^[A-Za-z0-9_-]{6,80}$/.test(u.searchParams.get("id")||"")&&u.searchParams.get("img")==="1"&&[...u.searchParams.keys()].every(k=>["id","img","printsec","zoom","edge","source","sig","pg"].includes(k));return false;}catch{return false;}}
async function storeCover(cache,request,response){
 const work=coverTail.then(async()=>{try{const keys=await cache.keys();while(keys.length>=MAX_COVERS)await cache.delete(keys.shift());try{await cache.put(request,response.clone());}catch{const older=await cache.keys();for(const k of older.slice(0,12))await cache.delete(k);try{await cache.put(request,response.clone());}catch{}}}catch{}});
 coverTail=work.catch(()=>{});await work;
}
async function getCover(request){let cache;try{cache=await caches.open(COVER_CACHE);const hit=await cache.match(request);if(hit)return hit;}catch{}
 const response=await fetch(request);if(cache&&(response.ok||response.type==="opaque"))await storeCover(cache,request,response);return response;
}
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("reading-room-shell-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("message",e=>{if(e.data?.type==="discard-cover"&&isCoverURL(e.data.url)){e.waitUntil(caches.open(COVER_CACHE).then(c=>c.delete(e.data.url)).catch(()=>{}));}});
self.addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);if(r.method!=="GET")return;
 if(r.destination==="image"&&isCoverURL(r.url)){e.respondWith(getCover(r));return;}
 if(u.origin!==self.location.origin)return;const scope=new URL(self.registration.scope);if(!u.pathname.startsWith(scope.pathname))return;if(r.mode==="navigate"){e.respondWith(fetch(r).catch(async()=>await caches.match("./index.html")||Response.error()));return;}const local=ASSETS.some(a=>new URL(a,self.registration.scope).pathname===u.pathname);if(local)e.respondWith(caches.match(r).then(hit=>hit||fetch(r)));});
