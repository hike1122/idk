const {chromium,devices}=require('/opt/npm-tools/node_modules/playwright');
const path='file://'+process.cwd()+'/index.html';
const log=[];const err=m=>{log.push('ERR '+m);console.log('ERR',m)};
(async()=>{
const b=await chromium.launch();
const c=await b.newContext({...devices['Pixel 7'],locale:'pt-BR'});
let mode='fail';
await c.route(/openfoodfacts|usda|fdc\.nal|upcitemdb|cosmos|openrouter/,r=>{
  if(mode=='fail')return r.abort('failed');
  if(/openfoodfacts/.test(r.request().url()))return r.fulfill({json:{products:[{product_name:'Arroz cozido teste',nutriments:{'energy-kcal_100g':130,proteins_100g:2.5,carbohydrates_100g:28,fat_100g:.2}}]},headers:{'access-control-allow-origin':'*'}});
  r.fulfill({json:{}})});
const p=await c.newPage();
p.on('pageerror',e=>err('pageerror '+e.message));
p.on('console',m=>{if(m.type()=='error'&&!/ERR_FAILED/.test(m.text()))err('console '+m.text())});
await p.goto(path);await p.waitForTimeout(600);
await p.screenshot({path:'shots/00-inicio.png'});
const tabs=await p.evaluate(()=>Object.keys(GR));
for(const t of tabs){
  await p.evaluate(t=>{closeS();go(t)},t).catch(e=>err('go '+t+' '+e.message));
  await p.waitForTimeout(120);
  const r=await p.evaluate(()=>({ov:document.documentElement.scrollWidth-document.documentElement.clientWidth,emoji:/\p{Extended_Pictographic}/u.test(document.body.innerText),len:document.getElementById('app').innerText.length}));
  if(r.ov>1)err(t+' overflow horizontal '+r.ov);if(r.emoji)err(t+' emoji na tela');if(r.len<5)err(t+' tela vazia');
  if(['hoje','dieta','treino','mais','cfg','visual','fichas','alimentos'].includes(t))await p.screenshot({path:'shots/tab-'+t+'.png'});
}
console.log('abas ok:',tabs.length);
// busca de alimento: falha, tenta de novo, sucesso
await p.evaluate(()=>{go('dieta');fSheet('Almoço')});await p.waitForTimeout(300);
await p.fill('#fsq,#fq,input[placeholder*="Buscar"],input[placeholder*="buscar"]','arroz').catch(async()=>{await p.evaluate(()=>{F.name='arroz';srch()})});
await p.waitForTimeout(2500);
let txt=await p.evaluate(()=>document.querySelector('.sheet')?.innerText||'');
console.log('busca falha -> mostra erro+retry:',/Tentar de novo/.test(txt),/Sem internet|sem resposta|limite|erro [0-9]/.test(txt));
await p.screenshot({path:'shots/busca-falha.png'});
mode='ok';await p.evaluate(()=>{WERRK='';delete WRES[qk()];srch()});await p.waitForTimeout(2500);
txt=await p.evaluate(()=>document.querySelector('.sheet')?.innerText||'');
console.log('busca ok -> resultado:',/Arroz cozido teste/.test(txt));
await p.screenshot({path:'shots/busca-ok.png'});
// cancelar loading
await p.evaluate(()=>wait('Teste','','Aguarde'));await p.click('.cx');
console.log('cancelar fecha sheet:',await p.evaluate(()=>!document.querySelector('.sheet')));
// tipo alimento/refeicao
await p.evaluate(()=>{closeS();fSheet('Almoço');F.name='Lasanha caseira';F.gr=100;F.v=[150,8,20,5,1,0,0,0,0,0];F.step='d';fRe()});await p.waitForTimeout(200);
await p.click('text=Refeição >> nth=-1').catch(e=>err('tipo btn '+e.message.slice(0,80)));
console.log('F.k apos clique:',await p.evaluate(()=>F.k));
await p.screenshot({path:'shots/ficha-alimento.png'});
// fichas
await p.evaluate(()=>{closeS();S.fichas=[{id:1,t:'Treino ABC',src:'ia',date:dk(),img:[],days:[{n:'Treino A - Peito e tríceps',ex:[{n:'Supino reto com barra',s:4,r:'8-10',kg:60,rs:90,ob:'Carga progressiva'},{n:'Crucifixo inclinado',s:3,r:'12',kg:14,rs:60},{n:'Tríceps corda',s:3,r:'15',kg:0,rs:45}]},{n:'Treino B - Costas',ex:[{n:'Puxada frontal',s:4,r:'10',kg:50,rs:75}]}]}];save();go('fichas')});
await p.waitForTimeout(200);await p.screenshot({path:'shots/fichas-lista.png'});
await p.evaluate(()=>fxOpen(1));await p.waitForTimeout(200);await p.screenshot({path:'shots/fichas-abrir.png'});
await p.evaluate(()=>fxEd(1));await p.waitForTimeout(200);await p.screenshot({path:'shots/fichas-editar.png'});
// personalizar
await p.evaluate(()=>{closeS();go('visual')});await p.waitForTimeout(200);
await p.screenshot({path:'shots/visual-1.png'});
await p.evaluate(()=>uiPreset(2));await p.evaluate(()=>{uiSet('rad',20);uiSet('sw',2.4);uiSet('fs',16)});
const v=await p.evaluate(()=>({c1:getComputedStyle(document.documentElement).getPropertyValue('--c1'),rad:getComputedStyle(document.documentElement).getPropertyValue('--rad'),saved:JSON.stringify(S.ui)}));
console.log('visual aplicado:',JSON.stringify(v));
await p.screenshot({path:'shots/visual-2.png',fullPage:false});
await p.evaluate(()=>{uiSet('igrad',0);render()});await p.waitForTimeout(100);
await p.evaluate(()=>{S.ui={};save();applyUI();go('mais')});await p.waitForTimeout(150);await p.screenshot({path:'shots/mais.png'});
// config IA
await p.evaluate(()=>go('apis'));await p.waitForTimeout(150);await p.screenshot({path:'shots/apis.png'});
console.log('erros:',log.length);
await b.close()})().catch(e=>{console.log('FATAL',e.message);process.exit(1)});
