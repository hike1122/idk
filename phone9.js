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
