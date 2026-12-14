import {packPaper} from './buffers.js';
import {caveFrame} from './dimensions.js';
import {T} from './craft.js';
import {makePaper} from './scene.js';
import {traffic} from './traffic.js';
import {carriers} from './carriers.js';
import {station} from './station.js';
import {illumination} from './mine-light.js';

async function stockTexture(){
  const url=new URL('./paper-stock.webp',import.meta.url);
  let stock;
  if(typeof document==='undefined'){
    const response=await fetch(url);
    if(!response.ok)throw new Error('Cannot load paper texture');
    const image=await createImageBitmap(await response.blob(),{imageOrientation:'flipY'});
    stock=new T.Texture(image);
    stock.flipY=false;stock.needsUpdate=true;
  }else stock=await new T.TextureLoader().loadAsync(url.href);
  stock.colorSpace=T.SRGBColorSpace;
  return stock;
}

// Both 3D scenes share a simulation clock and robot rigs. Only the current
// input, hit rectangles and a transferable cavern frame cross threads.
export async function createEngine({day,depths,hand,mobile},refresh){
  const stock=stockTexture();
  const renderer=new T.WebGLRenderer({canvas:day,alpha:false,antialias:false});
  renderer.debug.checkShaderErrors=false;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  const world=makePaper(renderer,await stock,mobile);
  const scene=new T.Scene();
  let ready=false,mine,draw,plan,last=0,t=0,playUntil=0,surfaceReady=false;
  let caveDirty=true,dayLost=false,caveLost=false;
  let dayUsed,caveUsed;
  const parked=2200;
  for(const node of [day,depths]){
    node.addEventListener('webglcontextlost',e=>{
      e.preventDefault();
      if(node===day){dayLost=true;surfaceReady=false}
      else caveLost=true;
    });
    node.addEventListener('webglcontextrestored',()=>{
      if(node===day)dayLost=false;
      else caveLost=false;
      caveDirty=true;refresh();
    });
  }
  const net=traffic(scene,world.surface,{
    activate:(i,time)=>mine?.activate(i,time),
    plant:time=>mine?.plant(time)
  });
  const handles=carriers(net,world.surface,hand);
  function floors(){
    mine.layout(plan);
    packPaper(scene);
    caveDirty=true;
  }
  function change(next){
    const {w,dayHeight:h,dpr,mobile}=next;
    const scale=Math.min(dpr,mobile?1.75:2,Math.sqrt((mobile?1250000:2850000)/(w*h)));
    const cw=Math.round(w*scale),ch=Math.round(h*scale);
    if(day.width!==cw||day.height!==ch)renderer.setSize(cw,ch,false);
    world.resize({...next,h});
    packPaper(world.scene);
    // The browser chrome can resize without changing a single floor.
    if(!plan||plan.width!==next.width||plan.h!==next.h||plan.field!==next.field||
      plan.rows.some((y,i)=>y!==next.rows[i])){
      net.changeFloors(next);
      plan=next;
      if(mine)floors();
    }else plan=next;
    caveDirty=true;
  }
  return ({layout,now,top,caveTop,screen,point,events,reduced})=>{
    if(layout)change(layout);
    const {unit,dayHeight:h,w,dpr,canvasHeight}=plan;
    const visible=top+h>0&&top<screen&&!dayLost;
    const area={top:caveTop,unit,dist:plan.mobile?2440:1910};
    const state={...plan,...caveFrame(plan,caveTop),t};
    const needCave=!caveLost&&caveTop<screen+110&&caveTop+plan.h*unit>0;
    // Present the lake before constructing the six rooms and their machinery.
    if(!mine&&(surfaceReady||!visible||events.some(e=>e.type==='room'))){
      mine=station(scene);
      floors();
    }
    handles.frame(state,area,{left:0,top});
    for(const event of events){
      if(event.type==='scene')world.activate(event.id);
      else if(event.type==='room'){
        mine.activate(event.id,t,true);
        playUntil=Math.max(playUntil,t+(event.id>=4?17:4.15));
      }else{
        handles.handle(event);
        playUntil=t+30;
      }
    }
    const moving=!reduced||t<playUntil||world.playingAction;
    const dt=moving?Math.min(.09,(now-last)/1000):0;
    last=now;t+=dt;state.t=t;state.dt=dt;
    net.step(t,dt);
    if(visible){
      dayUsed=now;
      world.scroll(top,screen);
      world.point(point);
      world.update(dt,reduced);
      world.draw();
      surfaceReady=true;
    }else{
      world.surface.background(dt);
      // Keep the simulation alive but give the large multisample and
      // shadow buffers back to the device away from the transition.
      if(dayUsed&&now-dayUsed>parked&&!dayLost){
        world.release();dayUsed=0;
      }
    }
    let cave;
    if(mine&&needCave){
      if(!draw){
        draw=illumination(depths,scene,plan.mobile);
        const resume=()=>{ready=true;refresh()};
        // A failed optional warm-up can still use regular shader linking.
        draw.prepare().then(resume,resume);
      }
      // At the lake only the static rock throat is visible. Retain the
      // last frame until a courier enters it or the viewer scrolls down.
      const busy=caveTop<0||screen-caveTop>(plan.rows[0]-440)*unit||
        net.actors.some(({rig})=>rig.root.parent===scene&&-rig.root.position.y<plan.edge+170);
      if(ready&&(busy||caveDirty)){
        caveUsed=now;
        mine.update(state);
        draw(state,w,canvasHeight,dpr);
        cave={offset:state.offset};
        if(depths.transferToImageBitmap)cave.image=depths.transferToImageBitmap();
        caveDirty=busy;
      }
    }
    if(caveUsed&&now-caveUsed>parked&&!caveLost){
      draw.release();caveUsed=0;
    }
    return {surfaceReady,cave,targets:world.targets(),robots:handles.targets(t),moving:moving||!mine};
  };
}
