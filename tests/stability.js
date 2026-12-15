// Ten continuous minutes in one page and worker. All measurements live
// in the test browser. No timers or instrumentation ship in the renderer.
import assert from 'node:assert/strict';
import {webkit} from 'playwright';

const url=new URL(process.argv[2]??'http://127.0.0.1:4174/');
const browser=await webkit.launch();
try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,
    hasTouch:true,deviceScaleFactor:3,reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.addInitScript(()=>{
    const log=window.log={active:0,overlap:0,workers:0,frames:0,scroll:[],worst:0};
    window.Worker=class extends Worker{
      constructor(...args){
        super(...args);
        log.workers++;
        this.addEventListener('message',({data})=>{
          if(data.error)log.error=data.error;
          if(!data.robots)return;
          log.active--;
          log.frames++;
          const now=performance.now();
          if(log.last)log.worst=Math.max(log.worst,now-log.last);
          if(log.moving&&log.last)log.scroll.push(now-log.last);
          log.last=now;
          if(data.cave)log.buffer=[data.cave.fraction,data.cave.image.width,data.cave.image.height];
        });
      }
      postMessage(data,...args){
        if(data.now)log.overlap=Math.max(log.overlap,++log.active);
        return super.postMessage(data,...args);
      }
    };
  });
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.log.frames>=12);
  const initial=await page.evaluate(()=>window.log.buffer);
  assert.equal(initial[0],.5);
  const start=Date.now(),trips=[];
  for(let trip=1;trip<=10;trip++){
    const result=await page.evaluate(async()=>{
      const {log}=window;
      const gap=ms=>new Promise(resolve=>setTimeout(resolve,ms));
      const canvas=document.querySelector('.paper-depths canvas');
      const bottom=document.scrollingElement.scrollHeight-innerHeight;
      let uncovered=0;
      log.worst=0;
      log.scroll=[];
      async function traverse(from,to){
        const start=performance.now();
        log.moving=true;
        await new Promise(resolve=>{
          function frame(){
            const u=Math.min(1,(performance.now()-start)/8000);
            scrollTo({top:from+(to-from)*(.5-.5*Math.cos(u*Math.PI)),behavior:'instant'});
            const r=canvas.getBoundingClientRect(),pit=canvas.parentElement.getBoundingClientRect();
            if(r.top>Math.max(0,pit.top)+1||r.bottom<Math.min(innerHeight,pit.bottom)-1)uncovered++;
            if(u<1)requestAnimationFrame(frame);
            else resolve();
          }
          frame();
        });
        log.moving=false;
      }
      const begin=log.frames;
      await gap(19000);
      await traverse(0,bottom);
      await gap(22000);
      const deep=log.buffer;
      await traverse(bottom,0);
      await gap(3000);
      const gaps=log.scroll.sort((a,b)=>a-b);
      return {count:log.frames-begin,fps:gaps.length/16,p95:gaps[Math.ceil(.95*gaps.length)-1],
        worst:log.worst,uncovered,deep,home:log.buffer,workers:log.workers,overlap:log.overlap,error:log.error};
    });
    trips.push(result);
    console.log(trip,JSON.stringify(result));
    assert.ok(!result.error,result.error);
    assert.equal(result.workers,1);
    assert.equal(result.overlap,1);
    assert.equal(result.deep[0],1);
    assert.deepEqual(result.home,initial);
    assert.equal(result.uncovered,0);
    assert.deepEqual(errors,[]);
  }
  const elapsed=Date.now()-start;
  console.log(Math.round(elapsed/1000)+' seconds,',trips.reduce((n,r)=>n+r.count,0)+' completed frames');
  assert.ok(elapsed>=600000);
  assert.ok(trips.every(t=>t.fps>=50&&t.p95<35),'Sustained scrolling missed the pacing target');
}finally{await browser.close()}
