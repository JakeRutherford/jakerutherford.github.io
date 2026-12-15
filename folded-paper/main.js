import {paperPortfolio} from './portfolio.js';

const panel=document.querySelector('#about');
const mount=panel.querySelector('.landscape');
const intro=panel.querySelector('.intro');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const controls=document.createElement('div'),layer=document.createElement('div');
controls.className='paper-controls';
layer.className='paper-travellers';
panel.append(controls);
document.body.append(layer);
document.body.classList.add('illustrated');

let urgent=true,activeUntil=0,display,nextFrame=0,previousInterval=0;
let layout,dirty=true,point=null,drag=null,last=0,frame=0,waiting=false,render;
const events=[];
function request(){
  if(render&&!frame&&!waiting&&!document.hidden)frame=requestAnimationFrame(tick);
}
function wake(){urgent=true;request()}
function send(type,id,detail){
  activeUntil=performance.now()+1300;urgent=true;
  events.push({type,id,...detail});
  request();
}
const pit=paperPortfolio(panel,intro,send,next=>{
  if(JSON.stringify(layout)===JSON.stringify(next))return;
  layout=next;dirty=true;request();
});
const canvas={day:document.createElement('canvas'),hand:document.createElement('canvas'),depths:pit.canvas};
canvas.day.style.visibility='hidden';
canvas.hand.hidden=true;
mount.append(canvas.day);
layer.append(canvas.hand);

function pointAt(event){
  if(reduced.matches)return;
  activeUntil=performance.now()+450;
  point={x:event.clientX,y:event.pageY};
  request();
}
function clear(){point=null;wake()}
for(const event of ['pointermove','pointerdown'])panel.addEventListener(event,pointAt,{passive:true});
for(const event of ['pointerleave','pointercancel'])panel.addEventListener(event,clear);
panel.addEventListener('pointerup',e=>{if(e.pointerType==='touch')clear()});
window.addEventListener('scroll',wake,{passive:true});
let parkTimer,screenHeight;
document.addEventListener('visibilitychange',()=>{
  clearTimeout(parkTimer);
  if(document.hidden){
    // A quick tab switch keeps the frame warm. Longer absences can give
    // back both sets of multisample and shadow buffers without losing state.
    parkTimer=setTimeout(()=>{if(document.hidden)render?.({park:true})},5000);
  }else wake();
});
reduced.addEventListener('change',clear);

function draggable(button,id){
  let lifted=false;
  button.addEventListener('pointerdown',e=>{
    if(drag||e.button!==0)return;
    lifted=false;
    drag={key:e.pointerId,id,x:e.clientX,y:e.clientY,vx:0,vy:0,time:e.timeStamp};
    button.setPointerCapture(e.pointerId);
  });
  button.addEventListener('pointermove',e=>{
    if(e.pointerId!==drag?.key)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!lifted){
      if(Math.hypot(dx,dy)<4)return;
      send('take',id);
      drag.active=lifted=true;
      button.style.cursor='grabbing';
    }
    const rate=1000/Math.max(13,e.timeStamp-drag.time);
    drag.vx=.4*drag.vx+.6*dx*rate;drag.vy=.4*drag.vy+.6*dy*rate;
    drag.x=e.clientX;drag.y=e.clientY;drag.time=e.timeStamp;
    canvas.hand.style.transform='translate3d('+(drag.x-53)+'px,'+(drag.y-53)+'px,0)';
    request();
  });
  function release(e){
    if(e.pointerId!==drag?.key)return;
    if(lifted){
      if(e.timeStamp-drag.time>115)drag.vx=drag.vy=0;
      send('put',id,drag);
      canvas.hand.hidden=true;
      button.style.cursor='';
    }
    drag=null;
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,release);
  button.addEventListener('click',e=>{if(!lifted||!e.detail)send('dispatch',id)});
}
function buttons(parent,items,robots=false){
  const width=layout.w,height=screenHeight;
  items.forEach(({x,y,w,h,hidden,name,duplicate},i)=>{
    let button=parent.children[i+Number(robots)];
    if(!button){
      button=document.createElement('button');
      button.type='button';
      button.setAttribute('aria-label',name);
      if(robots)draggable(button,i);
      else{
        if(duplicate){
          button.tabIndex=-1;
          button.style.zIndex='1';
          button.addEventListener('pointerdown',e=>button.setPointerCapture(e.pointerId));
        }
        button.addEventListener('click',()=>send('scene',i));
      }
      parent.append(button);
    }
    if(robots&&drag?.id===i)return;
    const hide=!!hidden||robots&&(y<-30||y>height+30||x<-15||x>width+15);
    if(hide!==button.hidden)button.hidden=hide;
    if(hide)return;
    const resized=button._w!==w||button._h!==h;
    if(button._w!==w){button.style.width=w+'px';button._w=w}
    if(button._h!==h){button.style.height=h+'px';button._h=h}
    if(!resized&&button._x===x&&button._y===y)return;
    button._x=x;button._y=y;
    button.style.transform='translate3d('+(x-w/2)+'px,'+(y-h/2)+'px,0)';
  });
}

// At most one frame in flight. Coalesce pointer/scroll samples while
// the GPU is busy, but keep every click, pickup and release in order.
function tick(now){
  frame=0;
  if(!render||!layout||document.hidden)return;
  // Avoid drawing 120 copies a second on high-refresh displays. Keep
  // native scrolling and pointer capture independent of the GPU clock.
  const interval=1000/(urgent||drag||now<=activeUntil?60:30);
  const due=interval===previousInterval?nextFrame:last+interval;
  if(!dirty&&!events.length&&now<due-3){request();return}
  // Carry fractional refresh times forward. A slightly early callback
  // should not cost another whole refresh on variable-rate screens.
  previousInterval=interval;
  nextFrame=Math.max(now-interval*.5,due)+interval;
  urgent=false;
  const screen=innerHeight;
  screenHeight=screen;
  if(drag?.active){
    const edge=Math.min(91,Math.max(52,screen*.106)),y=drag.y;
    const v=Math.min(1,Math.max(0,(y-screen+edge)/edge))-Math.min(1,Math.max(0,(edge-y)/edge));
    if(v)window.scrollBy({top:v*1100*Math.min(.09,(now-last)/1000),behavior:'instant'});
  }
  last=now;
  const top=-scrollY;
  const data={layout:dirty?layout:null,top,caveTop:layout.pageTop+top,now,screen,
    point:point&&{x:2*point.x/layout.w-1,y:1-2*point.y/layout.dayHeight},
    events:events.splice(0),reduced:reduced.matches};
  dirty=false;waiting=true;render(data);
}
function show({surfaceReady,targets,robots,moving,cave}){
  waiting=false;
  if(canvas.day.classList.contains('live')!==surfaceReady){
    canvas.day.style.visibility=surfaceReady?'visible':'hidden';
    canvas.day.classList.toggle('live',surfaceReady);
    // The cover and canvas share a pose. Let the compositor blend them
    // before starting the simulation. Input can still request a frame.
    if(surfaceReady&&moving&&!urgent&&!dirty&&!events.length&&!drag&&performance.now()>activeUntil){
      const fade=canvas.day.getAnimations?.().find(a=>a.transitionProperty==='opacity');
      if(fade){
        fade.finished.then(wake,wake);
        moving=false;
      }
    }
  }
  if(cave){
    if(cave.image){
      const {width,height}=cave.image;
      if(canvas.depths.width!==width)canvas.depths.width=width;
      if(canvas.depths.height!==height)canvas.depths.height=height;
      if(display.transferFromImageBitmap)display.transferFromImageBitmap(cave.image);
      else{
        display.globalCompositeOperation='copy';
        display.drawImage(cave.image,0,0);
        cave.image.close();
      }
    }
    canvas.depths.style.transform='translate3d(0,'+cave.offset+'px,0) scaleY('+cave.fraction+')';
  }
  canvas.hand.hidden=!drag?.active;
  buttons(controls,targets);
  buttons(layer,robots,true);
  if(moving||urgent||dirty||events.length)request();
}

let worker;
function failed(error){
  if(worker){
    worker.onmessage=worker.onerror=null;
    worker.terminate();worker=null;
    console.warn('Falling back to the in-page renderer.',error);
    for(const [key,node] of Object.entries(canvas)){
      canvas[key]=node.cloneNode();
      node.replaceWith(canvas[key]);
    }
    canvas.day.style.visibility='hidden';
    canvas.day.classList.remove('live');
    pit.replace(canvas.depths);
    render=null;dirty=true;waiting=false;
    start(false);
  }else{
    console.error('The interactive landscape could not start.',error);
    render=null;canvas.day.hidden=true;pit.pit.hidden=true;controls.hidden=true;layer.hidden=true;
    document.body.classList.remove('illustrated');
  }
}
async function start(offscreen){
  try{
    if(offscreen){
      worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});
      worker.onmessage=({data})=>{
        if(data.refresh)return wake();
        if(data.error)return failed(data.error);
        if(data.ready){render=frame=>worker.postMessage(frame);request()}
        else try{show(data)}catch(error){failed(error)}
      };
      worker.onerror=failed;
      display=canvas.depths.getContext('bitmaprenderer')||canvas.depths.getContext('2d');
      const buffers={day:canvas.day.transferControlToOffscreen(),hand:canvas.hand.transferControlToOffscreen()};
      worker.postMessage({...buffers,mobile:layout.mobile},Object.values(buffers));
    }else{
      const {createEngine}=await import('./runtime.js');
      const paint=await createEngine({...canvas,mobile:layout.mobile},wake);
      render=frame=>{try{const result=paint(frame);if(result)show(result)}catch(error){failed(error)}};
      request();
    }
  }catch(error){
    if(offscreen&&!worker)return start(false);
    failed(error);
  }
}
start(typeof Worker!=='undefined'&&!!canvas.day.transferControlToOffscreen&&
  typeof OffscreenCanvas!=='undefined'&&!!OffscreenCanvas.prototype.transferToImageBitmap);
