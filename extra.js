// save and import, with a reminder and home screen help
{const $=i=>document.getElementById(i),DAY=864e5,get=k=>{try{return+localStorage.getItem(k)||0}catch{return 0}},set=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const ago=t=>{const a=new Date(),b=new Date(t);a.setHours(12,0,0,0);b.setHours(12,0,0,0);const n=Math.round((a-b)/DAY);return n<1?'today':n===1?'yesterday':n+' days ago'};
const say=m=>{const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(say.t);say.t=setTimeout(()=>t.hidden=true,5000)};
const step=(n,h)=>{for(const i of[1,2,3])$('bk'+i).hidden=i!==n;$('bkh').textContent=h;if(!$('bkd').open)$('bkd').showModal()};let file=null,pick=null,busy=false,run=0;
const menu=o=>{$('bkmenu').hidden=!o;$('bkbtn').setAttribute('aria-expanded',o)};
const mark=()=>{set('backup',file.at);$('bkd').close();remind()};
const SAVE='Save my closet',IMPORT='Import my closet';
$('bkx').onclick=$('bkx2').onclick=$('bkx3').onclick=()=>$('bkd').close();
$('bkd').addEventListener('close',()=>{run++});
// makes the file first; where to put it is asked when it is ready
const save=async()=>{menu(false);if(busy)return;busy=true;const at=Date.now(),me=++run;file=null;$('bkprog').textContent='Collecting your clothes…';step(1,SAVE);
 try{if(!await Store.count()){if(me===run){$('bkd').close();say('There is nothing to save yet.')}return}const f=await Store.backup((a,b)=>$('bkprog').textContent=`Photo ${a} of ${b}`);if(me!==run)return;file=f;file.at=at;
  let can=false;try{can=Store.local&&!!navigator.canShare?.({files:[file]})&&matchMedia('(pointer:coarse)').matches}catch{}
  const l=get('backup');$('bklast').textContent=l?'Last saved: '+ago(l)+'.':'';$('bklast').hidden=!l;
  $('bkshare').hidden=!can;$('bksave').className=can?'':'pri';$('bkready').textContent=`Your file is ready (${Math.max(.1,file.size/1048576).toFixed(1)} MB). Where do you want to keep it?`;step(2,SAVE)}catch{if(me===run){$('bkd').close();say('The file could not be made. Close other apps and try again.')}}finally{busy=false}};
$('bkshare').onclick=async()=>{try{await navigator.share({files:[file]});mark();say('Your closet file was sent')}catch(e){if(e?.name!=='AbortError')say('That did not work. Choose Save on this device instead.')}};
$('bksave').onclick=async()=>{if(!Store.local){try{await Store.saveFile(file);mark();say('Saved among your downloads.')}catch(e){say(e?.message==='closed'?'A file can’t be saved from here. Open the page in a web browser instead.':'The file was not saved.')}return}
 const a=document.createElement('a'),u=URL.createObjectURL(file);a.href=u;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),6e4);mark();say('Saved among your downloads. Copy it to Google Drive to be safe.')};
$('bksaveall').onclick=save;$('bkopen').onclick=$('bkopen2').onclick=()=>{menu(false);$('f-bk').click()};
$('f-bk').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const h=await ClosetFile.head(f),n=Object.keys(h.docs.items).length;pick=f;$('bkask').textContent=`This file is from ${new Date(h.at).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})} and has ${n} ${n===1?'piece':'pieces'} of clothing.`;$('bkkeep').hidden=!await Store.count();$('bkdo').textContent='Import';step(3,IMPORT)}catch{say('That is not a saved closet file.')}};
$('bkdo').onclick=async()=>{if(busy||!pick)return;busy=true;try{const n=await Store.restore(pick,(a,b)=>$('bkdo').textContent=`Photo ${a} of ${b}`);$('bkd').close();if(Store.local)keepIt();remind();say(`${n} ${n===1?'piece':'pieces'} imported`)}catch(e){say(['broken','other'].includes(e?.message)||e?.name==='InvalidCharacterError'?'That file is damaged, so nothing was changed.':'The import stopped before it was finished. Try again.');$('bkdo').textContent='Import'}finally{busy=false}};
// the browser may clear storage when space is low, unless it agrees to keep it
const keepIt=()=>navigator.storage?.persist?.().catch(()=>{});
// reminder: a week since the last backup (or since the first piece), and something has changed since
const remind=()=>{if(!Store.local)return;const n=Store.count(),l=get('backup'),due=n&&get('changed')>l&&Date.now()-(l||Store.oldest())>7*DAY&&Date.now()>get('later');$('bkrem').hidden=!due;$('bkremt').textContent=l?`You last saved your closet ${ago(l)}.`:'Your closet is not saved anywhere else yet.'};
$('bkbtn').onclick=()=>menu($('bkmenu').hidden);
document.addEventListener('click',e=>{if(!$('bkmenu').hidden&&!e.target.closest('#bkmenu,#bkbtn'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('bkmenu').hidden){menu(false);$('bkbtn').focus()}});
// the rest is for the phone version: later, and help to put it on the home screen
if(Store.local){$('bkgo').onclick=save;$('bklater').onclick=()=>{set('later',Date.now()+DAY);remind()};
let inst=null;const home=matchMedia('(display-mode:standalone)').matches||navigator.standalone,ios=/iPhone|iPad/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const tip=()=>{$('hs').hidden=!!(home||get('nohs')||!(inst||ios));$('hst').textContent=ios?'Put this on your home screen before you add clothes: tap Share, then Add to Home Screen. Always open it from there, because Safari keeps its own separate closet.':'Put the closet on your home screen, so it opens like an app.';$('hsgo').hidden=!inst};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();inst=e;tip()});addEventListener('appinstalled',()=>{inst=null;$('hs').hidden=true;keepIt()});
$('hsgo').onclick=async()=>{const i=inst;inst=null;await i?.prompt();tip()};$('hsx').onclick=()=>{set('nohs',1);tip()};
tip();Store.ready.then(()=>{remind();if(Store.count())keepIt();Store.tidy().catch(()=>{})},()=>{});document.addEventListener('visibilitychange',()=>{if(!document.hidden)Store.ready.then(remind,()=>{})});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})}}
