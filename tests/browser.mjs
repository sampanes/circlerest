// Plays the finish, sharing, run links and late game at phone, small and PC sizes. Screenshots go to the temp folder it prints.
// Needs Chrome or Edge, and the server running: node tools/serve.mjs
import {spawn} from 'child_process';import fs from 'fs';
import os from 'os';import path from 'path';
const OUT=fs.mkdtempSync(path.join(os.tmpdir(),'circlerest-test-')).replace(/\\/g,'/')+'/';console.log('output in',OUT);
const D=OUT,base='http://127.0.0.1:8137/';
const exe=['/usr/bin/chromium','C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const zz=ms=>new Promise(r=>setTimeout(r,ms));let fail=0;const ok=(n,v,x='')=>{console.log(v?'PASS':'FAIL',n,x);if(!v)fail=1};
async function run(tag,port,w,h,mobile){const c=spawn(exe,['--headless=new','--remote-debugging-port='+port,'--user-data-dir='+D+'prof-sh'+port+Date.now(),'about:blank']);try{
 let t;for(let i=0;i<50&&!t;i++){await zz(200);try{t=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x=>x.type=='page')}catch{}}
 const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const q={},errs=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id)q[m.id](m);else if(m.method=='Runtime.exceptionThrown')errs.push(JSON.stringify(m.params).slice(0,300))};
 const s=(method,params={})=>new Promise(r=>{q[++id]=r;ws.send(JSON.stringify({id,method,params}))});await s('Page.enable');await s('Runtime.enable');
 await s('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile});if(mobile)await s('Emulation.setTouchEmulationEnabled',{enabled:true});
 await s('Page.addScriptToEvaluateOnNewDocument',{source:`if(location.host&&!localStorage["circlerest.v1"])localStorage["circlerest.v1"]=JSON.stringify({best:2718281,sound:false});window.__c=[];window.__s=[];window.__mode='ok';Object.defineProperty(navigator,'clipboard',{value:{writeText:async x=>{if(__mode=='noclip')throw Error('x');__c.push(x)}}});navigator.share=async x=>{if(__mode=='abort'){const e=Error('a');e.name='AbortError';throw e}if(__mode=='noshare')throw Error('n');__s.push(x)}`});
 const ev=async x=>{const r=await s('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});return r.result.exceptionDetails?'ERR '+r.result.exceptionDetails.exception?.description:r.result.result.value};
 const go=async u=>{await s('Page.navigate',{url:'about:blank'});await s('Page.navigate',{url:base+u});await zz(1800)};
 const share=async()=>{await ev(`document.getElementById('share').click()`);await zz(150)};
 const shot=async n=>fs.writeFileSync(D+n,Buffer.from((await s('Page.captureScreenshot')).result.data,'base64'));

 const txt=id=>ev(`document.getElementById('${id}').textContent`),click=id=>ev(`document.getElementById('${id}').click()`),mode=()=>ev('circlerest.S.mode');
 const LOG=`(()=>{const L=[];let t=0,sc=0;for(let i=0;i<34;i++){t+=17+i;sc+=9000+i*3100;L.push({what:i%9==7?0:i%9==8?100:i%11==10?1:3+i%21,t,score:sc})}return L})()`;
 const fin=async(score,extra='')=>{await ev(`Object.assign(circlerest.S,{t:1202.5,score:${score},topForm:24,form:20,log:${LOG}});circlerest.S.p.inv=9;${extra}`)};
 const inside=id=>ev(`(()=>{const b=document.getElementById('${id}').getBoundingClientRect(),c=document.querySelector('.cards .well').getBoundingClientRect(),R=c.width/2,cx=c.x+R,cy=c.y+R;return [[b.left,b.top],[b.right,b.top],[b.left,b.bottom],[b.right,b.bottom]].every(p=>Math.hypot(p[0]-cx,p[1]-cy)<=R+2)})()`);
 await go('');
 ok(tag+' fresh best and saved sound',await txt("best")=="0"&&await txt("sound")=="Sound off");await shot(tag+'-title.png');
 const clearBoss = async () => {
   await zz(400);
   ok(tag+' Polygon arrives',await ev('circlerest.S.boss?.sp.sides===8'));
   await shot(tag+'-boss.png');
   await ev(`(async()=>{
     const {update}=await import('/js/game/update.js'),{wave}=await import('/js/game/effects.js');
     const {S}=circlerest;
     S.bits.length=0;
     for(let i=0;i<6;i++){
       S.boss.safe=0; wave(1100,0.7,Infinity); S.waves.at(-1).r0=1100; update(.016);
     }
     for(let i=0;i<70&&S.mode==='playing';i++)update(.017);
   })()`);
   await zz(420);
   ok(tag+' the choice to stop comes first, and fits',await mode()==='victory'&&await inside('milestone')&&await inside('next-pi')&&await inside('continue-run')&&await inside('finish-run')&&await ev('circlerest.S.reward&&!circlerest.S.offers'),await txt('next-pi'));
   await shot(tag+'-victory.png');
   await click('finish-run');await click('continue-run');ok(tag+' a press meant for the Polygon decides nothing',await mode()==='victory');
   await zz(750);
 };
 const clearOf=sel=>ev(`(()=>{const b=document.getElementById('toast').getBoundingClientRect(),o=document.querySelector('${sel}').getBoundingClientRect();return b.right<=o.left||b.left>=o.right||b.bottom<=o.top||b.top>=o.bottom})()`);
 const offArena=()=>ev(`(()=>{const b=document.getElementById('toast').getBoundingClientRect(),c=document.querySelector('.cards .well').getBoundingClientRect(),R=c.width/2-8,cx=c.x+c.width/2,cy=c.y+c.height/2,nx=Math.max(b.left,Math.min(cx,b.right)),ny=Math.max(b.top,Math.min(cy,b.bottom));return b.width>40&&Math.hypot(nx-cx,ny-cy)>=R&&b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight&&getComputedStyle(document.getElementById('toast')).opacity>.5})()`);
 await click('play');await ev('circlerest.S.p.inv=9');
 for(const m of['New corners: Darters.','Streak 3. Auto-Slices on. Watch for evolutions every eighth pick.','Lost Richer roundness. Fill the rim to win one of 3 back. Streak of 14 over.']){
   await ev(`import('/js/ui/hud.js').then(h=>h.toast(${JSON.stringify(m)},9000))`);await zz(400);
   ok(tag+' the toast stays off the arena and the buttons',await offArena()&&await clearOf('.tools')&&await clearOf('#ripple'),m.length+' letters');
   if(m.length<30)await shot(tag+'-toast.png');else await shot(tag+'-toast-long.png');}
 await fin(3141592);await clearBoss();
 await click('continue-run');
 ok(tag+' then the prize, and it fits',await mode()==='choosing'&&await inside('opts')&&await txt('draft-form')=='Polygon rounded');
 await shot(tag+'-prize.png');
 await zz(400);await ev('circlerest.S.next.purple=true;circlerest.choose(1)');   // the staged score skipped the purple notice, which would take the toast
 ok(tag+' rolling on says what was earned',await mode()==='playing'&&(await txt('toast')).includes('earned')&&await ev('circlerest.S.relics.length===1&&circlerest.S.crowns===1'),await txt('toast'));
 ok(tag+' endless retains bonus',await ev('circlerest.S.build.counter===2&&circlerest.S.mode==="playing"'));
 await ev('circlerest.S.next.boss=0;circlerest.S.score=6283184');await clearBoss();await click('finish-run');await zz(100);
 ok(tag+' victorious total',await mode()==='over'&&await txt('verdict')==='you win'&&await txt('best')===await txt('final'));await shot(tag+'-over.png');
 for(const id of['again','replay','levels','share'])ok(tag+' '+id+' fits the circle',await inside(id));
 await click('share');await zz(150);const sh=await ev('__s.length?__s[0].url:__c[0]');ok(tag+' shares only the link',/^https?:\/\/\S+\?arena=\d+&run=[\w-]+$/.test(sh)&&await ev('__s.length?Object.keys(__s[0]).join()==="url":true'));console.log(tag,sh.length,sh);
 const url=sh.match(/\?arena=\S+/)[0];
 await click('levels');await zz(150);ok(tag+' level list',await mode()=='review'&&await ev('document.querySelectorAll("#run-list li").length')==36);ok(tag+' a win at the card counts that Polygon',(await txt('run-sum')).includes('Twice as Round'),await txt('run-sum'));const list=await ev('document.getElementById("run-list").innerText');ok(tag+' the list says which powers were won back',(list.match(/, won back/g)||[]).length==3);await shot(tag+'-levels.png');
 for(const id of['run-name','run-play','run-back'])ok(tag+' '+id+' fits',await inside(id));
 ok(tag+' list scrolls',await ev('(()=>{const l=document.getElementById("run-list");l.scrollTop=99;return l.scrollTop>0&&l.scrollWidth<=l.clientWidth})()'));
 await click('run-back');ok(tag+' back',await mode()=='over');
 const seed=await ev('circlerest.S.world.seed');
 await go(url);ok(tag+' link shows same run',await mode()=='review'&&await ev('document.getElementById("run-list").innerText')==list&&await ev('circlerest.S.world.seed')==seed,await txt('run-sum'));ok(tag+' no Back on a sent run',await ev('document.getElementById("run-back").hidden'));
 await click('run-play');ok(tag+' plays that arena',await mode()=='playing'&&await ev('circlerest.S.world.seed')==seed);
 const at=url.indexOf('run=')+12,bad=url.slice(0,at)+(url[at]=='A'?'B':'A')+url.slice(at+1);
 for(const[n,u]of[['edited',bad],['cut short',url.slice(0,-6)],['wrong arena',url.replace(/arena=\d+/,'arena=5')],['junk','?arena=5&run=%3Cb%3E']]){await go(u);ok(tag+' rejects '+n+' link',await mode()=='title'&&(await txt('toast')).includes('damaged'))}
 await go('?arena=12345&run=AQAEBAqsAgUUhAcAGfAVAw-4Fx7hKYiZ0a8B');ok(tag+' links from before still open',await mode()=='review'&&(await txt('run-sum')).startsWith('12,345'),await txt('run-sum'));
 await go('');await click('play');await ev("Object.assign(circlerest.S,{meter:999,pending:0.01,form:1})");await zz(500);ok(tag+' draft fits',await mode()=='choosing'&&await inside('draft-say')&&await inside('opts'));await shot(tag+'-draft.png');
 // a touch gets through twice: what the toast and the ladder promise, the card that gives one power back, and the card after it
 const HELD=`[{id:'moon',name:'Moon',text:'A moon circles you and rounds off corners.',mods:[['moons','add',1]]},{id:'pull',name:'Pull',text:'Roundness flies to you from far off.',mods:[['reach','set',240]]},{id:'worth',name:'Richer roundness',text:'The rim fills 35% faster.',mods:[['worth','mul',1.35]]}]`;
 await go('');await click('play');
 await ev(`(async()=>{const{hurt}=await import('/js/game/rules.js'),{rebuild}=await import('/js/game/run.js'),{S}=circlerest;S.powers=${HELD};S.form=3;rebuild();hurt();hurt();S.p.inv=9})()`);await zz(400);
 ok(tag+' a touch says what a full rim wins back, off the arena',(await txt('toast')).includes('Fill the rim to win one of 2 back')&&await offArena()&&await clearOf('.tools')&&await clearOf('#ripple'),await txt('toast'));
 ok(tag+' the ladder shows it on the next form',(await ev('document.getElementById("ladder").children[2].children[1].textContent'))=='back: 1 of 2'&&await ev('circlerest.S.form==1&&circlerest.S.fell&&circlerest.S.lost.length==2'),await ev('document.getElementById("ladder").innerText'));await shot(tag+'-fell.png');
 await ev('circlerest.S.form++;circlerest.S.pending=0.01');await zz(500);
 ok(tag+' the card to win one back fits, with a button for each',await mode()=='choosing'&&await txt('draft-form')=='Lost and found'&&await inside('draft-form')&&await inside('draft-say')&&await inside('opts')&&await ev('[...document.querySelectorAll("#opts .opt")].map(b=>b.hidden?"":b.querySelector("b").textContent).join()')=='Pull.,Richer roundness.,',await txt('draft-say'));await shot(tag+'-found.png');
 await ev('circlerest.choose(0)');await zz(100);
 ok(tag+' then the new power, on a card that says what came back',await mode()=='choosing'&&(await txt('draft-say'))=='Pull is back. Now choose a new power.'&&await inside('draft-form')&&await inside('draft-say')&&await inside('opts')&&await ev('document.querySelectorAll("#opts .opt:not([hidden])").length')==3&&await ev('circlerest.S.powers.length==2&&circlerest.S.form==3&&circlerest.S.lost.length==1'),await txt('draft-say'));await shot(tag+'-found-next.png');
 await ev('circlerest.choose(0)');ok(tag+' a press meant for the first card picks nothing on the second',await mode()=='choosing');
 await zz(400);await ev('circlerest.choose(0)');ok(tag+' two forms for the one rim',await mode()=='playing'&&await ev('circlerest.S.powers.length==3&&circlerest.S.form==3&&!circlerest.S.fell&&circlerest.S.lost.length==1'));
 const dry=`Object.assign(circlerest.S.build,{moons:6,ripple:1,reach:480,orbitR:100,orbitV:7,moonR:32,counter:4,rippleCd:1.6,rippleR:620,echo:2,reflex:1,worth:2.5,halo:4,grace:3.6,slim:.7});circlerest.S.p.inv=9;circlerest.S.pending=0.01`;
 await go('');await click('play');await ev(`Object.assign(circlerest.S,{streak:12,form:60,shields:12});${dry}`);await zz(500);
 ok(tag+' slice draft fits',await mode()=='choosing'&&await ev('circlerest.S.offers.map(o=>o.id).join()')=='pi,shield,blast'&&await inside('draft-say')&&await inside('opts'),await txt('draft-say'));await shot(tag+'-slices.png');
 await ev('circlerest.choose(0)');await zz(200);
 ok(tag+' multiplier, streak and shields show, clear of buttons',/^\u00d71\.\d\d \u00b7 streak 13 \u00b7 12 shields$/.test(await txt('mult'))&&await ev(`(()=>{const a=document.getElementById('mult').getBoundingClientRect(),b=document.querySelector('.tools').getBoundingClientRect();return a.width>0&&(a.right<=b.left||a.bottom<=b.top||a.top>=b.bottom)})()`),await txt('mult'));await shot(tag+'-rolling.png');
 await ev(dry);await zz(300);ok(tag+' a rolling streak takes its Slice without a draft',await mode()=='playing'&&await ev('circlerest.S.streak')==14,await txt('mult'));
 await click('pause');ok(tag+' pause offers a way out of the roll',await mode()=='paused'&&await inside('resume')&&await inside('unroll')&&await inside('end-run')&&await ev('!document.getElementById("unroll").hidden'));await shot(tag+'-paused.png');
 const built=()=>ev(`document.querySelector('#pause-build .build-at').textContent`),get=()=>ev(`!document.querySelector('#pause-build .build-get').hidden`);
 ok(tag+' the pause card says which build this is',/^Build .*\d:\d\d/.test(await built())&&!/newer/.test(await built())&&await inside('pause-build')&&!await get(),await built());
 await ev(`(async()=>{const f=window.fetch;window.fetch=()=>Promise.resolve(new Response(null,{headers:{'Last-Modified':new Date(Date.now()+36e5).toUTCString()}}));await (await import('/js/ui/build.js')).checkBuild(true);window.fetch=f})()`);
 ok(tag+' and when a newer one is out, with a way to get it that fits',/A newer one is out/.test(await built())&&await get()&&await inside('pause-build')&&await inside('resume')&&await inside('end-run'),await built());await shot(tag+'-newer.png');
 await click('unroll');ok(tag+' stopping the roll keeps the streak',await mode()=='playing'&&await ev('!circlerest.S.rolling&&circlerest.S.streak==14'));
 await ev(`circlerest.S.score=1234567890`);await zz(150);ok(tag+' a huge score stays clear of the buttons',await ev(`(()=>{const a=document.getElementById('score').getBoundingClientRect(),b=document.querySelector('.tools').getBoundingClientRect();return a.right<=b.left||a.bottom<=b.top})()`),await txt('score'));await shot(tag+'-huge.png');
 await ev(`circlerest.S.mode='dying';circlerest.S.dying=.99`);await zz(400);ok(tag+' a huge total fits the end card',await mode()=='over'&&await inside('final')&&await inside('final-best')&&await inside('final-time'),await txt('final-best'));await shot(tag+'-huge-over.png');
 await ev(`import('/js/game/run.js').then(r=>{const S=circlerest.S;Object.assign(S,{trial:true,crowns:12,score:1e9,reward:true});r.crowned()})`);await zz(150);   // the longest thing a Polygon's card says
 ok(tag+' a late Polygon card says what a touch does now, and fits',await mode()==='victory'&&/drops 13 forms at once, or breaks 5 shields\.$/.test(await txt('next-pi'))&&await inside('milestone')&&await inside('next-pi')&&await inside('continue-run')&&await inside('finish-run'),await txt('next-pi'));await shot(tag+'-late-card.png');
 await ev(`circlerest.S.reward=false`);await click('continue-run');
 await go('');await click('play');await ev('circlerest.S.score=5000;circlerest.S.p.inv=9');await click('pause');await click('end-run');
 ok(tag+' ending a run takes two presses',await mode()=='paused'&&/again/.test(await txt('end-run'))&&await inside('end-run'),await txt('end-run'));
 await click('end-run');await zz(100);ok(tag+' a run ended early is at rest and keeps its score',await mode()=='over'&&await txt('verdict')=='at rest'&&await ev('circlerest.S.best>=5000&&!circlerest.S.won'),await txt('verdict'));await shot(tag+'-rest.png');
 await ev(`(async()=>{const f=window.fetch;window.fetch=()=>Promise.resolve(new Response(null,{headers:{'Last-Modified':new Date(Date.now()+36e5).toUTCString()}}));await (await import('/js/ui/build.js')).checkBuild(true);window.fetch=f})()`);
 ok(tag+' a newer build found as a run ends is said beside the card',await mode()=='over'&&await txt('toast')=='A newer build is out. Reload the page to get it.'&&await ev(`document.getElementById('toast').classList.contains('is-on')`),await txt('toast'));await shot(tag+'-newer-over.png');
 await click('levels');await zz(150);ok(tag+' its record says so',/at rest as circle\b/.test(await txt('run-sum')),await txt('run-sum'));
 await go('');await click('play');
 for(let n=0;n<4;n++){await ev("Object.assign(circlerest.S,{meter:0,pending:0.01,form:circlerest.S.powers.length+1});circlerest.S.p.inv=9");await zz(450);await ev('circlerest.choose(0)');await zz(60)}
 await ev('circlerest.S.score=77000;circlerest.S.p.inv=9');const held=await ev('JSON.stringify(circlerest.S.powers.map(p=>[p.id,p.mods]))');
 await click('pause');await click('end-run');await click('end-run');await zz(150);await click('share');await zz(150);
 const mine=(await ev('__s.length?__s.at(-1).url:__c.at(-1)')).match(/\?arena=\S+/)[0];
 await click('levels');await zz(150);ok(tag+' your own run offers its build',await mode()=='review'&&await inside('run-build')&&await inside('run-back')&&await ev('!document.getElementById("run-build").hidden'));await shot(tag+'-run-card.png');
 await go(mine);ok(tag+' a sent run offers its build',await mode()=='review'&&await inside('run-build')&&await inside('run-play')&&await ev('!document.getElementById("run-build").hidden'));
 const best0=await ev('circlerest.S.best');await click('run-build');await zz(300);
 ok(tag+' a trial starts with that build and score',await mode()=='playing'&&await ev('circlerest.S.trial&&circlerest.S.form==4')&&await ev('JSON.stringify(circlerest.S.powers.map(p=>[p.id,p.mods]))')==held&&await ev('Math.round(circlerest.S.score)>=77000'),await txt('toast'));await shot(tag+'-trial.png');
 await ev('circlerest.S.score=999999999;circlerest.S.p.inv=9');await zz(100);ok(tag+' a trial score is not shown as a best',await txt('best')!=await txt('score'),await txt('best'));
 await click('pause');await click('end-run');await click('end-run');await zz(150);
 ok(tag+' a trial never counts',await mode()=='over'&&await txt('verdict')=='trial over'&&await ev('circlerest.S.best')==best0&&await ev('document.getElementById("share").hidden&&document.getElementById("levels").hidden')&&await ev(`(JSON.parse(localStorage.getItem('circlerest.v6')||'{}').best||0)`)==best0,await txt('verdict'));await shot(tag+'-trial-over.png');
 // the seal, its picture and its GIF, and the shelf
 await go(url);await click('run-seal');await zz(2300);
 ok(tag+' a sent run shows its seal',await mode()=='seal'&&(await txt('seal-sum')).length>9,await txt('seal-sum'));
 for(const id of['seal-name','seal','seal-sum','seal-save','seal-gif','seal-share','seal-levels','seal-back'])ok(tag+' '+id+' fits the circle',await inside(id));await shot(tag+'-seal.png');
 await ev(`window.__f=[];URL.createObjectURL=b=>(__f.push(b),'blob:x');HTMLAnchorElement.prototype.click=function(){};navigator.canShare=()=>false`);
 await click('seal-save');await zz(900);ok(tag+' saves a picture',await ev(`__f[0]?.type=='image/png'&&createImageBitmap(__f[0]).then(b=>b.width==1080&&b.height==1080)`));
 const b64=async i=>Buffer.from(await ev(`new Promise(r=>{const f=new FileReader;f.onload=()=>r(f.result.split(',')[1]);f.readAsDataURL(__f[${i}])})`),'base64');fs.writeFileSync(D+tag+'-picture.png',await b64(0));
 await click('seal-gif');for(let i=0;i<60&&await ev('__f.length')<2;i++)await zz(250);
 ok(tag+' saves a GIF of forty frames',await ev(`(async()=>{const d=new ImageDecoder({data:await __f[1].arrayBuffer(),type:'image/gif'});await d.tracks.ready;await d.completed;return d.tracks.selectedTrack.frameCount})()`)==40,await ev('__f[1].size')+' bytes');fs.writeFileSync(D+tag+'-picture.gif',await b64(1));
 await click('seal-back');ok(tag+' seal goes back to the run',await mode()=='review'&&await ev('document.getElementById("run-back").hidden'));
 await click('run-play');await zz(100);ok(tag+' a sent run is a score to beat',(await txt('toast')).includes('to beat')&&await ev('circlerest.S.rival>0'));await ev('circlerest.S.p.inv=9;circlerest.S.score=circlerest.S.rival+1');let said='';for(let i=0;i<40&&!said.includes('You passed');i++){await zz(150);said=await txt('toast')}ok(tag+' passing it is said',said.includes('You passed'),said);   // straight away, or after a gold corner's or a Polygon's report if one is up
 await ev(`(async()=>{const{shelve}=await import('/js/storage.js');for(let i=0;i<9;i++)shelve({seed:77+i,won:i%2>0,quit:false,t:300+i*170,score:240000*(i+1)**2,log:${LOG}.slice(0,4+i*3)})})()`);
 await go('?arena=5');ok(tag+' the title offers the shelf',await mode()=='title'&&await inside('shelf-open')&&await inside('play'));await shot(tag+'-title-shelf.png');
 await click('shelf-open');await zz(300);ok(tag+' the shelf holds seven and fits',await ev('document.querySelectorAll(".kept").length')==7&&await inside('shelf-back')&&await ev(`(()=>{const c=document.querySelector('.cards .well').getBoundingClientRect(),R=c.width/2,cx=c.x+R,cy=c.y+R;return[...document.querySelectorAll('.kept canvas,.kept span')].every(e=>{const b=e.getBoundingClientRect(),round=e.tagName=='CANVAS';return round?Math.hypot(b.x+b.width/2-cx,b.y+b.height/2-cy)+b.width/2<=R:[[b.left,b.top],[b.right,b.top],[b.left,b.bottom],[b.right,b.bottom]].every(p=>Math.hypot(p[0]-cx,p[1]-cy)<=R+2)})})()`));await shot(tag+'-shelf.png');
 await ev('document.querySelector(".kept").click()');await zz(100);await click('seal-levels');ok(tag+' a kept run opens level by level',await mode()=='review'&&await ev('!document.getElementById("run-back").hidden'));
 await click('run-back');const m1=await mode();await click('seal-back');const m2=await mode();await click('shelf-back');ok(tag+' Back retraces the way in',[m1,m2,await mode()].join()=='seal,shelf,title',[m1,m2,await mode()].join());
 // closing the page mid-run
 await go('');await click('play');for(let n=0;n<3;n++){await ev("Object.assign(circlerest.S,{meter:0,pending:0.01,form:circlerest.S.powers.length+1});circlerest.S.p.inv=9");await zz(450);await ev('circlerest.choose(0)');await zz(60)}
 await ev('circlerest.S.score=54321');const b4=await ev('JSON.stringify(circlerest.S.powers.map(p=>[p.id,p.mods]))');await go('');
 ok(tag+' a closed page keeps the run, paused',await mode()=='paused'&&await ev('circlerest.S.score>=54321')&&await ev('JSON.stringify(circlerest.S.powers.map(p=>[p.id,p.mods]))')==b4&&await inside('end-run'),await txt('pause-say'));await shot(tag+'-kept.png');
 await click('resume');ok(tag+' and it plays on',await mode()=='playing');
 await click('play');ok(tag+' the next run counts again',await ev('!circlerest.S.trial&&circlerest.S.mode=="playing"'));
 await go('');await click('play');await fin(3141100);await zz(200);ok(tag+' no final stretch',!(await txt('toast')).includes('roundness counts'));await click('pause');ok(tag+' the pause card resets its end button',await txt('end-run')=='End run, keep the score');await click('resume');
 await ev('circlerest.S.score=3141692');await clearBoss();await click('finish-run');
 ok(tag+' best survives a lower win',await ev('circlerest.S.best>=6283184'));
 await click('again');ok(tag+' new run resets',await ev('!circlerest.S.won&&!circlerest.S.log.length&&circlerest.S.score==0'));
 await fin(1000000,`circlerest.S.score=1000000;circlerest.S.build.moons=3;circlerest.S.topForm=20;circlerest.S.next.heavy=0;circlerest.S.p.inv=60`);await zz(2500);await ev('circlerest.S.next.heavy=0');await zz(2500);ok(tag+' heavies arrive, only they are tough',await ev('circlerest.S.foes.some(f=>f.sp.heavy)&&circlerest.S.foes.every(f=>f.sp.heavy||f.hp<=1)'));await shot(tag+'-late.png');ok(tag+' late game runs',['playing','choosing'].includes(await mode()),await mode()+' hp '+await ev('Math.max(0,...circlerest.S.foes.map(f=>f.hp))'));
 await ev(`Object.assign(circlerest.S,{mode:'playing',form:0,shields:1,log:[]});circlerest.S.p.inv=0;circlerest.S.waves.length=0;circlerest.S.build.moons=0`);
 await ev(`circlerest.S.mode='dying';circlerest.S.dying=.99`);await zz(400);ok(tag+' losing still says cornered',await txt('verdict')=='cornered');
 ok(tag+' score clear of buttons',await ev(`(()=>{document.getElementById('best').textContent=document.getElementById('score').textContent='3,141,590';const a=document.querySelector('.score').getBoundingClientRect(),b=document.querySelector('.tools').getBoundingClientRect();return a.right<=b.left||a.bottom<=b.top})()`));
 await ev(`document.documentElement.dataset.theme='light'`);await fin(500,'circlerest.S.mode="playing"');await zz(200);await shot(tag+'-light.png');
 const same=await ev(`(async()=>{const {P}=await import('/js/draw/pictures.js'),{draw}=await import('/js/draw/scene.js'),{ctx}=await import('/js/ui/dom.js'),S=circlerest.S,W=ctx.canvas.width;
  Object.assign(S,{mode:'playing',shake:0,boss:null,rise:null,hazard:{kind:0,angle:.5,x:100,y:50,delay:1.85,left:.9,boss:true,failed:false,also:{kind:3,angle:2,x:-120,y:160}}});S.foes.length=S.bits.length=S.waves.length=S.puffs.length=0;   // two gold marks at once, running out past the rim
  let i=0;for(const sp of [...S.world.species,S.world.heavy,{sides:5,gold:true,heavy:true,bit:2}])for(const[state,t,hp]of[['live',0,4],['live',0,2],['rounding',.15,0]]){const a=i*2.4,r=60+i++*17;S.foes.push({sp,size:sp.size||42,x:Math.cos(a)*r,y:Math.sin(a)*r,rot:i*.7,state,t,hp,full:4})}
  for(let j=0;j<6;j++)S.bits.push({x:-300+j*120,y:-430+j*5,r:[10,11,14,17][j%4],val:1,life:j%2?6:1.94,age:1});
  for(const[x,y]of[[497,0],[0,-505],[-350,350],[330,-390]]){const sp=S.world.species[i++%S.world.species.length];S.foes.push({sp,size:sp.size,x,y,rot:i,state:'live',t:0,hp:1,full:1})}   // across the rim: the edge has to cut them the same
  S.waves.push({x:330,y:120,r:300,t:.1,dur:.5});S.bits.push({x:0,y:496,r:17,val:1,life:6,age:1});S.shown=.6;
  const grab=on=>{P.on=P.wipe=on;const n=P.made;draw(5);return [ctx.getImageData(0,0,W,W).data,P.made-n]},[,made]=grab(true),on=P.on&&P.wipe,[a,idle]=grab(false),[b,again]=grab(true);P.on=P.wipe=true;S.mode='paused';
  let sum=0,ink=0,holes=0;for(let k=0;k<a.length;k+=4){const p=a[k+3],q=b[k+3];if(!p&&!q)continue;ink++;let d=0;for(let c=0;c<3;c++)d=Math.max(d,Math.abs(a[k+c]*p-b[k+c]*q+255*(q-p))/255);sum+=d;if(p>=200&&q<=20||q>=200&&p<=20)holes++}
  return {on,made,idle,again,ink,mean:sum/ink,holes}})()`);
 ok(tag+' corners and roundness are stamped from pictures made once',same.on&&same.made>0&&same.idle===0&&same.again===0,JSON.stringify(same));
 ok(tag+' a stamped frame with no clip matches one drawn the long way',same.ink>5000&&same.mean<10&&same.holes<3,`mean ${same.mean?.toFixed(2)} of 255 over ${same.ink} drawn pixels, ${same.holes} holes`);
 // a report (what a gold corner does) keeps its place: other messages wait, a card stops its clock, a touch cuts in and it comes back
 const rep=await ev(`import('/js/ui/hud.js').then(async h=>{const t=document.getElementById('toast'),on=()=>t.classList.contains('is-on')&&t.textContent,zz=ms=>new Promise(r=>setTimeout(r,ms));
  h.clearToast();h.toast('Report.',600,1);h.toast('Plain.');const a=on();h.holdToast();await zz(900);const b=on();h.toast('Touch.',300,2);const c=on();await zz(500);const d=on();h.clearToast();return [a,b,c,d,on()]})`);
 ok(tag+' a report waits out a card and comes back after a touch',rep&&rep[0]=='Report.'&&rep[1]=='Report.'&&rep[2]=='Touch.'&&rep[3]=='Report.'&&rep[4]===false,JSON.stringify(rep));
 await ev(`circlerest.begin(true);circlerest.S.rolling=false;circlerest.S.p.inv=99`);
 await ev(`Promise.all([import('/js/ui/hud.js'),import('/js/game/run.js')]).then(([h,r])=>{h.toast('Report.',700,1);r.openDraft()})`);await zz(900);
 const kept=await mode()==='choosing'&&await ev(`document.getElementById('toast').classList.contains('is-on')`)&&await txt('toast')=='Report.';
 await ev('circlerest.choose(0)');await zz(150);
 ok(tag+' a report is still there to read when a power is chosen',kept&&await mode()==='playing'&&await ev(`document.getElementById('toast').classList.contains('is-on')`)&&await txt('toast')=='Report.',await txt('toast'));
 await zz(1700);ok(tag+' and what the choice says follows it',await txt('toast')!='Report.'&&(await txt('toast')).length>3,await txt('toast'));
 for(const[q,leaves]of[['?embed',true],['',false]]){await go('');await ev(`window.__m=[];addEventListener('message',e=>__m.push(e.data));const f=document.createElement('iframe');f.id='emb';f.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:99';f.src='/${q}';document.body.append(f)`);await zz(1500);
  const w="document.getElementById('emb').contentWindow",esc=()=>ev(`${w}.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape'}))`),im=()=>ev(w+'.circlerest.S.mode');
  await ev(w+".document.getElementById('play').click()");await esc();const first=await im(),early=await ev('__m.length');await zz(100);if(leaves){if(mobile)ok(tag+' a touch screen is not told about Esc',await ev(w+".document.getElementById('pause-leave').hidden"));else ok(tag+' embedded pause fits',await ev(`(()=>{const d=${w}.document,b=d.getElementById('pause-leave').getBoundingClientRect(),c=d.querySelector('.cards .well').getBoundingClientRect();return b.width>0&&b.left>=c.left&&b.right<=c.right})()`));await shot(tag+'-embed.png')}
  await esc();await zz(100);ok(tag+(leaves?' embedded Esc pauses, then leaves':' plain frame Esc still resumes'),first=='paused'&&early==0&&await ev('__m.join()')==(leaves?'circlerest:leave':'')&&await im()==(leaves?'paused':'playing'))}
 ok(tag+' no errors',!errs.length,errs.join());
}finally{c.kill()}}
const coarseExpr="JSON.stringify(__s.length?__s[0]:__c[0])";
await Promise.all([run('phone',9395,412,700,true),run('small',9396,360,560,true),run('pc',9397,1280,800,false)]);process.exit(fail)
