const JSON_HEADERS={"content-type":"application/json; charset=utf-8","cache-control":"no-store"};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:JSON_HEADERS});
const parse=s=>{try{return JSON.parse(s||"[]")}catch{return[]}};
const slugify=s=>String(s||"").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,90);
function clean(r){return{id:r.id,slug:r.slug,title:r.title,shortDescription:r.short_description,description:r.description,instructions:r.instructions,controls:r.controls,thumbnailUrl:r.thumbnail_url,coverUrl:r.cover_url,embedUrl:r.embed_url,gameUrl:r.game_url,deviceSupport:r.device_support,orientation:r.orientation,language:r.language,categories:parse(r.categories_json),tags:parse(r.tags_json),isPublished:!!r.is_published,isFeatured:!!r.is_featured,sortOrder:r.sort_order}}
function normalize(x,old={}){const title=String(x.title??old.title??"").trim(),slug=slugify(x.slug??old.slug??title);if(!title||!slug)throw Error("Judul dan slug wajib diisi.");const arr=v=>Array.isArray(v)?v:String(v||"").split(",").map(s=>s.trim()).filter(Boolean);return{id:String(x.id??old.id??crypto.randomUUID()),slug,title,short_description:String(x.shortDescription??x.short_description??old.short_description??""),description:String(x.description??old.description??""),instructions:String(x.instructions??old.instructions??""),controls:String(x.controls??old.controls??""),thumbnail_url:String(x.thumbnailUrl??x.thumbnail_url??old.thumbnail_url??""),cover_url:String(x.coverUrl??x.cover_url??old.cover_url??""),embed_url:String(x.embedUrl??x.embed_url??old.embed_url??""),game_url:String(x.gameUrl??x.game_url??old.game_url??""),device_support:String(x.deviceSupport??x.device_support??old.device_support??""),orientation:String(x.orientation??old.orientation??""),language:String(x.language??old.language??"en"),categories_json:JSON.stringify(arr(x.categories!==undefined?x.categories:(old.categories_json?parse(old.categories_json):[]))),tags_json:JSON.stringify(arr(x.tags??(old.tags_json?parse(old.tags_json):[]))),is_published:x.isPublished===undefined?(old.is_published??1):(x.isPublished?1:0),is_featured:x.isFeatured===undefined?(old.is_featured??0):(x.isFeatured?1:0),sort_order:Number(x.sortOrder??old.sort_order??0)}}
const cols="id,slug,title,short_description,description,instructions,controls,thumbnail_url,cover_url,embed_url,game_url,device_support,orientation,language,categories_json,tags_json,is_published,is_featured,sort_order";
function stmt(db,g){return db.prepare("INSERT INTO games ("+cols+") VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET slug=excluded.slug,title=excluded.title,short_description=excluded.short_description,description=excluded.description,instructions=excluded.instructions,controls=excluded.controls,thumbnail_url=excluded.thumbnail_url,cover_url=excluded.cover_url,embed_url=excluded.embed_url,game_url=excluded.game_url,device_support=excluded.device_support,orientation=excluded.orientation,language=excluded.language,categories_json=excluded.categories_json,tags_json=excluded.tags_json,is_published=excluded.is_published,is_featured=excluded.is_featured,sort_order=excluded.sort_order,updated_at=CURRENT_TIMESTAMP").bind(g.id,g.slug,g.title,g.short_description,g.description,g.instructions,g.controls,g.thumbnail_url,g.cover_url,g.embed_url,g.game_url,g.device_support,g.orientation,g.language,g.categories_json,g.tags_json,g.is_published,g.is_featured,g.sort_order)}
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
   const item={...x,id:"playkovo-"+String(x.id||x.slug||crypto.randomUUID()),slug:"playkovo-"+String(x.slug||slugify(x.title)),tags,isPublished:true,isFeatured:false};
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
if(p==="/api/admin/games"&&request.method==="GET")return json({games:await list(env,u,true)});
if(p==="/api/admin/games"&&request.method==="POST"){const g=normalize(await request.json());await stmt(env.DB,g).run();return json({ok:true,game:g},201)}
const m=p.match(/^\/api\/admin\/games\/([^/]+)$/);if(m&&request.method==="PUT"){const id=decodeURIComponent(m[1]),old=await env.DB.prepare("SELECT * FROM games WHERE id=?").bind(id).first();if(!old)return json({error:"Game tidak ditemukan."},404);const g=normalize(await request.json(),old);g.id=id;await stmt(env.DB,g).run();return json({ok:true,game:g})}
if(m&&request.method==="DELETE"){await env.DB.prepare("DELETE FROM games WHERE id=?").bind(decodeURIComponent(m[1])).run();return json({ok:true})}
if(p==="/api/admin/import"&&request.method==="POST"){const body=await request.json(),games=Array.isArray(body.games)?body.games:[];if(!games.length||games.length>5000)return json({error:"File import kosong atau melebihi 5.000 game."},400);const stmts=games.map(x=>stmt(env.DB,normalize(x)));for(let i=0;i<stmts.length;i+=100)await env.DB.batch(stmts.slice(i,i+100));return json({ok:true,imported:games.length})}}
return json({error:"Endpoint tidak ditemukan."},404)}
export default{async fetch(request,env){const u=new URL(request.url);if(u.pathname.startsWith("/api/")){try{return await api(request,env)}catch(e){return json({error:e.message||"Server error"},500)}}return env.ASSETS.fetch(request)}};