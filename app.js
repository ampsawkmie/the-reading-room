"use strict";
// Phase 2: app views, interactive catalogue, separate persistent modes.
const $=s=>document.querySelector(s), main=$("#main"), dialog=$("#dialog"), dialogBody=$("#dialogBody");
const x=(s="")=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const paths={
home:'<path d="m3 11 9-8 9 8v10h-6v-7H9v7H3z"/>',
library:'<path d="M3 4h5v16H3zM10 4h5v16h-5zM17 5l4-1 3 15-4 1z"/>',
add:'<path d="M12 5v14M5 12h14"/>',
queue:'<path d="M5 4h14v17l-7-4-7 4z"/>',
filters:'<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3" fill="currentColor" stroke="none"/><circle cx="15" cy="17" r="3" fill="currentColor" stroke="none"/>',
more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
search:'<circle cx="10.7" cy="10.7" r="6.2"/><path d="m16 16 4 4"/>',
shelves:'<path d="M3 11h18M3 21h18"/><rect x="4" y="3" width="4" height="8" rx="1"/><rect x="10" y="3" width="4" height="8" rx="1"/><rect x="16" y="3" width="4" height="8" rx="1"/><rect x="4" y="13" width="7" height="8" rx="1"/><rect x="13" y="13" width="7" height="8" rx="1"/>',
grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h1M3 12h1M3 19h1"/>',
star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L3 9.6l6.2-.9z"/>',
shuffle:'<path d="M3 7h4c4 0 6 10 10 10h4m-4-3 4 3-4 3M3 17h4c4 0 6-10 10-10h4m-4-3 4 3-4 3"/>',
close:'<path d="m6 6 12 12M18 6 6 18"/>',
camera:'<path d="M4 7h4l2-3h4l2 3h4v13H4z"/><circle cx="12" cy="13" r="4"/>',
edit:'<path d="m4 16 11-11 4 4-11 11H4zM14 6l4 4"/>',
trash:'<path d="M4 6h16M9 6V3h6v3m-9 0 1 15h10l1-15M10 10v7m4-7v7"/>',
check:'<path d="m5 12 4 4L19 6"/>',
back:'<path d="M19 12H5m6-6-6 6 6 6"/>',
lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
arrowUp:'<path d="M12 19V5m-6 6 6-6 6 6"/>',
arrowDown:'<path d="M12 5v14m-6-6 6 6 6-6"/>'
};
const icon=(name)=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+(paths[name]||"")+'</svg>';
const colors=[["#34594d","#f8e9ce"],["#653b42","#f7ead0"],["#d4c3a1","#323d35"],["#384d66","#f6e8c8"],["#b6c6ba","#254638"],["#a95d38","#fcecd3"],["#2e3535","#e6d7ac"],["#d9d1b5","#4a493e"],["#526247","#f8f0d8"]];
const demo=[
["1","Gödel, Escher, Bach","Douglas R. Hofstadter","Mathematics · Logic","Study · Shelf 2","partly",true,true,false,0],
["2","An Introduction to the Theory of Numbers","G. H. Hardy & E. M. Wright","Mathematics · Number Theory","Study · Shelf 1","finished",true,false,false,1],
["3","The Mathematical Experience","Philip J. Davis & Reuben Hersh","Mathematics · History","Study · Shelf 2","finished",true,false,false,2],
["4","The Structure of Scientific Revolutions","Thomas S. Kuhn","Philosophy · Science","Study · Shelf 4","partly",false,true,false,3],
["5","A Mathematician’s Apology","G. H. Hardy","Mathematics · History","Study · Shelf 2","finished",true,false,false,4],
["6","Abstract Algebra","David S. Dummit & Richard M. Foote","Mathematics · Algebra","Study · Shelf 1","partly",false,false,false,5,"9780471433347"],
["7","The Man Who Knew Infinity","Robert Kanigel","Biography","Study · Shelf 3","finished",false,false,false,6],
["8","Mathematics: Its Content, Methods and Meaning","A. D. Aleksandrov et al.","Mathematics · General","Study · Shelf 1","unread",false,true,false,7],
["9","Meditations","Marcus Aurelius","Philosophy","Living room · Shelf 1","finished",false,false,false,8],
["10","The Art of Doing Science and Engineering","Richard W. Hamming","Science","Study · Shelf 3","unread",false,false,false,3],
["11","Topology","James R. Munkres","Mathematics · Topology","Study · Shelf 1","finished",true,false,false,0],
["12","The Book of Why","Judea Pearl & Dana Mackenzie","Science","Study · Shelf 4","unread",false,false,false,2],
["13","The Beginning of Infinity","David Deutsch","Science","",null,false,false,true,1],
["14","The Master and His Emissary","Iain McGilchrist","Philosophy","",null,false,false,true,6]
];
const seed=()=>demo.map(([id,title,author,subject,location,status,favourite,queued,wishlist,color,isbn],i)=>({id,title,author,subject,location,status,favourite,queued,wishlist,color,isbn:isbn||"",added:i}));
let books=[];
let page="home", filter="all", subject="all", locationFilter="all", query="", missingCovers=false, sort="title", layout="grid", shelfBy="subject", queueTab="queue", featured=0,lastDeleted=null,toastTimer=null;
const statuses={unread:"Unread",partly:"Partly read",finished:"Finished",none:"Unclassified"};
function persist(){phase2Persist();}
function toast(message,undo=false){const el=$("#toast");el.innerHTML=x(message)+(undo?'<button data-action="undo">Undo</button>':"");el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),6500);}
function owned(){return books.filter(b=>!b.wishlist);}
function record(id){return books.find(b=>b.id===id);}
function cover(b){const hasImage=!!RRCore.coverValue(b.cover);const [background,ink]=colors[Number(b.color)%colors.length]||colors[0];return '<div class="cover" style="--book-color:'+background+';--book-ink:'+ink+'" aria-label="Cover for '+x(b.title)+'"><div class="cover-content"><span class="cover-sub">'+x((b.subject||"Library").split(" · ")[0])+'</span><span class="cover-title">'+x(b.title)+'</span><span class="ornament" aria-hidden="true">◇</span><span class="cover-author">'+x(b.author)+'</span></div>'+(hasImage?'<img class="real-cover" src="'+x(b.cover)+'" alt="" loading="lazy" referrerpolicy="no-referrer">':'')+'</div>';}
function badge(b){return '<span class="badge '+x(b.status||"none")+'">'+x(b.wishlist?"Wishlist":statuses[b.status||"none"])+'</span>';}
function card(b){return '<button class="cover-card" data-action="detail" data-id="'+x(b.id)+'">'+cover(b)+'<span class="book-title">'+x(b.title)+'</span><span class="book-author">'+x(b.author||"Unknown author")+'</span><span class="card-status">'+badge(b)+(b.favourite?'<span class="fav" aria-label="Favourite">★</span>':"")+'</span></button>';}
function row(b){return '<button class="book-row" data-action="detail" data-id="'+x(b.id)+'">'+cover(b)+'<span class="row-meta"><strong>'+x(b.title)+'</strong><small>'+x(b.author||"Unknown author")+(b.location?" · "+x(b.location):"")+'</small></span>'+badge(b)+'</button>';}
const btn=(text,action,type="",attrs="")=>'<button class="btn '+type+'" data-action="'+action+'" '+attrs+'>'+text+'</button>';
const empty=(title,msg)=>'<div class="empty"><h3>'+x(title)+'</h3><p>'+x(msg)+'</p></div>';
const headings=(title,eyebrow,lead,action="")=>'<div class="heading-row"><div><p class="eyebrow">'+x(eyebrow)+'</p><h1>'+x(title)+'</h1><p class="lead">'+x(lead)+'</p></div>'+action+'</div>';
const sectionHead=(title,sub="",action="")=>'<div class="section-head"><div><h2>'+x(title)+'</h2>'+(sub?'<p>'+x(sub)+'</p>':"")+'</div>'+action+'</div>';
function nav(){const items=[["home","Home"],["library","Library"],["add","Add"],["queue","Read Next"],["more","More"]];for(const el of [$("#nav"),$("#mobileNav")])el.innerHTML=items.map(([id,label])=>'<button class="nav-btn '+(id==="add"?"add-nav":"")+'" data-action="'+(id==="add"?"add":"navigate")+'" data-page="'+id+'" '+(id===page?'aria-current="page"':"")+'>'+icon(id)+'<span>'+label+'</span></button>').join("");}
function go(p,opts={}){if(!ready)return;if(!["home","library","queue","more"].includes(p))p="home";if(p!=="library"){selectMode=false;selected.clear();}page=p;if(p==="library"&&opts.reset!==false){filter=opts.filter||"all";query=opts.query||"";subject="all";locationFilter="all";missingCovers=false;}if(p==="queue"&&opts.tab)queueTab=opts.tab;history.replaceState(null,"","#"+p);render();main.scrollTop=0;window.scrollTo(0,0);if(opts.focus)$("#catalogSearch")?.focus();}
function render(){updateModeUi();document.documentElement?.setAttribute("data-page",page);nav();$("#crumb").textContent={home:displayLabel(mode),library:"Catalogue",queue:"Reading List",more:"Settings"}[page];if(page==="home")home();if(page==="library")library();if(page==="queue")queue();if(page==="more")more();}
function home(){
 const all=owned(),read=all.filter(b=>b.status==="finished"),partly=all.filter(b=>b.status==="partly"),unread=all.filter(b=>b.status==="unread"),next=all.filter(b=>b.queued);
 const picks=RRCore.rediscover(all,Math.floor(Date.now()/86400000),featured);
 const room=displayLabel(mode);const title=room.toLowerCase().includes("library")?"Your reading room":room+"’s reading room";
 main.innerHTML='<div class="room-masthead"><p class="eyebrow">THE READING ROOM</p><div class="room-title"><h1>'+x(title)+'</h1>'+btn(icon("add")+" Add books","add","primary")+'</div></div>'
 +'<section class="continue-panel" aria-label="Continue reading">'+sectionHead("Continue reading",partly.length?partly.length+" "+(partly.length===1?"book":"books")+" in progress":"Pick up where you left off",partly.length?'<button class="text-action" data-action="filter-go" data-status="partly">View all '+partly.length+'</button>':'')
 +(partly.length?'<div class="continue-books">'+partly.slice(0,6).map(b=>'<button class="continue-book" data-action="detail" data-id="'+x(b.id)+'">'+cover(b)+'<span class="continue-info"><strong>'+x(b.title)+'</strong><small>'+x(b.author||"Unknown author")+'</small><span class="continue-link">Continue reading ›</span></span></button>').join("")+'</div>':'<div class="continue-empty"><span class="continue-icon">'+icon("library")+'</span><p>No books marked Partly read yet.</p>'+btn("Open catalogue","navigate","",'data-page="library"')+'</div>')+'</section>'
 +'<div class="stats room-stats">'+[["all","In your library",all.length],["finished","Finished",read.length],["partly","Partly read",partly.length],["unread","Unread",unread.length]].map(([status,label,count])=>'<button class="stat" data-action="filter-go" data-status="'+status+'"><strong>'+count+'</strong><span>'+label+'</span></button>').join("")+'</div>'
 +(next.length?'<section class="section">'+sectionHead("Read next","Books you have set aside",'<button class="text-action" data-action="navigate" data-page="queue">View queue</button>')+'<div class="shelf-list">'+next.slice(0,3).map(row).join("")+'</div></section>':"")
 +(picks.length?'<section class="section rediscover-panel">'+sectionHead("Rediscover","A little inspiration from your own shelves",'<button class="text-action" data-action="shuffle">'+icon("shuffle")+' Shuffle</button>')+'<div class="rediscover-grid">'+picks.map(({label,book:b})=>'<article class="rediscover-tile"><p class="eyebrow">'+x(label)+'</p>'+row(b)+'</article>').join("")+'</div></section>':"")
 +'<section class="section portrait-preview">'+sectionHead("Your library in numbers","A portrait of your collection",'<button class="text-action" data-action="portrait">Explore ›</button>')+portraitContent(all,true)+'</section>';

}

const catalogueStatuses=[["all","All books"],["unread","Unread"],["partly","Partly read"],["finished","Finished"],["favourite","Favourites"],["none","Unclassified"]];
const catalogueSorts=[["title","Title A–Z"],["author","Author A–Z"],["added","Recently added"]];
const catalogueValues=key=>[...new Set(owned().map(b=>b[key]).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
const catalogueStatusLabel=()=>catalogueStatuses.find(a=>a[0]===filter)?.[1]||"All books";
function catalogueActiveFilters(){const tags=[];if(filter!=="all")tags.push(["status",catalogueStatusLabel()]);if(subject!=="all")tags.push(["subject",subject]);if(locationFilter!=="all")tags.push(["shelf",locationFilter]);if(missingCovers)tags.push(["covers","Missing covers"]);if(sort!=="title")tags.push(["sort",catalogueSorts.find(a=>a[0]===sort)?.[1]||"Sort"]);return tags;}
function clearCatalogueFilters(clearSearch=false){filter=subject=locationFilter="all";missingCovers=false;sort="title";if(clearSearch)query="";}
function library(){
 const all=owned(),tags=catalogueActiveFilters();
 main.innerHTML='<div class="catalogue-shell"><header class="catalogue-head"><div class="catalogue-title"><h1>Library</h1><span id="catalogueCount" class="catalogue-count" aria-live="polite">'+all.length+' '+(all.length===1?"book":"books")+'</span></div><div class="view-toggle modern-view" aria-label="Book view"><button data-action="layout" data-layout="grid" aria-label="Cover grid" aria-pressed="'+(layout==="grid")+'">'+icon("grid")+'</button><button data-action="layout" data-layout="list" aria-label="Compact list" aria-pressed="'+(layout==="list")+'">'+icon("list")+'</button><button data-action="layout" data-layout="shelves" aria-label="Grouped shelves" aria-pressed="'+(layout==="shelves")+'">'+icon("shelves")+'</button></div></header>'
 +'<div class="catalogue-toolbar"><label class="search-box catalogue-search">'+icon("search")+'<input class="input" id="catalogSearch" aria-label="Search catalogue" placeholder="Search books" value="'+x(query)+'"></label><button class="catalogue-control '+(tags.length?"has-filters":"")+'" data-action="catalogue-filters" aria-label="Filters'+(tags.length?" ("+tags.length+" active)":"")+'">'+icon("filters")+'<span>Filters</span>'+(tags.length?'<span class="filter-count">'+tags.length+'</span>':'')+'</button><button class="catalogue-control catalogue-more" data-action="catalogue-menu" aria-label="Library options">'+icon("more")+'</button></div>'
 +(tags.length?'<div class="active-filters" aria-label="Active filters">'+tags.map(([key,label])=>'<button class="active-filter" data-action="remove-filter" data-key="'+key+'" aria-label="Remove '+x(label)+' filter">'+x(label)+icon("close")+'</button>').join("")+'<button class="clear-active" data-action="clear-filters">Clear all</button></div>':"")
 +(layout==="shelves"?'<div class="shelf-control"><label>Group by <select id="shelfGroup" class="select" aria-label="Group shelves by">'+[["subject","Subject"],["author","Author"],["series","Series"],["location","Location"]].map(([key,label])=>'<option value="'+key+'" '+(shelfBy===key?"selected":"")+'>'+label+'</option>').join("")+'</select></label></div>':"")
 +'<div id="bulkBar"></div><div id="catalogResults"></div></div>';
 $("#catalogSearch").addEventListener("input",e=>{query=e.target.value;renderResults();});
 if(layout==="shelves")$("#shelfGroup").addEventListener("change",e=>{shelfBy=e.target.value;renderResults();});
 renderResults();
}
function catalogueOptions(){
 const n=owned().filter(b=>!b.cover).length;
 const option=(action,ico,title,desc)=>'<button class="catalogue-menu-item" data-action="'+action+'">'+icon(ico)+'<span><strong>'+x(title)+'</strong><small>'+x(desc)+'</small></span><span class="menu-chevron">›</span></button>';
 openDialog(closeButton+'<h2 id="dialog-title">Library options</h2><p class="fine-print">Hold a book cover (or right-click) for quick actions.</p><div class="catalogue-menu-list">'+option("add","add","Add books","Grow your collection")+option("portrait","library","Library portrait","Your collection at a glance")+option("catalogue-select","check",selectMode?"Cancel selection":"Select books","Edit several books together")+option("cover-batch","camera","Find book covers",n?n+" books without covers":"All books have cover links")+option("catalogue-menu-missing","grid",missingCovers?"Show all covers":"Missing covers ("+n+")","Review books without cover images")+'</div>',"sheet");
}
function openCatalogueFilters(){
 const statusFields=catalogueStatuses.map(([id,label])=>'<label class="filter-option"><input type="radio" name="status" value="'+id+'" '+(filter===id?"checked":"")+'><span>'+label+'</span></label>').join("");
 const opts=(values,selected,label)=>'<option value="all" '+(selected==="all"?"selected":"")+'>'+label+'</option>'+values.map(s=>'<option value="'+x(s)+'" '+(s===selected?"selected":"")+'>'+x(s)+'</option>').join("");
 openDialog(closeButton+'<h2 id="dialog-title">Filters</h2><p class="sheet-subtitle">Narrow your shelves to what you need.</p><form id="catalogueFilterForm"><fieldset class="filter-fieldset"><legend>Reading status</legend><div class="filter-options">'+statusFields+'</div></fieldset><div class="filter-selects"><label>Subject<select class="select" name="subject">'+opts(catalogueValues("subject"),subject,"All subjects")+'</select></label><label>Location<select class="select" name="location">'+opts(catalogueValues("location"),locationFilter,"All locations")+'</select></label><label>Sort by<select class="select" name="sort">'+catalogueSorts.map(([id,label])=>'<option value="'+id+'" '+(sort===id?"selected":"")+'>'+label+'</option>').join("")+'</select></label></div><label class="filter-switch"><span><strong>Missing covers</strong><small>'+owned().filter(b=>!b.cover).length+' books without a saved cover</small></span><input type="checkbox" name="missing" '+(missingCovers?"checked":"")+'></label><div class="filter-footer"><button class="btn" type="button" id="resetFilterDraft">Reset</button><button class="btn primary" type="submit">Apply filters</button></div></form>',"sheet");
 const form=$("#catalogueFilterForm");form.addEventListener("submit",e=>{e.preventDefault();let f=e.target.elements;filter=catalogueStatuses.some(a=>a[0]===f.status.value)?f.status.value:"all";subject=catalogueValues("subject").includes(f.subject.value)?f.subject.value:"all";locationFilter=catalogueValues("location").includes(f.location.value)?f.location.value:"all";sort=catalogueSorts.some(a=>a[0]===f.sort.value)?f.sort.value:"title";missingCovers=!!f.missing.checked;closeDialog();library();});
 $("#resetFilterDraft").onclick=()=>{form.elements.status.value="all";form.elements.subject.value="all";form.elements.location.value="all";form.elements.sort.value="title";form.elements.missing.checked=false;};
}
function renderResults(){const terms=query.toLowerCase().trim().split(/\s+/).filter(Boolean);const matched=owned().filter(b=>(!missingCovers||!b.cover)&&(filter==="all"||filter==="favourite"&&b.favourite||filter==="none"&&!b.status||b.status===filter)&&(subject==="all"||b.subject===subject)&&(locationFilter==="all"||b.location===locationFilter)&&terms.every(t=>[b.title,b.author,b.subject,b.location,b.isbn,b.series].join(" ").toLowerCase().includes(t)));
 matched.sort((a,b)=>sort==="added"?b.added-a.added:String(a[sort]||"").localeCompare(String(b[sort]||"")));
 const count=matched.length+" "+(matched.length===1?"book":"books");$("#catalogueCount").textContent=count;
 const item=b=>selectMode?'<div class="selectable '+(selected.has(b.id)?"chosen":"")+'"><label class="choose-book"><input type="checkbox" data-select-id="'+x(b.id)+'" '+(selected.has(b.id)?"checked":"")+' aria-label="Select '+x(b.title)+'"></label>'+(layout==="list"?row(b):card(b))+'</div>':(layout==="list"?row(b):card(b));
 const presentation=layout==="shelves"?RRCore.shelfGroups(matched,shelfBy).map(([name,list])=>'<section class="group-shelf"><div class="group-heading"><h2>'+x(name)+'</h2><span>'+list.length+'</span></div><div class="group-books '+(selectMode?"selecting":"")+'">'+list.map(item).join("")+'</div></section>').join(""):'<div class="'+(layout==="grid"?"cover-grid modern-shelves":"catalog-list modern-list")+'">'+matched.map(item).join("")+'</div>';
 $("#catalogResults").innerHTML='<p class="visually-hidden result-line" aria-live="polite">'+count+'</p>'+(matched.length?presentation:empty("No matching books","Try another search or adjust your filters."));if(selectMode)renderBulkBar(matched);else if($("#bulkBar"))$("#bulkBar").innerHTML="";}


function queue(){let list=queueTab==="wishlist"?books.filter(b=>b.wishlist):owned().filter(b=>b.queued);if(queueTab==="queue")list.sort((a,b)=>(a.queueOrder??a.added)-(b.queueOrder??b.added));main.innerHTML=headings("Read next",displayLabel(mode),"Choose a next book when you feel ready. No dates, targets or obligations.",btn(icon("add")+" Add to wishlist","add-wishlist","primary"))
 +'<div class="tabset" role="tablist"><button role="tab" class="tab" data-action="queue-tab" data-tab="queue" aria-selected="'+(queueTab==="queue")+'">Reading queue</button><button role="tab" class="tab" data-action="queue-tab" data-tab="wishlist" aria-selected="'+(queueTab==="wishlist")+'">Wishlist</button></div>'
 +(list.length?'<div class="catalog-list">'+list.map((b,i)=>'<div class="queue-item">'+row(b)+(queueTab==="wishlist"?btn("Now owned","own","",'data-id="'+x(b.id)+'"'):'<button class="icon-btn" data-action="queue-up" data-id="'+x(b.id)+'" aria-label="Move '+x(b.title)+' up" '+(!i?'disabled':'')+'>'+icon("arrowUp")+'</button>')+'<button class="icon-btn" data-action="'+(queueTab==="wishlist"?"remove-wishlist":"toggle-queue")+'" data-id="'+x(b.id)+'" aria-label="Remove '+x(b.title)+'">'+icon("close")+'</button></div>').join("")+'</div>':empty(queueTab==="wishlist"?"Your wishlist is empty":"Nothing queued","Select books whenever you come across something worth reading."))
 +(queueTab==="wishlist"?'<p class="fine-print">Wishlist books stay separate from your owned collection.</p>':"");}
function more(){renderSettings();}
function openDialog(html,style=""){stopISBNScanner();dialog.classList.toggle("sheet-dialog",style==="sheet");dialogBody.innerHTML=html; if(!dialog.open)dialog.showModal();dialog.scrollTop=0;}
function closeDialog(){stopISBNScanner();if(dialog.open)dialog.close();}
const closeButton='<button class="icon-btn modal-close" data-action="close" aria-label="Close">'+icon("close")+'</button>';
function detail(id){const b=record(id);if(!b)return;const idAttr='data-id="'+x(id)+'"';const fields=[["Subject",b.subject],["Series",b.series],["Location",b.location],["ISBN",b.isbn],["Edition / publisher",b.edition]];const source=b.cover?.startsWith("data:")?"Your cover photo":b.cover?(RRCore.googleImage(b.cover)?"Google Books cover":"Open Library cover"):"Typographic cover";
 openDialog(closeButton+'<article class="book-detail"><div class="book-hero"><div class="hero-art">'+cover(b)+'</div><div class="hero-copy"><p class="eyebrow">'+x(b.subject||"From your library")+'</p><h2 id="dialog-title">'+x(b.title)+'</h2><p class="hero-author">'+x(b.author||"Unknown author")+'</p>'+(b.series?'<p class="hero-series">'+x(b.series)+'</p>':"")+'<div class="hero-status">'+badge(b)+(b.favourite?'<span class="fav" aria-label="Favourite">★</span>':"")+'</div>'+(b.location?'<p class="hero-location">'+x(b.location)+'</p>':"")+'</div></div>'
 +(!b.wishlist?'<div class="reading-card"><p class="eyebrow">Reading status</p><div class="reading-segments">'+["unread","partly","finished"].map(s=>'<button data-action="status" '+idAttr+' data-status="'+s+'" aria-pressed="'+(b.status===s)+'">'+statuses[s]+'</button>').join("")+'</div></div>':"")
 +'<div class="hero-actions"><button class="btn '+(b.favourite?"active":"")+'" data-action="favourite" '+idAttr+' aria-pressed="'+b.favourite+'">'+icon("star")+(b.favourite?"Favourited":"Favourite")+'</button>'+(!b.wishlist?btn(icon("queue")+(b.queued?"In Read Next":"Read next"),"toggle-queue",b.queued?"active":"",idAttr):btn("Move to Library","own","primary",idAttr))+'</div>'
 +'<div class="book-management">'+btn(icon("edit")+" Edit book","edit","",idAttr)+btn(icon("camera")+(b.cover?" Change cover":" Find cover"),"cover-one","",idAttr)+'</div>'
 +'<details class="book-metadata"><summary>Catalogue details <span>›</span></summary><dl class="detail-data">'+fields.map(([key,value])=>'<div><dt>'+key+'</dt><dd>'+x(value||"Not recorded")+'</dd></div>').join("")+'</dl><p class="fine-print">'+x(source)+'</p><div class="metadata-remove">'+btn(icon("trash")+" Remove book","confirm-delete","danger",idAttr)+'</div></details></article>',"sheet");}

function add(wish=false){openAdd(wish);}
function simulate(wish){openISBN(wish);}
function form(id=null,prefill={},wish=false){const b=id?record(id):{title:"",author:"",subject:"",location:"",isbn:"",edition:"",status:null,wishlist:wish,...prefill};if(!b)return;openDialog(closeButton+'<h2 id="dialog-title">'+(id?"Edit book":wish?"Add to wishlist":"Add book")+'</h2><p class="lead">Only the title is required. Leave the rest for later.</p><form id="bookForm"><div class="field-grid">'
 +[["title","Title",true],["author","Author",true],["subject","Subject",false],["location","Shelf / location",false],["series","Series (optional)",false],["isbn","ISBN",false],["edition","Edition / publisher",false]].map(([key,label,wide])=>'<label class="'+(wide?"wide":"")+'">'+label+'<input class="input" name="'+key+'" value="'+x(b[key]||"")+'" '+(key==="title"?'required maxlength="240"':'maxlength="200"')+' '+(key==="isbn"?'inputmode="numeric"':'')+'></label>').join("")
 +'<label>Reading status<select class="select" name="status"><option value="">Not specified</option>'+["unread","partly","finished"].map(s=>'<option value="'+s+'" '+(b.status===s?"selected":"")+'>'+statuses[s]+'</option>').join("")+'</select></label><label>Collection<select class="select" name="wishlist"><option value="false" '+(!b.wishlist?"selected":"")+'>Owned</option><option value="true" '+(b.wishlist?"selected":"")+'>Wishlist</option></select></label></div><div class="form-actions">'+btn("Cancel","close")+'<button class="btn primary" type="submit">'+(id?"Save changes":"Save book")+'</button></div></form>');
 $("#bookForm").addEventListener("submit",e=>{e.preventDefault();const values=Object.fromEntries(new FormData(e.target));Object.keys(values).forEach(k=>{if(typeof values[k]==="string")values[k]=values[k].trim();});if(!values.title){e.target.elements.title.focus();return;}const data={...values,status:values.status||null,wishlist:values.wishlist==="true"};const duplicate=RRCore.duplicate(books,data,id); if(data.isbn&&!RRCore.isbnValid(data.isbn)){toast("ISBN checksum is invalid; correct it or leave ISBN empty.");return;}
 const save=()=>{if(id)Object.assign(b,data);else books.push(RRCore.book({...prefill,...data,id:crypto.randomUUID(),favourite:false,queued:false,color:books.length%colors.length,added:Date.now()}));if(data.wishlist&&id)b.queued=false;persist();closeDialog();render();toast(id?"Book updated":"Book added");};
 if(duplicate&&!$("#duplicateWarning")){const warning=document.createElement("div");warning.id="duplicateWarning";warning.className="confirm";warning.innerHTML="<strong>Possible duplicate</strong><p>"+x(duplicate.title)+" already exists. Save another copy only if intended.</p><button type='button' class='btn' id='saveDuplicate'>Save another copy</button>";e.target.append(warning);$("#saveDuplicate").onclick=save;}else if(!duplicate)save();});
}
function changes(b,action,message){persist();render();if(dialog.open&&action!=="own")detail(b.id);else if(dialog.open)detail(b.id);toast(message);}
function action(e){const el=e.target.closest("[data-action]");if(!el)return;const a=el.dataset.action,id=el.dataset.id,b=id?record(id):null,wish=el.dataset.wish==="true";if(el.disabled||!ready)return;if(handleExperience(a,el,b))return;if(handlePhase2Click(a,el,b))return;
 if(a==="navigate")go(el.dataset.page);
 else if(a==="add")add();else if(a==="add-wishlist")add(true);
 else if(a==="close")closeDialog();else if(a==="detail")detail(id);
 else if(a==="filter-go")go("library",{filter:el.dataset.status});
 else if(a==="catalogue-filters")openCatalogueFilters();
 else if(a==="catalogue-menu")catalogueOptions();
 else if(a==="catalogue-select"){closeDialog();handlePhase2Click("select-mode",el,b);}
 else if(a==="catalogue-menu-missing"){closeDialog();missingCovers=!missingCovers;library();}
 else if(a==="remove-filter"){const key=el.dataset.key;if(key==="status")filter="all";if(key==="subject")subject="all";if(key==="shelf")locationFilter="all";if(key==="covers")missingCovers=false;if(key==="sort")sort="title";library();}
 else if(a==="filter"){filter=el.dataset.status;library();}
 else if(a==="cover-filter"){missingCovers=!missingCovers;library();}
 else if(a==="layout"){layout=el.dataset.layout;library();}
 else if(a==="clear-filters"){clearCatalogueFilters(false);library();}
 else if(a==="shuffle"){featured++;home();}
 else if(a==="queue-tab"){queueTab=el.dataset.tab;queue();}
 else if(a==="sample-scan")simulate(wish);
 else if(a==="sample-confirm")form(null,{title:"Visual Complex Analysis",author:"Tristan Needham",subject:"Mathematics · Analysis",isbn:"9780198534464"},wish);
 else if(a==="manual")form(null,{},wish);
 else if(a==="edit")form(id);
 else if(a==="status"&&b){b.status=el.dataset.status;changes(b,a,"Marked "+statuses[b.status].toLowerCase());}
 else if(a==="favourite"&&b){b.favourite=!b.favourite;changes(b,a,b.favourite?"Added to favourites":"Removed from favourites");}
 else if(a==="toggle-queue"&&b){b.queued=!b.queued;if(b.queued)b.queueOrder=Date.now();changes(b,a,b.queued?"Added to Read Next":"Removed from Read Next");}
 else if(a==="own"&&b){b.wishlist=false;changes(b,a,"Moved to your library");}
 else if(a==="queue-up"&&b){const list=owned().filter(v=>v.queued).sort((u,v)=>(u.queueOrder??u.added)-(v.queueOrder??v.added));const i=list.indexOf(b);if(i>0){const first=list[i-1];const v=b.queueOrder??b.added;b.queueOrder=first.queueOrder??first.added;first.queueOrder=v;persist();queue();}}
 else if((a==="confirm-delete"||a==="remove-wishlist")&&b){openDialog(closeButton+'<h2 id="dialog-title">Remove this book?</h2><p class="lead">'+x(b.title)+' will be moved to Recently Deleted.</p><div class="form-actions">'+btn("Keep book","detail","",'data-id="'+x(b.id)+'"')+btn("Remove book","delete","danger",'data-id="'+x(b.id)+'"')+'</div>');}
 else if(a==="delete"&&b){lastDeleted={book:b,index:books.indexOf(b)};trash.push({book:b,deletedAt:Date.now()});books=books.filter(v=>v.id!==id);persist();closeDialog();render();toast("Book removed",true);}
 else if(a==="undo"&&lastDeleted){books.splice(lastDeleted.index,0,lastDeleted.book);trash=trash.filter(v=>v.book.id!==lastDeleted.book.id);lastDeleted=null;persist();render();toast("Book restored");}
 else if(a==="reset"){openDialog(closeButton+'<h2 id="dialog-title">Reset the preview?</h2><p class="lead">Remove all demonstration changes and restore original samples.</p><div class="form-actions">'+btn("Cancel","close")+btn("Reset samples","reset-confirm","danger")+'</div>');}
 else if(a==="reset-confirm"&&mode==="demo"){books=seed();trash=[];persist();closeDialog();go("home");toast("Sample collection reset");}
 else if(a==="export"){const data={format:"reading-room-phase1-demo",createdAt:new Date().toISOString(),books};const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download="reading-room-demo.json";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast("Demo file exported");}
}
document.addEventListener("click",action);
document.addEventListener("error",e=>{if(e.target.classList?.contains("real-cover")){discardFailedCover(e.target.src);e.target.remove();}},true);
document.addEventListener("load",e=>{if(e.target.classList?.contains("real-cover")&&e.target.naturalWidth<=1){discardFailedCover(e.target.src);e.target.remove();}},true);
$("#globalSearch").addEventListener("click",()=>go("library",{focus:true}));
document.addEventListener("keydown",e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();closeDialog();go("library",{focus:true});}});
window.addEventListener("hashchange",()=>go(location.hash.slice(1),{reset:false}));
dialog.addEventListener("click",e=>{if(e.target===dialog)closeDialog();});


document.addEventListener("error",e=>{if(e.target?.classList?.contains("real-cover"))e.target.hidden=true;},true);
