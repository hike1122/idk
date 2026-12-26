// Run in the app folder: node phone8.js (request count, search retry, AI quota, new build key, storage)
const {chromium,devices}=require('/opt/npm-tools/node_modules/playwright'),assert=require('assert');
(async()=>{const b=await chromium.launch(),p=await(await b.newContext(devices['Pixel 7'])).newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
let web=0,ai=0,msg='Rate limit exceeded: free-models-per-min',fail=true,prompt='';
await p.route(/openfoodfacts|nal\.usda/,r=>{web++;if(fail)return r.abort();r.fulfill({json:{products:[{product_name:'Tapioca web',nutriments:{'energy-kcal_100g':240}}]},headers:{'access-control-allow-origin':'*'}})});
await p.route(/openrouter/,r=>{if(!/completions/.test(r.request().url()))return r.abort();ai++;prompt=r.request().postData();r.fulfill({status:429,json:{error:{message:msg}},headers:{'access-control-allow-origin':'*'}})});
await p.addInitScript(()=>{window.JD_KEYS=['sk-or-new-1234567890'];if(!localStorage.jd_ai){localStorage.jd_ai=JSON.stringify({url:'https://openrouter.ai/api/v1',keys:['sk-or-old-1234567890']});localStorage.jd_ai_seeded='1'}});
const url='file://'+process.cwd()+'/index.html',T=ms=>p.waitForTimeout(ms);await p.goto(url);await T(300);
assert.equal(await p.evaluate(()=>aiGet().keys[0]),'sk-or-new-1234567890','new build key not used');
await p.evaluate(()=>fSheet('Almoço'));await T(300);await p.fill('#fnm','tapioca');await T(3000);
assert(web<=3,'web requests '+web);assert(/Tentar de novo/.test(await p.innerText('#sr')));
fail=false;await p.click('text=Tentar de novo');await T(1500);assert(/Tapioca web/.test(await p.innerText('#sr')),'retry');
assert(/Perguntar à IA/.test(await p.innerText('#sr')));await p.click('text=Perguntar à IA');await T(1000);
assert(ai<=2,'one request per key on account limit, got '+ai);assert(prompt.includes('Tapioca web'),'no web reference in prompt');
const n=ai;await p.evaluate(()=>aiCall([{role:'user',content:'x'}]).catch(()=>{}));assert.equal(ai,n,'paused keys were called');
await p.evaluate(()=>aiUnpause());msg='Provider returned error: upstream';ai=0;await p.evaluate(()=>aiCall([{role:'user',content:'x'}]).catch(()=>{}));assert(ai<=3,'cap '+ai);
await p.evaluate(()=>localStorage.setItem(K,'{bad'));await p.reload();await T(300);assert.equal(await p.evaluate(()=>localStorage.getItem(K+'_corrompido')),'{bad');
assert.deepStrictEqual(errs,[]);console.log('ok');await b.close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
