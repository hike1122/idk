// Testes das correções: armazenamento corrompido, cota cheia e polling único da música.
// Rodar na pasta do app: node phone6.js   (sai com código 1 se algum teste falhar)
const {chromium,devices}=require('/opt/npm-tools/node_modules/playwright');
const path='file://'+process.cwd()+'/index.html',out=[];const ok=(n,c,x)=>out.push((c?'PASS ':'FAIL ')+n+(x!==undefined?' | '+x:''));
(async()=>{
const b=await chromium.launch(),c=await b.newContext({...devices['Pixel 7'],locale:'pt-BR'});
await c.route(/openrouter|openfoodfacts|usda|upcitemdb|cosmos|wikipedia|googleapis|gstatic/,r=>r.abort('failed'));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
// 1. JSON corrompido: o app abre e guarda uma cópia do que havia
await p.addInitScript(()=>{if(!sessionStorage.__seed){sessionStorage.__seed=1;localStorage.setItem('jd_state_probe','x')}});
await p.goto(path);await p.waitForTimeout(300);
const K=await p.evaluate(()=>K);
await p.evaluate(k=>localStorage.setItem(k,'{quebrado'),K);await p.reload();await p.waitForTimeout(500);
ok('estado corrompido: app abre e desenha a tela',await p.evaluate(()=>document.querySelector('#app').innerText.trim().length>5)&&!errs.length,errs.join('|'));
ok('estado corrompido: guarda cópia para recuperar',await p.evaluate(k=>localStorage.getItem(k+'_corrompido')=='{quebrado',K));
// 2. cota cheia: save não lança e avisa
await p.evaluate(()=>{window.__s=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new DOMException('cheio','QuotaExceededError')}});
const r=await p.evaluate(()=>{try{save();return 'sem erro'}catch(e){return 'LANCOU '+e.message}});
ok('cota cheia: save não lança erro',r=='sem erro',r);
ok('cota cheia: mostra aviso',await p.evaluate(()=>/Sem espaço/.test([...document.querySelectorAll('.toast')].map(t=>t.textContent).join())));
await p.evaluate(()=>{Storage.prototype.setItem=window.__s});
// 3. música: um único polling a cada 3 s
await p.evaluate(()=>{window.__n=0;window.Capacitor={Plugins:{MediaNow:{enabled:async()=>({on:true}),now:async()=>{window.__n++;return{has:false}},cmd:async()=>({}),settings:async()=>{}}}}});
await p.evaluate(()=>go('musica'));await p.waitForTimeout(300);await p.evaluate(()=>{window.__n=0});await p.waitForTimeout(6500);
const n=await p.evaluate(()=>window.__n);ok('música: 6,5 s na aba = no máximo 8 leituras (1 por segundo)',n<=8&&n>=1,'leituras '+n);
await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});window.__n=0});await p.waitForTimeout(6500);
ok('música: tela bloqueada = nenhuma leitura',await p.evaluate(()=>window.__n)==0);
ok('nenhum erro de JavaScript',errs.length==0,errs.join('|'));
console.log(out.join('\n'));await b.close();if(out.some(l=>l.startsWith('FAIL')))process.exitCode=1;
})().catch(e=>{console.log(out.join('\n'));console.log('FATAL',e.message);process.exit(1)});
