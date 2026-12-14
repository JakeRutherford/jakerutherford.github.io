// Exercise the same update functions as the browser, without a WebGL context.
import test from 'node:test';
import assert from 'node:assert/strict';
import {lake} from '../folded-paper/water.js';
import {T,V,row,random} from '../folded-paper/craft.js';
import {landscape} from '../folded-paper/valley.js';
import {crew} from '../folded-paper/crew.js';
import {harbour} from '../folded-paper/harbour.js';
import {sky} from '../folded-paper/sky.js';
import {ibex} from '../folded-paper/ibex.js';

function settlement(){
  const scene=new T.Scene(),land=landscape(scene,null);
  const world={hull:V(),swimmers:[]},actions=[];
  const boat=harbour(scene,world,actions),workers=crew(scene,land,world,actions);
  const bots=actions.filter(a=>a.grab);
  let time=0;
  function step(dt){
    time+=dt;
    boat(time,null,dt);
    workers(time,null,dt);
    const {source,wharf,store}=world.irrigation;
    for(const [amount,limit] of [[source,world.irrigation.capacity],[wharf,8],[store,8]]){
      assert.ok(amount>=0&&amount<=limit,'A water tank went outside its capacity');
    }
  }
  return {world,bots,step,scene};
}

test('Skiff cycles between falls and pier and both flower beds stay in bloom',()=>{
  const {world,step,scene}=settlement();
  const nozzle=scene.getObjectByName("Pump nozzle").position;
  const water=world.irrigation;
  let loads=0,deliveries=0;
  for(let i=0;i<1800;i++){
    const before=water.source,flowers=[...water.blooms];
    step(.05);
    if(before===0&&water.source>0){assert.ok(world.hull.x>1200);loads++}
    if(before>0&&water.source===0){assert.ok(world.hull.x<850);deliveries++}
    if(water.source>before)assert.ok(nozzle.distanceTo(V(1301,6,179))<1);
    if(water.source<before)assert.ok(nozzle.distanceTo(water.outlet.clone().add(V(-3,75,0)))<1);
    water.blooms.forEach((n,j)=>assert.ok(n>=flowers[j]));
    if(i>=1100)assert.deepEqual(water.blooms,[5,0,5]);
  }
  assert.ok(water.nursery>3);
  assert.ok(loads>=3&&deliveries>=3);
});

for(const fps of [10,30])test('Three interrupted workers can swim past the skiff and finish at '+fps+' fps',()=>{
  const {world,bots,step}=settlement();
  const dt=1/fps;
  for(let i=0;i<14*fps;i++)step(dt);
  assert.equal(bots.length,3);
  const targets=[{x:790,y:704},{x:780,y:709},{x:796,y:710}];
  for(const [i,bot] of bots.entries()){
    assert.ok(bot.grab(targets[i]));
    bot.release(targets[i],{x:0,y:0});
  }
  let swimming=0;
  for(let i=0;i<100*fps;i++){
    step(dt);
    swimming=Math.max(world.swimmers.length,swimming);
    if(i>28*fps)assert.equal(world.swimmers.length,0,'Blocked rescue ladder');
  }
  assert.equal(swimming,3);
  assert.deepEqual(world.irrigation.blooms,[5,0,5]);
});

test('A launch diverts a crossing flight without slowing its forward motion',()=>{
  function flight(launch){
    const scene=new T.Scene(),actions=[];
    const step=sky(scene,actions,{});
    // Wait for the first arrival to be on its approach. Trigger the
    // launch when the jet is about 3.6 seconds away from the pad.
    const plane=scene.getObjectByName('Airliner 1');
    let frame=0;
    while((!plane.visible||plane.position.x<550)&&frame<600)step(++frame/30,null,1/30);
    assert.ok(frame<600);
    if(launch)actions.find(a=>a.name==='Ridge beacon').run(frame/30);
    return {plane,step:()=>step(++frame/30,null,1/30)};
  }
  const normal=flight(false),diverted=flight(true);
  let maxHeight=0,maxDepth=0;
  for(let i=1;i<=180;i++){
    const a=normal.plane.position,b=diverted.plane.position;
    normal.step();
    diverted.step();
    assert.equal(a.x,b.x);
    maxHeight=Math.max(maxHeight,Math.abs(row(a)-row(b)));
    maxDepth=Math.max(maxDepth,Math.abs(a.z-b.z));
  }
  assert.ok(maxHeight>45&&maxDepth>120);
  assert.ok(Math.abs(row(normal.plane.position)-row(diverted.plane.position))<2);
});

test('After repeated mixed land and water throws the quay and both gardening routes keep working',()=>{
  const {bots,world,step}=settlement(),rnd=random(100);
  const advance=n=>{for(let i=0;i<n;i++)step(.05)};
  advance(1050);
  for(let run=0;run<14;run++){
    for(let i=0;i<1+3*rnd();i++){
      const bot=bots[Math.floor(rnd()*3)];
      const p={x:580+600*rnd(),y:640+rnd()*360};
      bot.grab(p);advance(1);bot.release(p,V());
      advance(Math.floor(rnd()*21));
    }
    advance(540);
    const {scan,pollinate,irrigation}=world,water=irrigation.nursery;
    advance(560);
    assert.ok(world.scan>scan,'Lower bed stalled on round '+run);
    assert.ok(world.pollinate>pollinate,'Upper bed stalled on round '+run);
    assert.ok(irrigation.nursery>water,'Pier delivery stalled on round '+run);
  }
});

test('Hover raises only the chosen paper strip and releases it completely',()=>{
  const scene=new T.Scene(),tick=lake(scene,{});
  const bands=scene.children.filter(o=>o.name.startsWith('Water sheet'));
  const start=bands.map(o=>o.geometry.attributes.position.array.slice());
  function raised(point){
    for(let i=0;i<60;i++)tick(i/30,point,1/30);
    const result=[];
    bands.forEach((o,i)=>{
      const pos=o.geometry.attributes.position;
      let high=0;
      for(let n=0;n<pos.count;n++){
        assert.equal(pos.getX(n),start[i][n*3]);
        assert.equal(pos.getZ(n),start[i][n*3+2]);
        high=Math.max(high,pos.getY(n)-start[i][n*3+1]);
      }
      if(high>0){assert.ok(Math.abs(high-7)<.01);result.push(i)}
    });
    return result;
  }
  const a=raised({x:980,y:677}),b=raised({x:980,y:765});
  assert.equal(a.length,1);assert.equal(b.length,1);
  assert.notDeepEqual(a,b);
  assert.deepEqual(raised({x:939,y:892}),[]);
});

test('Hover turns a turbine into the breeze and increases its peak speed by 30 percent',()=>{
  const scene=new T.Scene(),step=sky(scene,[],{});
  const hub=scene.getObjectByName('Yaw joint'),rotor=hub.getObjectByName('Turbine blades');
  const centre={x:382,y:284};
  for(let j=0;j<=90;j++)step(j/30,centre,1/30);
  const before=rotor.rotation.z;
  step(91/30,centre,1/30);
  const gain=(before-rotor.rotation.z)*30/(.57+.12*Math.cos(centre.x));
  assert.ok(Math.abs(gain-2.53*1.3)<.13);
  for(let j=92;j<122;j++)step(j/30,{x:334,y:284},1/30);
  const left=hub.rotation.y;
  for(let j=122;j<152;j++)step(j/30,{x:430,y:284},1/30);
  assert.ok(hub.rotation.y-left>1);
  for(let j=152;j<182;j++)step(j/30,null,1/30);
  assert.ok(Math.abs(hub.rotation.y+.39)<.01);
});

test('The ibex looks up at the visitor and relaxes again after the cursor leaves',()=>{
  const scene=new T.Scene(),step=ibex(scene,[],landscape(scene,null),{});
  const face=scene.getObjectByName('Ibex head');
  for(let j=0;j<30;j++)step(6+j/30,{x:1512,y:630},1/30);
  assert.ok(face.rotation.y>.5);
  for(let j=0;j<30;j++)step(7+j/30,null,1/30);
  assert.ok(Math.abs(face.rotation.y)<.03);
});

test('All ten pots and both cisterns receive water by gravity at close range',()=>{
  const {world,step}=settlement();
  const pots=new Set(),taps=new Set();
  for(let i=0;i<1300;i++){
    const before=world.team.people.map(b=>({b,water:b.water,job:b.job}));
    step(.05);
    for(const {b,water,job} of before){
      if(b.water===water)continue;
      assert.ok(job);
      const from=job.filling?job.target:b.can.spout();
      const to=job.filling?b.can.mouth():job.target;
      assert.ok(from.y>to.y,'Water must descend');
      assert.ok(Math.hypot(from.x-to.x,from.z-to.z)<7,'No long stream');
      assert.ok(b.root.position.distanceTo(job.stand)<1);
      if(job.plant)pots.add(job.plant);
      if(job.filling)taps.add(b.id);
    }
  }
  assert.equal(pots.size,10);
  assert.equal(taps.size,3);
});

test('Both gardeners can water a pair of separated grass plots before refilling',()=>{
  const {world,step}=settlement();
  const pots=[new Set(),null,new Set()];
  const refilled=new Set();
  for(let i=0;i<800&&refilled.size<2;i++){
    step(.05);
    for(const {id,job} of world.team.people){
      if(id===1||!job||refilled.has(id))continue;
      if(job.duty==='water')pots[id].add(job.plant);
      if(job.filling){
        assert.equal(pots[id].size,2);
        const [a,b]=[...pots[id]];
        assert.equal(a.needed,0);
        assert.equal(b.needed,0);
        assert.ok(a.p.distanceTo(b.p)>70);
        refilled.add(id);
      }
    }
  }
  assert.equal(refilled.size,2);
});
