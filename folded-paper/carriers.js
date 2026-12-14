import {atDepth,project} from './portrait.js';
import {overOpening} from './opening.js';
import {T,V,row,clamp} from './craft.js';

// Map the same pair of feet into either lens. The text and the world
// share document coordinates, including during pointer-captured scrolling.
export function controls(net,surface,awake){
  const layer=document.createElement('div');
  layer.className='paper-travellers';
  document.body.append(layer);
  let drag,ghost,view,plan,area;
  const {actors}=net;
  function robotPosition(a){
    const {root}=a.rig,p=root.position;
    if(root.parent===surface.scene){
      const {left,start,scale,rect}=view;
      const head=a.slot?.mode==='swim'?41:28;
      const size=root.scale.x;
      const x=p.x,y=row(p)-head*size;
      const point=view.portrait?project(x,y,p.z):{x,y,k:1};
      return [rect.left+(point.x-left)/scale,rect.top+(point.y-start)/scale,size*point.k/scale];
    }
    const {width,centre}=plan,{unit,top,dist}=area;
    const k=unit/(1-p.z/dist);
    return [width*unit/2+(p.x-width/2)*k,top+centre*unit+(-p.y-30-centre+.39*p.z)*k,k];
  }

  // A small transparent canvas follows the pointer across the two
  // WebGL viewports. Reuse it on subsequent lifts, including touch.
  function inHand(){
    const stage=new T.Scene(),camera=new T.OrthographicCamera(-62,62,62,-62,.1,650);
    camera.position.set(0,86,300);camera.lookAt(0,0,0);
    const key=new T.DirectionalLight(0xffe1ab,2.9);
    key.position.set(-120,190,140);
    stage.add(new T.HemisphereLight(0xfff9ed,0xe7c8a8,1.8),key);
    const draw=new T.WebGLRenderer({antialias:true,alpha:true});
    draw.setSize(240,240,false);
    layer.append(draw.domElement);
    return {stage,paint({actor,x,y},t){
      const {root,arms,legs,body}=actor.rig;
      root.position.set(0,-26,0);root.rotation.set(0,-.46,.12*Math.sin(t*5));
      root.scale.setScalar(1);body.rotation.x=0;
      for(let j=0;j<2;j++){
        arms[j].rotation.set(-1,0,(j?1:-1)*1.22);
        legs[j].rotation.x=(j?1:-1)*Math.sin(t*8)*.63;
      }
      draw.domElement.style.transform='translate3d('+(x-53)+'px,'+(y-53)+'px,0)';
      draw.render(stage,camera);
    },canvas:draw.domElement};
  }
  function release(d){
    const {top,unit,dist}=area;
    const {left,start,scale,rect}=view;
    const x=d.x,y=d.y;
    const hit={x:left+(x-rect.left)*scale,y:start+(y-rect.top)*scale};
    if(hit.y<980&&!overOpening(hit.x,hit.y)){
      // A long carry from a different floor is a placement. A flick on
      // the lakeside still has its full throwing velocity.
      const k=d.actor.daylight?scale:0;
      // The saddle, water and grass are three different intersections
      // along this ray. Keep the release point on the screen until landing.
      const p=view.portrait?{...atDepth(hit,816),screen:hit,origin:atDepth(hit,1630)}:hit;
      return {p,v:{x:clamp(d.vx*k,-1600,1600),y:clamp(d.vy*k,-1200,1200)}};
    }
    const X=x/unit,Y=(y-top)/unit+27;
    const floors=[plan.lip,...plan.docks,plan.h-166];
    let level=0;
    for(let j=1;j<floors.length;j++){
      if(Math.abs(floors[j]-Y)<Math.abs(floors[level]-Y))level=j;
    }
    const travel=level===7?172:level===3?512:610;
    const distance=level===0?0:clamp((X-plan.x)*net.side(level),75,travel);
    const z=level===0?12:205,f=1-z/dist;
    const origin=V(plan.width/2+(X-plan.width/2)*f,-plan.centre-(Y-plan.centre)*f+.39*z,z);
    return {level,distance,origin};
  }
  function done(e){
    if(!drag||e&&e.pointerId!==drag.id)return;
    const d=drag;drag=null;
    if(d.active){
      if(!e||e.timeStamp-d.time>115)d.vx=d.vy=0;
      net.put(d.actor,release(d));
      ghost.canvas.hidden=true;
      d.button.style.cursor='';
    }
    surface.world.dragging=false;
    surface.wake();awake();
  }
  const buttons=actors.map(a=>{
    const button=document.createElement('button');
    button.type='button';button.setAttribute('aria-label',a.name);
    button.hidden=true;layer.append(button);
    let lifted=false;
    button.addEventListener('pointerdown',e=>{
      if(drag||e.button!==0)return;
      lifted=false;
      drag={id:e.pointerId,actor:a,button,x:e.clientX,y:e.clientY,time:e.timeStamp,vx:0,vy:0};
      button.setPointerCapture(e.pointerId);
    });
    button.addEventListener('pointermove',e=>{
      if(e.pointerId!==drag?.id)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!drag.active){
        if(Math.hypot(dx,dy)<4)return;
        ghost??=inHand();ghost.canvas.hidden=false;
        net.take(a);ghost.stage.add(a.rig.root);
        surface.world.dragging=true;drag.active=lifted=true;
        button.style.cursor='grabbing';
      }
      const rate=1000/Math.max(13,e.timeStamp-drag.time);
      drag.vx=.4*drag.vx+.6*dx*rate;drag.vy=.4*drag.vy+.6*dy*rate;
      drag.x=e.clientX;drag.y=e.clientY;drag.time=e.timeStamp;
      awake();surface.wake();
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,done);
    button.addEventListener('click',e=>{
      if(lifted&&e.detail)return;
      net.dispatch(a);surface.wake();awake();
    });
    return button;
  });
  return {
    stop(){done()},
    tick(state,frame,viewport){
      area=frame;plan=state;view=viewport;
      const h=window.innerHeight,w=window.innerWidth;
      if(drag?.active){
        const edge=clamp(h*.106,52,91),y=drag.y;
        const v=clamp((y-h+edge)/edge,0,1)-clamp((edge-y)/edge,0,1);
        if(v)window.scrollBy({top:v*1100*state.dt,behavior:'instant'});
        ghost.paint(drag,state.t);
      }
      for(const [i,a] of actors.entries()){
        if(a.mode==='held')continue;
        const b=buttons[i],[x,y,k]=robotPosition(a);
        b.hidden=!a.rig.root.visible||drag?.actor!==a&&(y<-30||y>h+30||x<-15||x>w+15);
        if(b.hidden)continue;
        const bw=Math.max(view.portrait?44:27,42*k),bh=Math.max(view.portrait?44:31,62*k);
        b.style.width=bw+'px';b.style.height=bh+'px';
        b.style.transform='translate3d('+(x-bw/2)+'px,'+(y-bh/2)+'px,0)';
      }
    }
  };
}
