import test from 'node:test';
import assert from 'node:assert/strict';
import {T,V} from '../folded-paper/craft.js';
import {landscape} from '../folded-paper/valley.js';
import {seedPost} from '../folded-paper/seed-post.js';

const land=landscape(new T.Scene(),null);
function station(){
  const scene=new T.Scene(),actions=[];
  const world={irrigation:{nursery:0}};
  const update=seedPost(scene,land,actions,world);
  const button=actions.find(a=>a.name==='Seed glider');
  const craft=scene.children.filter(o=>o.name==='Seed glider');
  const flowers=scene.getObjectByName('Alpine wildflowers');
  const petals=scene.getObjectByName('Wildflower petals');
  const seeds=scene.getObjectByName('Falling seeds');
  return {post:world.post,world,actions,craft,flowers,seeds,petals,
    tap:t=>button.run(t),step:(t,still=false)=>update(t,null,.05,still)};
}

test('Tapping an empty launcher sends one glider and tapping in flight banks it',()=>{
  const {post,actions,craft,step,tap}=station();
  post.bays[1].ready=false;
  step(0);
  tap(0);
  step(.05);
  assert.equal(post.departures,1);
  step(.55);
  assert.ok(craft[0].position.z<900);
  step(1.55);
  const flying=actions.find(a=>a.name==='Flying glider'&&!a.hidden);
  assert.ok(flying);
  flying.run(1.55);
  step(1.98);
  assert.ok(craft[0].rotation.z>.9);
  step(7);
  assert.equal(post.departures,1);
  assert.equal(post.podsFlown,0);
  tap(7);step(7.05);
  assert.equal(post.departures,2);
});

test('An early launch returns a half-loaded pod to its bay for the next flight',()=>{
  const {post,step,tap}=station();
  const bay=post.bays[1];
  for(let i=0;i<10;i++)step(i*.05);
  assert.ok(bay.load.position.distanceTo(bay.point)>1);
  tap(.5);step(.5);
  assert.equal(post.departures,1);
  assert.equal(post.podsFlown,0);
  for(let i=11;i<=150;i++){
    if(i===45)assert.ok(bay.load.position.distanceTo(bay.point)<.01);
    step(i*.05);
  }
  assert.equal(post.departures,1);
  tap(7.5);step(7.55);
  assert.equal(post.departures,2);
  assert.equal(post.podsFlown,1);
  assert.ok(post.bays.every(b=>!b.ready));
});

test('Only visible surface time counts and manual launches reset the quiet interval',()=>{
  const {world,post,step,tap}=station();
  for(let i=0;i<1200;i++)step(i*.05,true);
  world.automaticFlights=false;
  for(let i=1200;i<1500;i++)step(i*.05);
  assert.equal(post.departures,0);
  tap(75);step(75.05);
  assert.equal(post.departures,1);
  for(let i=1502;i<1900;i++)step(i*.05);
  assert.equal(post.departures,1);
  world.automaticFlights=true;
  for(let i=1900;i<2440;i++){
    if(i===2200)tap(i*.05);
    step(i*.05);
    assert.equal(post.departures,i<2200?1:2);
  }
  for(let i=2440;i<2600;i++)step(i*.05);
  assert.equal(post.departures,3);
});

test('Unattended flights spread blooms over several minutes and stop without fresh deliveries',()=>{
  const {post,flowers,step}=station();
  const flights=[];
  for(let i=0;i<=9400;i++){
    const t=i*.05;
    step(t);
    if(post.departures>flights.length)flights.push(t);
    if(t===60)assert.ok(flowers.count>=10&&flowers.count<=20);
    if(t===240)assert.ok(flowers.count>=45&&flowers.count<=70);
    if(t>=420)assert.equal(flowers.count,90);
  }
  assert.equal(flights.length,20);
  assert.ok(flights[0]>=4&&flights[0]<=5);
  for(let i=1;i<flights.length;i++){
    const gap=flights[i]-flights[i-1];
    assert.ok(gap>=14&&gap<=27);
  }
  assert.ok(flights.at(-1)>flights[9]*2);
});

test('Petals unfold at different times on a single pass',()=>{
  const {petals,step,tap}=station();
  const matrix=new T.Matrix4(),opens=[];
  tap(0);
  for(let i=0;i<=220;i++){
    const t=i*.05;
    step(t);
    for(let j=0;j<petals.count;j++){
      petals.getMatrixAt(j,matrix);
      if(matrix.getMaxScaleOnAxis()>.6)opens[j]??=t;
    }
  }
  assert.equal(opens.length,5);
  assert.ok(Math.max(...opens)-Math.min(...opens)>1);
});

test('Rapid taps fill distinct dry patches, then passing planes bend the same 90 stems',()=>{
  const {post,flowers,seeds,step,tap}=station();
  const feet=new Map(),matrix=new T.Matrix4();
  let full=false,bent=false;
  for(let i=0;i<2800;i++){
    const t=i*.05;
    if(i%5===0)tap(t);
    step(t);
    if(full)assert.equal(seeds.count,0);
    assert.ok(flowers.count>=feet.size&&flowers.count<=90);
    const frame=new Set();
    for(let j=0;j<flowers.count;j++){
      flowers.getMatrixAt(j,matrix);
      const p=V().setFromMatrixPosition(matrix);
      const key=p.x+','+p.z;
      frame.add(key);
      if(!feet.has(key)){
        assert.ok(!full&&p.y>4);
        for(const q of feet.values())assert.ok(p.distanceTo(q)>13);
        feet.set(key,p);
      }
      if(full&&Math.abs(matrix.elements[1])>.2)bent=true;
    }
    assert.equal(frame.size,flowers.count);
    for(const key of feet.keys())assert.ok(frame.has(key));
    full=flowers.count===90;
  }
  assert.equal(feet.size,90);
  assert.ok(post.departures>20&&post.departures<=24);
  assert.ok(bent);
});
