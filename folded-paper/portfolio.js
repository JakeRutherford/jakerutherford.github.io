import {fieldWidth,join} from './dimensions.js';

// The written portfolio stays in document flow. Recompute both camera
// frames after typesetting so a longer paragraph moves its room with it.
export function paperPortfolio(panel,intro,send,resize){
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
  let canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  pit.append(canvas);
  const phone=matchMedia('(max-width:760px)');
  const observer=new ResizeObserver(layout);
  for(const el of [panel,intro,gallery,lower,...levels])observer.observe(el);

  function layout(){
    const mobile=phone.matches;
    const width=mobile?900:1600;
    const box=gallery.getBoundingClientRect();
    if(!box.width)return;
    const w=panel.clientWidth,dayHeight=panel.clientHeight,unit=box.width/width;
    if(!w||!dayHeight)return;
    const field=fieldWidth(w,panel.getBoundingClientRect().height-intro.getBoundingClientRect().height,mobile);
    const opening=join(width,field);
    const {edge}=opening;
    const pageTop=box.top-panel.getBoundingClientRect().top-edge*unit;
    const h=(contact.getBoundingClientRect().bottom-box.top)/unit+edge;
    const from=el=>(el.getBoundingClientRect().top-box.top)/unit+edge;
    const centres=levels.map(el=>from(el)+el.offsetHeight/(2*unit));
    const rows=mobile?[...levels.slice(0,3).map(el=>from(el)+305),
      from(lower)-302,from(study)+305,from(print)+305]:
      [centres[0],centres[1],centres[2]-career.offsetHeight/(4*unit),
        centres[2]+career.offsetHeight/(4*unit),centres[3],centres[4]];
    pit.style.top=pageTop+'px';pit.style.height=h*unit+'px';
    const x=mobile?68:800;
    const docks=rows.map(y=>y+119);
    resize({width,h,x,rows,docks,...opening,field,unit,mobile,w,dayHeight,pageTop,
      canvasHeight:canvas.clientHeight,dpr:devicePixelRatio||1});
    const names=['Laboratory scanner','Excavation hoist','Water turbine','Seedling turntable','Robot librarian','Printing press'];
    rows.forEach((y,i)=>{
      let control=pit.children[i+1];
      if(!control){
        control=document.createElement('button');
        control.type='button';control.className='pc-touch';control.setAttribute('aria-label',names[i]);
        control.addEventListener('click',()=>send('room',i));
        pit.append(control);
      }
      const left=!mobile&&(i===1||i===4);
      Object.assign(control.style,{top:(y-217)*unit+'px',left:(left?x-745:x+103)*unit+'px',
        width:646*unit+'px',height:420*unit+'px'});
    });
  }
  // Safari sends repeated resizes while collapsing its toolbar. Observe
  // the stable large-viewport canvas instead of rebuilding on each one.
  observer.observe(canvas);
  layout();
  return {pit,canvas,replace(next){
    observer.unobserve(canvas);
    canvas=next;
    observer.observe(canvas);
  }};
}
