// node phone10.js (menu +, anéis, navegação)
const {chromium,devices}=require('/opt/npm-tools/node_modules/playwright'),assert=require('assert');
(async()=>{const b=await chromium.launch(),p=await(await b.newContext({...devices['Pixel 7'],locale:'pt-BR'})).newPage(),e=[];p.on('pageerror',x=>e.push(x.message));
await p.goto('file://'+process.cwd()+'/index.html');await p.waitForTimeout(400);
await p.click('nav >> text=Diário');assert.equal(await p.locator('.tri .ring').count(),3);await p.screenshot({path:'d.png'});
await p.click('nav .add');assert.equal(await p.locator('.tiles button').count(),3);await p.screenshot({path:'a.png'});
await p.click('text=Buscar alimento');await p.waitForSelector('#fnm');
await p.evaluate(()=>{closeS();go('mais')});for(const t of['Treino','Chat'])assert(await p.locator('#app .li',{hasText:t}).count());
await p.click('nav >> text=Explorar');await p.click('.xt >> text=Relatório');assert.equal(await p.evaluate(()=>tab),'resumo');
assert.deepStrictEqual(e,[]);console.log('ok');await b.close()})().catch(x=>{console.log('FAIL',x.message);process.exit(1)});
