"use strict";
window.RRStore=(()=>{
const DB="reading-room-local-v2",STORE="state",KEY="catalogue";
let dbPromise=null;
function db(){if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE)};r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();dbPromise=null};resolve(r.result)};r.onerror=()=>{dbPromise=null;reject(r.error||Error("Local database could not open."))};r.onblocked=()=>{dbPromise=null;reject(Error("Close other Reading Room tabs and retry."))}});return dbPromise;}
async function get(){const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction(STORE,"readonly"),r=t.objectStore(STORE).get(KEY);r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>reject(r.error);t.onabort=()=>reject(t.error)});}
async function put(value,expected){const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction(STORE,"readwrite"),store=t.objectStore(STORE),get=store.get(KEY);let problem=null;get.onsuccess=()=>{const current=get.result?.generation??0;if(current!==expected){problem=Error("Another tab changed the local catalogue. Export this copy before reloading.");t.abort();return;}store.put(value,KEY)};t.oncomplete=()=>resolve();t.onabort=()=>reject(problem||t.error||Error("Local save failed."));t.onerror=()=>reject(t.error||Error("Local save failed."))});}
return {get,put};
})();
