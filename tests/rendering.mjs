import test from 'node:test';
import assert from 'node:assert/strict';
import {T,V,Cuts,at} from '../folded-paper/craft.js';
import {bottom,caveFrame,entranceFraction,fieldWidth,join,rim,W,panoramaWidth,portraitWidth} from '../folded-paper/dimensions.js';
import {project} from '../folded-paper/portrait.js';
import {swifts} from '../folded-paper/swifts.js';
import {makePaper} from '../folded-paper/scene.js';
import {packPaper} from '../folded-paper/buffers.js';
import {light} from '../folded-paper/light.js';
import {shadowTarget,paperShadow} from '../folded-paper/lighting.js';

const close=(a,b,epsilon=1e-5)=>assert.ok(Math.abs(a-b)<epsilon,`${a} differs from ${b}`);

test('The surface and cave use independent filtered depth textures within device limits',()=>{
  const depths=[];
  for(const size of [1024,2560]){
    const renderer={isWebGLRenderer:true,capabilities:{maxTextureSize:2048}};
    const sun=new T.DirectionalLight();
    sun.shadow.mapSize.set(size,size);
    shadowTarget(renderer,sun);
    const {texture,depthTexture,width}=sun.shadow.map;
    assert.equal(width,Math.min(2048,size));
    assert.equal(texture.format,T.RedFormat);
    assert.equal(depthTexture.compareFunction,T.LessEqualCompare);
    assert.equal(depthTexture.minFilter,T.LinearFilter);
    const shader={uniforms:{},fragmentShader:'#include <shadowmap_pars_fragment>'};
    paperShadow(shader,renderer);
    assert.equal(shader.uniforms.foldDepth.value,depthTexture);
    assert.equal(shader.fragmentShader.match(/texture\(foldDepth,/g).length,4);
    depths.push(depthTexture);
  }
  assert.notEqual(depths[0],depths[1]);
  const pickup={uniforms:{}};
  paperShadow(pickup,{});
  assert.equal(pickup.uniforms.foldDepth,undefined);
});

test('Resizing keeps extra edge smoothing when the surface is near native resolution',()=>{
  const samples=[];
  let width=1280;
  const renderer={
    getDrawingBufferSize:size=>size.set(width,720),
    setRenderTarget(target){if(target)samples.push(target.samples)},
    render(){}
  };
  const draw=light(new T.Scene(),renderer,false);
  for(width of [1280,2048,2048,1280])draw(0,720,new T.OrthographicCamera(),1280);
  assert.deepEqual(samples,[4,2,2,4]);
});

test('Sunlight follows every moving pose, including consecutive idle and pointer frames',()=>{
  let frames=0;
  const renderer={
    getDrawingBufferSize:size=>size.set(1280,800),
    setRenderTarget(){},
    render(scene){
      const sun=scene.children.find(o=>o.isDirectionalLight&&o.castShadow);
      if(!sun)return; // The final colour pass has no scene lights.
      const shadow=sun.shadow;
      assert.ok(shadow.autoUpdate||shadow.needsUpdate,'Stale shadow on surface frame '+frames);
      // Mirror the renderer consuming a refresh and retaining the texture.
      shadow.map??={dispose(){}};
      shadow.needsUpdate=false;
      frames++;
    }
  };
  const art=makePaper(renderer,new T.Texture(),false);
  art.resize({w:1280,h:800,field:1950,mobile:false});
  art.activate(art.targets().findIndex(o=>o.name==='Seed glider'));
  for(const hz of [30,60,120]){
    art.point(hz===30?null:{x:.1,y:-.6});
    for(let i=0;i<5;i++){
      art.update(1/hz,false);
      art.draw();
    }
  }
  assert.equal(frames,15);
  art.release();
});

test('A wide camera keeps the foreground, summit and the cave on the same scale',()=>{
  const world=makePaper({},new T.Texture(),false);
  for(const [w,h] of [[1024,600],[1280,720],[1440,900],[1920,1080],[2560,1080],[3440,1080],[3840,1080]]){
    const sky=w/h>=3.25?Math.max(140,Math.min(224,h*.13)):Math.max(153.6,Math.min(264,h*.22));
    const paper=Math.min(w,Math.max(.465*w,(h-sky)*W/885));
    const height=sky+paper*.65,field=fieldWidth(w,paper*.65,false),px=w/field;
    world.resize({w,h:height,field,mobile:false});
    close(world.surface.world.viewWidth,field);
    assert.ok(field<=panoramaWidth);
    const {camera}=world;
    camera.updateMatrixWorld();
    const projected=p=>{
      const v=p.project(camera);
      return {x:(v.x+1)*w/2,y:(1-v.y)*height/2};
    };
    const peak=projected(at(1117,136,-1000));
    const mouth=projected(at(W/2,rim,1205));
    const lip=projected(at(W/2,995,1335));
    assert.ok(peak.y>sky&&lip.y<=h);
    close(mouth.x,w/2);
    const section=join(1600,field);
    const edge=height-.077*paper;
    close(edge-(section.edge-section.lip)*w/1600,mouth.y);
    close(height-(bottom-rim)*px,mouth.y);
    close(projected(at(W,0,20)).x-projected(at(0,0,20)).x,paper);
    assert.ok(camera.left>=-1028&&camera.right<=2698);
  }
});

test('The entrance shrinks again after a visit below, without reallocating on small reversals',()=>{
  for(const vh of [667,844,1024,1440]){
    const height=Math.round(vh*1.6);
    let fraction=.5;
    for(const [amount,expected] of [[.22,.5],[.48,.5],[.51,1],[.45,1],[1,1],[.36,1],[.3,.5],[.38,.5]]){
      fraction=entranceFraction(height,vh*amount,fraction);
      assert.equal(fraction,expected);
      assert.ok(height*fraction>=vh*(amount+.3));
    }
  }
});

test('The cave buffer covers a phone scroll, with the focal plane pinned to the document',()=>{
  for(const [w,h,mobile] of [[393,852,true],[375,667,true],[1280,720,false]]){
    const unit=w/(mobile?900:1600),dist=mobile?2440:1910;
    const plan={unit,h:13000,canvasHeight:Math.round(h*1.6)};
    const bottom=plan.h*unit;
    for(let top=200;top>h-bottom-1;top-=75.357){
      const {offset,span,middle,centre}=caveFrame(plan,top);
      assert.ok(offset<=Math.max(0,-top-.29*h)+1);
      assert.ok(offset+plan.canvasHeight>=Math.min(bottom,-top+1.29*h)-1);
      // Independently project two depths through Three, then compare them
      // with the screen positions used for the draggable robot controls.
      const camera=new T.PerspectiveCamera(2*Math.atan(span/(2*dist))*180/Math.PI,w/(unit*span),400,5500);
      const rise=dist*.39;
      camera.position.set(0,rise-centre,dist);camera.updateMatrixWorld();
      camera.projectionMatrix.elements[9]=-2*(rise+middle-centre)/span;
      for(const z of [0,205]){
        const y=centre+43;
        const v=V(0,-y,z).project(camera);
        close(offset+(1-v.y)*plan.canvasHeight/2,(centre+(y-centre+.39*z)/(1-z/dist))*unit);
      }
    }
  }
});

test('Packing preserves creases, bright ink and moving vertices',()=>{
  const scene=new T.Scene(),c=new Cuts();
  c.box(V(),17,31,9,new T.Color(1.2,.454,.002));
  c.ball(V(1,5,7),16,7,4,0xffdea8);
  const [model]=c.finish(scene),g=model.geometry;
  const moving=model.clone();
  moving.geometry=g.clone();
  moving.geometry.attributes.position.setUsage(T.DynamicDrawUsage);
  scene.add(moving);
  const before=g.clone();
  packPaper(scene);
  assert.equal(moving.geometry.index,null);
  for(let j=0;j<g.index.count;j++){
    const i=g.index.getX(j);
    for(const [attr,error] of [['position',1e-7],['normal',.004],['color',.001]]){
      for(const axis of ['getX','getY','getZ']){
        close(g.attributes[attr][axis](i),before.attributes[attr][axis](j),error);
      }
    }
  }
  const bytes=a=>Object.values(a.attributes).reduce((sum,b)=>sum+b.array.byteLength,a.index?.array.byteLength??0);
  assert.ok(bytes(g)<bytes(before)*.6);
  const indices=g.index;
  packPaper(scene);
  assert.equal(g.index,indices);
});

test('The opening sky stays clear until live frames advance, then traffic enters at the camera edges',async()=>{
  const {sky}=await import('../folded-paper/sky.js');
  for(const viewWidth of [portraitWidth,W,2048,panoramaWidth]){
    const scene=new T.Scene(),portrait=viewWidth===portraitWidth;
    const tick=sky(scene,[],{portrait,viewWidth});
    const clouds=scene.getObjectsByProperty('name','Cirrus');
    const trails=scene.getObjectsByProperty('name','Contrail');
    const ships=Array.from({length:6},(_,i)=>scene.getObjectByName('Airliner '+(i+1)));
    assert.ok(clouds.length&&trails.length);
    const skyParts=[...clouds,...trails,...ships];
    for(const dt of [0,0,.09,.09,.09,.09,.09]){
      tick(0,null,dt);
      assert.ok(skyParts.every(o=>!o.visible),'An airborne object was visible before the page was moving');
    }
    const entered=new Set();
    for(let i=1;i<540;i++){
      tick(i/30,null,1/30);
      for(const ship of ships){
        if(!ship.visible||entered.has(ship))continue;
        const {x,z}=ship.position;
        const projected=portrait?project(x,0,z).x:x;
        assert.ok(Math.abs(projected-W/2)>viewWidth/2,ship.name+' appeared inside the view');
        entered.add(ship);
      }
    }
    assert.equal(entered.size,ships.length);
    assert.ok(clouds.some(o=>o.visible));
    assert.ok(trails.some(o=>o.visible&&o.geometry.drawRange.count>6));
  }
});

test('Every swift crosses the right edge before disappearing, even on a second hover',()=>{
  for(const viewWidth of [portraitWidth,W,2050,2700,panoramaWidth]){
    const scene=new T.Scene(),portrait=viewWidth===portraitWidth;
    const update=swifts(scene,{portrait,viewWidth});
    const birds=scene.getObjectsByProperty('name','Swift');
    const last=new Map(),gone=new Set();
    for(let i=0;i<180;i++){
      const t=i*.09;
      update(t,i===0||i===123?{x:188,y:505}:null);
      for(const bird of birds){
        const prev=last.get(bird);
        if(bird.visible){
          const {x,z}=bird.position;
          if(prev)assert.ok(x>prev.x&&x-prev.x<50);
          last.set(bird,{x,z});
        }else if(prev){
          const left=portrait?project(prev.x-15,0,prev.z-15).x:prev.x-15;
          assert.ok(left>(W+viewWidth)/2,'Swift vanished in frame at '+viewWidth);
          last.delete(bird);
          gone.add(bird);
        }
      }
    }
    assert.equal(gone.size,7);
  }
});

test('Aircraft and clouds recycle beyond both ends of the widest panorama',async()=>{
  const {sky}=await import('../folded-paper/sky.js');
  const scene=new T.Scene(),tick=sky(scene,[],{viewWidth:panoramaWidth});
  const ships=Array.from({length:6},(_,i)=>scene.getObjectByName('Airliner '+(i+1)));
  const clouds=scene.getObjectsByProperty('name','Cirrus');
  const previous=new Map(),crossed=new Set();
  function check(o,margin){
    const x=o.visible?o.position.x:null,prev=previous.get(o)??null;
    if(prev===null||x===null||Math.abs(x-prev)>1000){
      for(const p of [prev,x])if(p!==null)assert.ok(Math.abs(p-W/2)>panoramaWidth/2+margin,o.name);
      if(prev!==null)crossed.add(o);
    }
    previous.set(o,x);
  }
  let time=0;
  for(let i=0;i<2200;i++){
    time+=.09;
    tick(time,null,.09);
    for(const ship of ships)check(ship,ship.scale.x*76);
  }
  // The slowest clouds take almost an hour to make a full circuit.
  for(const cloud of clouds)previous.set(cloud,cloud.position.x);
  for(let i=0;i<370;i++){
    time+=10;
    tick(time,null,10);
    for(const cloud of clouds)check(cloud,174);
  }
  assert.equal(crossed.size,ships.length+clouds.length);
});
