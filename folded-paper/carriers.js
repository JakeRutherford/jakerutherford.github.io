import {atDepth,project} from './portrait.js';
import {overOpening} from './opening.js';
import {T,V,row,clamp} from './craft.js';

// Map the same pair of feet into either lens. The text and the world
// share document coordinates, including during pointer-captured scrolling.
export function carriers(net,surface,canvas){
  let ghost,view,plan,area;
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
    const draw=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
    draw.debug.checkShaderErrors=false;
    draw.setSize(240,240,false);
    return {stage,paint({actor},t){
      const {root,arms,legs,body}=actor.rig;
      root.position.set(0,-26,0);root.rotation.set(0,-.46,.12*Math.sin(t*5));
      root.scale.setScalar(1);body.rotation.x=0;
      for(let j=0;j<2;j++){
        arms[j].rotation.set(-1,0,(j?1:-1)*1.22);
        legs[j].rotation.x=(j?1:-1)*Math.sin(t*8)*.63;
      }
      draw.render(stage,camera);
    }};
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
  let held=null;
  return {
    frame(state,frame,rect){
      area=frame;plan=state;view={...surface.view(),rect};
    },
    handle({type,id,...event}){
      const actor=actors[id];
      if(type==='take'){
        ghost??=inHand();
        net.take(actor);ghost.stage.add(actor.rig.root);
        held=actor;
      }else if(type==='put'&&actor===held){
        net.put(actor,release({...event,actor}));held=null;
      }else if(type==='dispatch')net.dispatch(actor);
      surface.world.dragging=!!held;
      surface.wake();
    },
    targets(t){
      if(held)ghost.paint({actor:held},t);
      return actors.map(a=>{
        if(a===held||!a.rig.root.visible)return {name:a.name,hidden:true};
        const [x,y,k]=robotPosition(a);
        return {name:a.name,x,y,w:Math.max(view.portrait?44:27,42*k),h:Math.max(view.portrait?44:31,62*k)};
      });
    }
  };
}
