const BASE=process.env.BASE||'http://localhost:8910';
const {chromium}=require('playwright');
let bad=0;const ok=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n+(c?'':'  '+JSON.stringify(x)));if(!c)bad++};
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:420,height:900}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
// имитация GitHub: файл напоминаний
const gh={file:null,sha:0,puts:[],conflict:0,other:0};
await p.route('https://api.github.com/**',async r=>{
  const u=new URL(r.request().url()),m=r.request().method();
  if(!u.pathname.endsWith('/contents/reminders/tech-base.json')){gh.other++;return r.fulfill({status:404,body:'{}'})}
  if(m==='GET'){return gh.file?r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({sha:'s'+gh.sha,content:''})}):r.fulfill({status:404,body:'{}'})}
  if(m==='PUT'){const body=JSON.parse(r.request().postData());
    if(gh.conflict>0){gh.conflict--;return r.fulfill({status:409,contentType:'application/json',body:'{"message":"conflict"}'})}
    if(gh.file&&body.sha!=='s'+gh.sha)return r.fulfill({status:422,contentType:'application/json',body:'{"message":"sha"}'});
    gh.file=JSON.parse(Buffer.from(body.content,'base64').toString('utf8'));gh.sha++;gh.puts.push(gh.file);
    return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({content:{sha:'s'+gh.sha}})})}
  r.fulfill({status:404,body:'{}'})});
await p.goto(BASE+'/index.html');await p.waitForTimeout(800);await p.mouse.click(300,400);
const W=ms=>p.waitForTimeout(ms);
const day=n=>p.evaluate(n=>addDays(todayL(),n),n);
const mk=(id,title,rem,extra)=>p.evaluate(([id,title,rem,extra])=>{const t=S.tabs[0].id;const e=Object.assign({id,tabId:t,groupId:null,title,status:'active',fav:false,favG:false,o:S.entries.length+1,keylist:[],cmdlist:[],tags:[],hotkey:'',command:'x',desc:'',steps:'',note:'',ord:[],created:Date.now(),updated:Date.now()},extra||{});if(rem)e.rem=rem;S.entries.push(e);save();render()},[id,title,rem,extra]);
// ---- 1. редактор
await p.evaluate(()=>openForm(null));await W(500);
ok('кнопка «+ Напоминание»',await p.evaluate(()=>!!document.querySelector('.adds [data-add=rem]')));
ok('блок скрыт',await p.evaluate(()=>document.querySelector('.remf').hidden));
await p.evaluate(()=>document.querySelector('.adds [data-add=rem]').click());await W(150);
ok('блок показан, кнопка исчезла',await p.evaluate(()=>!document.querySelector('.remf').hidden&&!document.querySelector('.adds [data-add=rem]')));
ok('подсказка: синхронизация не настроена',await p.evaluate(()=>document.querySelector('.remh').textContent.includes('не настроена')));
await p.fill('[data-f=title]','Лицензия SolidWorks');
await p.click('.sheet .btn.pri');await W(200);
ok('без срока — ошибка, окно открыто',await p.evaluate(()=>!document.querySelector('.err').hidden&&document.querySelector('.err').textContent.includes('срок')&&!!document.querySelector('.remf')));
const d3=await day(3);
await p.fill('[data-f=remD]',d3);await p.fill('[data-f=remN]','10');
await p.click('.sheet .btn.pri');await W(500);
let r=await p.evaluate(()=>{const e=S.entries.find(x=>x.title==='Лицензия SolidWorks');return e&&e.rem});
ok('rem сохранён',r&&r.d===d3&&r.n===10,r);
// редактирование: значения подставились, «убрать» снимает
const eid=await p.evaluate(()=>S.entries.find(x=>x.title==='Лицензия SolidWorks').id);
await p.evaluate(id=>openForm(id),eid);await W(500);
ok('значения подставлены',await p.evaluate(d=>document.querySelector('[data-f=remD]').value===d&&document.querySelector('[data-f=remN]').value==='10'&&!document.querySelector('.remf').hidden,d3));
await p.evaluate(()=>document.querySelector('[data-remrm]').click());await W(100);
ok('«убрать» скрывает блок',await p.evaluate(()=>document.querySelector('.remf').hidden&&!!document.querySelector('.adds [data-add=rem]')));
await p.click('.sheet .btn.pri');await W(400);
ok('rem снят',await p.evaluate(id=>!S.entries.find(x=>x.id===id).rem,eid));
// ---- 2. полоса
await p.evaluate(id=>{const e=get(id);e.rem={d:addDays(todayL(),3),n:7};save();render()},eid);
await mk('n1','Токен GitHub',{d:await day(9),n:7});          // ещё рано (9 > 7)
await mk('n2','Просрочено',{d:await day(-2),n:7});
await mk('n3','Сегодня',{d:await day(0),n:0});
await mk('n4','Завтра в 0 дней',{d:await day(1),n:0});         // рано: за 0 дней, срок завтра
await mk('n5','В корзине',{d:await day(1),n:7},{status:'trash'});
await W(200);
const rows=await p.evaluate(()=>[...document.querySelectorAll('#banner .rrow')].map(x=>x.querySelector('.rt b').textContent+'|'+x.querySelector('small').textContent));
console.log(rows);
ok('в полосе: просрочено, сегодня, лицензия',rows.length===3&&rows[0].startsWith('Просрочено|просрочено на 2 дня')&&rows[1].startsWith('Сегодня|сегодня')&&rows[2].startsWith('Лицензия SolidWorks|через 3 дня'),rows);
ok('«просрочено» помечено',await p.evaluate(()=>!!document.querySelector('#banner .rrow.od')));
ok('не показаны: рано, корзина',!rows.some(x=>/Токен|корзине|Завтра/.test(x)));
await p.evaluate(()=>document.querySelector('#banner [data-b=remopen]').click());await W(300);
ok('нажатие открывает запись',await p.evaluate(()=>!!document.querySelector('#modalRoot .vw')&&document.querySelector('#modalRoot .vw .tt').textContent==='Просрочено'));
ok('в записи видно напоминание',await p.evaluate(()=>document.querySelector('#modalRoot .vw').textContent.includes('Напоминание')));
await p.evaluate(()=>stack.slice().forEach(x=>x.close&&x.close()));await W(300);
// «Готово» и отмена
await p.evaluate(()=>document.querySelector('#banner [data-b=remdone]').click());await W(300);
ok('«Готово» снимает',await p.evaluate(()=>!S.entries.find(x=>x.id==='n2').rem&&document.querySelectorAll('#banner .rrow').length===2));
await p.evaluate(()=>[...document.querySelectorAll('#toast button')].find(b=>/Отменить/.test(b.textContent)).click());await W(300);
ok('отмена возвращает',await p.evaluate(()=>!!S.entries.find(x=>x.id==='n2').rem&&document.querySelectorAll('#banner .rrow').length===3));
// больше трёх: «Ещё N»
await mk('n6','Ещё одно',{d:await day(0),n:0});await mk('n7','И ещё',{d:await day(0),n:0});
ok('строк 3 и «Ещё 2»',await p.evaluate(()=>document.querySelectorAll('#banner .rrow').length===3&&document.querySelector('#banner .rmore').textContent==='Ещё 2'));
await p.evaluate(()=>document.querySelector('#banner .rmore').click());await W(150);
ok('«Ещё» раскрывает',await p.evaluate(()=>document.querySelectorAll('#banner .rrow').length===5&&document.querySelector('#banner .rmore').textContent==='Свернуть'));
await p.evaluate(()=>{S.entries=S.entries.filter(x=>!['n6','n7'].includes(x.id));S.settings.remAll=false;save();render()});
// ---- 3. скрытые не попадают
await p.evaluate(()=>{hidSetFlag('e','n3',1)});await W(200);
ok('скрытая запись не в полосе и не в файле',await p.evaluate(()=>!remDue().some(e=>e.id==='n3')&&!remItems().some(i=>i.id.includes(':n3:'))));
await p.evaluate(()=>{hidShow(1)});await W(200);
ok('показана временно — всё равно не в файле',await p.evaluate(()=>!!S.entries.find(e=>e.id==='n3')&&!remItems().some(i=>i.id.includes(':n3:'))&&!remDue().some(e=>e.id==='n3')));
await p.evaluate(()=>{hidSetFlag('e','n3',0);hidHide()});await W(200);
// ---- 4. формат файла
const it=await p.evaluate(()=>remItems());
ok('формат: поля и вид',it.length===5&&it.every(i=>/^tech-base:[^:]+:\d{4}-\d{2}-\d{2}$/.test(i.id)&&i.source==='tech-base'&&i.title&&i.text&&/^\d{4}-\d{2}-\d{2}$/.test(i.due)&&/^\d{4}-\d{2}-\d{2}$/.test(i.remindFrom)&&i.remindFrom<=i.due&&i.kind==='task'&&!('time' in i)&&/^https:/.test(i.open)),it);
const lic=it.find(i=>i.text==='Лицензия SolidWorks');
ok('remindFrom = срок − N дней',lic&&lic.due===await day(3)&&lic.remindFrom===await day(-4),lic);
// ---- 5. выгрузка в sync
ok('без синхронизации ничего не уходит',gh.puts.length===0&&gh.other===0);
await p.evaluate(()=>{setSyncCfg({repo:'mrtekhnik/sync',token:'test'})});
await p.evaluate(()=>{const e=get('n1');e.rem={d:addDays(todayL(),30),n:7};save()});   // изменение, ушедшее в sig
await W(5500);
ok('файл отправлен',gh.puts.length===1,gh.puts.length);
const f1=gh.file;
ok('version 1, items = напоминания',f1&&f1.version===1&&Array.isArray(f1.items)&&f1.items.length===5,f1&&f1.items&&f1.items.length);
ok('без пустых лишних файлов в других путях',gh.other===0,gh.other);
await W(4500);ok('без изменений повторно не шлёт',gh.puts.length===1,gh.puts.length);
// «Готово» → файл обновляется (sha)
await p.evaluate(()=>{const e=get('n3');act(()=>{delete e.rem})});await W(5000);
ok('после «Готово» файл без записи',gh.puts.length===2&&!gh.file.items.some(i=>i.id.includes(':n3:')),gh.puts.length);
// конфликт 409 повторяется
gh.conflict=1;await p.evaluate(()=>{const e=get('n1');act(()=>{delete e.rem})});await W(5500);
ok('при конфликте повтор',gh.puts.length===3&&!gh.file.items.some(i=>i.id.includes(':n1:')),gh.puts.length);
// пустой список после снятия всех
await p.evaluate(()=>{S.entries.forEach(e=>delete e.rem);save()});await W(5000);
ok('все сняты — пустой items',gh.puts.length===4&&gh.file.items.length===0,gh.puts.length);
// ---- 6. сохранение и сигнатуры
await p.evaluate(()=>{const e=get('n1');e.rem={d:'2027-03-01',n:5};save()});
await p.reload();await W(800);
ok('rem после перезагрузки',await p.evaluate(()=>{const e=get('n1');return e.rem&&e.rem.d==='2027-03-01'&&e.rem.n===5}));
ok('мусор в rem отбрасывается',await p.evaluate(()=>{const x=normalize({tabs:[{id:'t',name:'T'}],groups:[],entries:[{id:'a',tabId:'t',title:'A',rem:{d:'2027-13-40',n:'x'}},{id:'b',tabId:'t',title:'B',rem:{d:'2027-02-03',n:9999}}]});return !x.entries[0].rem&&x.entries[1].rem.n===7}));
ok('подпись записи без rem не изменилась',await p.evaluate(()=>{const x=S.entries.find(e=>!e.rem);const old=h53(stab(SYF.e.concat(SYO.e).filter(f=>f!=='rem').filter(f=>!(f==='tags'&&(!x.tags||!x.tags.length))&&!(f==='ord'&&(!x.ord||!x.ord.length))&&!(f==='hid'&&!x.hid)).map(f=>x[f])));return sigOf('e',x)===old}));
ok('подпись с rem отличается',await p.evaluate(()=>{const x=Object.assign({},S.entries.find(e=>!e.rem));const a=sigOf('e',x);x.rem={d:'2027-01-01',n:1};return sigOf('e',x)!==a}));
ok('нет ошибок страницы',!errs.length,errs);
await b.close();process.exit(bad?1:0)})()
