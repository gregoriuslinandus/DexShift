// ==UserScript==
// @name         DexShift • MangaDex library transfer
// @namespace    local.dexshift
// @version      1.2.0
// @description  Copy follows and optional reading statuses between your MangaDex accounts.
// @match        https://mangadex.org/*
// @run-at       document-idle
// @noframes
// @grant        GM_registerMenuCommand
// @sandbox      DOM
// ==/UserScript==
(() => {
'use strict';
let reveal;
GM_registerMenuCommand('Open DexShift 1.2',()=> {
 if(reveal) reveal();
 else alert('DexShift could not start. Reload MangaDex.');
});
const host=document.createElement('div');
function mount(){
 host.style.cssText='all:initial!important;position:fixed!important;top:85px!important;right:16px!important;z-index:2147483647!important;display:block!important;max-height:80vh!important;overflow:auto!important;font:14px/1.5 system-ui!important;color:white!important';
 if(!host.isConnected)document.documentElement.append(host);
}
const root=host.attachShadow({mode:'open'});
function add(parent,tag,attrs,content){
 const element=document.createElement(tag);
 for(const [key,value] of Object.entries(attrs))element.setAttribute(key,value);
 if(content)element.textContent=content;
 parent.append(element);
 return element;
}
const root_0=add(root,"style",{},"");
root_0.append("\n:host{font:14px/1.5 system-ui;color:#f8fafc}\nsection{background:#20232b;padding:18px;border:1px solid #484c56;border-radius:15px;width:min(310px,78vw);box-shadow:0 8px 36px #0006;margin-bottom:8px}\nbutton{background:#ff824e;color:#21160f;border:0;border-radius:9px;padding:10px 12px;font:600 14px system-ui;cursor:pointer}\nbutton:hover{filter:brightness(1.22)}button:disabled{opacity:.5;cursor:wait}\n#toggle{float:right}#imp,#stop{background:#424957;color:white}\np{color:#d4d9e5;white-space:pre-line;overflow-wrap:anywhere}\nlabel{display:block;margin-top:14px}progress{width:100%;accent-color:coral}\n");
const root_1=add(root,"section",{},"");
const root_1_0=add(root_1,"b",{},"");
root_1_0.append("DexShift 1.2 / MangaDex");
root_1.append("\n");
const root_1_1=add(root_1,"p",{},"");
root_1_1.append("Export from your old account. Switch accounts and refresh before importing.");
root_1.append("\n");
const root_1_2=add(root_1,"button",{"id": "exp"},"");
root_1_2.append("Export Library");
root_1.append(" ");
const root_1_3=add(root_1,"button",{"id": "imp"},"");
root_1_3.append("Import Library");
root_1.append("\n");
const root_1_4=add(root_1,"input",{"type": "file", "accept": ".json", "hidden": ""},"");
root_1.append("\n");
const root_1_5=add(root_1,"label",{},"");
const root_1_5_0=add(root_1_5,"input",{"type": "checkbox", "checked": ""},"");
root_1_5.append(" Copy missing reading statuses");
root_1.append("\n");
const root_1_6=add(root_1,"p",{"id": "msg", "role": "status"},"");
root_1_6.append("Existing follows and statuses are kept.");
root_1.append("\n");
const root_1_7=add(root_1,"progress",{"hidden": ""},"");
const root_1_8=add(root_1,"button",{"hidden": "", "id": "stop"},"");
root_1_8.append("Stop after current request");
root_1.append("\n");
const root_2=add(root,"button",{"id": "toggle"},"");
root_2.append("DexShift");
const $=s=>root.querySelector(s), say=s=>$('#msg').textContent=s;
const panel=$('section'),file=$('[type=file]'),check=$('[type=checkbox]'),bar=$('progress');
$('#toggle').onclick=()=>panel.hidden=!panel.hidden;
reveal=()=>{mount();panel.hidden=false;host.scrollTop=0};
mount();
new MutationObserver(()=>{if(!host.isConnected)mount()}).observe(document.documentElement,{childList:true});
const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const valid=['reading','on_hold','plan_to_read','dropped','re_reading','completed'];
let stopped=false,busy=false,owner,verified,next=0;
$('#stop').onclick=()=>{stopped=true;say('Stopping…')};
function session(){
 for(const store of [localStorage,sessionStorage]){
  for(const key of Object.keys(store)){
   if(!/^oidc\.user:https:\/\/(auth|accounts)\.mangadex\.org\//i.test(key))continue;
   const token=JSON.parse(store.getItem(key))?.access_token;
   if(token)return token;
  }
 }
 throw Error('No compatible MangaDex session found. Sign in, open Library and refresh. If this persists, the site may use another login format.');
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function guard(){if(stopped)throw Error('Stopped. Reimport the same file to resume.')}
async function api(path,body){
 for(let attempt=0;attempt<5;attempt++){
  await wait(Math.max(0,next-Date.now())); guard();
  const token=session();
  if(path!='/user/me' && verified!==token){
   await api('/user/me');continue;
  }
  next=Date.now()+(body?1100:400);
  const headers={Authorization:'Bearer '+token};
  if(body)headers['Content-Type']='application/json';
  let res;
  try{
   res=await fetch('https://api.mangadex.org'+path,{headers,redirect:'error',credentials:'include',
     method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(25000)});
  }catch{
   if(attempt===4)throw Error('Network error. Refresh and try again.');
   next=Date.now()+2000*2**attempt;continue;
  }
  if(res.status===429||res.status>=500){
   const retry=Number(res.headers.get('Retry-After'))||0;
   const seconds=Math.max(3*2**attempt,retry>1e9?retry-Date.now()/1000:retry);
   say('MangaDex is busy. Retrying in '+Math.ceil(seconds)+' seconds.');
   next=Date.now()+seconds*1000;continue;
  }
  if(res.status===403 && /bot challenge/i.test(await res.text()))throw Error('MangaDex bot check required. Refresh MangaDex, complete any check and open your Library before retrying.');
  if(!res.ok)throw Object.assign(Error('MangaDex HTTP '+res.status+' on '+path.split('?')[0]+'. Refresh and retry.'),{status:res.status});
  const data=res.status===204?{}:await res.json();
  if(path==='/user/me'){
   if(!uuid.test(data.data?.id))throw Error('Cannot verify account.');
   if(owner&&owner.id!==data.data.id)throw Error('Account changed. Operation stopped.');
   owner=data.data;verified=token;
  }
  return data;
 }
 throw Error('Retry limit reached. Try again later.');
}
async function library(statuses){
 const follows=new Set();
 let offset=0,total;
 do{
  say('Checking follows… '+offset);
  const page=await api('/user/follows/manga?limit=100&offset='+offset);
  if(!Array.isArray(page.data)||!Number.isInteger(page.total)||page.offset!==offset||
    (total!==undefined&&page.total!==total))throw Error('Library changed or incomplete. Retry.');
  total=page.total;
  for(const item of page.data){
   if(!uuid.test(item.id)||follows.has(item.id))throw Error('Unexpected or duplicate entry. Retry.');
   follows.add(item.id);
  }
  offset+=page.data.length;
  if(!page.data.length&&offset<total)throw Error('Incomplete page. Retry.');
 }while(offset<total);
 if(follows.size!==total)throw Error('Incomplete follow list.');
 const map=statuses?(await api('/manga/status')).statuses:{};
 if(!map||typeof map!=='object'||Object.entries(map).some(([id,s])=>!uuid.test(id)||!valid.includes(s)))throw Error('Unexpected reading statuses.');
 return {follows,map};
}
async function run(fn){
 if(busy)return;
 busy=true;stopped=false;owner=verified=null;
 $('#exp').disabled=$('#imp').disabled=check.disabled=true;$('#stop').hidden=false;
 try{say('Checking account…');await api('/user/me');await fn()}
 catch(e){say(e.message)}
 finally{busy=false;$('#exp').disabled=$('#imp').disabled=check.disabled=false;bar.hidden=$('#stop').hidden=true}
}
$('#exp').onclick=()=>run(async()=>{
 const {follows,map}=await library(true);
 const ids=new Set([...follows,...Object.keys(map)]);
 const items=[...ids].map(id=>({id,follow:follows.has(id),status:map[id]||null}));
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'DexShift1',source:owner.id,items},null,2)],{type:'application/json'}));
 a.download='DexShift-'+new Date().toISOString().slice(0,10)+'.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),60000);
 say('Backup prepared • '+follows.size+' follows, '+Object.keys(map).length+' statuses. Check Downloads before switching accounts.');
});
$('#imp').onclick=()=>{file.value='';file.click()};
file.onchange=()=>{
 const selected=file.files[0];if(!selected)return;
 run(async()=>{
  if(selected.size>20000000)throw Error('File too large.');
  const {format,source,items}=JSON.parse(await selected.text());
  if(format!=='DexShift1'||!uuid.test(source)||!Array.isArray(items)||items.some(x=>!uuid.test(x?.id)||typeof x.follow!=='boolean'||!(x.status===null||valid.includes(x.status)))||new Set(items.map(x=>x.id.toLowerCase())).size!==items.length)throw Error('Invalid DexShift backup.');
  if(source.toLowerCase()===owner.id.toLowerCase())throw Error('This is the original account. Switch accounts and refresh first.');
  const {follows,map}=await library(check.checked);
  const jobs=[];
  let count=0;
  for(const item of items){
   const id=item.id.toLowerCase();
   if(item.follow&&!follows.has(id)){jobs.push([id,'follow',{}]);count++}
   if(check.checked&&item.status&&!map[id])jobs.push([id,'status',{status:item.status}]);
  }
  if(!jobs.length)return say('Already up to date for the selected options.');
  guard();
  if(!confirm('Import into @'+owner.attributes.username+'?\n'+count+' new follows\n'+(jobs.length-count)+' missing reading statuses\nExisting entries will be kept.'))return say('Cancelled.');
  bar.hidden=false;bar.max=jobs.length;bar.value=0;
  let failed=0;
  for(const [id,kind,body] of jobs){
   guard();say('Importing '+(bar.value+1)+' of '+jobs.length+' • '+failed+' failed');
   try{await api('/manga/'+id+'/'+kind,body)}
   catch(e){if(![400,404,409,422].includes(e.status))throw e;failed++}
   bar.value++;
  }
  say((jobs.length-failed)+' changes accepted. '+failed+' failed. '+(failed?'Reimport to retry missing entries.':'Refresh MangaDex to see your library.'));
 });
};
})();
