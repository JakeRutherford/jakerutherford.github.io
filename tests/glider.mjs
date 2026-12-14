import test from 'node:test';
import assert from 'node:assert/strict';
import {T,V} from '../folded-paper/craft.js';
import {landscape} from '../folded-paper/valley.js';
import {ibex} from '../folded-paper/ibex.js';
import {seedPost} from '../folded-paper/seed-post.js';
import {W,panoramaWidth} from '../folded-paper/dimensions.js';

const land=landscape(new T.Scene(),null);
function station(withIbex=false){
  const scene=new T.Scene(),actions=[];
  const world={irrigation:{nursery:0}};
  const update=seedPost(scene,land,actions,world);
  const animal=withIbex?ibex(scene,actions,land,world):null;
  const button=actions.find(a=>a.name==='Seed glider');
  const craft=scene.children.filter(o=>o.name==='Seed glider');
  const flowers=scene.getObjectByName('Alpine wildflowers');
  const petals=scene.getObjectByName('Wildflower petals');
  const seeds=scene.getObjectByName('Falling seeds');
  return {scene,post:world.post,world,actions,craft,flowers,seeds,petals,
    tap:t=>button.run(t),
    step(t,still=false,dt=.05){
      animal?.(t,null,dt,still);
      update(t,null,dt,still);
    }};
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

test('The glider clears the outer trees before reloading, even if the window widens in flight',()=>{
  for(const width of [W,2048,2650,panoramaWidth]){
    const {world,craft,step,tap,flowers}=station();
    const plane=craft[0];
    world.automaticFlights=false;
    tap(0);
    let last,cleared=false;
    for(let i=0;i<120;i++){
      const t=i*.09;
      if(t>5)world.viewWidth=width;
      step(t,false,.09);
      if(plane.visible&&plane.position.x<400){
        if(last)assert.ok(plane.position.x<last&&last-plane.position.x<45);
        last=plane.position.x;
      }else if(last!==undefined&&!cleared){
        assert.ok(last+35<(W-width)/2,'Wing still in view at '+width);
        cleared=true;
      }
    }
    assert.ok(cleared&&plane.visible&&plane.position.x>1000);
    assert.equal(flowers.count,5);
  }
});

test('Narrowing the view during an extended flight still lets the next glider rise from the cradle',()=>{
  const {world,craft,step,tap}=station();
  world.viewWidth=panoramaWidth;
  world.automaticFlights=false;
  tap(0);
  for(let i=0;i<=130;i++)step(i*.05);
  const plane=craft[0];
  assert.ok(plane.visible&&plane.position.x<0);
  world.viewWidth=W;
  step(6.55);
  assert.ok(!plane.visible);
  step(6.65);
  assert.ok(plane.visible&&plane.position.x>1000&&plane.position.y<10);
  step(7.4);
  assert.ok(plane.position.y>120);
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

test('Unattended flights spread blooms over several minutes and stop when every site is occupied',()=>{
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

test('Rapid taps fill distinct dry patches and never send an empty flight',()=>{
  const {post,flowers,seeds,step,tap}=station();
  const feet=new Map(),matrix=new T.Matrix4();
  let full=false;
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
    }
    assert.equal(frame.size,flowers.count);
    for(const key of feet.keys())assert.ok(frame.has(key));
    full=flowers.count===90;
  }
  assert.equal(feet.size,90);
  assert.equal(post.departures,20);
});

test('A single click opens the hatch, the second sends the ibex, and only a new drop restores the flowers',()=>{
  const {actions,world,scene,flowers,post,tap,step}=station(true);
  const ibex=actions.find(a=>a.name==='Origami ibex');
  const body=scene.getObjectByName('Origami ibex');
  const home=body.position.clone();
  world.automaticFlights=false;
  tap(0);
  for(let i=0;i<200;i++)step(i*.05);
  assert.equal(flowers.count,5);
  ibex.run(10);
  for(let i=200;i<220;i++)step(i*.05);
  assert.ok(!world.saddle.active);
  assert.ok(body.position.equals(home));
  ibex.run(11);
  assert.ok(world.saddle.active);
  let eating=false;
  for(let i=220;i<860;i++){
    step(i*.05);
    if(flowers.count<5&&body.visible&&body.position.z<200)eating=true;
  }
  assert.ok(eating);
  assert.equal(flowers.count,0);
  assert.equal(world.meadow.coverage,0);
  assert.equal(post.departures,1);
  assert.ok(body.visible&&body.position.equals(home)&&!world.saddle.active);
  tap(43);
  for(let i=860;i<1060;i++)step(i*.05);
  assert.equal(post.departures,2);
  assert.equal(flowers.count,5);
});

for(const rapid of [false,true]){
  test('Two complete meadow cycles with '+(rapid?'continuous launch requests':'automatic flights'),()=>{
    const {world,scene,flowers,seeds,tap,step}=station(true);
    const head=scene.getObjectByName('Ibex head');
    const goat=scene.getObjectByName('Origami ibex');
    const home=goat.position.clone(),matrix=new T.Matrix4();
    let trips=0,cleared=0,restored=0,started=0,falling=false,previous=0;
    const dt=rapid?.1:.05;
    for(let i=0;i*dt<(rapid?360:900);i++){
      const t=i*dt;
      if(rapid)tap(t);
      step(t,false,dt);
      if(world.saddle.active&&!started){
        assert.equal(flowers.count,90);
        started=t;trips++;
      }
      if(started){
        assert.ok(t-started<33,'The ibex must finish even with a launch on every frame');
        if(seeds.count)falling=true;
        if(flowers.count<previous){
          assert.equal(cleared,trips-1);
          assert.ok(goat.visible&&goat.position.z<200&&goat.position.y>0);
          assert.ok(head.localToWorld(V(-32,-20,0)).y>0);
          if(!flowers.count)cleared++;
        }
        if(!world.saddle.active){
          assert.ok(goat.visible&&goat.position.equals(home));
          assert.equal(cleared,trips);
          started=0;
        }
      }
      if(cleared>restored&&flowers.count>0){
        assert.ok(falling,'New growth requires a glider delivery');
        restored++;falling=false;
      }
      if(previous!==flowers.count){
        const positions=new Set();
        for(let j=0;j<flowers.count;j++){
          flowers.getMatrixAt(j,matrix);
          positions.add(matrix.elements[12]+','+matrix.elements[14]);
        }
        assert.equal(positions.size,flowers.count);
      }
      previous=flowers.count;
    }
    assert.deepEqual([trips,cleared,restored],[2,2,2]);
    assert.ok(!world.saddle.active);
  });
}

test('An immediate double click reaches the first glider delivery just as it opens',()=>{
  const {actions,world,flowers,step}=station(true);
  const ibex=actions.find(a=>a.name==='Origami ibex');
  let peak=0,ate=false;
  for(let i=0;i<=450;i++){
    const t=i*.05;
    if(i===1||i===4)ibex.run(t);
    step(t);
    peak=Math.max(peak,flowers.count);
    if(peak===5&&flowers.count===0)ate=true;
  }
  assert.ok(ate);
  assert.ok(!world.saddle.active);
});
