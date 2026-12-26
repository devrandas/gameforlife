
const SITE="https://www.gameforlife.web.id";
const xmlEscape=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");
const htmlEscape=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
async function sitemap(env){
 const pages=["/","/about.html","/contact.html","/privacy.html","/terms.html","/disclaimer.html","/dmca.html","/guides.html","/editorial-policy.html"];
 const rows=await env.DB.prepare("SELECT slug,updated_at FROM games WHERE is_published=1 ORDER BY title ASC").all();
 const urls=pages.map(path=>({loc:SITE+path}));
 for(const r of rows.results||[]) urls.push({loc:SITE+"/game/"+encodeURIComponent(r.slug),lastmod:r.updated_at});
 const body='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(x=>'<url><loc>'+xmlEscape(x.loc)+'</loc>'+(x.lastmod?'<lastmod>'+new Date(x.lastmod).toISOString().slice(0,10)+'</lastmod>':'')+'</url>').join("")+'</urlset>';
 return new Response(body,{headers:{"content-type":"application/xml; charset=utf-8","cache-control":"public, max-age=1800"}});
}
async function gamePage(env,slug){
 const r=await env.DB.prepare("SELECT * FROM games WHERE slug=? AND is_published=1").bind(slug).first();
 if(!r)return new Response("Game not found",{status:404,headers:{"content-type":"text/plain; charset=utf-8","x-robots-tag":"noindex"}});
 const g=clean(r),title=htmlEscape(g.title),plainDesc=(g.shortDescription||g.description||"").replace(/\s+/g," ").trim(),desc=htmlEscape(plainDesc.slice(0,300)),url=SITE+"/game/"+encodeURIComponent(g.slug),image=htmlEscape(g.coverUrl||g.thumbnailUrl||SITE+"/assets/logohero.webp"),category=htmlEscape(g.categories.join(", "));
 const editorialText=String(g.description||g.shortDescription||"").trim();
 const enoughContent=editorialText.length>=250&&String(g.instructions||"").trim().length>=40;
 const robots=enoughContent?"index,follow,max-image-preview:large":"noindex,follow";
 const relatedCategory=g.categories[0]||"";
 let related=[];
 if(relatedCategory){
  const rr=await env.DB.prepare("SELECT slug,title,short_description,thumbnail_url,cover_url FROM games WHERE is_published=1 AND slug<>? AND categories_json LIKE ? ORDER BY is_featured DESC,sort_order ASC,title ASC LIMIT 4").bind(g.slug,"%"+relatedCategory+"%").all();
  related=rr.results||[];
 }
 if(!related.length){
  const rr=await env.DB.prepare("SELECT slug,title,short_description,thumbnail_url,cover_url FROM games WHERE is_published=1 AND slug<>? ORDER BY is_featured DESC,sort_order ASC,title ASC LIMIT 4").bind(g.slug).all();
  related=rr.results||[];
 }
 const schema={"@context":"https://schema.org","@type":"VideoGame","name":g.title,"description":g.description||g.shortDescription||"","url":url,"image":image,"genre":g.categories,"gamePlatform":g.deviceSupport||"Web browser","applicationCategory":"Game"};
 const gameOrientation=String(g.orientation||"landscape").toLowerCase(); const gameFrameClass=gameOrientation==="portrait"?"game-frame portrait":"game-frame landscape"; const play=g.embedUrl?'<iframe src="'+htmlEscape(g.embedUrl)+'" title="Play '+title+'" loading="lazy" style="position:absolute;inset:0;width:100%;height:100%;border:0;display:block" allow="fullscreen; autoplay; gamepad; pointer-lock" allowfullscreen></iframe>':'<p class="no-embed">This game is not playable on GameForLife yet because an embedded game URL has not been configured.</p>';
 const relatedHtml=related.map(x=>'<a class="related-card" href="/game/'+encodeURIComponent(x.slug)+'"><img loading="lazy" src="'+htmlEscape(x.cover_url||x.thumbnail_url||"")+'" alt="'+htmlEscape(x.title)+'"><span><b>'+htmlEscape(x.title)+'</b><small>'+htmlEscape(String(x.short_description||"").slice(0,100))+'</small></span></a>').join("");
 const updated=r.updated_at?new Date(r.updated_at).toISOString().slice(0,10):"";
 const body='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7047639203505198" crossorigin="anonymous" data-gfl-adsense="1"></script><meta name="robots" content="'+robots+'"><meta name="description" content="'+desc+'"><link rel="canonical" href="'+url+'"><title>Play '+title+' Online | GameForLife</title><meta property="og:type" content="website"><meta property="og:site_name" content="GameForLife"><meta property="og:title" content="Play '+title+' Online | GameForLife"><meta property="og:description" content="'+desc+'"><meta property="og:url" content="'+url+'"><meta property="og:image" content="'+image+'"><meta name="twitter:card" content="summary_large_image"><script type="application/ld+json">'+JSON.stringify(schema).replace(/</g,"\\u003c")+'</script><style>body{margin:0;background:#f5fff9;color:#18352d;font:16px Arial,sans-serif}.wrap{max-width:1100px;margin:auto;padding:24px}.brand{font-weight:900;color:#087f5b;text-decoration:none}.crumb{margin:24px 0;color:#527568}.panel{background:white;border:1px solid #dceee5;border-radius:20px;padding:clamp(18px,4vw,30px)}.cover{max-width:100%;max-height:260px;object-fit:cover;border-radius:14px}.game-frame{margin:20px 0;background:#101b19;border-radius:16px;overflow:hidden;min-height:300px}.game-frame iframe{display:block;width:100%;height:min(70vh,680px);border:0}.play-link{display:inline-block;padding:14px 22px;background:#07865f;color:white;border-radius:12px;text-decoration:none;font-weight:bold}.desc{line-height:1.75;color:#425e54}.back{display:inline-block;margin:20px 0;color:#087f5b}.meta{font-size:13px;color:#6b8679;margin:8px 0 18px}.related{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:12px}.related-card{display:flex;gap:12px;align-items:center;padding:10px;border:1px solid #e2eee6;border-radius:14px;color:#234d3e;text-decoration:none}.related-card img{width:76px;height:64px;object-fit:cover;border-radius:10px;background:#eef7f0}.related-card small{display:block;color:#71877f;line-height:1.4;margin-top:4px}.site-foot{width:100%;margin:36px 0 0;padding:28px clamp(16px,3vw,34px);border-top:1px solid #dceee5;color:#8ba096;font-size:13px;display:flex;justify-content:space-between;align-items:center;gap:22px;flex-wrap:wrap;background:#fffefa}.site-foot-main>b{color:#4c7b66;font-weight:900}.site-foot-main>b span{color:#22ae80}.site-foot-main>p{margin:6px 0;color:#8ba096;font-size:13px}.site-foot nav{display:flex;gap:14px;flex-wrap:wrap;margin-top:10px}.site-foot nav a,.site-foot-contact a{color:#168b69;font-weight:800;text-decoration:none}.site-foot nav a:hover,.site-foot-contact a:hover{text-decoration:underline}.site-foot-contact{display:flex;flex-direction:column;gap:6px;color:#8ba096}.editorial-note{margin-top:28px;padding:18px 20px;background:#f1faf4;border:1px solid #dceee5;border-radius:14px}.editorial-note h2{font-size:19px;margin:0 0 10px}.editorial-note p{font-size:14px;line-height:1.7;color:#526d61}.editorial-note a{color:#087f5b}@media(max-width:600px){.wrap{padding:14px}.game-frame{min-height:250px}.game-frame iframe{height:68vh}.related{grid-template-columns:1fr}.site-foot{align-items:flex-start;padding:24px 16px;gap:14px}.site-foot nav{gap:10px 14px}.site-foot-contact{font-size:12px}}
/* Responsive game player across phone, tablet and desktop */
.game-frame{position:relative;width:100%;max-width:100%;min-width:0;min-height:0;aspect-ratio:16/9;height:auto;overflow:hidden;background:#101b19;border-radius:16px}
.game-frame iframe{position:absolute;inset:0;display:block;width:100%;height:100%;min-width:0;max-width:100%;border:0}
.game-frame.portrait{width:100%;max-width:420px;margin-left:auto;margin-right:auto;aspect-ratio:9/16}
@media(max-width:600px){
 .game-frame.landscape{width:100%;max-width:100%;aspect-ratio:16/9;min-height:0}
 .game-frame.portrait{width:min(100%,420px);aspect-ratio:9/16}
 .game-frame iframe{width:100%;height:100%}
}
@media(min-width:601px) and (max-width:1024px){
 .game-frame.landscape{aspect-ratio:16/9}
 .game-frame.portrait{width:min(100%,420px);aspect-ratio:9/16}
}
/* Mobile game detail layout: prevent iframe and panel horizontal overflow */
*,*::before,*::after{box-sizing:border-box}
html,body{width:100%;max-width:100%;overflow-x:hidden}
.wrap{width:100%;min-width:0}
.panel{width:100%;min-width:0;overflow:hidden;padding:clamp(14px,4vw,30px)}
.game-frame{width:100%;max-width:100%;min-width:0;min-height:0;aspect-ratio:16/9;position:relative;border-radius:14px;background:#101b19;overflow:hidden}
.game-frame iframe{position:absolute;inset:0;display:block;width:100%;height:100%;min-width:0;max-width:100%;border:0}
@media(max-width:600px){
 .wrap{padding:10px}
 .crumb{margin:14px 0;font-size:13px;overflow-wrap:anywhere}
 .panel{padding:14px 12px;border-radius:16px}
 .panel h1{font-size:clamp(24px,7vw,32px);line-height:1.12;overflow-wrap:anywhere}
 .game-frame{margin:14px 0;aspect-ratio:16/10;border-radius:12px}
 .game-frame iframe{height:100%;width:100%}
 .cover{width:100%;height:auto;max-height:210px;object-fit:cover}
 .desc{font-size:14px;line-height:1.6;overflow-wrap:anywhere}
 .play-link{padding:11px 16px}
}/* Final responsive player overrides */
.game-frame{position:relative!important;width:100%!important;max-width:100%!important;min-width:0!important;min-height:0!important;height:auto!important;aspect-ratio:16/9!important;overflow:hidden!important}
.game-frame iframe{position:absolute!important;inset:0!important;display:block!important;width:100%!important;height:100%!important;min-width:0!important;max-width:100%!important;border:0!important}
.game-frame.portrait{width:min(100%,420px)!important;max-width:420px!important;margin-left:auto!important;margin-right:auto!important;aspect-ratio:9/16!important}
@media(max-width:600px){.game-frame.landscape{aspect-ratio:16/9!important}.game-frame.portrait{width:min(100%,420px)!important;aspect-ratio:9/16!important}}
@media(min-width:601px) and (max-width:1024px){.game-frame.landscape{aspect-ratio:16/9!important}.game-frame.portrait{width:min(100%,420px)!important;aspect-ratio:9/16!important}}
/* Inline-safe player sizing: always reserve a real responsive 16:9 viewport */
.game-frame.landscape{position:relative!important;display:block!important;width:100%!important;max-width:100%!important;min-width:0!important;height:auto!important;min-height:0!important;aspect-ratio:16/9!important;background:#000!important;overflow:hidden!important}
.game-frame.landscape>iframe{position:absolute!important;inset:0!important;display:block!important;width:100%!important;height:100%!important;min-width:0!important;max-width:100%!important;border:0!important}
@media(max-width:600px){.game-frame.landscape{width:100%!important;aspect-ratio:16/9!important;margin:14px 0!important;border-radius:12px!important}}
</style></head><body><main class="wrap"><a class="brand" href="/">GAMEFORLIFE</a><p class="crumb"><a href="/">Home</a> › '+category+' › '+title+'</p><article class="panel"><h1>Play '+title+' Online</h1>'+(image?'<img class="cover" src="'+image+'" alt="'+title+' game cover">':'')+'<p class="desc">'+desc+'</p><p class="meta">'+(category?'Category: '+category+' · ':'')+(g.deviceSupport?'Device support: '+htmlEscape(g.deviceSupport):'Browser game')+(updated?' · Updated '+updated:'')+'</p><div class="'+gameFrameClass+'" style="position:relative;width:100%;max-width:100%;min-width:0;aspect-ratio:16/9;height:auto;min-height:0;overflow:hidden;background:#000;border-radius:16px;margin:20px 0">'+play+'</div><h2>About '+title+'</h2><p class="desc">'+htmlEscape(g.description||g.shortDescription||"Game information is being updated.")+'</p>'+(g.instructions?'<h2>How to play</h2><p class="desc">'+htmlEscape(g.instructions)+'</p>':'')+(g.controls?'<h2>Controls</h2><p class="desc">'+htmlEscape(g.controls)+'</p>':'')+'<h2>More games to explore</h2><p class="desc">Continue with another game in a similar category.</p><div class="related">'+relatedHtml+'</div><section class="editorial-note"><h2>Editorial note &amp; content information</h2><p>GameForLife presents this title with its available description, instructions, controls, category and provider information to help visitors decide whether to play. Details may be updated when provider information changes or visitors report an error.</p><p>GameForLife is an independent game directory and is not necessarily the developer or owner of this game. Game names, artwork and game content remain the property of their respective owners. Availability and play experience may depend on the external provider.</p><p>Found an inaccurate description, broken game, or rights concern? Please <a href="/contact.html">contact our editorial team</a>. Read our <a href="/editorial-policy.html">Editorial &amp; Content Policy</a>.</p></section><a class="back" href="/">← Explore the full game library</a></article><footer class="site-foot"><div class="site-foot-main"><b>GAMEFOR<span>LIFE</span></b><p>Free games, happy moments. Play nice and have fun! ♡</p><nav aria-label="Footer navigation"><a href="/about.html">About Us</a><a href="/contact.html">Contact</a><a href="/privacy.html">Privacy</a><a href="/terms.html">Terms</a><a href="/disclaimer.html">Disclaimer</a><a href="/dmca.html">DMCA</a><a href="/guides.html">Game Guides</a><a href="/editorial-policy.html">Editorial Policy</a></nav></div><div class="site-foot-contact"><span>© 2026 GameForLife</span><a href="mailto:contact@gameforlife.web.id">contact@gameforlife.web.id</a></div></footer></main></body></html>';
 return new Response(body,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"public, max-age=300"}});
}

const JSON_HEADERS={"content-type":"application/json; charset=utf-8","cache-control":"no-store"};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:JSON_HEADERS});
const parse=s=>{try{return JSON.parse(s||"[]")}catch{return[]}};
const slugify=s=>String(s||"").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,90);
function clean(r){return{id:r.id,slug:r.slug,title:r.title,shortDescription:r.short_description,description:r.description,instructions:r.instructions,controls:r.controls,thumbnailUrl:r.thumbnail_url,coverUrl:r.cover_url,embedUrl:r.embed_url,gameUrl:r.game_url,deviceSupport:r.device_support,orientation:r.orientation,language:r.language,categories:parse(r.categories_json),tags:parse(r.tags_json),isPublished:!!r.is_published,isFeatured:!!r.is_featured,sortOrder:r.sort_order}}
function normalize(x,old={}){const title=String(x.title??old.title??"").trim(),slug=slugify(x.slug??old.slug??title);if(!title||!slug)throw Error("Judul dan slug wajib diisi.");const arr=v=>Array.isArray(v)?v:String(v||"").split(",").map(s=>s.trim()).filter(Boolean);return{id:String(x.id??old.id??crypto.randomUUID()),slug,title,short_description:String(x.shortDescription??x.short_description??old.short_description??""),description:String(x.description??old.description??""),instructions:String(x.instructions??old.instructions??""),controls:String(x.controls??old.controls??""),thumbnail_url:String(x.thumbnailUrl??x.thumbnail_url??old.thumbnail_url??""),cover_url:String(x.coverUrl??x.cover_url??old.cover_url??""),embed_url:String(x.embedUrl??x.embed_url??old.embed_url??""),game_url:String(x.gameUrl??x.game_url??old.game_url??""),device_support:String(x.deviceSupport??x.device_support??old.device_support??""),orientation:String(x.orientation??old.orientation??""),language:String(x.language??old.language??"en"),categories_json:JSON.stringify(arr(x.categories!==undefined?x.categories:(old.categories_json?parse(old.categories_json):[]))),tags_json:JSON.stringify(arr(x.tags??(old.tags_json?parse(old.tags_json):[]))),is_published:x.isPublished===undefined?(old.is_published??1):(x.isPublished?1:0),is_featured:x.isFeatured===undefined?(old.is_featured??0):(x.isFeatured?1:0),sort_order:Number(x.sortOrder??old.sort_order??0)}}
const cols="id,slug,title,short_description,description,instructions,controls,thumbnail_url,cover_url,embed_url,game_url,device_support,orientation,language,categories_json,tags_json,is_published,is_featured,sort_order";
function stmt(db,g){return db.prepare("INSERT INTO games ("+cols+") VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(slug) DO UPDATE SET title=excluded.title,short_description=excluded.short_description,description=excluded.description,instructions=excluded.instructions,controls=excluded.controls,thumbnail_url=excluded.thumbnail_url,cover_url=excluded.cover_url,embed_url=excluded.embed_url,game_url=excluded.game_url,device_support=excluded.device_support,orientation=excluded.orientation,language=excluded.language,categories_json=excluded.categories_json,tags_json=excluded.tags_json,is_published=excluded.is_published,is_featured=excluded.is_featured,sort_order=excluded.sort_order,updated_at=CURRENT_TIMESTAMP").bind(g.id,g.slug,g.title,g.short_description,g.description,g.instructions,g.controls,g.thumbnail_url,g.cover_url,g.embed_url,g.game_url,g.device_support,g.orientation,g.language,g.categories_json,g.tags_json,g.is_published,g.is_featured,g.sort_order)}
async function list(env,url,all=false){const q=url.searchParams.get("q")||"",cat=url.searchParams.get("category")||"",where=[],args=[];if(!all)where.push("is_published=1");if(q){where.push("(title LIKE ? OR short_description LIKE ? OR tags_json LIKE ?)");args.push("%"+q+"%","%"+q+"%","%"+q+"%")}if(cat){where.push("categories_json LIKE ?");args.push("%"+cat+"%")}const sql="SELECT * FROM games "+(where.length?"WHERE "+where.join(" AND "):"")+" ORDER BY is_featured DESC,sort_order ASC,title ASC";const r=await env.DB.prepare(sql).bind(...args).all();return r.results.map(clean)}
async function api(request,env){const u=new URL(request.url),p=u.pathname;if(p==="/api/ads-config"&&request.method==="GET"){
 const row=await env.DB.prepare("SELECT setting_value FROM site_settings WHERE setting_key='ads'").first();
 let config={enabled:false,publisherId:"",slots:[]};try{if(row)config=JSON.parse(row.setting_value)}catch{}
 return json(config);
}
if(p==="/api/health")return json({ok:true,site:"GameForLife"});if(p==="/api/games"&&request.method==="GET")return json({games:await list(env,u)});if(p.startsWith("/api/games/")&&request.method==="GET"){const slug=decodeURIComponent(p.split("/").pop()),r=await env.DB.prepare("SELECT * FROM games WHERE slug=? AND is_published=1").bind(slug).first();return r?json({game:clean(r)}):json({error:"Game tidak ditemukan."},404)}
if(p.startsWith("/api/admin/")){if(!env.ADMIN_TOKEN||request.headers.get("authorization")!=="Bearer "+env.ADMIN_TOKEN)return json({error:"Akses admin ditolak. Periksa token admin."},401);
if(p==="/api/admin/ads"&&request.method==="GET"){
 const row=await env.DB.prepare("SELECT setting_value FROM site_settings WHERE setting_key='ads'").first();
 let config={enabled:false,publisherId:"",slots:[]};try{if(row)config=JSON.parse(row.setting_value)}catch{}
 return json({config});
}
if(p==="/api/admin/ads"&&request.method==="PUT"){
 const config=await request.json(),allowed=["banner","native","anchor","rewarded","sidebar","interstitial","in-article"];
 if(!Array.isArray(config.slots)||config.slots.length>30)return json({error:"Slot iklan tidak valid (maksimal 30)."},400);
 for(const slot of config.slots){if(!allowed.includes(slot.type))return json({error:"Jenis slot tidak dikenal: "+slot.type},400);if(typeof slot.code!=="string"||slot.code.length>20000)return json({error:"Kode iklan terlalu panjang."},400);}
 await env.DB.prepare("INSERT INTO site_settings(setting_key,setting_value,updated_at) VALUES('ads',?,CURRENT_TIMESTAMP) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value,updated_at=CURRENT_TIMESTAMP").bind(JSON.stringify({enabled:!!config.enabled,publisherId:String(config.publisherId||""),slots:config.slots})).run();
 return json({ok:true});
}
if(p==="/api/admin/sync/playkovo"&&request.method==="POST"){
 const response=await fetch("https://playkovo.com/api/embed-games?format=json",{headers:{"accept":"application/json","user-agent":"GameForLife-Portal/1.0"}});
 if(!response.ok)throw Error("PlayKovo feed returned HTTP "+response.status);
 const payload=await response.json(),items=Array.isArray(payload)?payload:(payload.games||[]);
 if(!items.length)throw Error("PlayKovo feed is empty or has an unexpected format.");
 let imported=0,skipped=0;
 for(let i=0;i<items.length;i+=80){
  const batch=[];
  for(const x of items.slice(i,i+80)){
   const embed=String(x.embedUrl||x.embed_url||"");
   let host="";try{host=new URL(embed).hostname.toLowerCase()}catch{}
   if(!embed.startsWith("https://")||!(host==="playkovo.com"||host.endsWith(".playkovo.com"))){skipped++;continue}
   const tags=[...(Array.isArray(x.tags)?x.tags:[]),"source:PlayKovo"];
   const item={...x,id:String(x.id||x.slug||slugify(x.title)),slug:String(x.slug||slugify(x.title)),tags,isPublished:true,isFeatured:false};
   batch.push(stmt(env.DB,normalize(item)));
  }
  if(batch.length){await env.DB.batch(batch);imported+=batch.length}
 }
 return json({ok:true,imported,skipped,total:items.length,source:"PlayKovo"});
}
if(p==="/api/admin/settings"&&request.method==="GET"){
 const row=await env.DB.prepare("SELECT setting_value FROM site_settings WHERE setting_key='website'").first();
 let settings={};try{if(row)settings=JSON.parse(row.setting_value)}catch{}
 return json({settings});
}
if(p==="/api/admin/settings"&&request.method==="PUT"){
 const settings=await request.json();
 const allowed=["siteName","tagline","logoUrl","heroBackground","heroTitle","heroSubtitle","contactEmail","showFeatured","showCategories","showStats","showAds","maintenanceMode"];
 const cleanSettings={};for(const k of allowed){const v=settings[k];if(typeof v==="string")cleanSettings[k]=v.slice(0,2000);else if(typeof v==="boolean")cleanSettings[k]=v;}
 await env.DB.prepare("INSERT INTO site_settings(setting_key,setting_value,updated_at) VALUES('website',?,CURRENT_TIMESTAMP) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value,updated_at=CURRENT_TIMESTAMP").bind(JSON.stringify(cleanSettings)).run();
 return json({ok:true,settings:cleanSettings});
}
if(p==="/api/admin/audit"&&request.method==="GET"){
 const games=await list(env,u,true);
 const items=games.map(g=>{const issues=[];const desc=String(g.description||"").trim(),short=String(g.shortDescription||"").trim(),instructions=String(g.instructions||"").trim(),controls=String(g.controls||"").trim();if(desc.length<250)issues.push("Description under 250 characters");if(instructions.length<40)issues.push("Instructions under 40 characters");if(!controls)issues.push("Controls not documented");if(!g.embedUrl&&!g.gameUrl)issues.push("No playable URL");if(!g.thumbnailUrl&&!g.coverUrl)issues.push("No game artwork");if(!(g.tags||[]).some(t=>String(t).startsWith("source:")))issues.push("Source/provider not labelled");return{ id:g.id,slug:g.slug,title:g.title,isPublished:g.isPublished,descriptionLength:desc.length,shortDescriptionLength:short.length,instructionsLength:instructions.length,issues};}).filter(x=>x.issues.length);
 return json({total:games.length,published:games.filter(g=>g.isPublished).length,needsReview:items.length,items:items.slice(0,200)});
}
if(p==="/api/admin/games"&&request.method==="GET")return json({games:await list(env,u,true)});
if(p==="/api/admin/games"&&request.method==="POST"){const g=normalize(await request.json());await stmt(env.DB,g).run();return json({ok:true,game:g},201)}
const m=p.match(/^\/api\/admin\/games\/([^/]+)$/);if(m&&request.method==="PUT"){const id=decodeURIComponent(m[1]),old=await env.DB.prepare("SELECT * FROM games WHERE id=?").bind(id).first();if(!old)return json({error:"Game tidak ditemukan."},404);const g=normalize(await request.json(),old);g.id=id;await stmt(env.DB,g).run();return json({ok:true,game:g})}
if(m&&request.method==="DELETE"){await env.DB.prepare("DELETE FROM games WHERE id=?").bind(decodeURIComponent(m[1])).run();return json({ok:true})}
if(p==="/api/admin/import"&&request.method==="POST"){const body=await request.json(),games=Array.isArray(body.games)?body.games:[];if(!games.length||games.length>5000)return json({error:"File import kosong atau melebihi 5.000 game."},400);const stmts=games.map(x=>stmt(env.DB,normalize(x)));for(let i=0;i<stmts.length;i+=100)await env.DB.batch(stmts.slice(i,i+100));return json({ok:true,imported:games.length})}}
return json({error:"Endpoint tidak ditemukan."},404)}
export default{async fetch(request,env){const u=new URL(request.url);if(u.pathname==="/sitemap.xml"&&request.method==="GET"){try{return await sitemap(env)}catch(e){return new Response("Sitemap unavailable",{status:500})}}const gm=u.pathname.match(/^\/game\/([^/]+)\/?$/);if(gm&&request.method==="GET"){try{return await gamePage(env,decodeURIComponent(gm[1]))}catch(e){return new Response("Page unavailable",{status:500})}}if(u.pathname.startsWith("/api/")){try{return await api(request,env)}catch(e){return json({error:e.message||"Server error"},500)}}return env.ASSETS.fetch(request)}};