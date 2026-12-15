// Compare the same simulation steps independently of refresh rate. Use
// WebGL timer queries in Chrome. Wall-clock JavaScript timings would also
// include the wait for the compositor or miss pending GPU commands.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const urls=process.argv.slice(2);
if(!urls.length)urls.push('http://127.0.0.1:4174/');
const browser=await chromium.launch({channel:'chrome'});
const median=values=>values.toSorted((a,b)=>a-b)[Math.floor(values.length/2)];

async function benchmark(url,width,height){
  const mobile=width<=760;
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:mobile?3:2,
    isMobile:mobile,hasTouch:mobile});
  try{
    // Measure the real document after typesetting. Suppress only the
    // automatic startup so a second animation cannot compete for the GPU.
    await page.route('**/folded-paper/main.js',route=>route.fulfill({contentType:'text/javascript',body:''}));
    await page.goto(url);
    return await page.evaluate(async()=>{
      const [{createEngine},{paperPortfolio}]=await Promise.all([
        import('./folded-paper/runtime.js'),import('./folded-paper/portfolio.js')]);
      document.body.classList.add('illustrated');
      await document.fonts.ready;
      const panel=document.querySelector('#about');
      let layout;
      paperPortfolio(panel,panel.querySelector('.intro'),()=>{},next=>{layout=next});
      const image=await fetch('./folded-paper/ridge-stock.webp');
      const bitmap=await createImageBitmap(await image.blob(),{imageOrientation:'flipY'});
      const day=new OffscreenCanvas(1,1),depths=new OffscreenCanvas(1,1),hand=new OffscreenCanvas(1,1);
      const paint=await createEngine({day,depths,hand,mobile:layout.mobile,bitmap},()=>{});
      let frame=0;
      function draw(y){
        const result=paint({layout:frame?null:layout,now:1000+frame++*1000/30,top:-y,
          caveTop:layout.pageTop-y,screen:innerHeight,events:[],point:null,reduced:false});
        result.cave?.image?.close();
      }
      async function time(canvas,y){
        const gl=canvas.getContext('webgl2');
        const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2');
        if(!timer)throw Error('GPU timer queries unavailable in this browser');
        // Batch consecutive frames so driver pipelining inside a frame
        // cannot dominate a single measurement. Discard the warm-up.
        const results=[],batch=24;
        for(let i=0;i<8;i++){
          const query=gl.createQuery();
          gl.beginQuery(timer.TIME_ELAPSED_EXT,query);
          for(let j=0;j<batch;j++)draw(y);
          gl.endQuery(timer.TIME_ELAPSED_EXT);
          gl.flush();
          const deadline=performance.now()+5000;
          while(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)){
            if(performance.now()>deadline||gl.isContextLost())throw Error('GPU query timed out');
            await new Promise(resolve=>setTimeout(resolve,4));
          }
          const ns=gl.getQueryParameter(query,gl.QUERY_RESULT);
          gl.deleteQuery(query);
          const disjoint=gl.getParameter(timer.GPU_DISJOINT_EXT);
          if(i&&!disjoint)results.push(ns/batch/1e6);
        }
        if(gl.getError()!==gl.NO_ERROR||results.length<4)throw Error('Invalid GPU timing run');
        return results;
      }
      const surface=await time(day,0);
      const cave=await time(depths,Math.round(layout.pageTop+layout.rows[4]*layout.unit-innerHeight/2));
      return {surface,cave};
    });
  }finally{await page.close()}
}

try{
  for(const [w,h] of [[390,844],[1280,720],[1920,860]]){
    const data=new Map(urls.map(url=>[url,{surface:[],cave:[]}]));
    // Alternate versions to reduce the effect of caches and clock changes.
    for(const url of [...urls,...urls.toReversed()]){
      const sample=await benchmark(url,w,h);
      for(const key of ['surface','cave'])data.get(url)[key].push(...sample[key]);
    }
    for(const [url,{surface,cave}] of data){
      assert.ok(median(surface)>0&&median(cave)>0);
      console.log(w+'×'+h,url,'surface',median(surface).toFixed(2),'ms, cave',median(cave).toFixed(2),'ms');
    }
  }
}finally{await browser.close()}
