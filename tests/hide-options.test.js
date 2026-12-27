const BASE=process.env.BASE||'http://localhost:8910';
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext()).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const ok=(n,v)=>console.log((v?'PASS ':'FAIL ')+n);
await p.goto(''+BASE+'/index.html');await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(400);
await p.evaluate(()=>{const t=S.tabs[0].id;S.entries.push({id:'a',tabId:t,groupId:null,title:'A',status:'active',blocks:[],o:1,keys:'',cmd:'',desc:''});save()});
const menuHas=async()=>{await p.evaluate(()=>openMenu());const r=await p.evaluate(()=>document.querySelector('#modalRoot').textContent.includes('Показать скрытое'));await p.keyboard.press('Escape');return r};
// defaults on
await p.evaluate(()=>hidSetFlag('e','a',1));
ok('toast shown by default',await p.evaluate(()=>/Скрыто/.test(document.body.innerText)||!!document.querySelector('.toast')));
ok('menu item default on',await menuHas());
// options off
await p.evaluate(()=>{const c=hidCfg();c.menu=false;c.bar=false;c.note=false;save()});
ok('menu item off',!(await menuHas()));
await p.keyboard.press('Control+Shift+H');await p.waitForTimeout(200);
ok('hotkey still works',await p.evaluate(()=>hshown===1));
ok('banner off',await p.evaluate(()=>!document.querySelector('#banner').textContent.includes('Показано скрытое')));
ok('hide item also gone when menu off',!(await menuHas()));
await p.evaluate(()=>hidHide());
// long press on title
await p.evaluate(()=>{const t=document.querySelector('.ttl');t.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))});await p.waitForTimeout(1000);
ok('long press shows',await p.evaluate(()=>hshown===1));
await p.evaluate(()=>hidHide());
// toasts off
await p.evaluate(()=>{document.querySelectorAll('.toast').forEach(x=>x.remove())});
await p.evaluate(()=>hidSetFlag('e','a',0));
ok('no toast when off',await p.evaluate(()=>!document.querySelector('.toast')));
// settings UI has 3 options and works
await p.evaluate(()=>openLookMenu(null,'hid'));
const t=await p.evaluate(()=>document.querySelector('#modalRoot').textContent);
ok('3 options in settings',t.includes('Показывать уведомления о скрытом')&&t.includes('Показывать плашку «Показано скрытое»')&&t.includes('Показывать пункт «Показать скрытое» в меню')&&t.includes('Ctrl+Shift+H'));
await p.evaluate(()=>document.querySelector('#hMenu').click());
ok('checkbox saved',await p.evaluate(()=>hidCfg().menu===true));
await p.reload();await p.waitForTimeout(300);
ok('persist',await p.evaluate(()=>hidCfg().menu===true&&hidCfg().note===false&&hidCfg().bar===false));
console.log(errs);await b.close()})();
