import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>readFileSync(join(root,p),'utf8');
const paths=read('src/order.txt').trim().split(/\r?\n/);
if(paths[0]!=='src/head.html'||paths.at(-1)!=='src/tail.html'||new Set(paths).size!==paths.length||paths.some(p=>!/^src\/[a-zA-Z0-9._-]+\.(js|html)$/.test(p)))throw Error('Invalid source order');
const output=paths.map(read).join('');
const start=output.indexOf('<script>',output.indexOf('<script src="pwa.js">'))+8,end=output.lastIndexOf('</script>');
if(start<8||end<=start)throw Error('Inline script boundary missing');
const dir=mkdtempSync(join(tmpdir(),'pattern-build-'));
try {
 const script=join(dir,'app.js');writeFileSync(script,output.slice(start,end));
 for(const p of [script,join(root,'pwa.js'),join(root,'sw.js')]){
   const r=spawnSync(process.execPath,['--check',p],{encoding:'utf8'});if(r.status!==0)throw Error(r.stderr||'syntax check failed');
 }
} finally {rmSync(dir,{recursive:true,force:true});}
if(process.argv.includes('--check')){if(read('index.html')!==output)throw Error('index.html stale; run node dev/build.mjs');}
else writeFileSync(join(root,'index.html'),output);
console.log('Build OK:',paths.length,'parts;',Buffer.byteLength(output),'bytes');
