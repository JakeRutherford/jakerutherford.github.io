import {packPaper} from './buffers.js';
import {caveFrame} from './dimensions.js';
import {T} from './craft.js';
import {makePaper} from './scene.js';
import {traffic} from './traffic.js';
import {carriers} from './carriers.js';
import {station} from './station.js';
import {illumination} from './mine-light.js';

// The worker downloads the ridge alongside the modules. In-page
// rendering starts the image load before building the geometry.
async function stockTexture(stock,bitmap){
  stock.colorSpace=T.SRGBColorSpace;
  const url=new URL('./ridge-stock.webp',import.meta.url);
  stock.flipY=!bitmap;
  stock.image=bitmap??await new T.ImageLoader().loadAsync(url.href);
  stock.needsUpdate=true;
}

// Both 3D scenes share a simulation clock and robot rigs. Only the current
// input, hit rectangles and a transferable cavern frame cross threads.
export async function createEngine({day,depths,hand,mobile,bitmap},refresh){
  const stock=new T.Texture(),textureReady=stockTexture(stock,bitmap);
  const renderer=new T.WebGLRenderer({canvas:day,alpha:false,antialias:false});
  renderer.debug.checkShaderErrors=false;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  const world=makePaper(renderer,stock,mobile);
  const scene=new T.Scene();
  // Request the second context while the surface shaders are still being
  // linked. Opening it after the first paint can stall a running animation.
  const draw=illumination(depths,scene,mobile);
  let ready=false,preparing=false,mine,plan,last=0,t=0,playUntil=0,surfaceReady=false;
  let openingOnly=true;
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
  await textureReady;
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
    // Give the surface an independent frame before starting on the rooms.
    const atSurface=visible&&top>=-1;
    const build=!mine&&(surfaceReady||!atSurface||events.some(e=>e.type==='room'));
    if(build){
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
      if(!preparing){
        preparing=true;
        const resume=()=>{ready=true;refresh()};
        // A failed optional warm-up can still use regular shader linking.
        draw.prepare().then(resume,resume);
      }
      // At the lake only the static rock throat is visible. Retain the
      // last frame until a courier enters it or the viewer scrolls down.
      const busy=caveTop<0||screen-caveTop>(plan.rows[0]-440)*unit||
        net.actors.some(({rig})=>rig.root.parent===scene&&-rig.root.position.y<plan.edge+170);
      const expand=openingOnly&&(!atSurface||screen-caveTop>canvasHeight*.30);
      if(ready&&(busy||caveDirty||expand)){
        caveUsed=now;
        // On arrival only the mouth of the cave is exposed. Draw half
        // the buffer until the first descent, keeping at least 30% of
        // a viewport in reserve and the camera still on the same axis.
        if(expand)openingOnly=false;
        const fraction=openingOnly ? .5 : 1;
        const frame=openingOnly?{...state,span:state.span*.5,middle:state.span*.25}:state;
        mine.update(frame);
        draw(frame,w,canvasHeight*fraction,dpr);
        cave={offset:frame.offset,fraction};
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
