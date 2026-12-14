import {station} from './station.js';
import {illumination} from './mine-light.js';
import {T,W} from './craft.js';
import {portraitWidth} from './portrait.js';
import {rim} from './opening.js';
import {traffic} from './traffic.js';
import {controls} from './carriers.js';
// The written portfolio stays in document flow. Measure its floors after
// typesetting so that enlarging the text also adds space between rooms.
export function paperPortfolio(surface){
  const gallery=document.querySelector('.gallery');
  const contact=document.querySelector('#contact');
  const [vincent,clara]=document.querySelectorAll('.project');
  const career=document.querySelector('#experience .split');
  const [study,print]=document.querySelectorAll('#reservoir .compact');
  const lower=career.querySelector('.history article:nth-child(3)');
  const levels=[vincent,clara,career,study,print,contact];
  const pit=document.createElement('div');
  pit.className='paper-depths';
  document.body.append(pit);
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  pit.append(canvas);
  const scene=new T.Scene();
  const mine=station(scene);
  const net=traffic(scene,surface,mine);
  const handles=controls(net,surface,awake);
  let draw;
  function awake(){playUntil=state.t+30;request()}
  const state={t:0,dt:0,centre:0,span:0};
  let unit=1,previous='',frame=0,last=0,playUntil=0,lost=false;
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  const phone=matchMedia('(max-width:760px)');
  const resize=new ResizeObserver(layout);
  for(const el of [document.querySelector('#about'),gallery,lower,...levels])resize.observe(el);

  function layout(){
    const mobile=phone.matches;
    const width=mobile?900:1600;
    const box=gallery.getBoundingClientRect();
    if(!box.width)return;
    unit=box.width/width;
    // Overlap the two cameras over the meadow. Match the daylight
    // crop and the gallery's negative margin in the cave's page units.
    const ratio=width/(mobile?portraitWidth:W),base=750;
    const edge=(117+(.65-.077)*W-base)*ratio;
    const pageTop=scrollY+box.top-edge*unit;
    const h=(contact.getBoundingClientRect().bottom-box.top)/unit+edge;
    const from=el=>(el.getBoundingClientRect().top-box.top)/unit+edge;
    const centres=levels.map(el=>from(el)+el.offsetHeight/(2*unit));
    const rows=mobile?[...levels.slice(0,3).map(el=>from(el)+305),
      from(lower)-302,from(study)+305,from(print)+305]:
      [centres[0],centres[1],centres[2]-career.offsetHeight/(4*unit),
        centres[2]+career.offsetHeight/(4*unit),centres[3],centres[4]];
    const key=[width,box.width,h,...rows].join(',');
    pit.style.top=pageTop+'px';pit.style.height=h*unit+'px';
    if(key===previous){request();return}
    previous=key;
    const lip=(rim-base)*ratio;
    const x=mobile?68:800;
    const mouth=width/2;
    const docks=rows.map(y=>y+119);
    Object.assign(state,{width,h,x,rows,docks,lip,mouth,ratio,edge});
    net.changeFloors(state);
    mine.layout(state);
    const names=['Laboratory scanner','Excavation hoist','Water turbine','Seedling turntable','Robot librarian','Printing press'];
    rows.forEach((y,i)=>{
      let control=pit.children[i+1];
      if(!control){
        control=document.createElement('button');
        control.type='button';control.className='pc-touch';control.setAttribute('aria-label',names[i]);
        control.addEventListener('click',()=>{
          mine.activate(i,state.t,true);
          playUntil=Math.max(playUntil,state.t+(i>=4?17:4.15));
          request();
        });
        pit.append(control);
      }
      const left=!mobile&&(i===1||i===4);
      Object.assign(control.style,{top:(y-217)*unit+'px',left:(left?x-745:x+103)*unit+'px',
        width:646*unit+'px',height:420*unit+'px'});
    });
    request();
  }
  function request(){
    if(!frame&&!lost&&!document.hidden)frame=requestAnimationFrame(render);
  }
  function render(now){
    frame=0;
    if(lost||!state.docks)return;
    // Read visibility and the scroll offset from the same layout. A
    // queued observer entry can still refer to the previous orientation.
    const bounds=pit.getBoundingClientRect();
    const near=bounds.top<=window.innerHeight+180&&bounds.bottom>=-180;
    if(near&&!draw){
      try{draw=illumination(canvas,scene)}
      catch(error){
        lost=true;
        pit.hidden=true;
        document.body.classList.remove('illustrated');
        console.error('The underground renderer could not start.',error);
        return;
      }
    }
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const off=-bounds.top/unit;
    const span=h/unit;
    // The projection is shifted vertically, leaving the contact plane
    // at z=0 aligned with the typeset page even through a resize.
    state.centre=Math.max(0,Math.min(off,state.h-span))+span*.5;
    state.span=span;
    const moving=!still.matches||state.t<playUntil;
    state.dt=moving?Math.min(.09,(now-last)/1000):0;
    state.t+=state.dt;last=now;
    const viewport=surface.view();
    if(viewport.rect.bottom<=0)surface.background(state.dt);
    net.step(state.t,state.dt);
    handles.tick(state,{top:-off*unit,unit,dist:state.width===900?2440:1910},viewport);
    if(near&&draw){
      mine.update(state);
      draw(state,w,h);
    }
    if(moving)request();
  }
  window.addEventListener('scroll',request,{passive:true});
  window.addEventListener('resize',layout,{passive:true});
  document.addEventListener('visibilitychange',request);
  still.addEventListener('change',request);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true});
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;request()});
  layout();
}
