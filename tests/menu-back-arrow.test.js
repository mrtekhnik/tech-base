const BASE=process.env.BASE||'http://localhost:8910';
const {chromium}=require('playwright');
let bad=0;const ok=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);if(!c)bad++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:400,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.__push=[];window.__pop=0;const op=history.pushState.bind(history);
  addEventListener('popstate',()=>{window.__pop=Date.now()},true);
  history.pushState=function(...a){if(Date.now()-window.__pop<400)window.__push.push(new Error().stack.split('\n').slice(2,6).join('|'));return op(...a)}});
await p.goto(''+BASE+'/index.html');await p.waitForTimeout(800);
const W=ms=>p.waitForTimeout(ms);
const titles=()=>p.evaluate(()=>[...document.querySelectorAll('#modalRoot .sh-head h3')].map(h=>h.textContent));
const click=async sel=>{const r=await p.evaluate(s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]},sel);if(!r)return false;await p.mouse.click(r[0],r[1]);await W(500);return true};
const hasBack=()=>p.evaluate(()=>!!document.querySelector('#modalRoot .sh-back'));
await p.mouse.click(300,400);await W(100);
await click('[aria-label="Меню"], #menuBtn, .hdr-menu');
let t=await titles();
if(!t.includes('Меню')){await p.evaluate(()=>openMenu());await W(300)}
ok('main menu no back',!(await hasBack()));
await click('#modalRoot [data-m=settings]');ok('settings title',(await titles()).includes('Настройки'));ok('settings has back',await hasBack());
const subs={tabs:'Вкладки',look:'Оформление',edit:'Редактор',hid:'Скрытое',lock:'Защита входа',sync:'Синхронизация',copies:'Копии'};
for(const [k,ti] of Object.entries(subs)){
  await click('#modalRoot [data-m='+k+']');await W(300);
  const tt=await titles();ok(ti+' opened',tt.includes(ti));ok(ti+' has back',await hasBack());
  await click('#modalRoot .sh-back');await W(500);
  const t2=await titles();ok(ti+' back -> Настройки only',t2.length===1&&t2[0]==='Настройки'&&await hasBack());
}
// system Back after returning: closes only settings, page stays
await p.evaluate(()=>history.back());await W(500);
ok('sys back: Настройки -> Меню',(await titles()).join()==='Меню');
await p.evaluate(()=>history.back());await W(500);
ok('sys back: Меню closes',(await titles()).length===0);ok('still on page',p.url().includes('index.html'));
// sub from settings: sys back -> Настройки -> Меню -> closed ; Esc same
await p.mouse.click(300,400);await p.evaluate(()=>openMenu());await W(300);await click('#modalRoot [data-m=settings]');await click('#modalRoot [data-m=look]');
await p.evaluate(()=>history.back());await W(500);ok('sys back: Оформление -> Настройки',(await titles()).join()==='Настройки');
await p.mouse.click(300,400);await p.keyboard.press('Escape');await W(400);ok('Esc: Настройки -> Меню',(await titles()).join()==='Меню');
await click('#modalRoot [data-m=help]');ok('Справка has back',(await titles())[0]==='Справка'&&await hasBack());
await p.keyboard.press('Escape');await W(400);ok('Esc: Справка -> Меню',(await titles()).join()==='Меню');
await click('#modalRoot [data-m=help]');await p.evaluate(()=>history.back());await W(500);ok('sys back: Справка -> Меню',(await titles()).join()==='Меню');
await click('#modalRoot [data-m=settings]');await click('#modalRoot [data-m=look]');
await click('#modalRoot [data-x]');ok('✕ closes all',(await titles()).length===0);
await p.evaluate(()=>history.back()).catch(()=>{});
await p.goto(''+BASE+'/index.html');await W(600);await p.mouse.click(300,400);
await p.evaluate(()=>openMenu());await W(300);await click('#modalRoot [data-m=settings]');await click('#modalRoot [data-m=look]');
await p.mouse.click(5,5);await W(500);ok('tap outside closes all',(await titles()).length===0);ok('still on page 2',p.url().includes('index.html'));
await p.mouse.click(300,400);await p.evaluate(()=>openMenu());await W(300);await click('#modalRoot [data-m=settings]');await click('#modalRoot [data-m=look]');
await p.evaluate(()=>history.back());await W(400);await p.evaluate(()=>history.back());await W(400);await p.evaluate(()=>history.back());await W(500);
ok('3 sys backs close all, stay on page',(await titles()).length===0&&p.url().includes('index.html'));
// menu -> data -> dups -> back -> data -> back -> menu
await p.mouse.click(300,400);await p.evaluate(()=>openMenu());await W(300);
await click('#modalRoot [data-m=data]');ok('data has back',await hasBack());
await click('#modalRoot [data-m=dups]');ok('dups opened w/ back',(await titles())[0]==='Проверка дублей клавиш'&&await hasBack());
await click('#modalRoot .sh-back');ok('dups back -> Данные',(await titles()).join()==='Данные');
await click('#modalRoot .sh-back');ok('data back -> Меню',(await titles()).join()==='Меню');
await p.mouse.click(300,400);
// ✕ closes everything; opening look directly (not from menu) has no back
await click('#modalRoot [data-x]');ok('x closes',(await titles()).length===0);
await p.evaluate(()=>openLookMenu());await W(300);ok('direct open: no back',!(await hasBack()));
await p.evaluate(()=>stack.slice().forEach(x=>x.close()));await W(300);
// Back arrow then system back x2 doesn't exit
await W(900);
await p.mouse.click(300,400);await p.evaluate(()=>openMenu());await W(300);await click('#modalRoot [data-m=settings]');await click('#modalRoot [data-m=look]');await click('#modalRoot .sh-back');
await p.evaluate(()=>history.back());await W(500);const r1=(await titles());
ok('after arrow, sys back leaves Меню or nothing, not exit',p.url().includes('index.html'));
console.log(r1,errs,await p.evaluate(()=>window.__push));ok('no page errors',!errs.length);const pu=await p.evaluate(()=>window.__push);ok('no pushState during popstate ('+pu.length+')',pu.length===0);
await b.close();process.exit(bad?1:0)})()
