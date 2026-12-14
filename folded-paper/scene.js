import {panorama} from './panorama.js';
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
import {bottom} from './dimensions.js';
import {T,W,cos,sin,S,V,row,paper,foil} from "./craft.js";
import {portraitCamera,portraitWidth,frame,project,atDepth,atHeight,skyline} from './portrait.js';
import {light} from "./light.js";
import {landscape} from "./valley.js";

// The simulation runs identically on an OffscreenCanvas or the main thread.
export function makePaper(renderer,stock,mobile){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(0,W,610,-610,1,6001);
  camera.position.set(0,3000*sin,3000*cos);camera.lookAt(0,0,0);
  const draw=light(scene,renderer,mobile);
  const portrait=portraitCamera();
  const land=landscape(scene,stock);
  if(renderer.compile){
    const preflight=new T.Mesh(new T.BufferGeometry(),[paper,foil]);
    scene.add(preflight);draw.prepare(camera);scene.remove(preflight);
  }
  const ridge=skyline(scene),shore=portraitShore(scene,land.bank);
  const ledges=path(scene,land),actions=[];
  const pleats=strata(scene,land);
  const world={portrait:mobile,hull:V(),swimmers:[],dragging:false,scan:-10,pollinate:-10};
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
  let sides;
  let left,start,width,height,scale,age=0,focus=null,travel=0,playUntil=0;
  const fixed=actions.filter(a=>!a.grab);
  const surface={
    world,scene,
    view(){return {left,start,scale,width,height,portrait:world.portrait}},
    wake(){playUntil=age+20},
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
    activate(i){
      const action=fixed[i];
      action.run(age);
      playUntil=Math.max(playUntil,age+(action.duration??9));
    },
    targets(){
      return fixed.map(a=>{
        const {name,duplicate,hidden,minSize=44,w,h}=a;
        if(hidden)return {name,duplicate,hidden};
        const {x,y,k=1}=world.portrait?project(a.x,a.y,a.z):a;
        return {name,duplicate,hidden:x+w*k/2<left||x-w*k/2>left+width,
          x:(x-left)/scale,y:(y-start)/scale,
          w:Math.max(w*k/scale,minSize),h:Math.max(h*k/scale,minSize)};
      });
    },
    scroll(top,screen){
      const y=world.portrait?project(meadow.x,row(meadow),meadow.z).y:row(meadow);
      const meadowY=top+(y-start)/scale;
      meadowVisible=meadowY>=0&&meadowY<screen;
      const span=W/scale,t=(screen-top-height/scale)/span;
      travel=S(Math.min(t,-top/span-.13),-.13,.27);
    },
    resize({w,h,mobile,field}){
      world.portrait=mobile;
      scale=(mobile?portraitWidth:field)/w;
      width=w*scale;height=h*scale;
      // Lock the bottom edge to the cut section regardless of text wrapping.
      left=(W-width)*.5;start=bottom-height;
      world.viewWidth=width;
      world.skyTop=world.portrait?atDepth({x:0,y:start},-601).y:start;
      if(world.portrait)frame(portrait,left,start,width,height);
      else{
        Object.assign(camera,{left,right:left+width,top:610-start,bottom:610-start-height});
        camera.updateProjectionMatrix();
      }
      ridge(world.portrait);shore(world.portrait);
      const wide=!mobile&&width>W+1;
      if(wide)sides??=panorama(scene,land,world);
      if(sides)sides.root.visible=wide;
      focus=null;
    },
    point(p){focus=p?{x:left+width*(p.x+1)/2,y:start+height*(1-p.y)/2}:null},
    update(dt,still){
      world.automaticFlights=!still&&meadowVisible;
      const paused=still&&!this.playingAction;
      if(!paused)age+=dt;
      pleats(still?1:travel);
      if(sides?.root.visible)sides.sway(age,focus,dt);
      for(const step of updates)step(age,focus,paused?0:dt,paused);
    },
    draw(){draw(start,height,this.camera,age,world.dragging)},
    release:draw.release
  };
}
