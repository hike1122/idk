// Testes novos (navegador + celular virtual): busca/internet, tela sem redesenhar, transições, chat com botões e internet, backup em arquivo.
// Rodar na pasta do app: node phone3.js   (sai com código 1 se algum teste falhar)
const {chromium,devices}=require('/opt/npm-tools/node_modules/playwright'),fs=require('fs');
const path='file://'+process.cwd()+'/index.html';
const out=[];const ok=(n,c,x)=>{out.push((c?'PASS ':'FAIL ')+n+(x!==undefined?' | '+String(x).slice(0,230):''))};
const hit=n=>({product_name:n,nutriments:{'energy-kcal_100g':130,proteins_100g:2.5,carbohydrates_100g:28,fat_100g:.2}});
(async()=>{
const b=await chromium.launch(),c=await b.newContext({...devices['Pixel 7'],locale:'pt-BR',acceptDownloads:true});
const off={n:0,urls:[],plan:()=>({json:{products:[]}})},usda={n:0},wiki={n:0},ai={reqs:[],plan:()=>''};
await c.route(/openfoodfacts/,r=>{off.n++;off.urls.push(r.request().url());const p=off.plan(r.request().url(),off.n);if(p.abort)return r.abort('failed');setTimeout(()=>r.fulfill({status:p.status||200,json:p.json||{},headers:{'access-control-allow-origin':'*'}}),p.delay||0)});
await c.route(/nal\.usda\.gov/,r=>{usda.n++;r.fulfill({status:429,json:{},headers:{'access-control-allow-origin':'*'}})});
await c.route(/wikipedia\.org/,r=>{wiki.n++;r.fulfill({json:{query:{pages:{1:{title:'Jejum intermitente',index:1,extract:'Padrão alimentar com períodos de jejum.'}}}},headers:{'access-control-allow-origin':'*'}})});
await c.route(/openrouter\.ai\/api\/v1\/chat\/completions/,async r=>{const j=JSON.parse(r.request().postData());ai.reqs.push(j);const body=ai.plan(j,ai.reqs.length);await new Promise(x=>setTimeout(x,80));r.fulfill({json:{choices:[{message:{content:body}}]},headers:{'access-control-allow-origin':'*'}})});
await c.route(/upcitemdb|cosmos|googleapis|gstatic/,r=>r.abort('failed'));
await c.addInitScript(()=>{localStorage.setItem('jd_ai',JSON.stringify({url:'https://openrouter.ai/api/v1',key:'sk-or-test-1234567890',keys:['sk-or-test-1234567890'],model:'',auto:true,hedge:0,sm:'off'}));localStorage.setItem('jd_ai_seeded','1');localStorage.setItem('jd_models',JSON.stringify({t:Date.now(),l:[{id:'fast/model:free',v:true,c:1,t:2}]}))});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(path);await p.waitForTimeout(500);
const T=ms=>p.waitForTimeout(ms);
const sheetTxt=()=>p.evaluate(()=>document.querySelector('.sheet')?.innerText||'');
const openFood=async()=>{await p.evaluate(()=>{closeS(1);go('dieta');fSheet('Almoço')});await T(350)};

/* ===== 1. internet: um pedido por vez, pausa no limite, motivo claro ===== */
await openFood();off.plan=()=>({status:429});
await p.fill('#fnm','arroz');await T(2600);
let t=await sheetTxt();
ok('limite do Open Food Facts: só 1 pedido (antes eram 3)',off.n==1,'pedidos '+off.n);
ok('mensagem diz o motivo e oferece tentar de novo',/Open Food Facts: limite de buscas/.test(t)&&/Tentar de novo/.test(t),t.replace(/\n+/g,' | ').slice(-230));
const n1=off.n;await p.fill('#fnm','feijao');await T(2600);
ok('durante a pausa não bate no servidor de novo',off.n==n1,'pedidos '+(off.n-n1));
ok('USDA em 429 também pausa (1 só pedido por 1 hora com chave de teste)',usda.n<=2,'pedidos USDA '+usda.n);
await p.evaluate(()=>{delete BAN.off;delete BAN.usda});
off.plan=()=>({json:{hits:[hit('Arroz cozido teste')]}});const n2=off.n;
await p.fill('#fnm','arroz integral');await T(2600);t=await sheetTxt();
ok('busca rápida responde com 1 pedido só',off.n-n2==1&&/Arroz cozido teste/.test(t),'pedidos '+(off.n-n2));
off.plan=u=>/search\.openfoodfacts/.test(u)?{status:500}:{json:{products:[hit('Feijao do br')]}};const n3=off.n;
await p.fill('#fnm','feijao preto');await T(3000);t=await sheetTxt();
ok('se a busca rápida cair, tenta a antiga e acha',off.n-n3==2&&/Feijao do br/.test(t),'pedidos '+(off.n-n3));
off.plan=()=>({abort:1});const n4=off.n;
await p.fill('#fnm','macarrao');await T(3400);t=await sheetTxt();
ok('tudo caiu: avisa "sem resposta" por fonte',/Open Food Facts: sem resposta/.test(t)&&off.n-n4==3,t.replace(/\n+/g,' | ').slice(-200));

// botão "Internet" da aba Alimentos (antes usava fetch direto e só dizia "sem internet")
await p.evaluate(()=>{closeS(1);Object.keys(BAN).forEach(k=>delete BAN[k]);LQ='arroz';go('alimentos')});await T(300);
off.plan=()=>({status:429});const n5=off.n;await p.click('[onclick="web(LQ,0)"]');await T(1500);t=await sheetTxt();
ok('botão Internet da aba Alimentos: 1 pedido e diz o motivo do limite',off.n-n5==1&&/Open Food Facts: limite de buscas/.test(t),'pedidos '+(off.n-n5)+' | '+t.replace(/\n+/g,' | ').slice(0,160));
await p.evaluate(()=>{closeS(1);Object.keys(BAN).forEach(k=>delete BAN[k])});off.plan=()=>({json:{hits:[hit('Arroz da aba Alimentos')]}});
await p.click('[onclick="web(LQ,0)"]');await T(1500);t=await sheetTxt();
ok('botão Internet da aba Alimentos lista o resultado',/Arroz da aba Alimentos/.test(t),t.replace(/\n+/g,' | ').slice(0,120));
await p.evaluate(()=>[...document.querySelectorAll('.sheet [onclick^="wpk"]')][0].click());await T(300);
ok('tocar no resultado salva em Meus alimentos',await p.evaluate(()=>S.lib.some(x=>x[0]=='Arroz da aba Alimentos')));

/* ===== 2. lista local não é redesenhada quando a internet responde ===== */
await openFood();off.plan=()=>({delay:900,json:{hits:[hit('Arroz lento da internet')]}});
await p.evaluate(()=>{Object.keys(BAN).forEach(k=>delete BAN[k])});
await p.fill('#fnm','arroz');await T(200);
const pre=await p.evaluate(()=>{const r=document.querySelector('#sl .fr');if(!r)return null;r.dataset.keep='1';document.querySelector('.sheet').dataset.keep='1';document.querySelector('#fnm').focus();return{loc:document.querySelectorAll('#sl .fr').length,web:document.querySelector('#sw').innerText.length}});
ok('tabela local aparece na hora, antes da internet',!!pre&&pre.loc>0&&!/Arroz lento/.test(await p.evaluate(()=>document.querySelector('#sw').innerText)),JSON.stringify(pre));
await T(2800);
const post=await p.evaluate(()=>({row:!!document.querySelector('#sl .fr[data-keep]'),sheet:!!document.querySelector('.sheet[data-keep]'),foc:document.activeElement&&document.activeElement.id,val:document.querySelector('#fnm').value,web:document.querySelector('#sw').innerText,fi:document.querySelector('#sw').classList.contains('fi')}));
ok('internet entra embaixo e a lista de cima continua a mesma',post.row&&post.sheet&&/Arroz lento da internet/.test(post.web),JSON.stringify(post).slice(0,200));
ok('campo de busca mantém foco e texto (sem remontar a tela)',post.foc=='fnm'&&post.val=='arroz');
ok('resultado novo entra com animação',post.fi);
await p.fill('#fnm','arroz');await T(100);
const same=await p.evaluate(()=>!!document.querySelector('#sl .fr[data-keep]'));
ok('digitar o mesmo texto não redesenha nada',same);

/* ===== 3. transições ===== */
const tr=await p.evaluate(()=>{closeS(1);const nv=[...document.querySelectorAll('nav button')];nv.forEach(x=>x.dataset.keep='1');go('treino');const a=document.querySelector('#app').classList.contains('pg-in'),k=document.querySelectorAll('nav button[data-keep]').length,on=[...document.querySelectorAll('nav button')].map(x=>x.classList.contains('on'));return{a,k,n:nv.length,on:on.join()}});
ok('troca de aba anima a página',tr.a);
ok('barra de baixo é a mesma (só muda a aba ativa)',tr.k==tr.n&&tr.on.split(',').filter(x=>x=='true').length==1,JSON.stringify(tr));
await T(400);
ok('animação da página termina e sai do elemento',await p.evaluate(()=>!document.querySelector('#app').classList.contains('pg-in')));
await openFood();
const cl=await p.evaluate(()=>new Promise(r=>{closeS();const g=document.querySelector('.shx'),s=!!document.querySelector('.sheet'),ids=g?g.querySelectorAll('[id]').length:-1;setTimeout(()=>r({g:!!g,s,ids,gone:!document.querySelector('.shx')}),450)}));
ok('fechar a tela desce com animação e não deixa ids duplicados',cl.g===true&&cl.s===false&&cl.ids==0,JSON.stringify(cl));
ok('cópia animada some sozinha',cl.gone);
await p.emulateMedia({reducedMotion:'reduce'});
const rm=await p.evaluate(()=>{const e=document.querySelector('#app');e.classList.add('pg-in');const d=parseFloat(getComputedStyle(e).animationDuration);e.classList.remove('pg-in');return d});
ok('quem pede menos movimento não vê animação',rm<0.001,'duração '+rm+'s');
await p.emulateMedia({reducedMotion:'no-preference'});

/* ===== 4. chat: botões, internet e ligação com o app ===== */
await p.evaluate(()=>{closeS(1);S.chat=[];S.chNet=undefined;save();go('chat')});await T(300);
const say=async tx=>{await p.fill('#ci',tx);await p.click('.cmp .pri');await p.waitForFunction(()=>!CHB,null,{timeout:15000});await T(150)};
// opções
ai.plan=j=>{const l=JSON.stringify(j.messages[j.messages.length-1].content);return /Pergunta do usuário:\\nArroz integral/.test(l)?'Ótima escolha.':'Qual arroz?\n```acoes\n[{"tipo":"opcoes","itens":["Arroz branco","Arroz integral"]}]\n```'};
ai.reqs=[];await say('quero arroz');
const chips=await p.evaluate(()=>[...document.querySelectorAll('.bub.a .chips button')].map(x=>x.textContent));
ok('IA cria botões quando há mais de uma opção',chips.join('|')=='Arroz branco|Arroz integral',chips.join('|'));
const first=JSON.stringify(ai.reqs[0].messages);
ok('IA recebe água, exercício, jejum e treinos do app',/Água: \d+\/\d+ ml/.test(first)&&/Exercício: \d+ min/.test(first)&&/(Janela de comer|Em jejum|Sem jejum)/.test(first)&&/Treinos salvos:/.test(first));
await p.click('.bub.a .chips button >> nth=1');await p.waitForFunction(()=>!CHB);await T(150);
const o2=await p.evaluate(()=>({u:[...document.querySelectorAll('.bub.u')].map(x=>x.textContent).pop(),a:[...document.querySelectorAll('.bub.a')].map(x=>x.innerText).pop(),dis:[...document.querySelectorAll('.bub.a .chips button')].every(x=>x.disabled),pri:document.querySelectorAll('.bub.a .chips button.pri').length}));
ok('tocar na opção envia a resposta e trava os botões',o2.u=='Arroz integral'&&/Ótima escolha/.test(o2.a)&&o2.dis&&o2.pri==1,JSON.stringify(o2));
// botões de ação
const acoes=[{tipo:'agua',ml:250},{tipo:'agua',ml:99999},{tipo:'exercicio',nome:'Caminhada',min:30},{tipo:'timer',seg:90},{tipo:'musica',busca:'Eye of the Tiger'},{tipo:'abrir',aba:'treino'},{tipo:'abrir',aba:'__proto__'},{tipo:'alimento',nome:'Pão de queijo',tipo_item:'alimento',porcao_g:40,por100:{kcal:330,prot:6,carb:40,gord:16}},{tipo:'alimento',nome:'Pão integral',porcao_g:50,por100:{kcal:250,prot:9,carb:49,gord:3.7}}];
ai.plan=()=>'Aqui estão suas opções.\n```acoes\n'+JSON.stringify(acoes)+'\n```';
await p.evaluate(()=>{S.chat=[];save();render()});await say('me ajude com o dia');
const cards=await p.evaluate(()=>({n:document.querySelectorAll('.bub.a .chc').length,txt:[...document.querySelectorAll('.bub.a .chc')].map(x=>x.innerText.replace(/\n+/g,' ').slice(0,40))}));
ok('7 botões válidos e 2 inválidos descartados',cards.n==7,JSON.stringify(cards.txt));
const w0=await p.evaluate(()=>(S.days[dk()]||{}).water||0);
await p.evaluate(()=>[...document.querySelectorAll('.chc')].find(e=>/Água/.test(e.innerText)).querySelector('button.pri').click());await T(200);
ok('botão de água soma no dia de hoje',await p.evaluate(()=>(S.days[dk()]||{}).water)==w0+250);
await p.evaluate(()=>[...document.querySelectorAll('.chc')].find(e=>/Caminhada/.test(e.innerText)).querySelector('button.pri').click());await T(200);
const ex=await p.evaluate(()=>((S.days[dk()]||{}).exl||[]).find(x=>x.n=='Caminhada'));
ok('botão de exercício registra minutos e kcal',!!ex&&ex.m==30&&ex.k>0,JSON.stringify(ex));
await p.evaluate(()=>[...document.querySelectorAll('.chc')].find(e=>/Timer/.test(e.innerText)).querySelector('button.pri').click());await T(200);
ok('botão de timer inicia o descanso',await p.evaluate(()=>RE>Date.now()&&RE-Date.now()<=90000&&RE-Date.now()>85000));
await p.evaluate(()=>restStop());
await p.evaluate(()=>[...document.querySelectorAll('.chc')].find(e=>/Abrir/.test(e.innerText)).querySelector('button.pri').click());await T(200);
ok('botão abrir leva para a tela pedida',await p.evaluate(()=>tab)=='treino');
await p.evaluate(()=>go('chat'));await T(200);
await p.evaluate(()=>[...document.querySelectorAll('.chc')].find(e=>/Pão de queijo/.test(e.innerText)).querySelector('button.pri').click());await T(200);
ok('botão + Diário de cada alimento continua funcionando',await p.evaluate(()=>(S.days[dk()].food||[]).some(x=>x.name=='Pão de queijo')));
// internet pela IA
off.plan=()=>({json:{hits:[hit('Pão de queijo Forno de Minas')]}});await p.evaluate(()=>{Object.keys(BAN).forEach(k=>delete BAN[k]);S.chat=[];save();render()});
ai.reqs=[];ai.plan=(j,n)=>n==1?'Vou conferir.\n```busca\n{"q":"pao de queijo forno de minas","fonte":"alimento"}\n```':'O pão de queijo da Forno de Minas tem 130 kcal por 100 g (Open Food Facts).';
const o0=off.n;await say('quantas calorias tem o pão de queijo da Forno de Minas?');
const sb=await p.evaluate(()=>({a:[...document.querySelectorAll('.bub.a')].map(x=>x.innerText).pop()}));
const second=JSON.stringify(ai.reqs[1]&&ai.reqs[1].messages);
ok('IA pede a busca, o app pesquisa e a IA responde com os dados',ai.reqs.length==2&&off.n-o0>=1&&/Resultados da internet/.test(second)&&/Pão de queijo Forno de Minas/.test(second)&&/130 kcal/.test(sb.a),'chamadas IA '+ai.reqs.length+' | '+sb.a.replace(/\n/g,' ').slice(0,120));
ok('resposta mostra que pesquisou na internet e não mostra o bloco bruto',/Pesquisou na internet: pao de queijo forno de minas/.test(sb.a)&&!/```|"fonte"/.test(sb.a));
ok('instrução de pesquisa vai no primeiro pedido',/```busca/.test(JSON.stringify(ai.reqs[0].messages)));
// internet fonte web (Wikipedia)
await p.evaluate(()=>{S.chat=[];save();render()});ai.reqs=[];ai.plan=(j,n)=>n==1?'```busca\n{"q":"jejum intermitente","fonte":"web"}\n```':'Jejum intermitente alterna períodos de comer e de jejum (Wikipedia).';
await say('o que é jejum intermitente?');
ok('fonte web busca na Wikipedia',wiki.n>=1&&/Wikipedia, Jejum intermitente/.test(JSON.stringify(ai.reqs[1].messages)),'pedidos Wikipedia '+wiki.n);
// desligado
await p.evaluate(()=>{S.chat=[];S.chNet=0;save();render()});ai.reqs=[];const o1=off.n,w1=wiki.n;ai.plan=()=>'```busca\n{"q":"x","fonte":"alimento"}\n```Resposta direta.';
await say('teste sem internet');
const bo=await p.evaluate(()=>[...document.querySelectorAll('.bub.a')].map(x=>x.innerText).pop());
ok('com a chave "Pesquisar na internet" desligada não pesquisa',ai.reqs.length==1&&off.n==o1&&wiki.n==w1&&!/```busca/.test(JSON.stringify(ai.reqs[0].messages))&&/Resposta direta/.test(bo)&&!/```/.test(bo),'chamadas '+ai.reqs.length);
await p.evaluate(()=>{S.chNet=undefined;save()});

/* ===== 5. backup em arquivo ===== */
await p.evaluate(()=>{S.chat=[];S.p.w=70;save();go('mais');bkSheet()});await T(350);
const [dl]=await Promise.all([p.waitForEvent('download'),p.click('text=Salvar arquivo de backup')]);
const name=dl.suggestedFilename(),txt=fs.readFileSync(await dl.path(),'utf8');
let js=null;try{js=JSON.parse(txt)}catch(e){}
ok('backup vira arquivo .txt com os dados',/^backup-jejum-dieta-\d{4}-\d{2}-\d{2}\.txt$/.test(name)&&js&&js.days&&js.p.w==70,name+' '+txt.length+' bytes');
const bak=Buffer.from(JSON.stringify(Object.assign({},js,{p:Object.assign({},js.p,{w:123})})));
p.once('dialog',d=>d.dismiss());await p.setInputFiles('input[type=file]',{name:'b.txt',mimeType:'text/plain',buffer:bak});await T(300);
ok('cancelar a confirmação não troca os dados',await p.evaluate(()=>S.p.w)==70);
p.once('dialog',d=>d.accept());await p.setInputFiles('input[type=file]',{name:'b.txt',mimeType:'text/plain',buffer:bak});await T(400);
ok('escolher o arquivo restaura sem colar nada',await p.evaluate(()=>S.p.w)==123&&await p.evaluate(()=>!document.querySelector('.sheet')));
await p.evaluate(()=>bkSheet());await T(300);
await p.setInputFiles('input[type=file]',{name:'x.txt',mimeType:'text/plain',buffer:Buffer.from('isto não é backup')});await T(300);
ok('arquivo inválido não mexe nos dados e avisa',await p.evaluate(()=>S.p.w)==123&&/Backup inválido/.test(await p.evaluate(()=>[...document.querySelectorAll('.toast')].pop()?.textContent||'')));
p.once('dialog',d=>d.accept());
await p.evaluate(()=>{document.querySelector('.sheet details').open=true;$('#bkt').value=JSON.stringify(Object.assign({},JSON.parse(bkJ()),{p:Object.assign({},S.p,{w:99})}))});await p.click('text=Restaurar agora');await T(400);
ok('texto colado ainda funciona (opção avançada)',await p.evaluate(()=>S.p.w)==99);
ok('nenhum erro de JavaScript durante os testes',errs.length==0,errs.join(' || '));
console.log(out.join('\n'));await b.close();
if(out.some(l=>l.startsWith('FAIL')))process.exitCode=1;
})().catch(e=>{console.log(out.join('\n'));console.log('FATAL',e.message);process.exit(1)});
