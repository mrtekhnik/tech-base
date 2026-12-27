const BASE=process.env.BASE||'http://localhost:8910';
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
const ok=(n,v)=>console.log((v?'PASS ':'FAIL ')+n);
async function fresh(init){const p=await (await b.newContext()).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(init);await p.goto(''+BASE+'/index.html');await p.waitForTimeout(500);await p.mouse.click(300,400);return [p,errs]}
const menu=async p=>p.evaluate(()=>{openData();return document.querySelector('#modalRoot').textContent});
// phone: share
let [p,errs]=await fresh(()=>{delete window.showSaveFilePicker;window.__sh=null;Object.defineProperty(navigator,'canShare',{value:d=>!!(d&&d.files&&d.files.length),configurable:true});Object.defineProperty(navigator,'share',{value:async d=>{window.__sh=await d.files[0].text();window.__shn=d.files[0].name},configurable:true});window.showSaveFilePicker=undefined;delete window.showSaveFilePicker});
let t=await menu(p);ok('single export button, no extra items',t.includes('Экспорт в файл')&&!t.includes('Отправить копию')&&!t.includes('Сохранить копию как'));
await p.evaluate(()=>document.querySelector('#modalRoot [data-m=export]').click());await p.waitForTimeout(500);
const r=await p.evaluate(()=>({t:window.__sh,n:window.__shn,le:S.settings.lastExport}));
ok('share got valid JSON with app tag',!!r.t&&JSON.parse(r.t).app==='tech-base'&&/json$/.test(r.n));ok('lastExport set',!!r.le);ok('no errors',errs.length===0);
// share cancelled
await p.evaluate(()=>{Object.defineProperty(navigator,'share',{value:async()=>{const e=new Error('x');e.name='AbortError';throw e},configurable:true})});
await p.evaluate(()=>{S.settings.lastExport=0;exportShare()});await p.waitForTimeout(300);
ok('abort keeps silent, no export mark',await p.evaluate(()=>!S.settings.lastExport));
// share failure -> fallback download
const dl=p.waitForEvent('download',{timeout:3000}).catch(()=>null);
await p.evaluate(()=>{Object.defineProperty(navigator,'share',{value:async()=>{throw new Error('NotAllowed')},configurable:true});exportShare()});
ok('failure falls back to download',!!(await dl));
// desktop: save as
[p,errs]=await fresh(()=>{window.__w='';window.__sn='';window.showSaveFilePicker=async o=>({name:(window.__sn=o.suggestedName),createWritable:async()=>({write:async t=>{window.__w=t},close:async()=>{}})})});
t=await menu(p);ok('desktop single button',t.includes('Экспорт в файл'));
await p.evaluate(()=>document.querySelector('#modalRoot [data-m=export]').click());await p.waitForTimeout(500);
ok('saveas wrote JSON and name dated',await p.evaluate(()=>{try{return JSON.parse(window.__w).app==='tech-base'&&/^моя-техническая-база_\d{4}-\d{2}-\d{2}_/.test(window.__sn)}catch(e){return false}}));
// neither
[p,errs]=await fresh(()=>{delete window.showSaveFilePicker;Object.defineProperty(navigator,'share',{value:undefined,configurable:true})});
t=await menu(p);ok('no support: neither item',!t.includes('Отправить копию')&&!t.includes('Сохранить копию как'));
const dl2=p.waitForEvent('download',{timeout:3000}).catch(()=>null);await p.evaluate(()=>document.querySelector('#modalRoot [data-m=export]').click());ok('no support: plain download',!!(await dl2));
await b.close()})();
