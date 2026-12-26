const $=s=>document.querySelector(s),state={games:[],category:"",query:"",token:sessionStorage.getItem("gfl_admin_token")||"",editing:null};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cats=g=>Array.isArray(g.categories)?g.categories:[];
const sourceLabel=g=>(g.tags||[]).find(t=>String(t).startsWith("source:"))?.replace("source:","")||"Game";
function toast(s){const e=$("#toast");e.textContent=s;e.classList.remove("hidden");setTimeout(()=>e.classList.add("hidden"),2800)}
async function api(path,opt={}){const h=new Headers(opt.headers||{});if(opt.body)h.set("content-type","application/json");if(state.token)h.set("authorization","Bearer "+state.token);const r=await fetch(path,{...opt,headers:h});const d=await r.json().catch(()=>({error:"Invalid response"}));if(!r.ok)throw Error(d.error||r.status);return d}
const fallback="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400"><rect width="100%" height="100%" fill="#1c2a40"/><text x="50%" y="55%" text-anchor="middle" fill="#55d7c3" font-size="26">GAMEFORLIFE</text></svg>');
function renderCats(){const all=[...new Set(state.games.flatMap(cats).filter(Boolean))].sort();$("#total-categories").textContent=all.length;$("#category-list").innerHTML=[["","All games"],...all.map(x=>[x,x.replace(/-/g," ")])].map(([v,l])=>'<button class="chip '+(v===state.category?"active":"")+'" data-category="'+esc(v)+'">'+esc(l)+'</button>').join("");$("#category-list").querySelectorAll("button").forEach(b=>b.onclick=()=>{state.category=b.dataset.category;renderCats();renderGames()})}
function renderGames(){const q=state.query.toLowerCase(),gs=state.games.filter(g=>(!state.category||cats(g).includes(state.category))&&(!q||(g.title+" "+g.shortDescription+" "+(g.tags||[]).join(" ")).toLowerCase().includes(q)));$("#total-games").textContent=state.games.length;$("#results-count").textContent=gs.length+" games";$("#library-title").textContent=state.category||"Featured games";$("#games-grid").innerHTML=gs.map(g=>'<article class="game-card" data-slug="'+esc(g.slug)+'"><img loading="lazy" src="'+esc(g.coverUrl||g.thumbnailUrl||"")+'" alt="'+esc(g.title)+'" onerror="this.onerror=null;this.src=\''+fallback+'\'"><div class="game-content"><h3>'+esc(g.title)+'</h3><p>'+esc(g.shortDescription||"Discover and play this browser game.")+'</p><div class="game-meta"><span>'+esc(sourceLabel(g))+'</span><span>LET’S PLAY ♡</span></div></div></article>').join("");$("#empty-state").classList.toggle("hidden",gs.length>0);$("#games-grid").querySelectorAll("[data-slug]").forEach(e=>e.onclick=()=>openGame(e.dataset.slug));renderFeatured()}
function renderFeatured(){
 const host=$("#hero-featured-games");if(!host)return;
 const picks=[...state.games.filter(g=>g.isFeatured),...state.games.filter(g=>!g.isFeatured)].slice(0,3);
 if(!picks.length){host.innerHTML='<span class="featured-loading">New games coming soon ♡</span>';return}
 host.innerHTML=picks.map(g=>'<button class="featured-game" data-featured="'+esc(g.slug)+'"><img loading="lazy" src="'+esc(g.coverUrl||g.thumbnailUrl||'')+'" alt="'+esc(g.title)+'"><b>'+esc(g.title)+'</b></button>').join('');
 host.querySelectorAll('img').forEach(img=>img.onerror=()=>{img.onerror=null;img.src=fallback});
 host.querySelectorAll('[data-featured]').forEach(b=>b.onclick=()=>openGame(b.dataset.featured))
}
async function load(){try{state.games=(await api("/api/games")).games||[];renderCats();renderGames();loadAds()}catch(e){$("#games-grid").textContent="Could not load games: "+e.message}}
function openGame(slug){location.href="/game/"+encodeURIComponent(slug)}

$("#player-close").onclick=()=>{$("#player-modal").classList.add("hidden");$("#player-frame").innerHTML=""};$("#fullscreen").onclick=()=>$("#player-frame iframe")?.requestFullscreen?.();$("#search").oninput=e=>{state.query=e.target.value;renderGames()};$("#year").textContent=new Date().getFullYear();
function showAdmin(){$("#admin-modal").classList.remove("hidden");if(state.token)login().catch(()=>{state.token="";sessionStorage.removeItem("gfl_admin_token")})}
$("#admin-open")?.addEventListener("click",showAdmin);$("#admin-close").onclick=()=>$("#admin-modal").classList.add("hidden");
async function login(){state.token=$("#admin-token").value.trim()||state.token;const d=await api("/api/admin/games");state.games=d.games||[];sessionStorage.setItem("gfl_admin_token",state.token);$("#login-view").classList.add("hidden");$("#dashboard-view").classList.remove("hidden");renderCats();renderGames();renderAdmin()}
$("#admin-login").onclick=()=>login().catch(e=>toast(e.message));
function renderAdmin(){const gs=state.games;$("#admin-count").textContent=gs.length+" games";$("#admin-published").textContent=gs.filter(g=>g.isPublished).length+" published";$("#admin-draft").textContent=gs.filter(g=>!g.isPublished).length+" drafts";const q=($("#admin-search").value||"").toLowerCase();$("#admin-table").innerHTML=gs.filter(g=>(g.title+" "+g.slug).toLowerCase().includes(q)).map(g=>'<tr><td>'+esc(g.title)+'<br><small>'+esc(g.slug)+'</small></td><td>'+esc(cats(g).join(", "))+'</td><td>'+(g.isPublished?"Published":"Draft")+'</td><td><button data-edit="'+esc(g.id)+'">Edit</button><button data-del="'+esc(g.id)+'">Delete</button></td></tr>').join("");$("#admin-table").querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>edit(b.dataset.edit));$("#admin-table").querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>removeGame(b.dataset.del))}
$("#admin-search").oninput=renderAdmin;
function tab(t){document.querySelectorAll(".admin-tab").forEach(e=>e.classList.add("hidden"));$("#tab-"+t).classList.remove("hidden")}
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{tab(b.dataset.tab);if(b.dataset.tab==="ads")loadAdSettings();if(b.dataset.tab==="audit")loadAudit()});
async function loadAudit(){const body=$("#audit-table");body.innerHTML="<tr><td colspan=\"5\">Checking catalog…</td></tr>";try{const d=await api("/api/admin/audit");$("#audit-total").textContent=d.total+" total games";$("#audit-published").textContent=d.published+" published";$("#audit-review").textContent=d.needsReview+" need review";body.innerHTML=(d.items||[]).map(x=>"<tr><td><b>"+esc(x.title)+"</b><br><small>"+esc(x.slug)+"</small></td><td>"+x.descriptionLength+" chars</td><td>"+x.instructionsLength+" chars</td><td>"+x.issues.map(esc).join("<br>")+"</td><td><button data-audit-edit=\""+esc(x.id)+"\">Edit</button></td></tr>").join("")||"<tr><td colspan=\"5\">No metadata gaps found by these checks.</td></tr>";body.querySelectorAll("[data-audit-edit]").forEach(b=>b.onclick=()=>edit(b.dataset.auditEdit));$("#audit-note").textContent="Showing up to 200 games with metadata gaps. A clean result does not prove originality or distribution permission."}catch(e){body.innerHTML="<tr><td colspan=\"5\">"+esc(e.message)+"</td></tr>"}}$("#audit-refresh")?.addEventListener("click",loadAudit);
function reset(){state.editing=null;$("#game-form").reset();$("#f-id").value="";$("#f-published").checked=true}
function edit(id){const g=state.games.find(x=>x.id===id);if(!g)return;state.editing=id;const vals={"title":g.title,"slug":g.slug,"categories":cats(g).join(", "),"tags":(g.tags||[]).join(", "),"thumb":g.thumbnailUrl,"cover":g.coverUrl,"embed":g.embedUrl,"gameurl":g.gameUrl,"short":g.shortDescription,"description":g.description,"instructions":g.instructions,"controls":g.controls,"device":g.deviceSupport,"orientation":g.orientation};for(const [k,v] of Object.entries(vals))$("#f-"+k).value=v||"";$("#f-id").value=id;$("#f-published").checked=g.isPublished;$("#f-featured").checked=g.isFeatured;tab("form")}
$("#new-game").onclick=()=>{reset();tab("form")};$("#form-cancel").onclick=()=>tab("manage");
$("#game-form").onsubmit=async e=>{e.preventDefault();const val=id=>$("#f-"+id).value,body={title:val("title"),slug:val("slug"),categories:val("categories").split(",").map(x=>x.trim()).filter(Boolean),tags:val("tags").split(",").map(x=>x.trim()).filter(Boolean),thumbnailUrl:val("thumb"),coverUrl:val("cover"),embedUrl:val("embed"),gameUrl:val("gameurl"),shortDescription:val("short"),description:val("description"),instructions:val("instructions"),controls:val("controls"),deviceSupport:val("device"),orientation:val("orientation"),isPublished:$("#f-published").checked,isFeatured:$("#f-featured").checked};try{await api(state.editing?"/api/admin/games/"+encodeURIComponent(state.editing):"/api/admin/games",{method:state.editing?"PUT":"POST",body:JSON.stringify(body)});state.games=(await api("/api/admin/games")).games;renderAdmin();renderCats();renderGames();reset();tab("manage");toast("Game saved.")}catch(err){toast(err.message)}};
async function removeGame(id){if(!confirm("Delete this game?"))return;try{await api("/api/admin/games/"+encodeURIComponent(id),{method:"DELETE"});state.games=(await api("/api/admin/games")).games;renderAdmin();renderCats();renderGames();toast("Game deleted.")}catch(e){toast(e.message)}}
$("#sync-playkovo").onclick=async()=>{const b=$("#sync-playkovo");b.disabled=true;b.textContent="Syncing…";$("#sync-status").textContent="Connecting to PlayKovo catalog…";try{const r=await api("/api/admin/sync/playkovo",{method:"POST"});state.games=(await api("/api/admin/games")).games;renderAdmin();renderCats();renderGames();$("#sync-status").textContent="Done! "+r.imported+" PlayKovo games synced.";toast("PlayKovo catalog updated ✨")}catch(e){$("#sync-status").textContent=e.message;toast(e.message)}finally{b.disabled=false;b.textContent="Sync PlayKovo catalog ✨"}};
$("#import-submit").onclick=async()=>{try{const f=$("#import-file").files[0];if(!f)throw Error("Choose a JSON file.");const x=JSON.parse(await f.text()),games=Array.isArray(x)?x:x.games;if(!Array.isArray(games))throw Error("JSON must contain a games array.");$("#import-status").textContent="Importing "+games.length+" games…";const r=await api("/api/admin/import",{method:"POST",body:JSON.stringify({games})});state.games=(await api("/api/admin/games")).games;renderAdmin();renderCats();renderGames();$("#import-status").textContent="Imported "+r.imported+" games."}catch(e){$("#import-status").textContent=e.message;toast(e.message)}};

const menuToggle=$("#menu-toggle"),menuClose=$("#menu-close"),menuBackdrop=$("#menu-backdrop"),mobileMenu=$("#mobile-menu");
// Keep the drawer outside the sticky, backdrop-filtered header so it layers above the entire page.
if(menuBackdrop&&menuBackdrop.parentElement!==document.body)document.body.append(menuBackdrop);
if(mobileMenu&&mobileMenu.parentElement!==document.body)document.body.append(mobileMenu);
function closeMenu(){mobileMenu?.classList.remove("open");menuBackdrop?.classList.add("hidden");document.body.classList.remove("menu-open");menuToggle?.setAttribute("aria-expanded","false")}
menuToggle?.addEventListener("click",()=>{mobileMenu.classList.add("open");menuBackdrop.classList.remove("hidden");document.body.classList.add("menu-open");menuToggle.setAttribute("aria-expanded","true")});
menuClose?.addEventListener("click",closeMenu);menuBackdrop?.addEventListener("click",closeMenu);
mobileMenu?.querySelectorAll("a").forEach(a=>a.addEventListener("click",closeMenu));


/* Standalone game page */
async function renderStandaloneGame(){
 const match=location.pathname.match(/^\/game\/([^/]+)\/?$/);if(!match)return false;
 document.querySelector("header.topbar")?.classList.add("hidden");
 document.querySelector("main.shell")?.classList.add("hidden");
 document.querySelector("body>footer")?.classList.add("hidden");
 document.querySelector("#player-modal")?.remove();
 const root=document.createElement("main");root.id="standalone-game";root.className="standalone-game";
 root.innerHTML='<div class="standalone-nav"><a href="/">← Back to all games</a><a class="standalone-brand" href="/">GAMEFOR<span>LIFE</span> ♡</a></div><div class="ad-slot" data-ad-slot="game-top"></div><section class="standalone-head"><div><span class="eyebrow">LET’S PLAY!</span><h1 id="standalone-title">Loading game…</h1><p id="standalone-cats"></p></div><div class="standalone-actions"><button id="game-fullscreen">⛶ Fullscreen</button></div></section><div class="standalone-layout"><div class="standalone-main"><div class="standalone-frame" id="standalone-frame"></div><div class="ad-slot" data-ad-slot="game-bottom"></div><section class="standalone-info"><h2>About this game</h2><p id="standalone-description"></p><h3>How to play</h3><p id="standalone-instructions"></p><h3>Controls</h3><p id="standalone-controls"></p></section></div><aside class="standalone-aside"><div class="ad-slot" data-ad-slot="game-sidebar"></div><div class="standalone-tip">🌈 Take a little break, have a little fun!</div></aside></div><div class="ad-slot" data-ad-slot="game-rewarded"></div><div class="ad-slot" data-ad-slot="game-anchor"></div><footer class="standalone-footer"><div><b>GAMEFOR<span class="accent">LIFE</span></b><p>Free games, happy moments. Play nice and have fun! ♡</p><div class="footer-links"><a href="/about.html">About Us</a><a href="/contact.html">Contact</a><a href="/privacy.html">Privacy</a><a href="/terms.html">Terms</a><a href="/disclaimer.html">Disclaimer</a><a href="/dmca.html">DMCA</a><a href="/guides.html">Game Guides</a><a href="/editorial-policy.html">Editorial Policy</a></div></div><div class="footer-contact"><span>© <span id="standalone-year"></span> GameForLife</span><a href="mailto:contact@gameforlife.web.id">contact@gameforlife.web.id</a></div></footer>';
 document.body.append(root);
 const footerYear=$("#standalone-year");if(footerYear)footerYear.textContent=new Date().getFullYear();
 try{
  const slug=decodeURIComponent(match[1]),g=(await api("/api/games/"+encodeURIComponent(slug))).game;
  document.title=g.title+" — Play on GameForLife";
  $("#standalone-title").textContent=g.title;$("#standalone-cats").textContent=cats(g).join(" · ");
  $("#standalone-description").textContent=g.description||g.shortDescription||"";
  $("#standalone-instructions").textContent=g.instructions||"Follow the instructions shown in the game.";
  $("#standalone-controls").textContent=g.controls||"See in-game controls.";
  const frame=$("#standalone-frame");
  if(g.embedUrl){const iframe=document.createElement("iframe");iframe.src=g.embedUrl;iframe.title=g.title;iframe.allow="autoplay; fullscreen; gamepad; pointer-lock";iframe.allowFullscreen=true;iframe.loading="eager";iframe.referrerPolicy="strict-origin-when-cross-origin";iframe.sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-popups allow-downloads allow-presentation";frame.append(iframe)}
  else frame.innerHTML='<div class="no-embed">This game is not playable on GameForLife yet because an embedded game URL has not been configured.</div>';
  $("#game-fullscreen").onclick=()=>frame.querySelector("iframe")?.requestFullscreen?.();
  loadAds();
 }catch(e){$("#standalone-title").textContent="Game not found";$("#standalone-frame").textContent=e.message}
 return true;
}
async function injectAdCode(host,code){
 host.innerHTML="";const tpl=document.createElement("template");tpl.innerHTML=code;const nodes=[...tpl.content.childNodes];
 for(const node of nodes){if(node.nodeName==="SCRIPT"){const s=document.createElement("script");for(const a of node.attributes)s.setAttribute(a.name,a.value);s.text=node.textContent;host.append(s)}else host.append(node.cloneNode(true))}
}
async function loadAds(){
 try{const cfg=await api("/api/ads-config");if(!cfg.enabled)return;if(cfg.publisherId&&!document.querySelector("script[data-gfl-adsense]")){const ads=document.createElement("script");ads.async=true;ads.crossOrigin="anonymous";ads.dataset.gflAdsense="1";ads.src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client="+encodeURIComponent(cfg.publisherId);document.head.append(ads)}
  for(const slot of (cfg.slots||[])){if(!slot.enabled)continue;const targets=[...document.querySelectorAll("[data-ad-slot]")].filter(el=>el.dataset.adSlot===(slot.position||""));if(!targets.length)continue;
   for(const host of targets){if(slot.type==="anchor"&&!host.dataset.anchorBuilt){host.classList.add("ad-anchor-visible");host.dataset.anchorBuilt="1"}host.dataset.adType=slot.type;await injectAdCode(host,slot.code||"")}
  }
 }catch(e){console.warn("Ads could not load",e)}
}
let adsDraft={enabled:false,publisherId:"",slots:[]};
async function loadAdSettings(){
 try{const r=await api("/api/admin/ads");adsDraft=r.config||adsDraft;$("#ads-enabled").checked=!!adsDraft.enabled;$("#ads-publisher").value=adsDraft.publisherId||"";renderAdSlots()}
 catch(e){$("#ads-status").textContent=e.message}
}
function renderAdSlots(){
 const host=$("#ads-slots");if(!host)return;
 host.innerHTML=adsDraft.slots.map((s,i)=>'<div class="ads-slot-card" data-slot-card="'+i+'"><div class="ads-slot-head"><b>Ad slot '+(i+1)+'</b><button type="button" data-ad-remove="'+i+'">Remove</button></div><div class="ads-form-grid"><label>Format<select data-ad-field="type" data-i="'+i+'">'+["banner","native","anchor","rewarded","sidebar","interstitial","in-article"].map(t=>'<option '+(s.type===t?"selected":"")+'>'+t+'</option>').join("")+'</select></label><label>Position<select data-ad-field="position" data-i="'+i+'">'+["home-top","home-bottom","game-top","game-bottom","game-sidebar","game-anchor","game-rewarded"].map(p=>'<option '+(s.position===p?"selected":"")+'>'+p+'</option>').join("")+'</select></label><label class="ads-check"><input type="checkbox" data-ad-field="enabled" data-i="'+i+'" '+(s.enabled?"checked":"")+'> Slot aktif</label></div><label>Ad code / HTML / AdSense unit code<textarea data-ad-field="code" data-i="'+i+'" rows="5" placeholder="Paste the ad network code here">'+esc(s.code||"")+'</textarea></label></div>').join("");
 host.querySelectorAll("[data-ad-field]").forEach(el=>el.addEventListener("change",()=>{const i=Number(el.dataset.i),key=el.dataset.adField;adsDraft.slots[i][key]=key==="enabled"?el.checked:el.value}));
 host.querySelectorAll("[data-ad-remove]").forEach(b=>b.onclick=()=>{adsDraft.slots.splice(Number(b.dataset.adRemove),1);renderAdSlots()});
}
$("#ads-add")?.addEventListener("click",()=>{adsDraft.slots.push({type:"banner",position:"home-top",enabled:true,code:""});renderAdSlots()});
$("#ads-save")?.addEventListener("click",async()=>{adsDraft.enabled=$("#ads-enabled").checked;adsDraft.publisherId=$("#ads-publisher").value.trim();$("#ads-status").textContent="Saving…";try{await api("/api/admin/ads",{method:"PUT",body:JSON.stringify(adsDraft)});$("#ads-status").textContent="Saved! Ad settings updated.";toast("Ad settings saved.")}catch(e){$("#ads-status").textContent=e.message}});

(async()=>{try{const isGame=await renderStandaloneGame();if(!isGame)await load()}catch(e){console.error("GameForLife initialization failed",e);const grid=$("#games-grid");if(grid)grid.textContent="Games could not load. Please refresh the page.";}})();