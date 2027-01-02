// Run in the app folder: node phone9.js (midnight rollover, restore safety, invalid numbers)
const {chromium}=require('/opt/npm-tools/node_modules/playwright'),assert=require('assert');
(async()=>{const b=await chromium.launch(),p=await b.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
let yes=false;p.on('dialog',d=>yes?d.accept():d.dismiss());
await p.clock.install({time:new Date(2026,11,31,23,59)});await p.goto('file://'+process.cwd()+'/index.html');
await p.clock.runFor(120000);assert.equal(await p.evaluate(()=>D),'2027-01-01','day did not roll');
await p.evaluate(()=>{S.water_probe=1;bkSheet();bkt.value='{"days":{},"p":null}';bkRestore()});
assert.equal(await p.evaluate(()=>S.water_probe),1,'restored without consent');
yes=true;await p.evaluate(()=>{bkRestore();go('metas')});assert(await p.evaluate(()=>S.p.w>0&&!S.water_probe),'bad restore');
await p.evaluate(()=>{go('ajustes');const i=document.querySelector('[onchange*="S.p.w="]');i.value='';i.onchange()});
assert(await p.evaluate(()=>S.p.w>0),'empty weight saved');
await p.evaluate(()=>{F={id:1,name:'x',gr:-5,v:Array(10).fill(0),meal:'Almoço'};addF()});
assert.equal(await p.evaluate(()=>day().food.length),0,'negative grams saved');
assert.deepStrictEqual(errs,[]);console.log('ok');await b.close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
// acessibilidade: diálogo, Escape, nomes dos botões
(async()=>{const b=await chromium.launch(),p=await b.newPage();await p.goto('file://'+process.cwd()+'/index.html');
await p.evaluate(()=>go('dieta'));assert.equal(await p.getAttribute('[onclick="dd(-1)"]','aria-label'),'Dia anterior');
await p.evaluate(()=>sheet('<h2>x</h2>'));assert.equal(await p.evaluate(()=>document.activeElement.getAttribute('role')),'dialog');
await p.keyboard.press('Escape');assert.equal(await p.$('.sheet'),null);console.log('a11y ok');await b.close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
// teclado, fundo inerte e apagar tudo
(async()=>{const b=await chromium.launch(),p=await b.newPage();p.on('dialog',d=>d.accept());await p.goto('file://'+process.cwd()+'/index.html');
await p.evaluate(()=>{go('dieta');window.__k=0;const d=document.createElement('div');d.setAttribute('onclick','__k++');d.textContent='k';app.append(d);kb(app);d.focus()});
await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>__k),1);
await p.evaluate(()=>bkSheet());assert(await p.evaluate(()=>app.inert));await p.keyboard.press('Escape');assert(!await p.evaluate(()=>app.inert));
await p.evaluate(()=>{S.water_probe=1;save();bkSheet()});await p.click('[onclick="wipe()"]');await p.waitForTimeout(800);
assert(!await p.evaluate(()=>S.water_probe),'data not wiped');console.log('kb+wipe ok');await b.close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
// excluir pede confirmação, toque fora não perde digitação, limite de valor
(async()=>{const b=await chromium.launch(),p=await b.newPage();let n=0;p.on('dialog',d=>{n++;d.dismiss()});await p.goto('file://'+process.cwd()+'/index.html');
await p.evaluate(()=>{day().food=[{id:1,name:'x',gr:1,v:Array(10).fill(0),meal:'Almoço'}];F=day().food[0];delF()});assert.equal(await p.evaluate(()=>day().food.length),1);
await p.evaluate(()=>sheet('<input id=zz>'));await p.fill('#zz','a');await p.mouse.click(5,5);assert(await p.$('.sheet')&&n==2,'typed data lost');
await p.evaluate(()=>{closeS();F={id:2,name:'y',gr:999999,v:Array(10).fill(0),meal:'Almoço'};addF()});assert.equal(await p.evaluate(()=>day().food.length),1);
console.log('guards ok');await b.close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
