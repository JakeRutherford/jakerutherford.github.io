import {sky} from './sky.js';
import {swifts} from "./swifts.js";
import {ibex} from "./ibex.js";
import {seedPost} from "./seed-post.js";
import {strata} from "./strata.js";
import {path,portraitShore} from "./path.js";
import {village} from "./village.js";
import {railway} from "./rail.js";
import {forest} from "./forest.js";
import {garden} from "./bloom.js";
import {harbour} from './harbour.js';
import {crew} from './crew.js';
import {lake,falls} from "./water.js";
import {T,W,cos,sin,S,V,row} from "./craft.js";
import {portraitCamera,portraitWidth,frame,project,atDepth,atHeight,skyline} from './portrait.js';
import {light} from "./light.js";
import {landscape} from "./valley.js";

export async function makePaper(renderer,schedule){
  const stock=await new T.TextureLoader().loadAsync(new URL('./paper-stock.webp',import.meta.url).href);
  stock.colorSpace=T.SRGBColorSpace;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(0,W,610,-610,1,6001);
  camera.position.set(0,3000*sin,3000*cos);camera.lookAt(0,0,0);
  const draw=light(scene,renderer);
  const phone=matchMedia('(max-width:760px)'),portrait=portraitCamera();
  const land=landscape(scene,stock);
  const ridge=skyline(scene),shore=portraitShore(scene,land.bank);
  const ledges=path(scene,land),actions=[];
  const pleats=strata(scene,land);
  const world={portrait:phone.matches,hull:V(),swimmers:[],dragging:false,scan:-10,pollinate:-10};
  const post=seedPost(scene,land,actions,world);
  const meadow=land.village(615,4.7);
  let meadowVisible=false;
  // Pick against each object's depth, including the flat water plane.
  const layer=(tick,z)=>(t,p,dt,still)=>tick(t,
    p&&world.portrait?(z===null?atHeight(p,0):atDepth(p,z)):p,dt,still,world.portrait);
  const updates=[
    layer(sky(scene,actions,world),-605),layer(swifts(scene,world),437),
    layer(ibex(scene,actions,land,world),816),layer(post,970),
    layer(village(scene,land,actions),-405),layer(railway(scene,actions,world),-77),
    layer(forest(scene,land),560),
    garden(scene,land,actions,world,ledges),layer(lake(scene,world),null),layer(falls(scene),72),harbour(scene,world,actions),crew(scene,land,world,actions)
  ];
  let left,start,width,height,scale,age=0,focus=null,scroll,travel=0;
  let playUntil=0;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const controls=document.createElement("div");
  controls.className="paper-controls";
  const fixed=actions.filter(a=>!a.grab);
  const buttons=fixed.map(action=>{
    const {name,run}=action;
    const button=document.createElement("button");
    button.type="button";button.setAttribute("aria-label",name);
    // Keep one stable keyboard stop on the launcher. A glider can
    // travel beyond the pointer before the visitor releases a click.
    if(action.duplicate){
      button.tabIndex=-1;
      button.style.zIndex='1';
      button.addEventListener('pointerdown',e=>button.setPointerCapture(e.pointerId));
    }
    button.addEventListener("click",e=>{
      run(age);
      if(reduced.matches)playUntil=Math.max(playUntil,age+(action.duration??9));
      schedule();
    });
    controls.append(button);return button;
  });
  const place=(action,i)=>{
    const button=buttons[i];
    if(action.hidden){button.hidden=true;return}
    const {w,h}=action;
    const {x,y,k=1}=world.portrait?project(action.x,action.y,action.z):action;
    button.hidden=x+w*k/2<left||x-w*k/2>left+width;
    const cx=(x-left)/scale,cy=(y-start)/scale;
    button.style.left=cx+'px';button.style.top=cy+'px';
    const min=action.minSize??44;
    button.style.width=Math.max(w*k/scale,min)+'px';
    button.style.height=Math.max(h*k/scale,min)+'px';
  };
  const moving=fixed.map((a,i)=>({a,i})).filter(({a})=>a.moving);
  const surface={
    world,scene,
    view(){return {left,start,scale,width,height,portrait:world.portrait,rect:controls.getBoundingClientRect()}},
    wake(){playUntil=age+20;schedule()},
    background(dt){
      if(!dt)return;
      age+=dt;
      // Keep the skiff and gardeners in sync with the underground clock.
      updates[2](age,null,dt,true);post(age,null,dt,true);
      updates.at(-2)(age,null,dt);updates.at(-1)(age,null,dt);
    }
  };
  return {scene,get camera(){return world.portrait?portrait:camera},surface,
    get playingAction(){return world.dragging||world.saddle.active||age<playUntil},
    attach(panel){
      panel.append(controls);
      scroll=()=>{
        const rect=panel.getBoundingClientRect();
        // Only spend time between flights while the meadow is in view.
        const y=world.portrait?project(meadow.x,row(meadow),meadow.z).y:row(meadow);
        const meadowY=rect.top+(y-start)/scale;
        meadowVisible=meadowY>=0&&meadowY<window.innerHeight;
        const span=panel.clientWidth*W/(width||W);
        const t=(window.innerHeight-rect.bottom)/span;
        travel=S(Math.min(t,window.scrollY/span-.13),-.13,.27);
        schedule();
      };
      window.addEventListener("scroll",scroll,{passive:true});
      scroll();
    },
    pixelRatio:(w,h)=>Math.min(2,Math.sqrt(3400000/(w*h))),
    resize(w,h){
      world.portrait=phone.matches;
      scale=(world.portrait?portraitWidth:W)/w;
      width=w*scale;height=h*scale;
      // Lock the bottom edge to the cut section regardless of text wrapping.
      left=(W-width)*.5;start=117+.65*W-height;
      world.skyTop=world.portrait?atDepth({x:0,y:start},-601).y:start;
      if(world.portrait)frame(portrait,left,start,width,height);
      else{
        Object.assign(camera,{left,right:left+width,top:610-start,bottom:610-start-height});
        camera.updateProjectionMatrix();
      }
      ridge(world.portrait);shore(world.portrait);
      focus=null;
      scroll?.();
      if(controls.parentElement)fixed.forEach(place);
    },
    point(p){focus=p?{x:left+width*(p.x+1)/2,y:start+height*(1-p.y)/2}:null},
    update(dt,still){
      world.automaticFlights=!still&&meadowVisible;
      const paused=still&&!this.playingAction;
      if(!paused)age+=dt;
      pleats(still?1:travel);
      for(const step of updates)step(age,focus,paused?0:dt,paused);
      if(controls.parentElement)for(const {a,i} of moving)place(a,i);
    },
    draw(){draw(start,height,this.camera)}
  };
}
