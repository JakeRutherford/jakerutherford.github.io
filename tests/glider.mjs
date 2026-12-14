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
  const seeds=scene.getObjectByName('Falling seeds');
  return {post:world.post,world,actions,craft,flowers,seeds,
    tap:t=>button.run(t),step:(t,still=false)=>update(t,null,.05,still)};
}

test('Takeoff works with empty bays, on the first frame and during another flight',()=>{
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
  step(1.6);
  assert.equal(post.departures,2);
  assert.equal(post.podsFlown,0);
  assert.equal(craft.filter(p=>p.visible).length,2);
});

test('The launcher remembers a tap as the next wings unfold and preserves a moving pod',()=>{
  const {post,step,tap}=station();
  step(0);
  tap(.18);step(.2);
  assert.equal(post.departures,1);
  assert.equal(post.podsFlown,0);
  tap(.4);
  for(let i=5;i<=45;i++)step(i*.1);
  assert.equal(post.departures,2);
  assert.equal(post.podsFlown,1);
  assert.ok(post.bays.every(b=>!b.ready));
});

test('Flights recur within nine seconds without any delivery, and reduced motion honours manual launch',()=>{
  const {world,post,step,tap}=station();
  world.automaticFlights=false;
  step(0,true);
  step(3);
  assert.equal(post.departures,0);
  tap(3);step(3.05);
  assert.equal(post.departures,1);
  step(18);
  assert.equal(post.departures,1);
  world.automaticFlights=true;
  let last=18;
  for(let i=0;i<1200;i++){
    const t=18+i*.05,before=post.departures;
    step(t);
    if(post.departures>before)last=t;
    assert.ok(t-last<=9.05);
  }
  assert.ok(post.departures>=8);
});

test('Rapid taps fill distinct dry patches, then passing planes bend the same 90 stems',()=>{
  const {post,flowers,seeds,step,tap}=station();
  const feet=new Map(),matrix=new T.Matrix4();
  let full=false,bent=false;
  for(let i=0;i<730;i++){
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
  assert.ok(post.departures>20);
  assert.ok(bent);
});
