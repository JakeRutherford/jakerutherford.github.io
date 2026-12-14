import test from 'node:test';
import assert from 'node:assert/strict';
import {at,row,T,V} from '../folded-paper/craft.js';
import {centre,rim} from '../folded-paper/opening.js';
import {project,atDepth,atHeight,portraitCamera,portraitWidth,frame,skyline} from '../folded-paper/portrait.js';
import {ridge} from '../folded-paper/ridge.js';
import {sky} from '../folded-paper/sky.js';

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' differs from '+b);
const left=centre-portraitWidth/2;
test('The phone camera, interactive controls and water picks agree at different intro heights',()=>{
  const camera=portraitCamera();
  camera.updateMatrixWorld();
  for(const height of [1720,1980,2220]){
    const top=1203.8-height;
    frame(camera,left,top,portraitWidth,height);
    for(const p of [at(879,444,-601),at(1302,617,816),V(1065,132,970),V(810,0,491),V(622,43,1110)]){
      const point=project(p.x,row(p),p.z);
      const clip=p.clone().project(camera);
      close(point.x,left+(clip.x+1)*portraitWidth/2);
      close(point.y,top+(1-clip.y)*height/2);
      assert.ok(Math.abs(clip.x)<1&&Math.abs(clip.y)<1&&Math.abs(clip.z)<1);
      for(const picked of [atDepth(point,p.z),atHeight(point,p.y)]){
        close(picked.x,p.x);
        close(picked.y,row(p));
      }
    }
  }
});

test('The lip stays centred at full scale while both ends of the railway fit above it',()=>{
  const opening=project(centre,rim,1205);
  close(opening.x,centre);
  close(opening.y,rim);
  close(opening.k,1);
  for(const x of [1000,1500]){
    const p=project(x,461,-77);
    assert.ok(p.x>left&&p.x<left+portraitWidth);
    assert.ok(p.k<opening.k);
  }
});

test('Rotating back to desktop restores the original snowy ridge exactly',()=>{
  const scene=new T.Scene();
  ridge(scene,null);
  const change=skyline(scene);
  const geo=scene.getObjectByName('Snowline').geometry;
  const initial=geo.attributes.position;
  for(let i=0;i<3;i++){
    change(true);
    assert.notEqual(geo.attributes.position,initial);
    change(false);
    assert.equal(geo.attributes.position,initial);
    assert.equal(scene.children.filter(o=>o.visible).length,1);
  }
});

test('The launch clears the extra sky above a wrapped introduction',()=>{
  const top=-1100;
  const world={portrait:true,skyTop:atDepth({x:0,y:top},-601).y};
  const scene=new T.Scene(),actions=[];
  const update=sky(scene,actions,world);
  actions.find(a=>a.name==='Ridge beacon').run(0);
  update(6.75,null,.05);
  const rocket=scene.getObjectByName('Launch vehicle');
  const p=rocket.localToWorld(V(0,-33,0));
  assert.ok(rocket.visible);
  assert.ok(project(p.x,row(p),p.z).y<top);
});
