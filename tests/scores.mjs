// Checks that best scores survive reloads, closed tabs and stale tabs.
// Needs Chrome or Edge, and the server running: node tools/serve.mjs
import {spawn} from 'child_process';import fs from 'fs';
import os from 'os';import path from 'path';
const OUT=fs.mkdtempSync(path.join(os.tmpdir(),'circlerest-test-')).replace(/\\/g,'/')+'/';console.log('output in',OUT);
const D=OUT;const base=process.argv[2]||'http://127.0.0.1:8137/';
const exe=['/usr/bin/chromium','C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const zz=ms=>new Promise(r=>setTimeout(r,ms));const c=spawn(exe,['--headless=new','--remote-debugging-port=9391','--user-data-dir='+D+'prof-hs'+Date.now(),'about:blank']);
const H='http://127.0.0.1:9391/json';let fail=0;const ok=(n,v,x='')=>{console.log(v?'PASS':'FAIL',n,x);if(!v)fail=1};
async function tab(){const t=await(await fetch(H+'/new?about:blank',{method:'PUT'})).json();const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const w={},errs=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id)w[m.id]?.(m);else if(m.method=='Runtime.exceptionThrown')errs.push(m.params.exceptionDetails.text)};
 const s=(method,params={})=>new Promise(r=>{w[++id]=r;ws.send(JSON.stringify({id,method,params}))});await s('Page.enable');await s('Runtime.enable');
 const ev=async x=>(await s('Runtime.evaluate',{expression:x,returnByValue:true})).result.result.value;
 const ready=async()=>{await zz(300);for(let i=0;i<60&&!await ev('document.readyState=="complete"&&!!window.circlerest?.S.world');i++)await zz(250);await zz(300)};const go=async()=>{await s('Page.navigate',{url:base});await ready()};await go();return{s,ev,go,ready,errs,play:n=>ev(`document.getElementById('play').click();circlerest.S.score=${n};circlerest.S.mode`)}}
try{for(let i=0;i<40;i++){await zz(200);try{await fetch(H);break}catch{}}
 const best=t=>t.ev('circlerest.S.best+"/"+document.getElementById("best").textContent');
 let a=await tab();ok('starts at 0',await best(a)=='0/0');await a.play(500);await zz(200);await a.s('Page.reload');await a.ready();let b=await best(a);ok('refresh mid-run keeps score',parseInt(b)>=500,b);
 let t2=await tab();await t2.play(1500);await zz(200);t2.s('Page.close');await zz(700);await a.s('Page.reload');await a.ready();b=await best(a);ok('closed tab mid-run keeps score',parseInt(b)>=1500,b);
 const low=await tab();const hi=await tab();await hi.play(3000);await zz(200);hi.s('Page.close');await zz(700);await low.s('Page.reload');await low.ready();b=await best(low);await a.s('Page.reload');await a.ready();ok('stale tab does not lower best',parseInt(b)>=3000&&parseInt(await best(a))>=3000,b);
 await a.s('Page.bringToFront');await zz(300); await a.ev(`document.getElementById('play').click();circlerest.S.score=9000;circlerest.S.p.inv=0;dispatchEvent(new Event('pagehide'))`);await a.ev(`circlerest.S.mode='dying';circlerest.S.dying=0.99`);await zz(400);b=await a.ev('document.getElementById("final-best").textContent');ok('game over still says new best',/9,0\d\d new/.test(b),b);
 ok('no page errors',!a.errs.length&&!low.errs.length);
}finally{c.kill()}process.exit(fail)
