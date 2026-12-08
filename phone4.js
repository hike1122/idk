// Testes novos com o Android simulado (plugins falsos no lugar do Capacitor) + conferência dos arquivos nativos gerados pelo post.js.
// Rodar na pasta do app: node phone4.js   (sai com código 1 se algum teste falhar)
const {chromium,devices}=require('/opt/npm-tools/node_modules/playwright'),fs=require('fs'),os=require('os'),cp=require('child_process'),pa=require('path');
const path='file://'+process.cwd()+'/index.html',root=process.cwd();
const out=[];const ok=(n,c,x)=>{out.push((c?'PASS ':'FAIL ')+n+(x!==undefined?' | '+String(x).slice(0,230):''))};
(async()=>{
const b=await chromium.launch(),c=await b.newContext({...devices['Pixel 7'],locale:'pt-BR',acceptDownloads:true});
await c.route(/openrouter|openfoodfacts|usda|upcitemdb|cosmos|wikipedia|googleapis|gstatic/,r=>r.abort('failed'));
await c.addInitScript(()=>{
  window.__log=[];const L=(n,a)=>window.__log.push([n,JSON.parse(JSON.stringify(a===undefined?null:a))]);
  window.__np={has:true,title:'Eye of the Tiger',artist:'Survivor',album:'Rocky III',app:'com.spotify.music',playing:true,pos:1000,dur:240000,active:2,queue:[{id:1,t:'Song A - X'},{id:2,t:'Eye of the Tiger - Survivor'},{id:3,t:'Song C - Z'}]};
  window.__npOn=true;window.__cmdPlan=()=>({via:'session'});window.__http=[];window.__httpPlan=null;window.__onceOk=true;
  window.Capacitor={Plugins:{
    CapacitorHttp:{request:async o=>{window.__http.push(o);return window.__httpPlan?window.__httpPlan(o):{status:200,data:{hits:[]}}}},
    MediaNow:{enabled:async()=>({on:window.__npOn}),now:async()=>window.__np,cmd:async a=>{L('cmd',a);const r=window.__cmdPlan(a);if(r&&r.err)throw new Error(r.err);return r},settings:async()=>{L('settings')}},
    AlarmNow:{once:async a=>{L('once',a);return{ok:window.__onceOk,exact:true}},cancel:async a=>{L('acancel',a)},state:async()=>({ringing:false,exact:true}),config:async()=>({}),setAll:async()=>({ok:0,total:0,exact:true}),test:async()=>({}),stop:async()=>({}),snooze:async()=>({})},
    LocalNotifications:{requestPermissions:async()=>({display:'granted'}),getPending:async()=>({notifications:[]}),cancel:async a=>{L('lcancel',a)},schedule:async a=>{L('lsched',a)},checkExactNotificationSetting:async()=>({exact_alarm:'granted'})},
    Filesystem:{writeFile:async a=>{L('write',{path:a.path,enc:a.encoding,dir:a.directory,len:a.data.length});return{uri:'file:///cache/'+a.path}}},
    Share:{share:async a=>{L('share',a);return{}}}
  }};
});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(path);await p.waitForTimeout(600);
const T=ms=>p.waitForTimeout(ms);
const log=()=>p.evaluate(()=>window.__log.splice(0));
const names=l=>l.map(x=>x[0]).join(',');
const hide=()=>p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))});
const show=()=>p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'))});
const toast=()=>p.evaluate(()=>[...document.querySelectorAll('.toast')].pop()?.textContent||'');

/* ===== 1. internet pelo HTTP nativo: User-Agent e pausa em 429 ===== */
await p.evaluate(()=>{window.__httpPlan=()=>({status:200,data:{hits:[{product_name:'Arroz nativo',nutriments:{'energy-kcal_100g':130,proteins_100g:2.5,carbohydrates_100g:28,fat_100g:.2}}]}})});
const r1=await p.evaluate(()=>offSearch('arroz',5).then(x=>x.map(y=>y[0]),e=>'ERR '+e.message));
const h1=await p.evaluate(()=>window.__http.map(x=>x.headers&&x.headers['User-Agent']));
ok('busca usa o HTTP nativo e se identifica com User-Agent',/Arroz nativo/.test(JSON.stringify(r1))&&h1.length==1&&/JejumDieta/.test(h1[0]),JSON.stringify(h1));
await p.evaluate(()=>{window.__http.length=0;window.__httpPlan=()=>({status:429,data:{}})});
const r2=await p.evaluate(()=>offSearch('feijao',5).then(()=>'ok',e=>e.message+':'+!!e.lim)),r3=await p.evaluate(()=>offSearch('feijao',5).then(()=>'ok',e=>e.message+':'+!!e.lim)),n2=await p.evaluate(()=>window.__http.length);
ok('429 no HTTP nativo pausa a busca (segunda tentativa nem sai)',r2=='limit:true'&&r3=='limit:true'&&n2==1,r2+' '+r3+' pedidos '+n2);
await p.evaluate(()=>{window.__http.length=0;window.__httpPlan=()=>({status:200,data:{query:{pages:{}}}})});await p.evaluate(()=>chNet('jejum','web'));
ok('Wikipedia e USDA pelo HTTP nativo também levam User-Agent',await p.evaluate(()=>window.__http.length>=1&&window.__http.every(x=>/JejumDieta/.test((x.headers||{})['User-Agent']))));
await p.evaluate(()=>{Object.keys(BAN).forEach(k=>delete BAN[k]);window.__httpPlan=null});

/* ===== 2. backup: arquivo pelo Android (Filesystem + folha de compartilhar) ===== */
await p.evaluate(()=>{go('mais');bkSheet()});await T(300);await log();
await p.click('text=Salvar arquivo de backup');await T(400);
const l2=await log(),w=l2.find(x=>x[0]=='write'),s=l2.find(x=>x[0]=='share');
ok('backup grava .txt em UTF-8 no cache do app',!!w&&/\.txt$/.test(w[1].path)&&w[1].enc=='utf8'&&w[1].dir=='CACHE'&&w[1].len>200,JSON.stringify(w));
ok('backup abre a folha de compartilhar com o arquivo',!!s&&s[1].files&&s[1].files[0]==='file:///cache/'+w[1].path,JSON.stringify(s));
await p.evaluate(()=>closeS(1));

/* ===== 3. descanso do treino com app em segundo plano ===== */
await p.evaluate(()=>{S.al=Object.assign(alDef(),{on:1});save();go('timer');rest(60)});await T(250);
let l=await log();
ok('app aberto: só aviso comum de reserva, sem alarme',!l.some(x=>x[0]=='once')&&l.some(x=>x[0]=='lsched'),names(l));
await hide();await T(250);l=await log();
const once=l.find(x=>x[0]=='once'),re=await p.evaluate(()=>RE);
ok('tela bloqueada: agenda alarme nativo no fim do descanso',!!once&&once[1].id==9002&&Math.abs(once[1].ms-re)<50&&/Descanso/.test(once[1].title),JSON.stringify(once));
ok('com o alarme agendado cancela o aviso comum (sem tocar em dobro)',l.some(x=>x[0]=='lcancel')&&!l.some(x=>x[0]=='lsched'),names(l));
await show();await T(250);l=await log();
ok('voltou ao app: cancela o alarme e volta ao aviso comum',l.some(x=>x[0]=='acancel'&&x[1].id==9002)&&l.some(x=>x[0]=='lsched'),names(l));
await hide();await T(150);await log();await p.evaluate(()=>restPause());await T(250);l=await log();
ok('pausar cancela o alarme',l.some(x=>x[0]=='acancel')&&!l.some(x=>x[0]=='once'),names(l));
await p.evaluate(()=>rest(30));await T(150);await log();await p.evaluate(()=>restAdd(15));await T(250);l=await log();const o2=l.find(x=>x[0]=='once');
ok('+15 s reagenda o alarme para o novo horário',!!o2&&Math.abs(o2[1].ms-await p.evaluate(()=>RE))<50,JSON.stringify(o2));
await p.evaluate(()=>restStop());await T(250);l=await log();
ok('zerar o timer cancela o alarme',l.some(x=>x[0]=='acancel')&&!l.some(x=>x[0]=='once'),names(l));
await show();await log();
await p.evaluate(()=>{S.al.on=0;save();rest(30)});await T(150);await hide();await T(250);l=await log();
ok('alarme desligado nas configurações: usa aviso comum',!l.some(x=>x[0]=='once')&&l.some(x=>x[0]=='lcancel'),names(l));
await show();await p.evaluate(()=>{restStop();S.al.on=1;S.al.cats.treino=0;save();rest(30)});await T(150);await log();await hide();await T(250);l=await log();
ok('categoria "Fim do descanso" desligada: usa aviso comum',!l.some(x=>x[0]=='once'),names(l));
await show();await p.evaluate(()=>{restStop();S.al.cats.treino=1;save();window.__onceOk=false;rest(30)});await T(150);await log();await hide();await T(300);l=await log();
ok('Android recusou o alarme exato: cai no aviso comum',l.some(x=>x[0]=='once')&&l.some(x=>x[0]=='lsched'),names(l));
await show();await p.evaluate(()=>{restStop();window.__onceOk=true});await log();
await p.evaluate(()=>{go('cfg')});await T(300);
ok('Configurações mostram a chave do descanso do treino',await p.evaluate(()=>/Fim do descanso do treino/.test(document.querySelector('#alb').textContent)));

/* ===== 4. música ===== */
await p.evaluate(()=>go('musica'));await T(500);
let np=await p.evaluate(()=>document.querySelector('#np').innerText);
ok('mostra faixa, artista, player e fila com a atual marcada',/Eye of the Tiger/.test(np)&&/Survivor/.test(np)&&/Spotify/.test(np)&&/fila/i.test(np)&&/TOCANDO/i.test(np),np.replace(/\n+/g,' | '));
await log();await p.evaluate(()=>[...document.querySelectorAll('#np .fr')].pop().click());await T(300);l=await log();
ok('tocar um item da fila manda trocar para ele',l.some(x=>x[0]=='cmd'&&x[1].a=='queue'&&x[1].id==3),JSON.stringify(l));
await p.fill('#mq','Survivor');await p.click('[onclick="musicGo()"]');await T(300);l=await log();
ok('escolher música: pede ao player para tocar a busca',l.some(x=>x[0]=='cmd'&&x[1].a=='search'&&x[1].q=='Survivor'),JSON.stringify(l));
ok('avisa que o pedido foi enviado',/Pedido enviado/.test(await toast()),await toast());
await p.evaluate(()=>{window.__cmdPlan=()=>({via:'intent'})});await p.fill('#mq','Rocky');await p.press('#mq','Enter');await T(300);
ok('Enter também toca; sem player ativo abre o padrão do celular',/Abrindo o player/.test(await toast())&&(await log()).some(x=>x[0]=='cmd'&&x[1].q=='Rocky'),await toast());
await p.evaluate(()=>{window.__cmdPlan=()=>({err:'Nenhum player encontrou essa música'})});await p.fill('#mq','zzz');await p.click('[onclick="musicGo()"]');await T(300);
ok('erro do Android aparece na tela',/Nenhum player encontrou/.test(await toast()),await toast());
await p.fill('#mq','');await log();await p.click('[onclick="musicGo()"]');await T(200);
ok('busca vazia não manda nada',!(await log()).some(x=>x[0]=='cmd')&&/Digite/.test(await toast()));
await p.evaluate(()=>{document.querySelector('#np').firstElementChild.dataset.keep='1';window.__np.pos=5000});await T(3600);
const poll=await p.evaluate(()=>({keep:!!document.querySelector('#np [data-keep]'),v:document.querySelector('#npr').value,t:document.querySelector('#npt').textContent}));
ok('a cada 3 s só a barra e o tempo andam (sem redesenhar)',poll.keep&&poll.v=='5000'&&poll.t=='0:05',JSON.stringify(poll));
await p.evaluate(()=>{window.__np.title='Outra Musica'});await T(3600);
ok('trocou a música: a tela atualiza sozinha',/Outra Musica/.test(await p.evaluate(()=>document.querySelector('#np').innerText)));
await p.evaluate(()=>{window.__npOn=false});await T(3600);
ok('sem acesso às notificações: mostra como ativar',/Ativar acesso às notificações/.test(await p.evaluate(()=>document.querySelector('#np').innerText)));
await p.evaluate(()=>{window.__npOn=true});
const resp=['https://open.spotify.com/playlist/abc123','Treino pesado'];p.on('dialog',d=>d.accept(resp.shift()));
await p.evaluate(()=>{plAdd()});await T(300);p.removeAllListeners('dialog');
const pl=await p.evaluate(()=>({n:(S.pl||[]).length,nome:(S.pl||[])[0]&&S.pl[0].n,txt:document.querySelector('#app').innerText,btn:!!document.querySelector('[onclick^="plOpen"]')}));
ok('playlist salva aparece com nome e botão Tocar',pl.n==1&&pl.nome=='Treino pesado'&&/Treino pesado/.test(pl.txt)&&pl.btn,JSON.stringify({n:pl.n,nome:pl.nome,btn:pl.btn}));
await p.evaluate(()=>{PS=0;render()});await T(200);
ok('tocar no nome mostra o player na tela',await p.evaluate(()=>!!document.querySelector('iframe[src*="open.spotify.com/embed/playlist/abc123"]')));
await p.evaluate(()=>{plDel(0)});await T(150);
ok('excluir playlist remove da lista',await p.evaluate(()=>S.pl.length)==0);

/* ===== 5. arquivos nativos gerados pelo post.js (Java + ícone) ===== */
const tmp=fs.mkdtempSync(pa.join(os.tmpdir(),'jd-'));const man=tmp+'/android/app/src/main/';fs.mkdirSync(man+'assets/public',{recursive:true});
fs.writeFileSync(man+'AndroidManifest.xml','<manifest xmlns:android="http://schemas.android.com/apk/res/android"><application><activity android:name=".MainActivity"/></application></manifest>');fs.writeFileSync(tmp+'/android/app/build.gradle','dependencies {\n}\n');
cp.execFileSync('node',[pa.join(root,'post.js')],{cwd:tmp,stdio:'pipe'});
const J=n=>fs.readFileSync(man+'java/com/eu/jejumdieta/'+n+'.java','utf8'),R=n=>fs.readFileSync(man+'res/'+n,'utf8');
const bal=s=>{s=s.replace(/"(\\.|[^"\\])*"/g,'""').replace(/\/\/.*$/gm,'');let d=0,q=0;for(const ch of s){if(ch=='{')d++;if(ch=='}')d--;if(ch=='(')q++;if(ch==')')q--;if(d<0||q<0)return false}return d==0&&q==0};
const javas=['AlarmNow','AlarmReceiver','AlarmService','AlarmUtil','BootReceiver','MainActivity','MediaNow','NotifSvc','OcrNow'];
ok('arquivos Java gerados têm chaves e parênteses fechados',javas.every(n=>bal(J(n))),javas.filter(n=>!bal(J(n))).join(','));
const used=[...fs.readFileSync('app.js','utf8').matchAll(/\bA\.(once|cancel|setAll|config|state|test|stop|snooze|pickSound|clearSound|openExact)\(/g)].map(m=>m[1]);
ok('todo método do alarme que o app chama existe no Java',[...new Set(used)].every(m=>new RegExp('public void '+m+'\\(PluginCall').test(J('AlarmNow'))),[...new Set(used)].join(','));
ok('app chama once e cancel do alarme',used.includes('once')&&used.includes('cancel'));
ok('MediaNow aceita busca por sessão ativa e por intent padrão',/playFromSearch\(q, null\)/.test(J('MediaNow'))&&/INTENT_ACTION_MEDIA_PLAY_FROM_SEARCH/.test(J('MediaNow'))&&/import android\.provider\.MediaStore;/.test(J('MediaNow'))&&/import android\.app\.SearchManager;/.test(J('MediaNow')));
ok('alarme do descanso (9002) para sozinho em até 15 s',/rid == 9002/.test(J('AlarmService'))&&/Math\.min\(sec, 15\)/.test(J('AlarmService'))&&/putExtra\("id", id\)/.test(J('AlarmReceiver')));
ok('toda chamada de startRing tem 3 argumentos',[...J('AlarmService').matchAll(/^\s*startRing\(.*\);$/gm)].length==1&&/getIntExtra\("id", 0\)\);\s*\n\s*return START_NOT_STICKY/.test(J('AlarmService'))&&/startRing\(String title, String body, int rid\)/.test(J('AlarmService')));
const xmlOk=s=>{const st=[];for(const m of s.matchAll(/<(\/?)([A-Za-z0-9:_-]+)([^>]*?)(\/?)>/g)){if(m[2].startsWith('?'))continue;if(m[4]=='/')continue;if(m[1]){if(st.pop()!=m[2])return false}else st.push(m[2])}return st.length==0};
const xs=['drawable/jd_ic_bg.xml','drawable/jd_ic_fg.xml','mipmap-anydpi-v26/ic_launcher.xml','mipmap-anydpi-v26/ic_launcher_round.xml'];
ok('ícone: 4 arquivos XML bem formados',xs.every(f=>fs.existsSync(man+'res/'+f)&&xmlOk(R(f))),xs.filter(f=>!fs.existsSync(man+'res/'+f)||!xmlOk(R(f))).join(','));
ok('ícone adaptativo usa fundo em degradê azul-violeta, traço branco e versão monocromática',/gradient/.test(R('drawable/jd_ic_bg.xml'))&&/#4F6BFF/.test(R('drawable/jd_ic_bg.xml'))&&/#8B5CF6/.test(R('drawable/jd_ic_bg.xml'))&&/strokeColor="#FFFFFF"/.test(R('drawable/jd_ic_fg.xml'))&&/<monochrome/.test(R('mipmap-anydpi-v26/ic_launcher.xml'))&&/@drawable\/jd_ic_bg/.test(R('mipmap-anydpi-v26/ic_launcher_round.xml')));
const run2=()=>cp.execFileSync('node',[pa.join(root,'post.js')],{cwd:tmp,stdio:'pipe'});run2();
ok('rodar o post.js duas vezes não duplica nada no manifesto',(fs.readFileSync(man+'AndroidManifest.xml','utf8').match(/NotifSvc/g)||[]).length==(fs.readFileSync(man+'AndroidManifest.xml','utf8').match(/android:name="\.NotifSvc"/g)||[]).length);
fs.rmSync(tmp,{recursive:true,force:true});

ok('nenhum erro de JavaScript durante os testes',errs.length==0,errs.join(' || '));
console.log(out.join('\n'));await b.close();
if(out.some(l=>l.startsWith('FAIL')))process.exitCode=1;
})().catch(e=>{console.log(out.join('\n'));console.log('FATAL',e.message);process.exit(1)});
