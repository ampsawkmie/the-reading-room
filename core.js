(function(root,factory){const api=factory();if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.RRCore=api;})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const FORMAT="the-reading-room",SCHEMA=2,MAX_BYTES=10*1024*1024,MAX_RECORDS=25000;
const MAX_COVER_LENGTH=48000;
const trim=(v,m=250)=>typeof v==="string"?v.trim().slice(0,m):"";
const statuses=new Set(["unread","partly","finished"]);
const normalizeISBN=s=>String(s||"").replace(/[^0-9Xx]/g,"").toUpperCase();
function isbnValid(s){s=normalizeISBN(s);if(/^\d{13}$/.test(s))return [...s].reduce((v,c,i)=>v+Number(c)*(i%2?3:1),0)%10===0;if(/^\d{9}[\dX]$/.test(s))return [...s].reduce((v,c,i)=>v+(c==="X"?10:Number(c))*(10-i),0)%11===0;return false;}
function isbnKey(s){s=normalizeISBN(s);if(s.length===10&&isbnValid(s)){let n="978"+s.slice(0,9);return n+((10-[...n].reduce((a,c,i)=>a+Number(c)*(i%2?3:1),0)%10)%10);}return s;}
const fold=s=>trim(s,500).normalize("NFKC").toLocaleLowerCase().replace(/\s+/g," ");
function coverValue(v){if(typeof v!=="string")return "";if(v.length<=500&&/^https:\/\/covers\.openlibrary\.org\/b\/(isbn|id|olid)\/[\w-]+-[SML]\.jpg(?:\?default=false)?$/.test(v))return v;if(v.length<=MAX_COVER_LENGTH&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(v))return v;return "";}
function coverTitle(v){return fold(v).normalize("NFKD").replace(/\p{M}/gu,"").replace(/[^\p{L}\p{N}]+/gu," ").trim();}
function coverMatches(book,docs){const title=coverTitle(book.title),author=coverTitle(book.author),out=[];for(const d of Array.isArray(docs)?docs:[]){const id=Number(d.cover_i);if(!Number.isSafeInteger(id)||id<=0)continue;const t=coverTitle(d.title),authors=Array.isArray(d.author_name)?d.author_name:[],a=authors.map(coverTitle);if(!t||!title)continue;const titleMatch=t===title||t.startsWith(title+" ")||title.startsWith(t+" ");const authorMatch=!!author&&a.some(v=>v&&(" "+author+" ").includes(" "+v+" ")||v&&(" "+v+" ").includes(" "+author+" "));if(!titleMatch||author&&!authorMatch)continue;const url="https://covers.openlibrary.org/b/id/"+id+"-M.jpg?default=false";if(out.some(v=>v.url===url))continue;out.push({url,title:String(d.title||""),author:authors.join(", "),strong:t===title&&authorMatch});}return out.sort((a,b)=>Number(b.strong)-Number(a.strong)).slice(0,6);}
function book(b,strict=false){
 if(!b||typeof b!=="object"||Array.isArray(b))throw Error("Invalid book record.");
 if(!trim(b.title,240))throw Error("A book has no title.");
 const id=trim(b.id,120);if(!id)throw Error("A book has no identifier.");
 if(strict&&b.status!=null&&!statuses.has(b.status))throw Error("Unsupported reading status.");
 const safeCover=coverValue(b.cover);
 return {id,title:trim(b.title,240),author:trim(b.author,240),subject:trim(b.subject,200),location:trim(b.location,200),isbn:trim(b.isbn,40),edition:trim(b.edition,200),status:statuses.has(b.status)?b.status:null,favourite:b.favourite===true,queued:b.queued===true&&b.wishlist!==true,wishlist:b.wishlist===true,color:Number.isInteger(b.color)&&b.color>=0?b.color%9:0,added:Number.isFinite(b.added)?b.added:0,queueOrder:Number.isFinite(b.queueOrder)?b.queueOrder:null,cover:safeCover};
}
function records(list,strict=true){if(!Array.isArray(list)||list.length>MAX_RECORDS)throw Error("Backup has too many records or invalid record list.");const ids=new Set();return list.map(v=>{let b=book(v,strict);if(ids.has(b.id))throw Error("Duplicate record identifier in backup.");ids.add(b.id);return b;});}
function deleted(list,active=[]){if(!Array.isArray(list)||list.length>MAX_RECORDS)throw Error("Invalid deleted records.");const ids=new Set(active.map(b=>b.id));return list.map(v=>{let b=book(v.book,true);if(ids.has(b.id))throw Error("Duplicate identifier in deleted records.");ids.add(b.id);return {book:b,deletedAt:Number.isFinite(v.deletedAt)?v.deletedAt:0};});}
const MODES=Object.freeze(["demo","library","niece"]);
function modeValue(m){if(!MODES.includes(m))throw Error("Unknown library type.");return m;}
function libraryLabel(m){return ({demo:"Sample library",library:"My library",niece:"Niece’s library"})[modeValue(m)];}
const ACTIVE_MODES=Object.freeze(["library","niece"]);
function normalizeLabel(value){return typeof value==="string"?value.trim().replace(/\s+/g," ").slice(0,32):"";}
function backupFilename(m){return ({demo:"reading-room-demo-backup.json",library:"reading-room-backup.json",niece:"reading-room-niece-backup.json"})[modeValue(m)];}
function newMeta(){return {revision:0,remote:null,lastExport:null};}
function validateCatalogueState(s){
 if(!s||s.schema!==2||!MODES.includes(s.mode)||!Number.isInteger(s.generation)||s.generation<1)throw Error("Local catalogue has an unsupported format. Restore a portable backup rather than resetting.");
 if(!s.records||!s.deleted||!s.meta)throw Error("Local catalogue is incomplete. Restore a portable backup rather than resetting.");
 s.recovery=s.recovery||{demo:null,library:null};
 // Add only the missing third catalogue, preserving the two existing catalogues and revisions.
 const present=["records","deleted","meta"].map(k=>Object.prototype.hasOwnProperty.call(s[k],"niece"));
 if(!present.some(Boolean)){if(s.mode==="niece")throw Error("Niece’s catalogue is missing.");s.records.niece=[];s.deleted.niece=[];s.meta.niece=newMeta();}
 else if(!present.every(Boolean))throw Error("Niece’s catalogue is incomplete. Restore a portable backup rather than resetting.");
 for(const m of MODES){s.records[m]=records(s.records[m]);s.deleted[m]=deleted(s.deleted[m],s.records[m]);s.meta[m]=Object.assign(newMeta(),s.meta[m]);if("label" in s.meta[m])s.meta[m].label=normalizeLabel(s.meta[m].label);if(!(m in s.recovery))s.recovery[m]=null;}
 return s;
}
function importTitleList(text,existing,uuid,wishlist=false){
 text=String(text);if(new TextEncoder().encode(text).length>MAX_BYTES)throw Error("Book list is too large.");
 const lines=text.split(/\r?\n/).map(v=>v.trim()).filter(Boolean);if(lines.length+existing.length>MAX_RECORDS)throw Error("Too many records.");
 if(!lines.length)throw Error("Enter at least one book title.");
 const added=[],combined=existing.slice();let skipped=0,untitled=0;
 for(const line of lines){const raw=line.replace(/^[-•]\s+/,"");const split=raw.includes("|")?raw.split("|"):raw.split("\t");const title=trim(split.shift(),240),author=trim(split.join(split.length>1?" | ":""),240);
  if(!title){untitled++;continue;}
  const b=book({id:uuid(),title,author,wishlist,added:Date.now(),color:combined.length%9});
  if(duplicate(combined,b)||combined.some(v=>fold(v.title)===fold(b.title)&&(!v.author||!b.author))){skipped++;continue;}
  combined.push(b);added.push(b);
 }
 return {added,skipped,untitled};
}
function stateSlice(mode,books,trash,revision=0,label){const b=records(books),d=deleted(trash,b);const p={format:FORMAT,schema:SCHEMA,mode:modeValue(mode),revision:Math.max(0,Math.trunc(Number(revision)||0)),books:b,deleted:d};if(typeof label==="string")p.label=normalizeLabel(label);return p;}
const encoder=new TextEncoder();
async function sha256(text){const digest=await crypto.subtle.digest("SHA-256",encoder.encode(text));return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");}
async function buildBackup(mode,books,trash,revision=0,label){const payload=stateSlice(mode,books,trash,revision,label);const checksum=await sha256(JSON.stringify(payload));return {format:FORMAT,schema:SCHEMA,createdAt:new Date().toISOString(),checksum,payload};}
async function validateBackup(text){if(typeof text!=="string"||encoder.encode(text).length>MAX_BYTES)throw Error("Backup is too large or unreadable.");let raw;try{raw=JSON.parse(text);}catch{throw Error("Not a valid JSON backup.");}
 if(raw.format!==FORMAT||raw.schema!==SCHEMA||raw.payload?.format!==FORMAT||raw.payload?.schema!==SCHEMA)throw Error("This is not a supported Reading Room backup.");
 if(!/^[a-f0-9]{64}$/.test(raw.checksum)||await sha256(JSON.stringify(raw.payload))!==raw.checksum)throw Error("Backup checksum does not match. Choose an intact file.");
 const p=stateSlice(raw.payload.mode,raw.payload.books,raw.payload.deleted,raw.payload.revision,raw.payload.label);return {createdAt:trim(raw.createdAt,80),checksum:raw.checksum,payload:p};
}
function duplicate(list,b,except){const key=isbnKey(b.isbn);const t=fold(b.title),a=fold(b.author);return list.find(v=>v.id!==except&&(key&&isbnKey(v.isbn)===key||t&&t===fold(v.title)&&a===fold(v.author)));}
function csvParse(text){text=String(text).replace(/^\uFEFF/,"");if(encoder.encode(text).length>MAX_BYTES)throw Error("CSV file is too large.");let rows=[],r=[],field="",quoted=false,closed=false;for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'){if(text[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}else field+=c;continue;}if(closed&&c!==","&&c!=="\r"&&c!=="\n"&&!/\s/.test(c))throw Error("Malformed CSV near row "+(rows.length+1)+".");if(c==='"'&&!field&&!closed){quoted=true;}else if(c===","){r.push(field);field="";closed=false;}else if(c==="\r"||c==="\n"){if(c==="\r"&&text[i+1]==="\n")i++;r.push(field);if(r.some(v=>v!==""))rows.push(r);r=[];field="";closed=false;}else if(!closed)field+=c;if(rows.length>MAX_RECORDS+1)throw Error("CSV has too many rows.");}if(quoted)throw Error("Unclosed quotation in CSV.");r.push(field);if(r.some(v=>v!==""))rows.push(r);return rows;}
const columns=["title","author","subject","location","isbn","edition","status","favourite","queued","wishlist"];
function csvExport(list){const q=v=>{let s=String(v??"");if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};return "\uFEFF"+columns.join(",")+"\r\n"+list.map(b=>columns.map(k=>q(b[k])).join(",")).join("\r\n");}
function csvImport(text,existing,uuid){const rows=csvParse(text);if(!rows.length)throw Error("CSV is empty.");const normalizeHeader=s=>fold(s).replace(/[_-]/g," ");const heads=rows[0].map(normalizeHeader), aliases={title:["title","book","book title"],author:["author","authors"],subject:["subject","genre","category"],location:["location","shelf","shelf location"],isbn:["isbn","isbn13","isbn10"],edition:["edition","publisher"],status:["status","reading status"],favourite:["favourite","favorite"],queued:["queued","read next"],wishlist:["wishlist"]};const index=Object.fromEntries(Object.keys(aliases).map(k=>[k,heads.findIndex(v=>aliases[k].includes(v))]));if(index.title<0)throw Error("CSV needs a Title column.");const added=[],combined=existing.slice();let skipped=0,untitled=0;for(const row of rows.slice(1)){const v=k=>index[k]<0?"":String(row[index[k]]||"").trim();if(!v("title")){untitled++;continue;}const s=fold(v("status"));const status=s==="unread"?"unread":s==="finished"||s==="read"?"finished":["partly","partly read","half read","reading","in progress"].includes(s)?"partly":null;const yes=k=>["true","yes","1","y"].includes(fold(v(k)));const b=book({id:uuid(),title:v("title"),author:v("author"),subject:v("subject"),location:v("location"),isbn:v("isbn"),edition:v("edition"),status,favourite:yes("favourite"),queued:yes("queued"),wishlist:yes("wishlist"),added:Date.now(),color:combined.length%9});if(duplicate(combined,b)){skipped++;continue;}combined.push(b);added.push(b);}return {added,skipped,untitled};}
const encode64=str=>{const bytes=encoder.encode(str);let s="";for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.slice(i,i+8192));return btoa(s);};
const decode64=str=>new TextDecoder().decode(Uint8Array.from(atob(String(str).replace(/\s/g,"")),c=>c.charCodeAt(0)));
function githubClient({repository,token,fetcher=fetch}){
 if(!/^[A-Za-z0-9-]{1,39}\/the-reading-room-data$/i.test(repository))throw Error("Use a dedicated repository named the-reading-room-data.");
 if(!/^github_pat_[A-Za-z0-9_]+$/.test(token))throw Error("Use a fine-grained GitHub token, not a password or classic token.");
 const base="https://api.github.com/repos/"+repository,headers={Accept:"application/vnd.github+json",Authorization:"Bearer "+token,"Content-Type":"application/json"};
 const request=async(url,opts={})=>{let response;try{response=await fetcher(url,{cache:"no-store",redirect:"error",referrerPolicy:"no-referrer",...opts,headers:{...headers,...opts.headers}});}catch{throw Error("GitHub cannot be reached. Your local data is still available.");}if(response.status===401)throw Error("GitHub token is invalid or expired. Reconnect.");if(response.status===403)throw Error("GitHub denied access or rate limited the request. Check repository permissions.");return response;};
 const check=async()=>{let r=await request(base);if(!r.ok)throw Error("Repository unavailable; check its name and token access.");let p=await r.json();if(p.full_name?.toLowerCase()!==repository.toLowerCase()||p.private!==true||p.visibility!=="private"||p.has_pages!==false||p.archived===true)throw Error("Backup is blocked: repository must be private, not archived, and must not have GitHub Pages enabled.");return p;};
 const urlFor=m=>base+"/contents/"+backupFilename(m);
 const read=async mode=>{await check();const url=urlFor(mode),r=await request(url);if(r.status===404)return null;if(!r.ok)throw Error("GitHub backup could not be read.");const d=await r.json();if(!/^[0-9a-f]{40}$/.test(d.sha)||d.type!=="file")throw Error("Remote backup is not a valid file.");if(d.size>MAX_BYTES)throw Error("Remote backup exceeds supported size.");let text;if(d.encoding==="base64"&&d.content)text=decode64(d.content);else{const raw=await request(url,{headers:{Accept:"application/vnd.github.raw+json"}});if(!raw.ok)throw Error("Remote backup download failed.");text=await raw.text();}const backup=await validateBackup(text);if(backup.payload.mode!==mode)throw Error("Remote backup belongs to another mode.");return {sha:d.sha,backup};};
 const save=async(mode,backup,expectedSha)=>{await check();const current=await read(mode);if(current?.sha!==expectedSha && !(current===null&&expectedSha===null))throw Error("REMOTE_CONFLICT: Another backup version exists. Restore or reconcile it before writing.");if(backup.payload.mode!==mode)throw Error("Wrong backup type.");const content=encode64(JSON.stringify(backup,null,2));if(content.length>MAX_BYTES*1.4)throw Error("Backup too large.");const body={message:"Reading Room: versioned "+mode+" backup",content};if(current)body.sha=current.sha;
 const r=await request(urlFor(mode),{method:"PUT",body:JSON.stringify(body)});if(!r.ok)throw Error(r.status===409||r.status===422?"REMOTE_CONFLICT: GitHub changed or rejected the backup. Reconnect and review.":"GitHub did not confirm the backup.");const result=await r.json();const confirmed=await read(mode);if(!confirmed||confirmed.backup.checksum!==backup.checksum||confirmed.sha!==result.content?.sha)throw Error("Backup write returned, but read-back verification failed. Review and reconnect.");return confirmed;};
 return {check,read,save};
}
return {FORMAT,SCHEMA,MAX_BYTES,MAX_RECORDS,MAX_COVER_LENGTH,coverValue,coverMatches,MODES,ACTIVE_MODES,normalizeLabel,modeValue,libraryLabel,backupFilename,validateCatalogueState,importTitleList,normalizeISBN,isbnValid,isbnKey,book,records,deleted,stateSlice,buildBackup,validateBackup,duplicate,csvParse,csvExport,csvImport,githubClient,sha256,encode64,decode64};
});
