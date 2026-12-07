import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
const run=(cmd,args,cwd)=>{const r=spawnSync(cmd,args,{cwd,stdio:'inherit'});if(r.status!==0)throw Error(cmd+' failed: '+cwd);};
fs.rmSync('site',{recursive:true,force:true});fs.mkdirSync('site');
fs.copyFileSync('cloud/adapter.js','site/gemini-adapter.js');
const apps=[];const failures=[];
for(const name of fs.readdirSync('src')){
  const dir=path.resolve('src',name);if(!fs.existsSync(path.join(dir,'package.json'))||!fs.existsSync(path.join(dir,'index.html')))continue;
  try{
    const pkg=JSON.parse(fs.readFileSync(path.join(dir,'package.json')));if(!pkg.scripts?.build)throw Error('No build script');
    run('npm',[fs.existsSync(path.join(dir,'package-lock.json'))?'ci':'install','--no-audit','--no-fund'],dir);
    run('npx',['--no-install','vite','build','--base',`/${name}/`,'--outDir',path.resolve('site',name)],dir);
    const html=path.resolve('site',name,'index.html');fs.writeFileSync(html,fs.readFileSync(html,'utf8').replace(/<head[^>]*>/i,m=>m+'<script src="/gemini-adapter.js"></script>'));apps.push(name);
  }catch(e){failures.push(name);console.error(e);}
}
fs.writeFileSync('site/index.html','<!doctype html><meta charset="utf-8"><title>Everything Gemini</title><h1>Everything Gemini (experimental)</h1>'+apps.map(n=>`<p><a href="/${n}/">${n}</a></p>`).join('')+'<p>Failed: '+failures.join(', ')+'</p>');
if(!apps.length||failures.length)throw Error('Build failures: '+failures.join(', '));
