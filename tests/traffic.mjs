import test from 'node:test';
import assert from 'node:assert/strict';
import {T,V,row} from '../folded-paper/craft.js';
import {atDepth,project,portraitWidth} from '../folded-paper/portrait.js';
import {landscape} from '../folded-paper/valley.js';
import {harbour} from '../folded-paper/harbour.js';
import {crew} from '../folded-paper/crew.js';
import {traffic} from '../folded-paper/traffic.js';
import {ibex} from '../folded-paper/ibex.js';
import {garden} from '../folded-paper/bloom.js';
import {path} from '../folded-paper/path.js';
import {seedPost} from '../folded-paper/seed-post.js';
import {W,panoramaWidth} from '../folded-paper/dimensions.js';
function valley(withGliders=false,portrait=false){
  const scene=new T.Scene(),mineScene=new T.Scene(),world={hull:V(),swimmers:[],portrait};
  const land=landscape(scene,null),actions=[];
  const herd=ibex(scene,actions,land,world),bloom=garden(scene,land,actions,world,path(scene,land));
  const post=withGliders?seedPost(scene,land,actions,world):null;
  const skiff=harbour(scene,world,[]),crewTick=crew(scene,land,world,[]);
  const net=traffic(mineScene,{scene,world},{activate(){}});
  const plan={width:1600,lip:189,x:800,docks:[765,1390,2090,2770,3401,4110],mouth:800,h:5250,edge:310,ratio:.96};
  if(portrait)Object.assign(plan,{width:900,x:68,mouth:450,ratio:900/portraitWidth});
  net.changeFloors(plan);
  let t=0;
  function advance(seconds,observe){
    for(let i=0;i<Math.round(seconds*20);i++){
      t+=.05;
      herd(t,null,.05);bloom(t,null,.05);
      post?.(t,null,.05);skiff(t,null,.05);crewTick(t,null,.05);net.step(t,.05);
      observe?.(t);
    }
  }
  return {world,net,advance,scene,mineScene,plan,actions};
}

test('A gardener walks to the opening and flies underground, keeping the same rig',()=>{
  const {net,advance,scene,mineScene,plan}=valley();
  const a=net.actors[0],rig=a.rig;
  advance(1.5);
  net.dispatch(a);
  const seen=new Set();
  advance(21,()=>{
    seen.add(a.mode);
    assert.strictEqual(a.rig,rig);
    if(a.mode==='fly'&&-rig.root.position.y<plan.lip+115){
      assert.ok(Math.abs(rig.root.position.x-plan.width/2)<42);
    }
    if(a.mode==='field')assert.strictEqual(rig.root.parent,scene);
  });
  for(const phase of ['field','fly','exit','work'])assert.ok(seen.has(phase),phase);
  assert.strictEqual(rig.root.parent,mineScene);
});

test('Sending a cave worker up reaches the field and returns a sample',()=>{
  const {net,advance,scene,world}=valley();
  const a=net.actors[4];
  advance(3);net.dispatch(a);
  let visited=false,delivered=false;
  advance(60,()=>{
    if(a.mode==='field'){
      visited=true;
      assert.strictEqual(a.rig.root.parent,scene);
      assert.ok(world.team.people.includes(a.slot));
    }
    if(visited&&a.level===4&&a.mode==='work'&&!a.rig.loaded)delivered=true;
  });
  assert.ok(visited&&delivered);
});

test('Dropping a flying worker into the lake retracts the rotor and starts a swimming route',()=>{
  const {net,advance,mineScene,world,plan}=valley();
  const a=net.actors.at(-1);
  advance(5);assert.equal(a.mode,'fly');
  const rotor=a.rig.root.getObjectByName('Flight rotor');
  assert.ok(rotor.visible);
  net.take(a);net.put(a,{p:{x:968,y:735},v:{x:0,y:0}});
  assert.equal(rotor.visible,false);
  const phases=new Set();
  advance(13,()=>phases.add(a.slot?.mode));
  for(const phase of ['swim','climb','walk'])assert.ok(phases.has(phase),phase);
  net.take(a);net.put(a,{level:5,distance:410,origin:V(453,-plan.docks[4],180)});
  advance(.7);
  assert.equal(a.level,5);
  assert.strictEqual(a.rig.root.parent,mineScene);
  assert.ok(!world.team.people.some(b=>b.rig===a.rig));
  let underway=false;
  advance(40,()=>{underway||=net.actors.some(b=>b!==a&&b.mode==='fly')});
  assert.ok(underway);
});

test('Repeated shifts renew crops and use the spiral stair and cave without duplicating crew',()=>{
  const {net,advance,world,plan}=valley();
  let usedStair=false,flights=0;
  for(const width of [1600,900,1600]){
    const mobile=width===900,k=mobile?1.95:1;
    net.changeFloors({...plan,width,x:mobile?68:800,mouth:width/2,ratio:mobile?.565:.96,h:plan.h*k,docks:plan.docks.map(d=>d*k)});
    advance(140,()=>{
      const field=net.actors.filter(a=>a.mode==='field');
      assert.equal(field.length,world.team.people.length);
      assert.equal(new Set(world.team.people.map(b=>b.id)).size,field.length);
      const flying=net.actors.filter(a=>a.mode==='fly');
      assert.equal(new Set(flying.map(a=>a.air.lane)).size,flying.length);
      flights+=flying.length;
      for(const a of net.actors){
        if(a.mode==='spiral')usedStair=true;
        assert.ok(a.rig.root.position.toArray().every(Number.isFinite));
      }
    });
  }
  assert.ok(usedStair&&flights>800);
  assert.ok(world.irrigation.harvests>=9);
  assert.ok(world.irrigation.samples>=6);
});


test('The courier gathers a sample before descending through the middle of the trail',()=>{
  const {net,advance,plan,world}=valley();
  const courier=net.actors.at(-1);
  assert.equal(courier.mode,'field');
  assert.ok(Math.abs(world.team.trail.getPointAt(1).x-836)<.01);
  let picked=false,flown=false;
  advance(20,()=>{
    if(courier.mode==='field'&&courier.rig.loaded)picked=true;
    if(courier.mode==='fly'&&!flown){
      assert.ok(picked);
      assert.ok(Math.abs(courier.rig.root.position.x-plan.mouth)<32);
      assert.equal(courier.dest,4);
      flown=true;
    }
  });
  assert.ok(flown);
});

test('Two workers dropped at the entrance fly independently without queuing',()=>{
  const {net,advance,plan}=valley();
  advance(2.7);
  const pair=net.actors.slice(0,2);
  for(const [i,a] of pair.entries()){
    net.take(a);
    net.put(a,{level:0,distance:0,origin:V(plan.mouth-38+i*76,-plan.lip,46)});
  }
  let together=false;
  advance(6,t=>{
    const lanes=[];
    for(const a of pair){
      if(t<3.35)assert.equal(a.mode,'fly');
      if(a.mode==='fly')lanes.push(a.air.lane);
    }
    if(lanes.length===2){
      together=true;
      assert.notEqual(lanes[0],lanes[1]);
    }
  });
  assert.ok(together);
  for(const a of pair)assert.equal(a.mode,'work');
});

test('A rider waits for the hatch, follows the gallop and dismounts on the far meadow',()=>{
  const {world,net,advance,scene,actions}=valley();
  const a=net.actors[2],root=a.rig.root;
  advance(.5);
  actions.find(a=>a.name==='Origami ibex').run(.5);
  advance(.35);
  net.take(a);
  net.put(a,{p:{x:1524,y:612},v:V(-800,300,0)});
  let seated=false,distant=false,hidden=false,back=false,landed=false;
  advance(18,()=>{
    assert.equal(root.parent,scene);
    const b=a.slot;
    if(b.mode==='ride'){
      const pose=world.saddle.pose(b);
      assert.equal(root.visible,pose.visible);
      if(pose.landing===1&&pose.off===0){
        assert.ok(root.position.distanceTo(pose.point)<.01);
        if(root.position.x>1500&&root.visible)seated=true;
        if(root.position.x<500&&root.scale.x<.4)distant=true;
        if(!root.visible)hidden=true;
        if(root.visible&&hidden)back=true;
      }
    }else if(back&&b.mode==='walk'&&root.position.x>1400)landed=true;
  });
  assert.ok(seated&&distant&&hidden&&back&&landed);
  assert.equal(root.scale.x,1);
  assert.equal(a.slot.job?.duty,'survey');
  advance(4);
  assert.ok(root.position.x<1440);
});

test('The ibex and its passenger enter from beyond the current edge and walk continuously to the ledge',()=>{
  // On the steep downslope the horns reach farther ahead of the feet.
  for(const width of [portraitWidth,W,1770,1830,2048,2600,panoramaWidth]){
    const phone=width===portraitWidth;
    const {net,advance,scene,world}=valley(false,phone);
    const goat=scene.getObjectByName('Origami ibex'),a=net.actors[2];
    const rider=a.rig.root;
    advance(.25);
    const home=goat.position.clone();
    net.take(a);
    net.put(a,{p:{x:home.x,y:617},v:V()});
    let hidden=false,previous,entered=false,arrived=false;
    advance(25,()=>{
      if(!goat.visible){
        hidden=true;
        // A window change while grazing must affect the return route.
        world.viewWidth=width;
        return;
      }
      if(!hidden||arrived)return;
      if(!previous){
        for(const actor of [goat,rider]){
          assert.ok(actor.visible);
          const box=new T.Box3().setFromObject(actor,true);
          const left=phone?project(box.min.x,0,box.min.z).x:box.min.x;
          assert.ok(left>(W+width)/2,'Partial silhouette at '+width);
        }
      }else{
        assert.ok(previous.x>=goat.position.x&&previous.distanceTo(goat.position)<9);
      }
      previous=goat.position.clone();
      // Opening a narrower window midway through the walk must not
      // teleport the ibex or reset the passenger's dismount time.
      if(!entered&&previous.x<(W+width)/2){
        entered=true;
        if(!phone)world.viewWidth=W;
      }
      if(world.saddle.active&&a.slot.mode==='ride'){
        const pose=world.saddle.pose(a.slot);
        if(!pose.off)assert.ok(pose.point.distanceTo(rider.position)<.01);
      }
      if(goat.position.equals(home))arrived=true;
    });
    assert.ok(entered&&arrived&&!world.saddle.active);
    assert.equal(a.slot.mode,'walk');
  }
});

test('Picking a rider up in mid-stride releases the seat and restores the worker',()=>{
  const {world,net,advance}=valley(),a=net.actors[0];
  advance(.25);net.take(a);net.put(a,{p:{x:1510,y:630},v:V()});
  advance(5);
  assert.ok(a.rig.root.scale.x<.75);
  const b=a.slot;
  net.take(a);
  assert.equal(world.saddle.pose(b),null);
  net.put(a,{p:{x:325,y:824},v:V()});
  advance(.45);
  assert.equal(a.rig.root.scale.x,1);
  assert.equal(a.slot.mode,'walk');
  assert.ok(a.rig.root.position.x<365);
});

test('Gardeners cross both meadows and tend individual wildflowers at close range',()=>{
  const {world,advance}=valley();
  const tended=new Set();
  advance(105,()=>{
    for(const b of world.team.people){
      const flower=b.job?.flower;
      if(!flower||!flower.tended)continue;
      const p=flower.plant.position,q=b.root.position;
      assert.ok(Math.hypot(q.x-p.x,q.z-p.z)<51);
      tended.add(p.x);
    }
  });
  assert.ok(Math.min(...tended)<360&&Math.max(...tended)>1300);
  assert.deepEqual(world.irrigation.blooms,[5,0,5]);
});

test('A courier hands over a basket, the glider sows it and flowers grow on dry ground',()=>{
  const {world,scene,actions,advance}=valley(true);
  const {post}=world;
  const [bay]=post.bays;
  const courier=bay.owner;
  const gliders=scene.children.filter(o=>o.name==='Seed glider');
  const flowers=scene.getObjectByName('Alpine wildflowers');
  advance(.95);
  assert.equal(gliders.filter(o=>o.visible).length,1);
  assert.ok(courier.rig.loaded&&courier.job.duty==='load');
  assert.ok(courier.rig.basket.getWorldPosition(V()).distanceTo(bay.point)<6);
  advance(.45);
  assert.equal(post.deliveries,1);
  assert.ok(!courier.rig.loaded&&bay.ready);
  advance(4);
  assert.equal(post.departures,1);
  assert.ok(scene.getObjectByName('Airborne seeds').visible);
  assert.equal(flowers.count,0);
  advance(6);
  assert.equal(flowers.count,5);
  const pose=new T.Matrix4();
  for(let i=0;i<flowers.count;i++){
    flowers.getMatrixAt(i,pose);
    assert.ok(pose.elements[13]>4);
  }
  actions.find(a=>a.name==='Seed glider').run(11.4);
  advance(1);
  assert.equal(post.departures,2);
  advance(7);
  assert.equal(flowers.count,10);
});

test('Picking up a courier frees the berth and does not manufacture seeds',()=>{
  const {net,world,advance}=valley(true);
  const {post}=world;
  advance(.55);
  const a=net.actors.find(a=>a.slot===post.bays[0].owner);
  net.take(a);
  assert.equal(post.bays[0].owner,null);
  advance(7);
  assert.equal(post.deliveries,0);
  assert.equal(post.departures,1);
  let replacement=false;
  advance(14,()=>{
    const courier=post.bays[0].owner;
    if(courier?.job?.duty==='load'&&courier.rig!==a.rig)replacement=true;
  });
  assert.ok(replacement);
  assert.equal(post.deliveries,1);
  net.put(a,{p:{x:923,y:713},v:V()});
  advance(1);
  assert.equal(a.slot.mode,'swim');
  assert.ok(a.rig.loaded);
  advance(120);
  assert.ok(post.deliveries>1);
  assert.ok(world.irrigation.harvests>0);
});

test('Gardeners and returning couriers keep supplying the gliders over repeated shifts',()=>{
  const {world,advance}=valley(true);
  const {post}=world;
  const sources=new Set();
  advance(420,()=>{
    const onDeck=post.bays.filter(b=>b.ready).length;
    assert.equal(post.podsFlown+onDeck,1+post.deliveries);
    assert.ok(post.podsFlown<=post.departures);
    for(const bay of post.bays){
      if(!bay.owner)continue;
      assert.ok(!bay.ready&&bay.owner.rig.loaded);
      assert.ok(world.team.people.includes(bay.owner));
      if(bay.owner.job?.duty==='load')sources.add(bay.owner.guest?'courier':'garden');
    }
  });
  assert.equal(sources.size,2);
  assert.ok(post.podsFlown>=15);
  assert.ok(post.departures>=20&&post.departures<=23);
  assert.ok(world.irrigation.samples>=6);
  assert.deepEqual(world.irrigation.blooms,[5,0,5]);
});

test('Phone gardeners stay in the frame while tending both plots and sending seeds',()=>{
  const {world,advance}=valley(true,true);
  let margin=Infinity;
  advance(145,()=>{
    for(const bot of world.team.people){
      const p=bot.root.position;
      const point=project(p.x,row(p),p.z);
      margin=Math.min(margin,portraitWidth/2-Math.abs(point.x-836));
    }
  });
  assert.ok(margin>=15,'Margin '+margin);
  assert.deepEqual(world.irrigation.blooms,[5,0,5]);
  assert.ok(world.post.departures>=3);
});

test('A phone drop reaches the grass, lake and ibex for a ride through the flowers',()=>{
  const {net,advance,scene,world}=valley(true,true);
  const a=net.actors[2];
  function drop(x,y,z){
    const screen=project(x,y,z);
    net.take(a);
    net.put(a,{p:{...atDepth(screen,816),origin:atDepth(screen,1630),screen},v:V()});
    return screen;
  }
  advance(1);
  const target=drop(675,889,1110);
  advance(.4);
  assert.equal(a.slot.mode,'walk');
  const feet=a.rig.root.position;
  const placed=project(feet.x,row(feet),feet.z);
  assert.ok(Math.hypot(placed.x-target.x,placed.y-target.y-20)<35);
  drop(990,726,(726-610)/.315);
  advance(.55);
  assert.equal(a.slot.mode,'swim');
  advance(14);
  assert.equal(a.slot.mode,'walk');
  drop(1310,617,816);
  advance(.7);
  assert.equal(a.slot.mode,'ride');
  const flowers=scene.getObjectByName('Alpine wildflowers');
  assert.ok(flowers.count>0);
  let grazed=false;
  advance(24,()=>{
    if(a.slot.mode!=='ride')return;
    const seat=world.saddle.pose(a.slot);
    if(seat.visible&&seat.point.z<200&&flowers.count===0){
      grazed=true;
      assert.ok(a.rig.root.position.distanceTo(seat.point)<.01);
    }
  });
  assert.ok(grazed);
  assert.equal(a.slot.mode,'walk');
  assert.ok(!world.saddle.active);
});

function boardGlider({net,world},actor){
  const p=world.glider.root.position;
  const screen=project(p.x,row(p),p.z);
  const hit=world.portrait?{...atDepth(screen,816),screen,origin:atDepth(screen,1630)}:{x:p.x,y:row(p)};
  net.take(actor);
  net.put(actor,{p:hit,v:V(620,-400,0)});
}

for(const phone of [false,true]){
  test('A '+(phone?'phone':'desktop')+' drop launches the glider and brings the same courier back by parachute and ladder',()=>{
    const v=valley(true,phone);
    const {net,world,advance,scene}=v;
    advance(.55);
    const actor=net.actors.find(a=>a.slot===world.post.bays[0].owner);
    const {root}=actor.rig,glider=world.glider.root;
    const phases=new Set();
    let banked=false,deployed=false,folded=false;
    boardGlider(v,actor);
    assert.equal(actor.slot.mode,'glider');
    advance(14,t=>{
      const {mode}=actor.slot;
      phases.add(mode);
      assert.equal(root.parent,scene);
      assert.ok(root.visible&&actor.rig.loaded);
      if(mode==='glider'&&t>1){
        const seat=glider.localToWorld(V(0,2,12));
        assert.ok(root.position.distanceTo(seat)<.01);
        assert.ok(root.scale.equals(glider.scale));
        if(Math.abs(glider.rotation.z)>.5)banked=true;
      }
      if(mode==='parachute'){
        assert.ok(world.landings.includes(actor.slot.target));
        if(actor.rig.chute.pack.visible)deployed=true;
      }
      if(mode==='swim'){
        folded=!actor.rig.chute.pack.visible;
        assert.ok(root.position.distanceTo(world.hull)>65);
        assert.equal(root.scale.x,1);
      }
    });
    assert.deepEqual([...phases],['glider','parachute','swim','climb','walk']);
    assert.ok(banked&&deployed&&folded);
    assert.equal(world.post.departures,1);
    assert.equal(scene.getObjectByName('Alpine wildflowers').count,5);
    advance(8);
    assert.ok(!actor.rig.loaded&&world.post.deliveries>0);
  });

  test('A moving glider accepts a rider and grabbing them in the air clears the parachute on '+(phone?'phone':'desktop'),()=>{
    const v=valley(true,phone),{net,world,advance}=v;
    advance(5.5);
    const a=net.actors[0];
    boardGlider(v,a);
    advance(.6);
    assert.equal(a.slot.mode,'glider');
    assert.equal(world.post.departures,1);
    advance(2.3);
    assert.equal(a.slot.mode,'parachute');
    assert.ok(a.rig.chute.pack.visible);
    net.take(a);
    advance(.1);
    assert.equal(world.landings.length,0);
    assert.ok(!a.rig.chute.pack.visible);
    assert.equal(a.rig.root.scale.x,1);
    net.put(a,{p:{x:455,y:859},v:V()});
    advance(1);
    assert.equal(a.slot.mode,'walk');
  });
}

test('Removing a rider before launch frees the seat without sending the plane',()=>{
  const v=valley(true),{advance,net,world}=v;
  advance(.5);
  const [first,second]=net.actors;
  boardGlider(v,first);
  advance(.45);
  net.take(first);
  advance(.95);
  assert.equal(world.post.departures,0);
  boardGlider(v,second);
  advance(1);
  assert.equal(second.slot.mode,'glider');
  assert.equal(world.post.departures,1);
  net.put(first,{p:{x:460,y:825},v:V()});
  advance(13);
  assert.equal(second.slot.mode,'walk');
});

test('A passenger flight over a full meadow leaves the seed cartridge for replanting',()=>{
  const v=valley(true),{world,advance,scene,net}=v;
  const flowers=scene.getObjectByName('Alpine wildflowers');
  for(let i=0;i<450&&flowers.count<90;i++)advance(1);
  assert.equal(flowers.count,90);
  const {post}=world;
  const {departures,podsFlown}=post;
  const a=net.actors.find(a=>a.slot?.mode==='walk');
  boardGlider(v,a);
  advance(1.5);
  assert.equal(a.slot.mode,'glider');
  assert.equal(post.departures,departures+1);
  assert.equal(post.podsFlown,podsFlown);
  assert.equal(scene.getObjectByName('Airborne seeds').visible,false);
  advance(12);
  assert.equal(a.slot.mode,'walk');
  assert.ok(world.saddle.active);
});
