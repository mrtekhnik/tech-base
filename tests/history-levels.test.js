const BASE=process.env.BASE||'http://localhost:8910';
const {chromium}=require('playwright');
let bad=0;const ok=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n+(c?'':'  '+JSON.stringify(x)));if(!c)bad++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:400,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.__push=0;window.__pop=0;const op=history.pushState.bind(history);addEventListener('popstate',()=>{window.__pop=Date.now()},true);
 history.pushState=function(...a){if(Date.now()-window.__pop<600)window.__push++;return op(...a)}});
await p.goto(''+BASE+'/index.html');await p.waitForTimeout(800);await p.mouse.click(300,400);
const W=ms=>p.waitForTimeout(ms);
const st=()=>p.evaluate(()=>({t:[...document.querySelectorAll('#modalRoot .sh-head h3')].map(h=>h.textContent).join('/'),d:hDepth,g:ghosts.length,ix:navigation.currentEntry.index,n:navigation.entries().length}));
const click=async sel=>{const r=await p.evaluate(s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]},sel);if(!r)return false;await p.mouse.click(r[0],r[1]);await W(450);return true};
const back=async()=>{await p.evaluate(()=>history.back());await W(600)};
const base=(await st());
await p.evaluate(()=>openMenu());await W(300);let s=await st();ok('menu: depth1',s.d===1&&s.g===0&&s.ix===base.ix+1,s);
await click('#modalRoot [data-m=settings]');s=await st();ok('settings: depth2, 1 ghost',s.t==='Настройки'&&s.d===2&&s.g===1&&s.ix===base.ix+2,s);
await click('#modalRoot [data-m=look]');s=await st();ok('look: depth3, 2 ghosts',s.t==='Оформление'&&s.d===3&&s.g===2&&s.ix===base.ix+3,s);
await back();s=await st();ok('back: Настройки on own entry',s.t==='Настройки'&&s.d===2&&s.g===1&&s.ix===base.ix+2&&s.n===base.n+3,s);
await back();s=await st();ok('back: Меню on own entry',s.t==='Меню'&&s.d===1&&s.g===0&&s.ix===base.ix+1,s);
await back();s=await st();ok('back: closed, base entry',s.t===''&&s.d===0&&s.ix===base.ix,s);
// each submenu: back returns to parent without push
for(const k of ['tabs','look','edit','hid','lock','sync','copies']){
  await p.evaluate(()=>openMenu());await W(250);await click('#modalRoot [data-m=settings]');await click('#modalRoot [data-m='+k+']');
  s=await st();const d3=s.d===3&&s.g===2;await back();const s2=await st();
  ok(k+': depth3 then back -> Настройки depth2',d3&&s2.t==='Настройки'&&s2.d===2&&s2.g===1&&s2.ix===base.ix+2,[s,s2]);
  await back();await back();
}
// data/dups, help
await p.evaluate(()=>openMenu());await W(250);await click('#modalRoot [data-m=data]');await click('#modalRoot [data-m=dups]');s=await st();await back();let s2=await st();
ok('dups back -> Данные',s.d===3&&s2.t==='Данные'&&s2.d===2,[s,s2]);await back();await back();
await p.evaluate(()=>openMenu());await W(250);await click('#modalRoot [data-m=help]');s=await st();await back();s2=await st();ok('help back -> Меню',s.t==='Справка'&&s.d===2&&s2.t==='Меню'&&s2.d===1,[s,s2]);await back();
// Esc and arrow = same as Back
await p.evaluate(()=>openMenu());await W(250);await click('#modalRoot [data-m=settings]');await click('#modalRoot [data-m=look]');
await p.keyboard.press('Escape');await W(600);s=await st();ok('Esc: -> Настройки depth2',s.t==='Настройки'&&s.d===2&&s.g===1&&s.ix===base.ix+2,s);
await click('#modalRoot [data-m=tabs]');await click('#modalRoot .sh-back');await W(300);s=await st();ok('arrow: -> Настройки depth2',s.t==='Настройки'&&s.d===2&&s.g===1&&s.ix===base.ix+2,s);
// ✕ closes all, history unwound
await click('#modalRoot [data-m=look]');await click('#modalRoot [data-x]');await W(500);s=await st();ok('✕ unwinds to base',s.t===''&&s.d===0&&s.g===0&&s.ix===base.ix,s);
// outside tap
await p.evaluate(()=>openMenu());await W(250);await click('#modalRoot [data-m=settings]');await click('#modalRoot [data-m=look]');await p.mouse.click(5,5);await W(600);s=await st();ok('outside tap unwinds',s.t===''&&s.d===0&&s.g===0&&s.ix===base.ix,s);
// Корзина: свой уровень истории
const vw=()=>p.evaluate(()=>({v:view,lock:document.documentElement.classList.contains('lock')}));
await p.evaluate(()=>openMenu());await W(250);await click('#modalRoot [data-m=trash]');s=await st();let v=await vw();
ok('trash: view, depth2, 1 ghost, no scroll lock',v.v==='trash'&&s.t===''&&s.d===2&&s.g===1&&s.ix===base.ix+2&&!v.lock,[s,v]);
await back();s=await st();v=await vw();ok('trash: Back -> Меню on own entry, view restored',s.t==='Меню'&&s.d===1&&s.g===0&&s.ix===base.ix+1&&v.v==='tab',[s,v]);
await back();s=await st();ok('trash: second Back closes menu, still on page',s.t===''&&s.d===0&&s.ix===base.ix,s);
await p.evaluate(()=>openMenu());await W(250);await click('#modalRoot [data-m=trash]');await p.keyboard.press('Escape');await W(600);s=await st();v=await vw();
ok('trash: Esc -> Меню',s.t==='Меню'&&s.d===1&&v.v==='tab',[s,v]);
await click('#modalRoot [data-m=trash]');await click('#modalRoot [data-m=settings]'); // menu from trash? (menu closed) -> may be noop
await p.evaluate(()=>{stack.slice().forEach(x=>x.close&&x.close())});await W(600);s=await st();ok('reset after close all',s.d===0&&s.g===0&&s.ix===base.ix,s);
// leaving trash via tab unwinds history
await p.evaluate(()=>openMenu());await W(250);await click('#modalRoot [data-m=trash]');
await p.evaluate(()=>{gotoTab(S.tabs[0].id)});await W(700);s=await st();v=await vw();ok('trash: leave via tab unwinds all',v.v==='tab'&&s.d===0&&s.g===0&&s.ix===base.ix,[s,v]);
// dialog over trash: Back closes dialog first
await p.evaluate(()=>openMenu());await W(250);await click('#modalRoot [data-m=trash]');
await p.evaluate(()=>{ask('Тест','текст',[{t:'ОК',v:1}]).catch(()=>{})}).catch(()=>{});await W(300);
s=await st();await back();let s3=await st();v=await vw();
ok('trash: dialog then Back keeps trash',(s.d===3)&&s3.d===2&&v.v==='trash',[s,s3,v]);await back();await back();await W(300);
// close all then open again works
await p.mouse.click(300,400);await p.evaluate(()=>openMenu());await W(250);s=await st();ok('reopen menu fine',s.t==='Меню'&&s.d===1&&s.ix===base.ix+1,s);await back();
const pu=await p.evaluate(()=>window.__push);ok('no pushState during popstate',pu===0,pu);ok('no page errors',!errs.length,errs);
await b.close();process.exit(bad?1:0)})()
