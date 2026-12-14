import test from 'node:test';
import assert from 'node:assert/strict';
import {T} from '../folded-paper/craft.js';
import {station} from '../folded-paper/station.js';

const names=['Laboratory','Fossil dig','Hydroelectric plant','Grow room','Archive','Marine observatory'];
function floors(width){
  const mobile=width===900;
  const rows=mobile?[652,1852,3262,4988,6534,8010]:[638,1262,1886,2510,3134,3758];
  return {width,x:mobile?68:800,h:rows.at(-1)+1235,rows,docks:rows.map(y=>y+119),
    mouth:width/2,lip:mobile?114:192,edge:mobile?184:310,ratio:mobile?.565:.96};
}

test('Underground levels retain depth, bridge direction and a central opening across resizes',()=>{
  const scene=new T.Scene(),mine=station(scene);
  assert.equal(scene.getObjectByName('Shaft lift'),undefined);
  const rooms=names.map(n=>scene.getObjectByName(n));
  let count;
  for(const width of [1600,900,1600]){
    const plan=floors(width);
    mine.layout(plan);
    const opening=scene.getObjectByName('Meadow opening');
    assert.equal(opening.position.x,width/2);
    assert.equal(opening.position.y,-plan.lip);
    opening.traverse(m=>{
      if(m.isMesh)assert.ok(!m.castShadow&&!m.receiveShadow);
    });
    count??=scene.children.length;
    assert.equal(count,scene.children.length,'Previous opening must be removed on resize');
    for(const [i,room] of rooms.entries()){
      mine.update({...plan,t:i,dt:.033,centre:plan.rows[i],span:1010});
      assert.equal(plan.docks[i],119-room.position.y);
      assert.equal(room.visible,true);
      const side=width===1600&&(i===1||i===4)?-1:1;
      assert.equal(Math.sign(room.position.x-plan.x),side);
      assert.equal(room.scale.x,side);
      const extent=new T.Box3().setFromObject(room);
      assert.ok(extent.min.z<-400&&extent.max.z>135,names[i]+' must reach out from the back wall');
    }
    assert.equal(rooms[0].visible,false);
  }
});

test('Each chamber responds to activation independently of its normal motion',()=>{
  const plan=floors(1600);
  const state={...plan,t:1.2,dt:1/30,centre:2450,span:5400};
  const pose=(scene,name)=>{
    const matrices=[];
    scene.getObjectByName(name).traverse(node=>{
      if(node.isMesh)matrices.push(...node.matrixWorld.elements);
    });
    assert.ok(matrices.length&&matrices.every(Number.isFinite));
    return matrices;
  };
  function simulate(active){
    const scene=new T.Scene(),mine=station(scene);
    mine.layout(plan);
    if(active)names.forEach((_,i)=>mine.activate(i,0));
    mine.update(state);
    scene.updateMatrixWorld(true);
    return names.map(name=>pose(scene,name));
  }
  const idle=simulate(false),active=simulate(true);
  names.forEach((name,i)=>assert.notDeepEqual(active[i],idle[i],name));
});


test('The grow room uses vacant pots and never plants into a growing or harvesting crop',()=>{
  const scene=new T.Scene(),mine=station(scene),plan=floors(1600);
  mine.layout(plan);
  const pots=Array.from({length:10},(_,i)=>scene.getObjectByName('Nursery pot '+i));
  const view=t=>{
    mine.update({...plan,t,dt:.05,centre:plan.rows[3],span:900,y:plan.lip});
    return pots.map(p=>p.visible?p.scale.x:0);
  };
  const initial=view(0);
  assert.equal(initial.filter(x=>x===1).length,6);
  assert.ok(mine.plant(.1));
  assert.ok(mine.plant(.2));
  const next=view(1);
  for(const [i,size] of initial.entries())if(size===1)assert.equal(next[i],1);
  assert.equal(next.filter(x=>x>0&&x<1).length,2);
  assert.ok(mine.plant(1.1));
  assert.ok(mine.plant(1.2));
  assert.equal(mine.plant(1.3),false);
  assert.equal(view(3).filter(x=>x===0).length,2);
  assert.ok(mine.plant(4));
});
