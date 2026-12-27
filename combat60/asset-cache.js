/* Versioned artwork cache, bundled sprite JSON and portrait atlas decoding. No save data. */
(()=>{'use strict';
 const M=window.BQResourceManifest;if(!M)return;
 const base=M.base,rawFetch=window.fetch.bind(window),pending=new Map(),urls=new Map(),atlases=new Map();
 const stats={hits:0,misses:0,network:0,storageErrors:0,images:0,tiles:0};
 const cacheP=Promise.resolve().then(()=>window.caches?.open(M.cacheName)).catch(()=>{stats.storageErrors++;return null});
 function pathOf(input){try{const u=new URL(typeof input==='string'?input:input.url,location.href);return u.href.startsWith(base)?decodeURIComponent(u.pathname.slice(new URL(base).pathname.length)):null}catch{return null}}
 function key(file){return new URL(file.path,base).href+'?bqv='+file.hash}
 /* Chạy từ máy (exe, localhost): ảnh và JSON lấy thẳng tệp gốc trong combat60/ — trình duyệt giải mã ngoài luồng giao diện, không qua Cache Storage,
    blob + createObjectURL (~1,4 s luồng chính khi nạp trận) hay cắt ô từ atlas. packed/ chỉ dùng cho bản web (gói exe bỏ được). */
 const direct=true;
 async function resource(file){const k=key(file);if(pending.has(k))return(await pending.get(k)).clone();const p=(async()=>{const cache=await cacheP;let hit;try{hit=await cache?.match(k)}catch{stats.storageErrors++}if(hit){stats.hits++;return hit}stats.misses++;stats.network++;const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),M.timeoutMs||90000);try{let r,blob;try{r=await rawFetch(new URL(file.path,base),{signal:controller.signal});if(!r.ok)throw Error('HTTP '+r.status+' '+file.path);blob=await r.blob()}catch(e){throw e?.name==='AbortError'?Error('Hết thời gian tải '+file.path):e}const response=new Response(blob,{headers:{'Content-Type':file.mime}});try{await cache?.put(k,response.clone())}catch{stats.storageErrors++}return response}finally{clearTimeout(timer)}})();pending.set(k,p);try{return(await p).clone()}catch(e){pending.delete(k);throw e}}
 const bundle=()=>resource(M.bundle).then(r=>r.json());let bundleP;
 async function responseFor(path){if(M.jsonKeys.includes(path)){bundleP??=bundle().catch(e=>{bundleP=null;throw e});const json=await bundleP;return new Response(JSON.stringify(json[path]),{headers:{'Content-Type':'application/json'}})}const entry=M.images[path];return entry?resource(entry.file):null}
 if(!direct)window.fetch=async function(input,init){const path=pathOf(input),method=init?.method||(typeof input==='object'?input.method:'GET');if((!method||method==='GET')&&path&&(M.images[path]||M.jsonKeys.includes(path))){const r=await responseFor(path);if(r)return r}return rawFetch(input,init)};
 async function blobUrl(file){const k=key(file);if(!urls.has(k))urls.set(k,resource(file).then(r=>r.blob()).then(URL.createObjectURL).catch(e=>{urls.delete(k);throw e}));return urls.get(k)}
 async function image(src,img){const path=pathOf(src),entry=M.images[path];if(!entry){img.src=src;return}img.__bqOriginalUrl=new URL(path,base).href;img.__bqOriginalBytes=entry.originalBytes;stats.images++;
  if(direct){img.src=img.__bqOriginalUrl;return}
  if(!entry.tile){img.src=await blobUrl(entry.file);return}
  const tileKey=path;if(!urls.has(tileKey))urls.set(tileKey,(async()=>{const k=key(entry.file);if(!atlases.has(k))atlases.set(k,(async()=>{const im=new Image();im.src=await blobUrl(entry.file);await im.decode();return im})());const atlas=await atlases.get(k),t=entry.tile,canvas=document.createElement('canvas');canvas.width=t.w;canvas.height=t.h;canvas.getContext('2d').drawImage(atlas,t.x,t.y,t.w,t.h,0,0,t.w,t.h);const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Atlas decode failed'))));stats.tiles++;return URL.createObjectURL(blob)})().catch(e=>{urls.delete(tileKey);throw e}));img.src=await urls.get(tileKey);
 }
 // Chạy từ máy: combat đọc thẳng tệp gốc nên không nạp gói web (packed/, ~184 MB) vào Cache Storage lúc màn tải.
 async function preload(report){if(direct){report?.(1,1);return{done:0,total:0,direct:true}}const files=[M.bundle,...M.files];let done=0;
  const pass=async list=>{let next=0;const bad=[];await Promise.all(Array.from({length:6},async()=>{while(next<list.length){const f=list[next++];try{await resource(f);report?.(++done,files.length)}catch(e){bad.push([f,e])}}}));return bad};
  let failed=await pass(files);
  for(const wait of [2000,6000]){if(!failed.length)break;await new Promise(z=>setTimeout(z,wait));failed=await pass(failed.map(x=>x[0]))}
  if(failed.length){const msg=x=>x[1]?.message||String(x[1]);console.warn('[BQ tài nguyên trận] '+failed.length+' tệp lỗi',failed.map(x=>x[0].path+': '+msg(x)));throw Error(msg(failed[0])+(failed.length>1?' · '+failed.length+' tệp lỗi':''))}
  return{done,total:files.length}}
 async function cleanup(){const cache=await cacheP;if(!cache)return;const keep=new Set([M.bundle,...M.files].map(key));for(const req of await cache.keys())if(req.url.startsWith(base)&&!keep.has(req.url))await cache.delete(req)}
 window.BQResourceCache={image,preload,cleanup,get state(){return{...stats,version:M.version,cacheName:M.cacheName,total:M.files.length+1}}};
})();
