let bad=0;const ok=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);if(!c)bad++};
const BASE=process.env.BASE||'http://localhost:8910';
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext()).newPage();
await p.goto(''+BASE+'/index.html');await p.waitForTimeout(500);await p.mouse.click(300,400);
await p.evaluate(()=>{const t=S.tabs[0].id;S.entries.push({id:'a',tabId:t,groupId:null,title:'A',status:'active',blocks:[],o:1,keys:'',cmd:'',desc:''});save();hidSetFlag('e','a',1)});
await p.waitForTimeout(300);await p.mouse.click(300,400);
await p.evaluate(()=>{hidShow(1)});await p.waitForTimeout(200);await p.mouse.click(300,400);
await p.evaluate(()=>{openMenu();ask('x','y','ok')});
{const r=await p.evaluate(()=>({n:stack.length,d:hDepth}));ok('windows open have entries',r.n===r.d&&r.n>0)}
await p.evaluate(()=>hidHide());await p.waitForTimeout(600);
{const r=await p.evaluate(()=>({n:stack.length,d:hDepth}));ok('after hide all: no windows, no entries',r.n===0&&r.d===0)}
await p.goBack();await p.waitForTimeout(400);ok('Back from main screen leaves page',!p.url().includes('index.html'));await b.close();process.exit(bad?1:0);
await b.close()})();
