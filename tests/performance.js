// Run against a local static server or the published site. No instrumentation
// is included in the page itself. Count frames delivered by the 3D worker,
// since requestAnimationFrame alone can keep ticking over a frozen canvas.
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';

const url=new URL(process.argv[2]??'http://127.0.0.1:4174/');
const local=['localhost','127.0.0.1'].includes(url.hostname);
const cases=[
  ['WebKit phone',webkit,390,844,3],
  ['WebKit wide',webkit,1920,860,2],
  ['Chrome',chromium,1280,720,2]
];

async function run([name,browser,width,height,deviceScaleFactor]){
  const app=await browser.launch(browser===chromium?{channel:'chrome'}:{});
  try{
    const page=await app.newPage({viewport:{width,height},deviceScaleFactor,
      isMobile:width<760,hasTouch:width<760,reducedMotion:'no-preference'});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('response',response=>{
      if(response.status()>=400)errors.push(response.url());
    });
    await page.addInitScript(()=>{
      const stats=window.stats={frames:[],parked:0};
      window.Worker=class extends Worker{
        constructor(...args){
          super(...args);
          this.addEventListener('message',({data})=>{
            if(data.error)stats.error=data.error;
            if(!data.robots)return;
            const now=performance.now();
            if(!stats.frames.length){
              stats.firstCave=!!data.cave?.image;
              stats.startX=data.robots.map(robot=>robot.x);
            }else if(!stats.motion&&data.robots.some((robot,i)=>Math.abs(robot.x-stats.startX[i])>.1)){
              stats.motion=now;
            }
            stats.frames.push(now);
          });
        }
        postMessage(data,...args){
          if(data.park)stats.parked++;
          return super.postMessage(data,...args);
        }
      };
    });
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.stats.frames.length>=12||window.stats.error,null,{timeout:15000});
    const result=await page.evaluate(async()=>{
      const {frames,error,firstCave,motion}=window.stats;
      if(error)throw Error(error);
      const initial=frames.filter(t=>t>=motion);
      const worst=Math.max(...initial.slice(1).map((t,i)=>t-initial[i]));
      async function sample(scroll){
        const start=performance.now(),from=frames.length;
        await new Promise(resolve=>{
          function step(){
            const u=Math.min(1,(performance.now()-start)/2200);
            if(scroll)scrollTo({top:1200*u,behavior:'instant'});
            if(u===1)resolve();
            else requestAnimationFrame(step);
          }
          step();
        });
        const part=frames.slice(from);
        const gaps=part.map((t,i)=>t-frames[from+i-1]).sort((a,b)=>a-b);
        return {fps:1000*part.length/(performance.now()-start),
          p95:gaps[Math.ceil(gaps.length*.95)-1]??Infinity};
      }
      const idle=await sample(false);
      const scroll=await sample(true);
      if(!document.querySelector('.landscape canvas.live'))throw Error('Surface did not start');
      const cave=document.querySelector('.paper-depths canvas');
      const full=cave.height;
      scrollTo({top:0,behavior:'instant'});
      return {start:frames[0],firstCave,motion,worst,idle:idle.fps,scroll:scroll.fps,p95:scroll.p95,full};
    });
    await page.waitForFunction(full=>document.querySelector('.paper-depths canvas').height<full,result.full,{timeout:3000});
    // Simulate the Page Visibility event without relying on the test
    // runner's window manager. Allow an outstanding frame to finish.
    await page.evaluate(()=>{
      Object.defineProperty(document,'hidden',{configurable:true,value:true});
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForTimeout(250);
    const frozen=await page.evaluate(()=>window.stats.frames.length);
    await page.waitForFunction(()=>window.stats.parked===1,null,{timeout:7500});
    assert.equal(await page.evaluate(()=>window.stats.frames.length),frozen,'Drew while hidden');
    await page.evaluate(()=>{
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForFunction(n=>window.stats.frames.length>n+3,frozen,{timeout:3000});
    assert.deepEqual(errors,[]);
    const {start,firstCave,motion,worst,idle,scroll,p95}=result;
    console.log(name,Math.round(start)+' ms to first frame,',Math.round(motion)+' ms to motion,',
      Math.round(worst)+' ms largest initial motion gap,',idle.toFixed(1)+' fps idle,',
      scroll.toFixed(1)+' fps scrolling,',p95.toFixed(1)+' ms p95 gap');
    assert.ok(firstCave,'The first landscape and visible entrance must arrive together');
    assert.ok(motion&&worst>0&&worst<100,'Actors did not move smoothly after handoff');
    assert.ok(!local||motion<1000,'Local startup took over one second');
    assert.ok(idle>=27&&idle<=32,'Expected about 30 idle frames per second');
    assert.ok(scroll>=50&&p95<35,'Scroll rate or frame gaps missed the target');
  }finally{await app.close()}
}

for(const scenario of cases)await run(scenario);
