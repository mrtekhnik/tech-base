const BASE=process.env.BASE||'http://localhost:8910';
const {chromium}=require('playwright');
let bad=0;const ok=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);if(!c)bad++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(''+BASE+'/index.html');await p.waitForTimeout(800);await p.mouse.click(300,400);
await p.evaluate(()=>openForm(null));await p.waitForTimeout(500);
// reveal desc field if collapsed
await p.evaluate(()=>{const t=document.querySelector('textarea[data-f=desc]');const o=t.closest('.opt');if(o)o.hidden=false});
const ta='textarea[data-f=desc]';await p.click(ta);
const val=()=>p.inputValue(ta);
await p.keyboard.type('- один');await p.keyboard.press('Enter');ok('continues dash',(await val())==='- один\n- ');
await p.keyboard.type('два');await p.keyboard.press('Enter');await p.keyboard.press('Enter');
ok('empty marker removed',(await val())==='- один\n- два\n');
await p.keyboard.press('Enter');ok('plain enter after',(await val())==='- один\n- два\n\n');
await p.keyboard.type('обычный');await p.keyboard.press('Enter');ok('no marker no continue',(await val()).endsWith('обычный\n'));
// mid-line split
await p.fill(ta,'- аб вг');await p.evaluate(s=>{const t=document.querySelector(s);t.setSelectionRange(4,4)},ta);await p.keyboard.press('Enter');
console.log(JSON.stringify(await val()));ok('split mid-line',(await val())==='- аб\n-  вг');
// indented
await p.fill(ta,'  – вложенный');await p.keyboard.press('End');await p.keyboard.press('Enter');ok('indent+en dash kept',(await val())==='  – вложенный\n  – ');
// hyphenated word is not a marker
await p.fill(ta,'-5 градусов');await p.keyboard.press('End');await p.keyboard.press('Enter');ok('"-5" not list',(await val())==='-5 градусов\n');
// undo history still works
await p.fill(ta,'');await p.keyboard.type('- а');await p.keyboard.press('Enter');
await p.keyboard.press('Control+z');await p.waitForTimeout(100);console.log('after undo:',JSON.stringify(await val()));
ok('no page errors',!errs.length);console.log(errs);
await b.close();process.exit(bad?1:0)})()
