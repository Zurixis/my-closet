// backup, reminder and home screen help: only in the version that lives outside Claude
{const $=i=>document.getElementById(i),DAY=864e5,get=k=>{try{return+localStorage.getItem(k)||0}catch{return 0}},set=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const ago=t=>{const a=new Date(),b=new Date(t);a.setHours(12,0,0,0);b.setHours(12,0,0,0);const n=Math.round((a-b)/DAY);return n<1?'today':n===1?'yesterday':n+' days ago'};
const say=m=>{const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(say.t);say.t=setTimeout(()=>t.hidden=true,5000)};
const step=n=>{for(const i of[1,2,3])$('bk'+i).hidden=i!==n};let file=null,pick=null,busy=false;
const openBk=()=>{step(1);file=pick=null;const l=get('backup');$('bklast').textContent=l?'Last backup: '+ago(l)+'.':'You have not made a backup yet.';$('bkmake').textContent='Make a backup';$('bkmake').disabled=!Store.count();if(!$('bkd').open)$('bkd').showModal()};
const mark=()=>{set('backup',file.at);$('bkd').close();remind()};
$('bkx').onclick=$('bkx2').onclick=$('bkx3').onclick=()=>$('bkd').close();
$('bkmake').onclick=async()=>{if(busy)return;busy=true;const at=Date.now();try{file=await Store.backup((a,b)=>$('bkmake').textContent=`Photo ${a} of ${b}`);file.at=at;
  let can=false;try{can=!!navigator.canShare?.({files:[file]})&&matchMedia('(pointer:coarse)').matches}catch{}
  $('bkshare').hidden=!can;$('bksave').className=can?'':'pri';$('bkready').textContent=`Your backup is ready (${Math.max(.1,file.size/1048576).toFixed(1)} MB). Where do you want to keep it?`;step(2)}catch{say('The backup could not be made. Close other apps and try again.');openBk()}finally{busy=false}};
$('bkshare').onclick=async()=>{try{await navigator.share({files:[file]});mark();say('Backup sent')}catch(e){if(e?.name!=='AbortError')say('That did not work. Choose Save on this device instead.')}};
$('bksave').onclick=()=>{const a=document.createElement('a'),u=URL.createObjectURL(file);a.href=u;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),6e4);mark();say('Saved among your downloads. Copy it to Google Drive to be safe.')};
$('bkopen').onclick=()=>$('f-bk').click();
$('f-bk').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const h=await Store.head(f),n=Object.keys(h.docs.items).length;pick=f;$('bkask').textContent=`This backup is from ${new Date(h.at).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})} and has ${n} ${n===1?'piece':'pieces'} of clothing.`;$('bkdo').textContent='Restore';step(3)}catch{say('That file is not a closet backup.')}};
$('bkdo').onclick=async()=>{if(busy||!pick)return;busy=true;try{const n=await Store.restore(pick,(a,b)=>$('bkdo').textContent=`Photo ${a} of ${b}`);$('bkd').close();keepIt();remind();say(`${n} ${n===1?'piece':'pieces'} restored`)}catch{say('That backup is damaged, so nothing was changed.');$('bkdo').textContent='Restore'}finally{busy=false}};
// the browser may clear storage when space is low, unless it agrees to keep it
const keepIt=()=>navigator.storage?.persist?.().catch(()=>{});
// reminder: a week since the last backup (or since the first piece), and something has changed since
const remind=()=>{const n=Store.count(),l=get('backup'),due=n&&get('changed')>l&&Date.now()-(l||Store.oldest())>7*DAY&&Date.now()>get('later');$('bkrem').hidden=!due;$('bkremt').textContent=l?`Your last backup was ${ago(l)}.`:'You have not made a backup yet.'};
$('bkgo').onclick=openBk;$('bklater').onclick=()=>{set('later',Date.now()+DAY);remind()};
document.addEventListener('click',e=>{if(e.target.closest('#bkbtn')){$('tops').hidden=true;$('topbtn').setAttribute('aria-expanded',false);openBk()}});
// help to put it on the home screen
let inst=null;const home=matchMedia('(display-mode:standalone)').matches||navigator.standalone,ios=/iPhone|iPad/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const tip=()=>{$('hs').hidden=!!(home||get('nohs')||!(inst||ios));$('hst').textContent=ios?'Put this on your home screen before you add clothes: tap Share, then Add to Home Screen. Always open it from there, because Safari keeps its own separate closet.':'Put the closet on your home screen, so it opens like an app.';$('hsgo').hidden=!inst};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();inst=e;tip()});addEventListener('appinstalled',()=>{inst=null;$('hs').hidden=true;keepIt()});
$('hsgo').onclick=async()=>{const i=inst;inst=null;await i?.prompt();tip()};$('hsx').onclick=()=>{set('nohs',1);tip()};
tip();Store.ready.then(()=>{remind();if(Store.count())keepIt();Store.tidy().catch(()=>{})},()=>{});document.addEventListener('visibilitychange',()=>{if(!document.hidden)Store.ready.then(remind,()=>{})});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})}
