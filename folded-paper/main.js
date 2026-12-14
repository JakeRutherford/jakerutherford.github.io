import {T} from './craft.js';
import {makePaper} from './scene.js';
import {paperPortfolio} from './portfolio.js';

const panel=document.querySelector('#about');
const mount=panel.querySelector('.landscape');
const intro=panel.querySelector('.intro');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');

async function start(){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false});
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  const canvas=renderer.domElement;
  canvas.style.visibility='hidden';
  mount.append(canvas);
  let frame=0,last=0,visible=false,lost=false;
  const world=await makePaper(renderer,schedule);
  const pointer=new T.Vector2();

  function schedule(){
    if(visible&&!lost&&!document.hidden&&!frame)frame=requestAnimationFrame(render);
  }
  function render(time){
    frame=0;
    if(!visible||lost||document.hidden)return;
    const dt=Math.min(.1,(time-last)/1000||1/60);
    last=time;
    world.update(dt,reduced.matches);
    world.draw();
    canvas.style.visibility='visible';
    if(!reduced.matches||world.playingAction)schedule();
  }
  function resize(){
    const w=mount.clientWidth,h=mount.clientHeight;
    if(lost||!w||h<=intro.offsetHeight)return;
    const ratio=Math.min(devicePixelRatio,world.pixelRatio(w,h));
    if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
    renderer.setSize(w,h,false);
    world.resize(w,h,intro.offsetHeight);
    schedule();
  }
  function point(event){
    if(reduced.matches)return;
    const rect=mount.getBoundingClientRect();
    pointer.set(2*(event.clientX-rect.left)/rect.width-1,1-2*(event.clientY-rect.top)/rect.height);
    world.point(pointer);
    schedule();
  }
  function clear(){world.point(null);schedule()}
  for(const event of ['pointermove','pointerdown'])panel.addEventListener(event,point,{passive:true});
  for(const event of ['pointerleave','pointercancel'])panel.addEventListener(event,clear);
  panel.addEventListener('pointerup',e=>{if(e.pointerType==='touch')clear()});
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    lost=true;
    canvas.style.visibility='hidden';
    cancelAnimationFrame(frame);
    frame=0;
  });
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;resize()});
  document.addEventListener('visibilitychange',schedule);
  reduced.addEventListener('change',clear);

  world.attach(panel);
  resize();
  const observer=new ResizeObserver(resize);
  observer.observe(mount);
  observer.observe(intro);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(mount);
  paperPortfolio(world.surface);
}

document.body.classList.add('illustrated');
start().catch(error=>{
  document.body.classList.remove('illustrated');
  console.error('The interactive landscape could not start.',error);
});
