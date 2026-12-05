// Falha se sobrar emoji nos arquivos do app ou se o app.js tiver erro de sintaxe.
const fs=require('fs'),cp=require('child_process'),re=/\p{Extended_Pictographic}|[\u2700-\u27BF\u2B50\u25B6\u25AE\uFE0F]/u;
for(const f of['app.js','index.html','style.css'])if(re.test(fs.readFileSync(f,'utf8')))throw new Error('emoji em '+f);
cp.execFileSync('node',['--check','app.js']);console.log('ok');
