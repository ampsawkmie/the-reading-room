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
function googleImage(v){if(typeof v!=="string"||v.length>1000)return "";try{const u=new URL(v.replace(/^http:/,"https:"));if(u.protocol!=="https:"||u.username||u.password||u.port||u.hash||!["books.google.com","books.googleusercontent.com"].includes(u.hostname)||!["/books/content","/books"].includes(u.pathname)||!/^[A-Za-z0-9_-]{6,80}$/.test(u.searchParams.get("id")||"")||u.searchParams.get("img")!=="1")return "";const allowed=new Set(["id","img","printsec","zoom","edge","source","sig","pg"]);for(const key of [...u.searchParams.keys()])if(!allowed.has(key))u.searchParams.delete(key);return u.href;}catch{return "";}}
function googleBookCover(v){if(typeof v!=="string")return "";const image=googleImage(v);if(image)return image;try{const u=new URL(v.trim());if(u.protocol!=="https:"||u.username||u.password||!["books.google.com","books.google.co.in"].includes(u.hostname)||!/^\/books(?:\/|$)/.test(u.pathname))return "";const id=u.searchParams.get("id");if(!/^[A-Za-z0-9_-]{6,80}$/.test(id||""))return "";return "https://books.google.com/books/content?"+new URLSearchParams({id,printsec:"frontcover",img:"1",zoom:"1",source:"gbs_api"});}catch{return "";}}
function coverValue(v){if(typeof v!=="string")return "";const google=googleImage(v);if(google)return google;if(v.length<=500&&/^https:\/\/covers\.openlibrary\.org\/b\/(isbn|id|olid)\/[\w-]+-[SML]\.jpg(?:\?default=false)?$/.test(v))return v;if(v.length<=MAX_COVER_LENGTH&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(v))return v;return "";}
function coverTitle(v){return fold(v).normalize("NFKD").replace(/\p{M}/gu,"").replace(/[^\p{L}\p{N}]+/gu," ").trim();}
function coverMatches(book,docs){const title=coverTitle(book.title),author=coverTitle(book.author),out=[];for(const d of Array.isArray(docs)?docs:[]){const id=Number(d.cover_i);if(!Number.isSafeInteger(id)||id<=0)continue;const t=coverTitle(d.title),authors=Array.isArray(d.author_name)?d.author_name:[],a=authors.map(coverTitle);if(!t||!title)continue;const titleMatch=t===title||t.startsWith(title+" ")||title.startsWith(t+" ");const authorMatch=!!author&&a.some(v=>v&&(" "+author+" ").includes(" "+v+" ")||v&&(" "+v+" ").includes(" "+author+" "));if(!titleMatch||author&&!authorMatch)continue;const url="https://covers.openlibrary.org/b/id/"+id+"-M.jpg?default=false";if(out.some(v=>v.url===url))continue;out.push({url,title:String(d.title||""),author:authors.join(", "),strong:t===title&&authorMatch});}return out.sort((a,b)=>Number(b.strong)-Number(a.strong)).slice(0,6);}
function googleCoverMatches(book,items){const t=coverTitle(book.title),a=coverTitle(book.author),isbn=isbnKey(book.isbn),out=[];for(const item of Array.isArray(items)?items:[]){const v=item.volumeInfo||{},url=googleImage(v.imageLinks?.thumbnail||v.imageLinks?.smallThumbnail);if(!url)continue;const title=coverTitle(v.title),authors=Array.isArray(v.authors)?v.authors:[],authorMatch=!!a&&authors.map(coverTitle).some(n=>n&&((" "+a+" ").includes(" "+n+" ")||(" "+n+" ").includes(" "+a+" ")));const isbnMatch=!!isbn&&(v.industryIdentifiers||[]).some(i=>isbnKey(i.identifier)===isbn);if(!isbnMatch&&(!t||!title||!(t===title||title.startsWith(t+" ")||t.startsWith(title+" "))||a&&!authorMatch))continue;if(out.some(m=>m.url===url))continue;out.push({url,title:String(v.title||""),author:authors.join(", "),strong:isbnMatch||t===title&&authorMatch,source:"Google Books"});}return out.sort((a,b)=>Number(b.strong)-Number(a.strong)).slice(0,6);}
function book(b,strict=false){
 if(!b||typeof b!=="object"||Array.isArray(b))throw Error("Invalid book record.");
 if(!trim(b.title,240))throw Error("A book has no title.");
 const id=trim(b.id,120);if(!id)throw Error("A book has no identifier.");
 if(strict&&b.status!=null&&!statuses.has(b.status))throw Error("Unsupported reading status.");
 const safeCover=coverValue(b.cover);
 return {id,title:trim(b.title,240),author:trim(b.author,240),subject:trim(b.subject,200),location:trim(b.location,200),isbn:trim(b.isbn,40),edition:trim(b.edition,200),status:statuses.has(b.status)?b.status:null,favourite:b.favourite===true,queued:b.queued===true&&b.wishlist!==true,wishlist:b.wishlist===true,color:Number.isInteger(b.color)&&b.color>=0?b.color%9:0,added:Number.isFinite(b.added)?b.added:0,queueOrder:Number.isFinite(b.queueOrder)?b.queueOrder:null,cover:safeCover,...(trim(b.series,200)?{series:trim(b.series,200)}:{})};
}
function records(list,strict=true){if(!Array.isArray(list)||list.length>MAX_RECORDS)throw Error("Backup has too many records or invalid record list.");const ids=new Set();return list.map(v=>{let b=book(v,strict);if(ids.has(b.id))throw Error("Duplicate record identifier in backup.");ids.add(b.id);return b;});}
function deleted(list,active=[]){if(!Array.isArray(list)||list.length>MAX_RECORDS)throw Error("Invalid deleted records.");const ids=new Set(active.map(b=>b.id));return list.map(v=>{let b=book(v.book,true);if(ids.has(b.id))throw Error("Duplicate identifier in deleted records.");ids.add(b.id);return {book:b,deletedAt:Number.isFinite(v.deletedAt)?v.deletedAt:0};});}
const MODES=Object.freeze(["demo","library","niece"]);
function modeValue(m){if(!MODES.includes(m))throw Error("Unknown library type.");return m;}
function libraryLabel(m){return ({demo:"Sample library",library:"My library",niece:"Niece’s library"})[modeValue(m)];}
const ACTIVE_MODES=Object.freeze(["library","niece"]);
const THEMES=Object.freeze(["oxblood","indigo","forest","night"]);
function themeValue(v){return THEMES.includes(v)?v:"";}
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
 for(const m of MODES){s.records[m]=records(s.records[m]);s.deleted[m]=deleted(s.deleted[m],s.records[m]);s.meta[m]=Object.assign(newMeta(),s.meta[m]);if("label" in s.meta[m])s.meta[m].label=normalizeLabel(s.meta[m].label);if("theme" in s.meta[m])s.meta[m].theme=themeValue(s.meta[m].theme);if(!(m in s.recovery))s.recovery[m]=null;}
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
function stateSlice(mode,books,trash,revision=0,label,theme){const b=records(books),d=deleted(trash,b);const p={format:FORMAT,schema:SCHEMA,mode:modeValue(mode),revision:Math.max(0,Math.trunc(Number(revision)||0)),books:b,deleted:d};if(typeof label==="string")p.label=normalizeLabel(label);if(themeValue(theme))p.theme=theme;return p;}
const encoder=new TextEncoder();
async function sha256(text){const digest=await crypto.subtle.digest("SHA-256",encoder.encode(text));return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");}
async function buildBackup(mode,books,trash,revision=0,label,theme){const payload=stateSlice(mode,books,trash,revision,label,theme);const checksum=await sha256(JSON.stringify(payload));return {format:FORMAT,schema:SCHEMA,createdAt:new Date().toISOString(),checksum,payload};}
async function validateBackup(text){if(typeof text!=="string"||encoder.encode(text).length>MAX_BYTES)throw Error("Backup is too large or unreadable.");let raw;try{raw=JSON.parse(text);}catch{throw Error("Not a valid JSON backup.");}
 if(raw.format!==FORMAT||raw.schema!==SCHEMA||raw.payload?.format!==FORMAT||raw.payload?.schema!==SCHEMA)throw Error("This is not a supported Reading Room backup.");
 if(!/^[a-f0-9]{64}$/.test(raw.checksum)||await sha256(JSON.stringify(raw.payload))!==raw.checksum)throw Error("Backup checksum does not match. Choose an intact file.");
 const p=stateSlice(raw.payload.mode,raw.payload.books,raw.payload.deleted,raw.payload.revision,raw.payload.label,raw.payload.theme);return {createdAt:trim(raw.createdAt,80),checksum:raw.checksum,payload:p};
}
function duplicate(list,b,except){const key=isbnKey(b.isbn);const t=fold(b.title),a=fold(b.author);return list.find(v=>v.id!==except&&(key&&isbnKey(v.isbn)===key||t&&t===fold(v.title)&&a===fold(v.author)));}
function csvParse(text){text=String(text).replace(/^\uFEFF/,"");if(encoder.encode(text).length>MAX_BYTES)throw Error("CSV file is too large.");let rows=[],r=[],field="",quoted=false,closed=false;for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'){if(text[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}else field+=c;continue;}if(closed&&c!==","&&c!=="\r"&&c!=="\n"&&!/\s/.test(c))throw Error("Malformed CSV near row "+(rows.length+1)+".");if(c==='"'&&!field&&!closed){quoted=true;}else if(c===","){r.push(field);field="";closed=false;}else if(c==="\r"||c==="\n"){if(c==="\r"&&text[i+1]==="\n")i++;r.push(field);if(r.some(v=>v!==""))rows.push(r);r=[];field="";closed=false;}else if(!closed)field+=c;if(rows.length>MAX_RECORDS+1)throw Error("CSV has too many rows.");}if(quoted)throw Error("Unclosed quotation in CSV.");r.push(field);if(r.some(v=>v!==""))rows.push(r);return rows;}
const columns=["title","author","subject","location","isbn","edition","series","status","favourite","queued","wishlist"];
function csvExport(list){const q=v=>{let s=String(v??"");if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};return "\uFEFF"+columns.join(",")+"\r\n"+list.map(b=>columns.map(k=>q(b[k])).join(",")).join("\r\n");}
function csvImport(text,existing,uuid){const rows=csvParse(text);if(!rows.length)throw Error("CSV is empty.");const normalizeHeader=s=>fold(s).replace(/[_-]/g," ");const heads=rows[0].map(normalizeHeader), aliases={title:["title","book","book title"],author:["author","authors"],subject:["subject","genre","category"],location:["location","shelf","shelf location"],isbn:["isbn","isbn13","isbn10"],edition:["edition","publisher"],series:["series","book series"],status:["status","reading status"],favourite:["favourite","favorite"],queued:["queued","read next"],wishlist:["wishlist"]};const index=Object.fromEntries(Object.keys(aliases).map(k=>[k,heads.findIndex(v=>aliases[k].includes(v))]));if(index.title<0)throw Error("CSV needs a Title column.");const added=[],combined=existing.slice();let skipped=0,untitled=0;for(const row of rows.slice(1)){const v=k=>index[k]<0?"":String(row[index[k]]||"").trim();if(!v("title")){untitled++;continue;}const s=fold(v("status"));const status=s==="unread"?"unread":s==="finished"||s==="read"?"finished":["partly","partly read","half read","reading","in progress"].includes(s)?"partly":null;const yes=k=>["true","yes","1","y"].includes(fold(v(k)));const b=book({id:uuid(),title:v("title"),author:v("author"),subject:v("subject"),location:v("location"),isbn:v("isbn"),edition:v("edition"),series:v("series"),status,favourite:yes("favourite"),queued:yes("queued"),wishlist:yes("wishlist"),added:Date.now(),color:combined.length%9});if(duplicate(combined,b)){skipped++;continue;}combined.push(b);added.push(b);}return {added,skipped,untitled};}
// Deliberately never imports new books or touches reading status from a metadata update.
function metadataImport(text,existing){
 const rows=csvParse(text);if(rows.length<2)throw Error("Metadata update file has no rows.");
 const heads=rows[0].map(v=>fold(v).replace(/[_-]/g," ")),col=k=>heads.indexOf(k),ti=col("title"),au=col("author");
 if(ti<0||au<0)throw Error("Metadata update requires Title and Author columns.");
 if(col("isbn")<0&&col("cover")<0)throw Error("Metadata update requires ISBN or Cover columns.");
 const updates=[],seen=new Set();let unmatched=0,unchanged=0,conflicts=0;
 for(const r of rows.slice(1)){const v=k=>col(k)<0?"":String(r[col(k)]||"").trim();const title=fold(r[ti]),author=fold(r[au]);if(!title){unmatched++;continue;}
   const matches=existing.filter(b=>fold(b.title)===title&&fold(b.author)===author);
   if(matches.length!==1||seen.has(matches[0].id)){unmatched++;continue;}
   const b=matches[0];seen.add(b.id);const isbn=normalizeISBN(v("isbn")),cover=coverValue(v("cover")),altCover=coverValue(v("cover alt"));
   const fields={};let conflict="";
   if(isbn&&isbnValid(isbn)&&isbnKey(isbn)!==isbnKey(b.isbn)){
     if(b.isbn||existing.some(z=>z.id!==b.id&&isbnKey(z.isbn)===isbnKey(isbn))){conflict="Existing or duplicate ISBN kept";conflicts++;}
     else fields.isbn=isbn;
   }
   if(cover&&cover!==b.cover)fields.cover=cover;
   if(!Object.keys(fields).length){unchanged++;continue;}
   updates.push({id:b.id,title:b.title,author:b.author,fields,altCover:altCover===cover?"":altCover,existingCover:b.cover||"",note:trim(v("note"),500),source:trim(v("source"),1000),conflict});
 }
 return {updates,unmatched,unchanged,conflicts};
}
function applyMetadataUpdates(existing,preview,choices){
 const byId=new Map(preview.updates.map(p=>[p.id,p])),result=existing.slice();let count=0,isbnCount=0,coverCount=0;
 for(const choice of choices){const p=byId.get(choice.id),idx=result.findIndex(b=>b.id===choice.id);if(!p||idx<0)continue;const b=result[idx];if(fold(b.title)!==fold(p.title)||fold(b.author)!==fold(p.author))continue;const patch={};
  if(choice.isbn&&!b.isbn&&p.fields.isbn&&isbnValid(p.fields.isbn)&&!result.some(z=>z.id!==b.id&&isbnKey(z.isbn)===isbnKey(p.fields.isbn))){patch.isbn=p.fields.isbn;isbnCount++;}
  if(choice.cover&&p.fields.cover&&(b.cover||"")===p.existingCover){const chosen=choice.coverURL||p.fields.cover;if((chosen===p.fields.cover||chosen===p.altCover)&&coverValue(chosen)){patch.cover=chosen;coverCount++;}}
  if(Object.keys(patch).length){result[idx]={...b,...patch};count++;}
 }
 return {books:result,count,isbnCount,coverCount};
}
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
// Shelf and rediscovery helpers do not mutate catalogue records.
function shelfGroups(list,key){const groups=new Map();for(const b of list){const name=trim(b[key],240)||({author:"Unknown author",subject:"Unassigned subject",series:"No series",location:"No shelf assigned"}[key]||"Unassigned");if(!groups.has(name))groups.set(name,[]);groups.get(name).push(b);}return [...groups].sort((a,b)=>a[0].localeCompare(b[0]));}
function rediscover(list,day=Math.floor(Date.now()/86400000),offset=0){const categories=[["partly","Return to a half-read book"],["unread","Something waiting to be read"],["finished","A book worth revisiting"]];return categories.flatMap(([status,label],i)=>{const pool=list.filter(b=>!b.wishlist&&(b.status===status||status==="unread"&&!b.status)).sort((a,b)=>a.id.localeCompare(b.id));return pool.length?[{label,book:pool[((day+offset+i)%pool.length+pool.length)%pool.length]}]:[];});}
// EAN-13 optical fallback for Safari: decode aligned black/white scanlines with guard and checksum validation.
const eanL=["0001101","0011001","0010011","0111101","0100011","0110001","0101111","0111011","0110111","0001011"];
const eanR=eanL.map(s=>s.replace(/[01]/g,c=>c==="0"?"1":"0")),eanG=eanR.map(s=>[...s].reverse().join(""));
const eanParity=["LLLLLL","LLGLGG","LLGGLG","LLGGGL","LGLLGG","LGGLLG","LGGGLL","LGLGLG","LGLGGL","LGGLGL"];
function decodeEANBits(bits){if(bits.length!==95||bits.slice(0,3)!=="101"||bits.slice(45,50)!=="01010"||bits.slice(92)!=="101")return "";let left="",right="",parity="";for(let i=0;i<6;i++){let k=bits.slice(3+i*7,10+i*7),l=eanL.indexOf(k),g=eanG.indexOf(k),r=eanR.indexOf(bits.slice(50+i*7,57+i*7));if((l<0&&g<0)||r<0)return "";left+=l>=0?l:g;parity+=l>=0?"L":"G";right+=r;}const p=eanParity.indexOf(parity),isbn=p+left+right;return p>=0&&/^97[89]/.test(isbn)&&isbnValid(isbn)?isbn:"";}
function decodeISBNLine(gray){if(gray.length<95)return "";let lo=255,hi=0;for(const v of gray){lo=Math.min(lo,v);hi=Math.max(hi,v);}if(hi-lo<45)return "";for(const frac of [.5,.42,.58]){const threshold=lo+(hi-lo)*frac;for(const reversed of [false,true]){const at=i=>(reversed?gray[gray.length-1-i]:gray[i])<threshold?1:0;const runs=[];let start=0,last=at(0);for(let i=1;i<=gray.length;i++){const v=i<gray.length?at(i):-1;if(v!==last){runs.push({start,end:i,bit:last});start=i;last=v;}}for(let j=0;j+58<runs.length;j++){if(runs[j].bit!==1)continue;const first=runs[j],end=runs[j+58].end,width=(end-first.start)/95;if(width<.85)continue;const a=runs[j+1].end-runs[j+1].start,b=runs[j+2].end-runs[j+2].start;if([first.end-first.start,a,b,runs[j+58].end-runs[j+58].start].some(n=>n<width*.45||n>width*1.65))continue;let bits="";for(let k=0;k<95;k++)bits+=at(Math.min(gray.length-1,Math.floor(first.start+(k+.5)*width)));const isbn=decodeEANBits(bits);if(isbn)return isbn;}}}return "";}
return {shelfGroups,rediscover,decodeEANBits,decodeISBNLine,FORMAT,SCHEMA,MAX_BYTES,MAX_RECORDS,MAX_COVER_LENGTH,coverValue,coverMatches,googleImage,googleBookCover,googleCoverMatches,MODES,ACTIVE_MODES,THEMES,themeValue,normalizeLabel,modeValue,libraryLabel,backupFilename,validateCatalogueState,importTitleList,normalizeISBN,isbnValid,isbnKey,book,records,deleted,stateSlice,buildBackup,validateBackup,duplicate,csvParse,csvExport,csvImport,metadataImport,applyMetadataUpdates,githubClient,sha256,encode64,decode64};
});
