// Puts the game in a page on another site, using the example in README.md as it stands, and plays it with real key presses.
// Needs Chrome or Edge, and the server running: node tools/serve.mjs
import {spawn} from 'child_process';import fs from 'fs';
import os from 'os';import path from 'path';
const OUT=fs.mkdtempSync(path.join(os.tmpdir(),'circlerest-test-')).replace(/\\/g,'/')+'/';console.log('output in',OUT);
const base=process.argv[2]||'http://127.0.0.1:8137/',around=base.replace('127.0.0.1','localhost')+'nothing-here';   // the same server by another name is another site
const exe=['/usr/bin/chromium','C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const example=fs.readFileSync(new URL('../README.md',import.meta.url),'utf8').match(/<iframe[\s\S]*?<\/script>/)[0].replace('https://sampanes.github.io/circlerest/',base);
const zz=ms=>new Promise(r=>setTimeout(r,ms));let fail=0;const ok=(n,v,x='')=>{console.log(v?'PASS':'FAIL',n,x);if(!v)fail=1};
const c=spawn(exe,['--headless=new','--site-per-process','--remote-debugging-port=9398','--user-data-dir='+OUT+'prof','about:blank']);
try{
 let t;for(let i=0;i<50&&!t;i++){await zz(200);try{t=(await(await fetch('http://127.0.0.1:9398/json')).json()).find(x=>x.type=='page')}catch{}}
 const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
 let id=0,frame=null;const q={},errs=[];                                         // frame: the session that can see inside the game, or null when it is closed
 const s=(method,params={},sessionId)=>new Promise(r=>{q[++id]=r;ws.send(JSON.stringify({id,method,params,sessionId}))});
 ws.onmessage=e=>{const m=JSON.parse(e.data),p=m.params;if(m.id)q[m.id](m);else if(m.method=='Runtime.exceptionThrown')errs.push(JSON.stringify(p).slice(0,300));
  else if(m.method=='Target.attachedToTarget'&&p.targetInfo.type=='iframe'){frame=p.sessionId;s('Runtime.enable',{},frame)}else if(m.method=='Target.detachedFromTarget'&&p.sessionId==frame)frame=null};
 await s('Page.enable');await s('Runtime.enable');await s('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:false,flatten:true});
 const ev=async(x,where)=>{const r=await s('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true},where);return r.error?'closed':r.result.exceptionDetails?'ERR '+r.result.exceptionDetails.exception?.description:r.result.result.value};
 const game=x=>frame?ev(x,frame):Promise.resolve('closed'),mode=()=>game('circlerest.S.mode'),txt=i=>game(`document.getElementById('${i}').textContent`);
 const until=async(f,ms=4000)=>{for(const end=Date.now()+ms;Date.now()<end;await zz(40))if(await f())return true;return false};
 const KEY={Escape:['Escape',27],Enter:['Enter',13,'\r'],KeyP:['p',80,'p'],Digit1:['1',49,'1']};
 const press=async code=>{const[key,vk,text]=KEY[code],k={key,code,windowsVirtualKeyCode:vk};await s('Input.dispatchKeyEvent',{type:text?'keyDown':'rawKeyDown',text,...k});await s('Input.dispatchKeyEvent',{type:'keyUp',...k});await zz(120)};
 const inside=()=>ev(`!!document.querySelector('iframe')`),left=()=>until(async()=>!await inside(),1500);
 const open=async(html=example)=>{await s('Page.navigate',{url:around});await zz(150);
  for(const type of['mousePressed','mouseReleased'])await s('Input.dispatchMouseEvent',{type,x:9,y:9,button:'left',clickCount:1});               // whoever opens the game has been using the page around it
  await ev(`document.open();document.write(${JSON.stringify(html)});document.close()`);return until(async()=>await game('!!window.circlerest?.S.world')===true)};
 const play=async()=>{await press(await mode()=='paused'?'KeyP':'Enter');await game('circlerest.S.p.inv=99')};

 ok('the README example opens the game',await open()&&await mode()=='title');
 await play();ok('and hands it the keyboard',await mode()=='playing');
 ok('the address still says embed once a run has begun',await game(`new URLSearchParams(location.search).has('embed')`)===true,await game('location.search'));
 await game('circlerest.S.score=4321');
 await press('Escape');ok('Esc pauses, and stays',await mode()=='paused'&&await inside());
 await press('Escape');ok('Esc again leaves',await left());
 await open();ok('the run was kept, paused',await mode()=='paused'&&await game('circlerest.S.score>=4321')===true,await txt('pause-say'));
 await play();ok('P plays on',await mode()=='playing');

 // where there is nothing to pause: one press asks, two leave
 const asks=async(name,at)=>{await press('Escape');ok('Esc '+name+' asks',await inside()&&await mode()==at&&await txt('toast')=='Press Esc again to leave.'&&await game(`document.getElementById('toast').classList.contains('is-on')`)===true)};
 await game('Object.assign(circlerest.S,{meter:999,pending:.01,form:1})');await until(async()=>await mode()=='choosing');
 await asks('on a power card','choosing');await zz(2300);await asks('on it much later, again,','choosing');
 await press('Escape');ok('Esc twice leaves from a power card',await left());
 await open();await play();ok('that card was kept',await until(async()=>await mode()=='choosing'));
 await zz(400);await press('Digit1');ok('and still deals a power',await mode()=='playing'&&await game('circlerest.S.powers.length')==1);
 await game(`import('/js/game/run.js').then(r=>{circlerest.S.p.inv=99;circlerest.S.score=3141592;r.reward()})`);
 await asks('on the Polygon card','victory');await press('Escape');ok('Esc twice leaves from the Polygon card',await left());
 await open();await play();ok('that choice was kept',await until(async()=>await mode()=='victory'),await txt('milestone'));
 await zz(750);await game(`document.getElementById('finish-run').click()`);await zz(600);await play();
 await game(`import('/js/game/run.js').then(r=>r.die())`);await asks('while being cornered','dying');await press('Escape');ok('Esc twice leaves while being cornered',await left());

 // the page around it closes the frame without a word
 await open();await play();await game('circlerest.S.score=8765');await ev(`document.querySelector('iframe').remove()`);
 await open();ok('a frame that is simply removed keeps the run too',await mode()=='paused'&&await game('circlerest.S.score>=8765')===true);

 // sharing in a page that does not allow the clipboard. Both ways to copy are stand-ins: a test must not touch the real one
 await game(`(()=>{window.__c=[];let yes=true;window.__no=()=>yes=false;Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw Error('not allowed')}}});
  document.execCommand=()=>{if(yes)__c.push(document.activeElement.value);return yes};const b=i=>document.getElementById(i).click();b('end-run');b('end-run')})()`);
 await game(`document.getElementById('share').focus();document.getElementById('share').click()`);await zz(150);
 ok('a refused clipboard still copies the link',/^http\S+\?arena=\d+&run=[\w-]+$/.test(await game('__c[0]'))&&(await txt('toast')).startsWith('Link copied'),await txt('toast'));
 ok('and leaves the keyboard where it was',await game(`document.activeElement.id=='share'&&!document.querySelector('textarea')`)===true);
 await game(`__no();document.getElementById('share').click()`);await zz(150);
 ok('if nothing works it says so, and the address stays',(await txt('toast')).includes('does not allow')&&await game(`new URLSearchParams(location.search).has('embed')`)===true,await txt('toast'));
 ok('no errors',!errs.length,errs.join());
}catch(e){ok('ran to the end',false,e.stack)}finally{c.kill()}process.exit(fail)
