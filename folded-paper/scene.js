import {sky} from './sky.js';
import {swifts} from "./swifts.js";
import {ibex} from "./ibex.js";
import {seedPost} from "./seed-post.js";
import {strata} from "./strata.js";
import {path} from "./path.js";
import {village} from "./village.js";
import {railway} from "./rail.js";
import {forest} from "./forest.js";
import {garden} from "./bloom.js";
import {harbour} from './harbour.js';
import {crew} from './crew.js';
import {lake,falls} from "./water.js";
import {T,W,cos,sin,S,V,clamp} from "./craft.js";
import {light} from "./light.js";
import {landscape} from "./valley.js";

export async function makePaper(renderer,schedule){
  const stock=await new T.TextureLoader().loadAsync(new URL('./paper-stock.webp',import.meta.url).href);
  stock.colorSpace=T.SRGBColorSpace;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(0,W,610,-610,1,6001);
  camera.position.set(0,3000*sin,3000*cos);camera.lookAt(0,0,0);
  const draw=light(scene,renderer,camera);
  const land=landscape(scene,stock);
  const ledges=path(scene,land),actions=[];
  const pleats=strata(scene,land);
  const world={hull:V(),swimmers:[],dragging:false,scan:-10,pollinate:-10};
  const post=seedPost(scene,land,actions,world);
  const updates=[
    sky(scene,actions,world),swifts(scene,world),ibex(scene,actions,land,world),post,
    village(scene,land,actions),railway(scene,actions,world),forest(scene,land),
    garden(scene,land,actions,world,ledges),lake(scene,world),falls(scene),harbour(scene,world,actions),crew(scene,land,world,actions)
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
    button.addEventListener("click",e=>{
      run(age);
      if(reduced.matches)playUntil=age+(action.name==='Origami ibex'?action.duration:9);
      schedule();
    });
    controls.append(button);return button;
  });
  const place=(action,i)=>{
    const {x,y,w,h}=action;
    const button=buttons[i];
    button.hidden=!world.dragging&&(x+w/2<left||x-w/2>left+width);
    const cx=(x-left)/scale,cy=(y-start)/scale;
    button.style.left=cx+'px';button.style.top=cy+'px';
    button.style.width=Math.max(w/scale,action.grab?31:42)+'px';
    button.style.height=Math.max(h/scale,42)+'px';
  };
  const mobile=fixed.map((a,i)=>({a,i})).filter(({a})=>a.name==='Irrigation skiff');
  const surface={
    world,scene,
    view(){return {left,start,scale,width,height,rect:controls.getBoundingClientRect()}},
    wake(){playUntil=age+20;schedule()},
    background(dt){
      if(!dt)return;
      age+=dt;
      // Keep the skiff and gardeners in sync with the underground clock.
      updates[2](age,null,dt);post(age,null,dt);
      updates.at(-2)(age,null,dt);updates.at(-1)(age,null,dt);
    }
  };
  return {scene,camera,surface,
    get playingAction(){return world.dragging||age<playUntil},
    attach(panel){
      panel.append(controls);
      scroll=()=>{
        const rect=panel.getBoundingClientRect();
        const span=panel.clientWidth*W/(width||W);
        const t=(window.innerHeight-rect.bottom)/span;
        travel=S(Math.min(t,window.scrollY/span-.13),-.13,.27);
        schedule();
      };
      window.addEventListener("scroll",scroll,{passive:true});
      scroll();
    },
    pixelRatio:(w,h)=>Math.min(2,Math.sqrt(3400000/(w*h))),
    resize(w,h,sky){
      scale=W*.65/(h-sky);
      width=w*scale;height=h*scale;
      left=(W-width)*.5;start=117-sky*scale;
      Object.assign(camera,{left,right:left+width,top:610-start,bottom:610-start-height});
      camera.updateProjectionMatrix();
      scroll?.();
      if(controls.parentElement)fixed.forEach(place);
    },
    point(p){focus=p?{x:left+width*(p.x+1)/2,y:start+height*(1-p.y)/2}:null},
    update(dt,still){
      const paused=still&&!this.playingAction;
      if(!paused)age+=dt;
      pleats(still?1:travel);
      for(const step of updates)step(age,focus,paused?0:dt,paused);
      if(controls.parentElement)for(const {a,i} of mobile)place(a,i);
    },
    draw(){draw(start,height)}
  };
}
