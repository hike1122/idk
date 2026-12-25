// Run in the app folder: node phone7.js (rest alarm with screen off, music bar, AI key file)
const {chromium}=require('/opt/npm-tools/node_modules/playwright'),assert=require('assert'),fs=require('fs');
(async()=>{
assert(/keys\.js.*app\.js/.test(fs.readFileSync('index.html','utf8')),'index.html must load keys.js first');
const b=await chromium.launch(),p=await b.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.JD_KEYS=['sk-or-test-1234567890'];window.__a=[];window.__pos=1000;window.Capacitor={Plugins:{
AlarmNow:{once:async a=>{__a.push('once '+a.id);return{ok:true}},cancel:async a=>{__a.push('cancel '+a.id)},state:async()=>({}),setAll:async()=>({})},
LocalNotifications:{cancel:async()=>{},schedule:async()=>{__a.push('notif')},requestPermissions:async()=>({}),getPending:async()=>({notifications:[]})},
MediaNow:{enabled:async()=>({on:true}),now:async()=>({has:true,title:'T',dur:200000,pos:__pos,playing:true}),cmd:async()=>({})}}}});
await p.goto('file://'+process.cwd()+'/index.html');await p.waitForTimeout(300);
assert(await p.evaluate(()=>aiOn()),'AI should be on with a build key');
const hide=h=>p.evaluate(h=>{__a.length=0;Object.defineProperty(document,'hidden',{configurable:true,get:()=>h});document.dispatchEvent(new Event('visibilitychange'))},h);
await p.evaluate(()=>rest(60));await hide(true);await p.waitForTimeout(200);
assert((await p.evaluate(()=>__a)).includes('once 9002'),'no native alarm when locked');
await hide(false);await p.waitForTimeout(200);const a=await p.evaluate(()=>__a);assert(a.includes('cancel 9002')&&a.includes('notif'),'alarm not cancelled on return');
await p.evaluate(()=>go('musica'));await p.waitForTimeout(300);await p.evaluate(()=>{document.querySelector('#npr').dataset.keep=1;__pos=5000});await p.waitForTimeout(1500);
assert.deepStrictEqual(await p.evaluate(()=>[npr.value,npt.textContent,npr.dataset.keep]),['5000','0:05','1']);
assert.deepStrictEqual(errs,[]);console.log('ok');await b.close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
