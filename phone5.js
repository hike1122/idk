// Varredura: abre cada aba, toca em cada botão seguro e falha se der erro de JavaScript ou a tela ficar vazia.
// Rodar na pasta do app: node phone5.js   (sai com código 1 se achar problema)
const {chromium,devices}=require('/opt/npm-tools/node_modules/playwright');
const path='file://'+process.cwd()+'/index.html';
const SKIP=/location|window\.open|plOpen|zerar|wipe|reset|clearAll|delAll|apagar tudo|Excluir tudo|Sair/i;
(async()=>{
const b=await chromium.launch(),c=await b.newContext({...devices['Pixel 7'],locale:'pt-BR'});
await c.route(/openrouter|openfoodfacts|usda|upcitemdb|cosmos|wikipedia|googleapis|gstatic/,r=>r.abort('failed'));
await c.addInitScript(()=>{localStorage.setItem('jd_ai',JSON.stringify({url:'https://openrouter.ai/api/v1',key:'sk-or-test-1234567890',keys:['sk-or-test-1234567890'],model:'',auto:true,hedge:0,sm:'off'}));localStorage.setItem('jd_ai_seeded','1')});
const p=await c.newPage();const errs=[];let ctx='';p.on('pageerror',e=>errs.push(ctx+' => '+e.message.split('\n')[0]));p.on('dialog',d=>d.dismiss());
await p.goto(path);await p.waitForTimeout(500);
await p.evaluate(()=>{const d=S.days[dk()]||(S.days[dk()]={});d.food=d.food||[];d.food.push({id:1,name:'Arroz branco cozido',gr:150,meal:'Almoço',v:[192,3.8,41,.3,1,2,10,.5,50,0]},{id:2,name:'Frango grelhado',gr:120,meal:'Almoço',v:[190,36,0,4,0,60,12,1,300,0]});d.water=500;save();render()});
const tabs=await p.evaluate(()=>Object.keys(V));let clicks=0,empty=[];
for(const t of tabs){
  await p.evaluate(t=>{closeS(1);go(t)},t);await p.waitForTimeout(120);
  const n=await p.evaluate(()=>document.querySelectorAll('#app button,#app summary,#app .lk,#app [onclick]').length);
  if(!(await p.evaluate(()=>document.querySelector('#app').innerText.trim().length)))empty.push(t);
  for(let i=0;i<Math.min(n,70);i++){
    await p.evaluate(t=>{closeS(1);go(t)},t);await p.waitForTimeout(40);
    const info=await p.evaluate(i=>{const e=[...document.querySelectorAll('#app button,#app summary,#app .lk,#app [onclick]')][i];return e?{t:(e.innerText||e.textContent||'').trim().slice(0,30),o:(e.getAttribute('onclick')||'').slice(0,60)}:null},i);
    if(!info||SKIP.test(info.t+' '+info.o))continue;
    ctx=t+'#'+i+' ['+info.t+'|'+info.o+']';
    await p.evaluate(i=>{[...document.querySelectorAll('#app button,#app summary,#app .lk,#app [onclick]')][i].click()},i);clicks++;
    await p.waitForTimeout(60);
    await p.evaluate(()=>{try{restStop()}catch(e){}document.querySelectorAll('.toast').forEach(x=>x.remove())});
  }
}
await p.waitForTimeout(500);
console.log('abas:',tabs.length,'| cliques:',clicks,'| abas vazias:',empty.join(',')||'nenhuma');
const uniq=[...new Set(errs)];
console.log(uniq.length?'FAIL erros de JavaScript ('+uniq.length+'):\n'+uniq.slice(0,25).join('\n'):'PASS nenhum erro de JavaScript em '+clicks+' cliques');
await b.close();if(uniq.length||empty.length)process.exitCode=1;
})().catch(e=>{console.log('FATAL',e.message);process.exit(1)});
