const BASE=process.env.BASE||'http://localhost:8910';
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
const ok=(n,v)=>console.log((v?'PASS ':'FAIL ')+n);
async function run(framed){
 const p=await (await b.newContext()).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(''+BASE+'/empty.html').catch(()=>{});
 await p.goto('about:blank');
 await p.goto(''+BASE+'/'+(framed?'host.html':'index.html'));await p.waitForTimeout(600);
 const A=()=>framed?p.frames().find(f=>f.url().includes('index.html')):p;
 const tag=framed?'[frame] ':'';
 await A().evaluate(()=>{localStorage.clear()});
 await A().evaluate(()=>location.reload());await p.waitForTimeout(600);await p.mouse.click(200,300);
 const BK=()=>framed?p.evaluate(()=>history.back()):p.goBack();
 const st=()=>A().evaluate(()=>({n:stack.length,d:hDepth,s:history.state}));
 const clickBody=async()=>{await p.mouse.click(framed?200:300,framed?300:400);await p.waitForTimeout(50)};
 // 1 open sheet with gesture
 await clickBody();await A().evaluate(()=>openMenu());
 let x=await st();ok(tag+'sheet pushes entry',x.n===1&&x.d===1&&x.s&&x.s.th);
 await BK();await p.waitForTimeout(300);
 x=await st();ok(tag+'Back closes sheet',x.n===0&&x.d===0);
 // 2 nested sheet+dialog
 await clickBody();await A().evaluate(()=>{openMenu();ask('t','x','ok')});
 x=await st();ok(tag+'two entries',x.n===2&&x.d===2);
 await BK();await p.waitForTimeout(300);x=await st();ok(tag+'Back closes dialog first',x.n===1&&x.d===1);
 await BK();await p.waitForTimeout(300);x=await st();ok(tag+'Back closes sheet next',x.n===0&&x.d===0);
 // 3 UI close pops entry
 await clickBody();await A().evaluate(()=>openMenu());
 await A().evaluate(()=>document.querySelector('#modalRoot [data-x]').click());await p.waitForTimeout(400);
 x=await st();ok(tag+'UI close returns history',x.n===0&&x.d===0&&!x.s);
 // 4 no gesture -> no push
 await p.waitForTimeout(2700);
 await A().evaluate(()=>openMenu());x=await st();ok(tag+'no gesture no push',x.n===1&&x.d===0);
 await A().evaluate(()=>stack[0].close());
 // 5 guard refusal keeps window
 await clickBody();await A().evaluate(()=>openQuick());await p.waitForTimeout(200);
 await A().evaluate(()=>{const t=document.querySelector('#modalRoot textarea');t.value='текст';t.dispatchEvent(new Event('input',{bubbles:true}))});
 await BK();await p.waitForTimeout(500);
 x=await st();ok(tag+'guard dialog appeared',x.n===2);
 await A().evaluate(()=>{[...document.querySelectorAll('#modalRoot .dlg .btn')][0].click()});await p.waitForTimeout(500);
 x=await st();ok(tag+'guard cancelled, sheet stays with entry',x.n===1&&x.d===1);
 await BK();await p.waitForTimeout(500);x=await st();ok(tag+'back asks again',x.n===2);
 await A().evaluate(()=>{[...document.querySelectorAll('#modalRoot .dlg .btn')].pop().click()});await p.waitForTimeout(500);
 x=await st();ok(tag+'confirm closes all',x.n===0&&x.d===0);
 // 6 main screen back leaves
 await BK();await p.waitForTimeout(500);
 ok(tag+'main screen Back leaves page',p.url()==='about:blank');
 ok(tag+'no errors',errs.length===0);console.log(errs);
 await p.close();
}
await run(false);await run(true);await b.close()})();
