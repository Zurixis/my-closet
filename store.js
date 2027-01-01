// Saves everything in this browser only (IndexedDB). Nothing is sent anywhere.
// It gives the closet page the same small interface it uses on claude.ai: a db with collections, and assets for photos.
const Store=(()=>{
 const C=['items','outfits','packs','prefs'],urls=new Map(),subs={},mem={};let idb;
 const ask=r=>new Promise((y,n)=>{r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)});
 const done=t=>new Promise((y,n)=>{t.oncomplete=()=>y();t.onerror=t.onabort=()=>n(t.error||new Error('not saved'))});
 const open=async()=>{const r=indexedDB.open('closet',1);r.onupgradeneeded=()=>{r.result.createObjectStore('docs');r.result.createObjectStore('photos')};idb=await ask(r);idb.onversionchange=()=>idb.close();await load()};
 const load=async()=>{const t=idb.transaction(['docs','photos']),[dk,dv,pk,pv]=await Promise.all([ask(t.objectStore('docs').getAllKeys()),ask(t.objectStore('docs').getAll()),ask(t.objectStore('photos').getAllKeys()),ask(t.objectStore('photos').getAll())]);
  for(const c of C)mem[c]=new Map();dk.forEach((k,i)=>{const[c,id]=k.split('/');mem[c]?.set(id,dv[i])});
  pk.forEach((k,i)=>{if(!urls.has(k))urls.set(k,URL.createObjectURL(pv[i]))})};
 const fire=c=>subs[c]?.({docs:[...mem[c]].map(([id,d])=>({id,data:()=>structuredClone(d)})),metadata:{fromCache:false}});
 const bus='BroadcastChannel'in window?new BroadcastChannel('closet'):null;if(bus)bus.onmessage=async()=>{await load();C.forEach(fire)};
 const changed=()=>{bus?.postMessage(1);try{localStorage.setItem('changed',Date.now())}catch{}};
 const write=async(c,id,d)=>{const t=idb.transaction('docs','readwrite'),s=t.objectStore('docs');d===null?s.delete(c+'/'+id):s.put(d,c+'/'+id);await done(t);d===null?mem[c].delete(id):mem[c].set(id,d);changed();fire(c)};
 const db={collection:c=>({onSnapshot:f=>{subs[c]=f;fire(c)}}),doc:p=>{const[c,id]=p.split('/');return{set:d=>write(c,id,structuredClone(d)),update:async d=>{if(!mem[c].has(id))throw new Error('gone');await write(c,id,{...mem[c].get(id),...structuredClone(d)})},delete:()=>write(c,id,null)}}};
 const newId=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');
 const put=async(id,b)=>{const t=idb.transaction('photos','readwrite');t.objectStore('photos').put(b,id);await done(t);if(urls.has(id))URL.revokeObjectURL(urls.get(id));urls.set(id,URL.createObjectURL(b))};
 const assets={upload:async b=>{const id=newId();await put(id,b);return{id}},delete:async id=>{const t=idb.transaction('photos','readwrite');t.objectStore('photos').delete(id);await done(t);const u=urls.get(id);urls.delete(id);if(u)URL.revokeObjectURL(u)}};
 const ready=open();ready.catch(()=>{});
 // ---- backup: a text file. Line 1 is the clothes, then one line for each photo.
 const b64=b=>new Promise((y,n)=>{const r=new FileReader();r.onload=()=>y(r.result.slice(r.result.indexOf(',')+1));r.onerror=()=>n(r.error);r.readAsDataURL(b)});
 const used=m=>{const s=new Set();for(const d of m.items.values())for(const k of['alone','worn'])if(d[k])s.add(d[k]);const o=m.prefs.get('top')?.own;if(o)s.add(o);return s};
 const backup=async tell=>{const ids=[...used(mem)],docs={};for(const c of C)docs[c]=Object.fromEntries(mem[c]);
  const parts=[JSON.stringify({closet:1,at:Date.now(),photos:ids.length,docs})+'\n'];let n=0;
  for(const id of ids){const b=await ask(idb.transaction('photos').objectStore('photos').get(id));if(b)parts.push(new Blob([id+' '+(b.type||'image/jpeg')+' '+await b64(b)+'\n']));tell?.(++n,ids.length)}
  parts.push('end\n');const d=new Date(),p=x=>String(x).padStart(2,'0');
  return new File(parts,`my-closet-${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}.txt`,{type:'text/plain'})};
 async function*lines(file){let at=0,rest='';const dec=new TextDecoder(),step=1<<20;while(at<file.size){const s=rest+dec.decode(await file.slice(at,at+=step).arrayBuffer(),{stream:true}),a=s.split('\n');rest=a.pop();yield*a}if(rest)yield rest}
 const head=async f=>{for await(const l of lines(f)){let h;try{h=JSON.parse(l)}catch{}if(h?.closet!==1||!h.docs||typeof h.docs.items!=='object')throw new Error('other');return h}throw new Error('other')};
 const okId=x=>/^[\w-]{1,80}$/.test(x);
 // the whole file is read and checked before anything is stored
 const restore=async(f,tell)=>{const h=await head(f),ph=[];let first=true,end=false;
  for await(const l of lines(f)){if(first){first=false;continue}if(l==='end'){end=true;break}const a=l.indexOf(' '),b=l.indexOf(' ',a+1),id=l.slice(0,a),type=l.slice(a+1,b);if(!okId(id)||!/^image\/(jpeg|png|webp)$/.test(type))throw new Error('broken');
   ph.push([id,new Blob([Uint8Array.from(atob(l.slice(b+1)),c=>c.charCodeAt(0))],{type})]);tell?.(ph.length,h.photos)}
  if(!end)throw new Error('broken');
  const t=idb.transaction(['docs','photos'],'readwrite');for(const[id,b]of ph)t.objectStore('photos').put(b,id);
  for(const c of C)for(const[id,d]of Object.entries(h.docs[c]||{}))if(okId(id)&&d&&typeof d==='object')t.objectStore('docs').put(d,c+'/'+id);
  await done(t);await load();changed();C.forEach(fire);return Object.keys(h.docs.items).length};
 return{ready,db,assets,backup,head,restore,url:id=>urls.get(id)||'',count:()=>mem.items?.size||0,oldest:()=>Math.min(...[...mem.items.values()].map(d=>d.at||Date.now())),
  // photos that no piece uses any more, such as those from a cancelled edit
  tidy:async()=>{const keep=used(mem);try{const d=JSON.parse(localStorage.getItem('draft'));for(const k of['alone','worn'])if(d?.[k])keep.add(d[k])}catch{}for(const id of[...urls.keys()])if(!keep.has(id))await assets.delete(id)}}
})();
const blobUrl=id=>Store.url(id);
window.claude={use:async k=>{await Store.ready;return Store[k]}};
