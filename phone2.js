const {chromium,devices}=require('/opt/npm-tools/node_modules/playwright');
const path='file://'+process.cwd()+'/index.html',png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const out=[];const ok=(n,c,x)=>{out.push((c?'PASS ':'FAIL ')+n+(x!==undefined?' | '+x:''));};
(async()=>{
const b=await chromium.launch();const c=await b.newContext({...devices['Pixel 7'],locale:'pt-BR'});
let reqs=[],plan=()=>({delay:0,body:null});
await c.route(/openrouter\.ai\/api\/v1\/chat\/completions/,async r=>{
  const j=JSON.parse(r.request().postData()),p=plan(j,reqs.length);reqs.push({m:j.model,t:Date.now(),prompt:JSON.stringify(j.messages).slice(0,400)});
  if(p.abort)return r.abort('failed');
  await new Promise(x=>setTimeout(x,p.delay||0));
  r.fulfill({json:{choices:[{message:{content:p.body}}]},headers:{'access-control-allow-origin':'*'}})});
await c.route(/openfoodfacts|nal\.usda|upcitemdb|cosmos/,r=>r.abort('failed'));
await c.addInitScript(()=>{
  localStorage.setItem('jd_ai',JSON.stringify({url:'https://openrouter.ai/api/v1',key:'sk-or-test-1234567890',keys:['sk-or-test-1234567890'],model:'',auto:true,hedge:1,sm:'always'}));
  localStorage.setItem('jd_ai_seeded','1');
  localStorage.setItem('jd_models',JSON.stringify({t:Date.now(),l:[{id:'slow/model:free',v:true,c:1,t:3},{id:'fast/model:free',v:true,c:1,t:2},{id:'third/model:free',v:true,c:1,t:1}]}));
});
const p=await c.newPage();p.on('pageerror',e=>out.push('PAGEERROR '+e.message));
await p.goto(path);await p.waitForTimeout(500);
const item=(n,k)=>JSON.stringify({items:[{nome:n,gramas:200,por100:{kcal:150,prot:8,carb:20,fat:5,acucar:1,sat:1,trans:0,fibra:2,sodio_mg:300,calcio_mg:20,ferro_mg:1,potassio_mg:100,colest_mg:0,vitc_mg:0}}]});
// a) pedido de reserva: o modelo lento demora 6s, o segundo responde em 0,3s
plan=(j)=>j.model=='slow/model:free'?{delay:6000,body:item('Lento')}:{delay:300,body:item('Arroz rapido')};
let t0=Date.now();let r=await p.evaluate(()=>aiSearch('arroz teste','f').then(x=>x.map(y=>y[0]),e=>'ERR '+e.message));let dt=Date.now()-t0;
ok('reserva paralela vence o modelo lento',/rapido/i.test(JSON.stringify(r))&&dt<3500,dt+'ms '+JSON.stringify(r)+' modelos '+reqs.map(x=>x.m).join(','));
// b) cache
const n0=reqs.length;t0=Date.now();r=await p.evaluate(()=>aiSearch('arroz teste','f').then(x=>x.length));
ok('busca repetida vem do cache sem pedido',reqs.length==n0&&Date.now()-t0<200,'pedidos novos '+(reqs.length-n0));
// c) aprende latencia
const lat=await p.evaluate(()=>JSON.stringify(AILAT));ok('guarda latência do modelo rápido',/fast/.test(lat),lat);
// d) tela bloqueada: pedido cai, volta e refaz sozinho
reqs=[];let first=true;plan=(j)=>{if(first){first=false;return{abort:1}}return{delay:200,body:item('Refeito apos voltar')}};
await p.evaluate(()=>{window.__h=true;Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.__h});});
const prom=p.evaluate(()=>aiSearch('feijao preto xyz','f').then(x=>x.map(y=>y[0]),e=>'ERR '+e.message));
await p.waitForTimeout(800);
await p.evaluate(()=>{document.dispatchEvent(new Event('visibilitychange'))});
await p.evaluate(()=>{window.__h=false;document.dispatchEvent(new Event('visibilitychange'))});
r=await prom;ok('refaz o pedido ao voltar para o app',/Refeito/.test(JSON.stringify(r))&&reqs.length>=2,JSON.stringify(r)+' pedidos '+reqs.length);
// e) limite de tempo só conta com o app aberto
reqs=[];plan=()=>({delay:2500,body:item('Demorou mas veio')});
await p.evaluate(()=>{window.__h=true;const a=aiGet();a.tmo=1;a.hedge=0;localStorage.setItem('jd_ai',JSON.stringify(a))});
const prom2=p.evaluate(()=>aiSearch('batata doce xyz','f').then(x=>x.map(y=>y[0]),e=>'ERR '+e.message));
await p.waitForTimeout(3200);await p.evaluate(()=>{window.__h=false;document.dispatchEvent(new Event('visibilitychange'))});
r=await prom2;ok('timeout pausa com tela bloqueada',/Demorou/.test(JSON.stringify(r)),JSON.stringify(r));
await p.evaluate(()=>{const a=aiGet();a.tmo='';a.hedge=1;localStorage.setItem('jd_ai',JSON.stringify(a))});
// f) busca: alimentos x refeições
plan=(j,i)=>{const pr=JSON.stringify(j.messages);return{delay:100,body:/refeição ou prato pronto/.test(pr)?item('Lasanha de carne'):item('Arroz branco ia')}};
await p.evaluate(()=>{go('dieta');fSheet('Almoço')});await p.waitForTimeout(300);
let h=await p.evaluate(()=>({tabs:[...document.querySelectorAll('.kfs button')].map(b=>b.textContent),ph:document.querySelector('#fnm').placeholder}));
ok('abas Alimentos e ingredientes / Refeições',h.tabs.length==2&&/ingredientes/.test(h.tabs[0])&&/Refeições/.test(h.tabs[1]),JSON.stringify(h));
await p.evaluate(()=>setKF('m'));await p.waitForTimeout(200);
await p.screenshot({path:'shots/busca-refeicoes-vazio.png'});
await p.evaluate(()=>{F.name='lasanha';srch()});await p.waitForTimeout(2500);
let t=await p.evaluate(()=>document.querySelector('.sheet').innerText);
ok('modo refeições: mostra lasanha e sugestão da IA',/lasanha/i.test(t)&&/sugestões da ia/i.test(t)&&/Lasanha de carne/.test(t),t.replace(/\n+/g,' | ').slice(0,260));
await p.screenshot({path:'shots/busca-refeicoes.png'});
await p.evaluate(()=>setKF('f'));await p.waitForTimeout(300);
t=await p.evaluate(()=>document.querySelector('.sheet').innerText);
ok('modo alimentos esconde as refeições',!/Lasanha de carne/.test(t),t.replace(/\n+/g,' | ').slice(0,200));
// g) rótulo: IA e OCR em paralelo
plan=()=>({delay:400,body:JSON.stringify({porcao_g:30,por100:{kcal:400,prot:10,carb:60,gord:12,acucar:5,sat:3,trans:0,fibra:4,sodio_mg:500,calcio_mg:50,ferro_mg:2,potassio_mg:200},ingredientes:'aveia, mel'})});
await p.evaluate(u=>{closeS();fSheet('Almoço');LB={s:{u}};labelRun()},png);await p.waitForTimeout(2500);
t=await p.evaluate(()=>document.querySelector('.sheet')?.innerText||'');
ok('rótulo lido pela IA em paralelo ao OCR',/Rótulo nutricional/.test(t)&&/Lido pela IA/.test(t),t.replace(/\n+/g,' | ').slice(0,160));
// h) foto: a tela abre antes e a IA entra depois
plan=()=>({delay:2500,body:item('Banana ia')});
await p.evaluate(u=>{closeS();window.grab=async()=>({u,path:''});fSheet('Almoço');foodSheet('CAMERA')},png);
await p.waitForTimeout(900);
t=await p.evaluate(()=>document.querySelector('.sheet')?.innerText||'');
ok('foto: abre sem esperar a IA',/Foto do alimento/.test(t)&&/IA analisando/.test(t),t.replace(/\n+/g,' | ').slice(0,140));
await p.waitForTimeout(4500);t=await p.evaluate(()=>document.querySelector('.sheet')?.innerText||'');
ok('foto: resultado da IA entra depois',/Banana ia/i.test(t)&&!/IA analisando/.test(t),t.replace(/\n+/g,' | ').slice(0,200));
await p.screenshot({path:'shots/foto-ia.png'});
// i) cancelar enquanto carrega
plan=()=>({delay:3000,body:item('Tarde')});
await p.evaluate(u=>{closeS();window.grab=async()=>({u,path:''});fSheet('Almoço');foodSheet('CAMERA')},png);await p.waitForTimeout(200);
await p.evaluate(()=>closeS());await p.waitForTimeout(4000);
ok('cancelar não reabre a tela depois',await p.evaluate(()=>!document.querySelector('.sheet')));
console.log(out.join('\n'));await b.close()})().catch(e=>{console.log(out.join('\n'));console.log('FATAL',e.message);process.exit(1)});
