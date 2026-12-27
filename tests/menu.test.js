const BASE=process.env.BASE||'http://localhost:8910';
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
const ok=(n,v)=>console.log((v?'PASS ':'FAIL ')+n);
const p=await (await b.newContext()).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.__w='';window.showSaveFilePicker=async o=>({name:'x.json',createWritable:async()=>({write:async t=>{window.__w=t},close:async()=>{}})});
 Object.defineProperty(window,'documentPictureInPicture',{configurable:true,value:{requestWindow:async()=>window.open('','m','width=300,height=300')}})});
await p.goto(''+BASE+'/index.html');await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(500);
await p.evaluate(()=>{const t=S.tabs[0].id;S.entries.push({id:'a',tabId:t,groupId:null,title:'A',status:'active',blocks:[],o:1,keys:'',cmd:'',desc:''});save()});
await p.mouse.click(300,400);
const txt=()=>p.evaluate(()=>document.querySelector('#modalRoot').innerText);
const titles=()=>p.evaluate(()=>[...document.querySelectorAll('#modalRoot .sh-head h3')].map(h=>h.textContent));
const clickM=async k=>{await p.evaluate(k=>document.querySelector('#modalRoot [data-m='+k+']').click(),k);await p.waitForTimeout(400)};
// main
await p.evaluate(()=>openMenu());let t=await txt();
console.log(JSON.stringify(t));
ok('main: has items',['Настройки','Выбрать','Новая группа','Корзина','Данные','Справка'].every(x=>t.includes(x)));
ok('main: no old items',!/Ещё|Быстрая запись|Мини-окно|Экспорт|Импорт|Проверка/.test(t));
ok('main: no emoji in menu items',!/[\u{1F300}-\u{1FAFF}\u26A1]/u.test(t));
const VER=await p.evaluate(()=>'Версия '+APP_VERSION+' от '+APP_DATE);
ok('main: version+date+copyright last',t.includes(VER)&&t.trim().endsWith('© 2026 Сергей Добычин. Все права защищены.'));
ok('main: 7 buttons',await p.evaluate(()=>document.querySelectorAll('#modalRoot .menu [data-m]').length)===7);
// settings
await clickM('settings');ok('settings title',(await titles()).includes('Настройки'));
t=await txt();ok('settings list',['Вкладки','Оформление','Редактор','Мини-окно','Скрытое','Защита входа','Синхронизация','Копии','Обновления'].every(x=>t.includes(x)));
const sub={tabs:'Вкладки',look:'Оформление',edit:'Редактор',mini:'Мини-окно',hid:'Скрытое',lock:'Защита входа',sync:'Синхронизация',copies:'Копии'};
for(const [k,ti] of Object.entries(sub)){
  await p.evaluate(()=>{document.querySelectorAll('#modalRoot .ov').forEach(()=>{});stack.slice().forEach(x=>x.close&&x.close())});await p.waitForTimeout(500);
  await p.evaluate(()=>openSettingsMenu());await clickM(k);
  await p.waitForFunction(t=>[...document.querySelectorAll('#modalRoot .sh-head h3')].some(h=>h.textContent===t),ti,{timeout:5000}).catch(()=>{});const tt=await titles();ok('opens '+ti,tt.includes(ti));
  const body=await txt();
  if(k==='look')ok('look: no hid/mini groups, has theme',body.includes('Тема')&&!body.includes('Мини-окно')&&!body.includes('Только вручную')&&!body.includes('Отмена набора'));
  if(k==='edit')ok('edit content',body.includes('Отмена набора'));
  if(k==='hid')ok('hid content',body.includes('Только вручную')&&body.includes('Сменить пароль'));
  if(k==='mini')ok('mini content',body.includes('Какие размеры'));
  if(k==='copies')ok('copies: no github block',!body.includes('Синхронизация через GitHub')&&body.includes('Автоматические копии'));
  if(k==='sync')ok('sync: github block',body.includes('Синхронизация через GitHub'));
}
await p.evaluate(()=>stack.slice().forEach(x=>x.close&&x.close()));
// look menu still interactive
await p.evaluate(()=>openLookMenu());
await p.evaluate(()=>{const b=document.querySelector('#modalRoot [data-g=theme]');b.click();});
await p.evaluate(()=>document.querySelector('#modalRoot [data-th=dark]').click());
ok('theme change works',await p.evaluate(()=>lset().theme==='dark'));
await p.evaluate(()=>{lset().theme='light';applyLook();stack.slice().forEach(x=>x.close&&x.close())});await p.waitForTimeout(500);
// updates click -> checkUpdate called
await p.evaluate(()=>{window.__cu=0;window.checkUpdate=()=>{window.__cu++}});
await p.evaluate(()=>openSettingsMenu());await clickM('upd');ok('updates calls checkUpdate',await p.evaluate(()=>window.__cu===1));
// data
await p.evaluate(()=>openMenu());await clickM('data');t=await txt();
ok('data list',['Синхронизировать','Дубли клавиш','Экспорт в текст','Экспорт в файл','Импорт из файла'].every(x=>t.includes(x)));
ok('data: export at bottom',t.indexOf('Экспорт в файл')>t.indexOf('Экспорт в текст')&&t.indexOf('Импорт из файла')>t.indexOf('Экспорт в файл'));
await clickM('export');await p.waitForTimeout(500);
ok('export via picker',await p.evaluate(()=>{try{return JSON.parse(window.__w).app==='tech-base'}catch(e){return false}}));
await p.evaluate(()=>openData());await clickM('dups');ok('dups opens',(await titles()).includes('Проверка дублей клавиш'));
await p.evaluate(()=>stack.slice().forEach(x=>x.close&&x.close()));
await p.evaluate(()=>openData());await clickM('sync');await p.waitForTimeout(300);
ok('sync not configured -> info/sync settings',(await titles()).some(x=>/Синхронизация/.test(x))||(await txt()).includes('Синхронизация не настроена'));
await p.evaluate(()=>stack.slice().forEach(x=>x.esc&&x.esc()));await p.waitForTimeout(200);
await p.evaluate(()=>stack.slice().forEach(x=>x.close&&x.close()));
// trash from menu
await p.evaluate(()=>openMenu());await clickM('trash');ok('trash view',await p.evaluate(()=>view==='trash'));
await p.evaluate(()=>{view='tab';render()});
// new group / select
await p.evaluate(()=>openMenu());await clickM('sel');ok('select mode',await p.evaluate(()=>selMode===true));
await p.evaluate(()=>{selMode=false;sel.clear();render()});
// hidden item
await p.evaluate(()=>hidSetFlag('e','a',1));await p.waitForTimeout(200);
await p.evaluate(()=>openMenu());t=await txt();ok('hidden: show item',t.includes('Показать скрытое')&&t.includes('Ctrl+Shift+H'));
await clickM('hshow');await p.waitForTimeout(300);
await p.evaluate(()=>openMenu());t=await txt();ok('shown: hide item',t.includes('Скрыть снова'));
await clickM('hhide');await p.waitForTimeout(300);
ok('hidden again',await p.evaluate(()=>hshown===0));
await p.evaluate(()=>{hidCfg().menu=false;save()});await p.evaluate(()=>openMenu());t=await txt();ok('option off: no hidden items',!t.includes('Показать скрытое'));
await p.keyboard.press('Escape');
// lock item only when protection on
await p.evaluate(()=>openMenu());t=await txt();ok('no lock item without protection',!t.includes('Заблокировать'));
// system back closes nested settings
await p.evaluate(()=>stack.slice().forEach(x=>x.close&&x.close()));
await p.mouse.click(300,400);await p.evaluate(()=>openMenu());await p.goBack();await p.waitForTimeout(300);
ok('Back closes menu',await p.evaluate(()=>stack.length===0));
ok('no page errors',errs.length===0);console.log(errs);
await b.close()})();
