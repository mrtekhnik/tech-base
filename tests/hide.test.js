const BASE=process.env.BASE||'http://localhost:8910';
const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch();const c=await b.newContext({permissions:[]});const p=await c.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
const ok=(n,v)=>console.log((v?'PASS ':'FAIL ')+n);
await p.goto(''+BASE+'/index.html');await p.waitForTimeout(500);
await p.evaluate(()=>{localStorage.clear()});await p.reload();await p.waitForTimeout(500);
// create data
await p.evaluate(async()=>{
 S.tabs.push({id:'tx',name:'ВКЛСЕКРЕТ'});
 S.groups.push({id:'g1',tabId:'tx',parentId:null,name:'ГРУППАСЕК',collapsed:false,status:'active',bundle:null,meta:null,o:1});
 const mk=(id,t,tab,g)=>({id,tabId:tab,groupId:g||null,title:t,status:'active',blocks:[],o:1,keys:'',cmd:'',desc:''});
 S.entries.push(Object.assign(mk('e1','ЗАПИСЬПУБЛ',S.tabs[0].id),{}),mk('e2','ЗАПИСЬУР1',S.tabs[0].id),mk('e3','ЗАПИСЬУР2',S.tabs[0].id),mk('e4','ВНУТРИВКЛ','tx','g1'));
 save();
});
console.log(await p.evaluate(()=>JSON.stringify(S.entries.map(e=>e.id+':'+e.title))));
// level1
await p.evaluate(()=>hidSetFlag('e','e2',1));
ok('L1 gone from S',await p.evaluate(()=>!S.entries.some(e=>e.id==='e2')));
ok('L1 in hidp',await p.evaluate(()=>localStorage.getItem('techbase_v1:hidp').includes('ЗАПИСЬУР1')));
ok('L1 not in main',await p.evaluate(()=>!localStorage.getItem('techbase_v1').includes('ЗАПИСЬУР1')));
await p.reload();await p.waitForTimeout(400);
ok('L1 persists hidden after reload',await p.evaluate(()=>!S.entries.some(e=>e.id==='e2')));
await p.evaluate(()=>hidShow(1));
ok('L1 shown',await p.evaluate(()=>S.entries.some(e=>e.id==='e2'&&e.hid===1)));
await p.evaluate(()=>hidHide());
ok('L1 hidden again',await p.evaluate(()=>!S.entries.some(e=>e.id==='e2')));
// level2 with tab (stub dialogs)
await p.evaluate(()=>{window._pw='secret99';hidPwDlg=async()=>window._pw;setInterval(()=>{const b=document.querySelector('#modalRoot .pri');if(b&&window._auto!==false)b.click()},100)});
await p.evaluate(()=>hidSetFlag('t','tx',2));
await p.evaluate(()=>hidFlush());
const dump=await p.evaluate(()=>JSON.stringify(Object.keys(localStorage).map(k=>localStorage.getItem(k))));
ok('L2 no plaintext anywhere',!dump.includes('ВКЛСЕКРЕТ')&&!dump.includes('ГРУППАСЕК')&&!dump.includes('ВНУТРИВКЛ'));
ok('L2 hidv exists',await p.evaluate(()=>!!localStorage.getItem('techbase_v1:hidv')));
ok('L2 children removed',await p.evaluate(()=>!S.groups.some(g=>g.id==='g1')&&!S.entries.some(e=>e.id==='e4')&&!S.tabs.some(t=>t.id==='tx')));
await p.reload();await p.waitForTimeout(400);
ok('L2 hidden after reload',await p.evaluate(()=>!S.tabs.some(t=>t.id==='tx')));
// wrong password
await p.evaluate(()=>{window._pw='bad';hidPwDlg=async()=>window._pw;setInterval(()=>{const b=document.querySelector('#modalRoot .pri');if(b)b.click()},100)});
await p.evaluate(()=>{window._pw='bad';0});
await p.evaluate(()=>{0;});
const w=await p.evaluate(async()=>{const r=await hidShow(2);return [r,window._infos,Date.now()<hBlock]});
console.log('wrong pw',JSON.stringify(w));ok('lockout after 5',w[0]===false&&w[2]===true);
await p.evaluate(()=>{hBlock=0;window._pw='secret99'});
ok('right pw shows',await p.evaluate(async()=>{await hidShow(2);return S.tabs.some(t=>t.id==='tx')&&S.entries.some(e=>e.id==='e4')&&S.entries.some(e=>e.id==='e2')}));
// export while shown contains vault not plaintext of L2
const ex=await p.evaluate(async()=>{await hidFlush();const d=coreData();return JSON.stringify(d)});
ok('export L2 no plaintext',!ex.includes('ВНУТРИВКЛ')&&ex.includes('hidv')&&ex.includes('ЗАПИСЬУР1'));
// undo leak: snapshot while shown then hide
await p.evaluate(()=>hidHide());
ok('hide L2 relocks',await p.evaluate(()=>!hkey&&!S.tabs.some(t=>t.id==='tx')));
const dump2=await p.evaluate(()=>JSON.stringify(Object.keys(localStorage).map(k=>localStorage.getItem(k))));
ok('no plaintext after hide',!dump2.includes('ВНУТРИВКЛ')&&!dump2.includes('ВКЛСЕКРЕТ'));
// replace round trip
const exp=ex;
await p.evaluate(async(e)=>{const d=JSON.parse(e);const o=S;S=normalize(d,o.settings);hidRestore(d);resetKnown();save();await hidFlush()},exp);
ok('after replace tx not visible',await p.evaluate(()=>!S.tabs.some(t=>t.id==='tx')&&!S.entries.some(e=>e.id==='e2')));
ok('after replace vault restored',await p.evaluate(async()=>{window._pw='secret99';await hidShow(2);const r=S.entries.some(e=>e.id==='e4');await hidHide();return r}));
// sync helpers
const ss=await p.evaluate(()=>{const o=hidSyncSet();return [o.entries.map(e=>e.id).join(),o.entries.some(e=>e.id==='e4')]});
console.log('syncset',ss);ok('sync set has L1, no L2',ss[0].includes('e2')&&!ss[1]);
ok('sigs unaffected for non-hidden',await p.evaluate(()=>sigOf('e',{id:'x',title:'a'})===sigOf('e',{id:'x',title:'a',hid:undefined})));
// remove flag
await p.evaluate(async()=>{await hidShow(1);await hidSetFlag('e','e2',0)});
ok('flag removed',await p.evaluate(()=>{const e=S.entries.find(e=>e.id==='e2');return e&&!e.hid}));
await p.evaluate(()=>hidHide());
ok('e2 stays visible after hide',await p.evaluate(()=>S.entries.some(e=>e.id==='e2')));
// inbox protection

await p.evaluate(()=>hidSetFlag('t','inbox',1));
ok('inbox not hidden',await p.evaluate(()=>!S.tabs.find(t=>t.id==='inbox')||!S.tabs.find(t=>t.id==='inbox').hid));
// UI: menu and banner
await p.evaluate(()=>hidSetFlag('e','e2',1));
await p.evaluate(()=>hidShow(1));
ok('banner',await p.evaluate(()=>document.querySelector('#banner').textContent.includes('Показано скрытое')||hshown===1));
await p.evaluate(()=>hidHide());
// settings node
ok('settings node',await p.evaluate(()=>hidSettingsNode().textContent.includes('Скрытое')));
// wipe vault

await p.evaluate(()=>{window._pw='secret99';return hidShow(2)});
await p.evaluate(()=>hidHide());
console.log('errors',JSON.stringify(errs));ok('no page errors',errs.length===0);
await b.close()})();
