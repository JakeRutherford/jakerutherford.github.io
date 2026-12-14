import test from 'node:test';
import assert from 'node:assert/strict';
import {T} from '../folded-paper/craft.js';
import {station} from '../folded-paper/station.js';

const names=['Laboratory','Fossil dig','Hydroelectric plant','Grow room','Library','Printing press'];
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

test('The outermost planet clears the library rock face at every rotation',()=>{
  const scene=new T.Scene();
  station(scene);
  const room=scene.getObjectByName('Library'),orbit=room.getObjectByName('Orrery');
  const ledge=room.getObjectsByProperty('name','Library ledge');
  assert.ok(ledge.length>0);
  // The maximum vertex distance from the spindle bounds the whole sweep,
  // even when the rings turn on several axes between animation frames.
  const point=new T.Vector3(),face=new T.Triangle();
  let radius=0;
  orbit.updateMatrixWorld(true);
  orbit.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const positions=mesh.geometry.attributes.position;
    for(let i=0;i<positions.count;i++){
      point.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld);
      radius=Math.max(radius,point.distanceTo(orbit.position));
    }
  });
  assert.ok(radius>0);
  for(const mesh of ledge){
    const positions=mesh.geometry.attributes.position;
    for(let i=0;i<positions.count;i+=3){
      face.setFromAttributeAndIndices(positions,i,i+1,i+2);
      face.closestPointToPoint(orbit.position,point);
      assert.ok(point.distanceTo(orbit.position)>radius+12,'Leave daylight around the orbit');
    }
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

test('The same printed volumes ride to the library, open, and fly back on both layouts',()=>{
  for(const width of [1600,900]){
    const scene=new T.Scene(),mine=station(scene),plan=floors(width);
    mine.layout(plan);
    const top=scene.getObjectByName('Library'),press=scene.getObjectByName('Printing press');
    const platen=press.getObjectByName('Letterpress platen');
    const volumes=scene.getObjectsByProperty('name','Bound volume');
    const car=scene.getObjectByName('Book carriage');
    assert.equal(volumes.length,2);
    const shelf=top.position.clone().add(new T.Vector3(64*top.scale.x,-38,-198));
    const log=volumes.map(()=>new Set());
    const previous=volumes.map(b=>b.position.clone());
    for(let frame=0;frame<1300;frame++){
      mine.update({...plan,t:frame*.04,dt:frame?.04:0,centre:plan.rows[4],span:1200});
      const below=top.position.y-car.position.y;
      if(below>49&&below<140&&Math.abs(car.position.x-plan.x)>53)
        assert.ok(car.position.z<-34,'The carriage must pass behind the upper footbridge');
      volumes.forEach((book,i)=>{
        const p=book.position,leaf=book.getObjectByName('Turning page');
        const events=log[i];
        if(frame)assert.ok(p.distanceTo(previous[i])<50,'Book jumped between stations');
        previous[i].copy(p);
        if(platen.position.y<-17&&Math.abs(p.x-press.position.x)<1&&Math.abs(p.y-press.position.y+26)<1)
          events.add('stamped');
        if(p.distanceTo(shelf)<.01)events.add('shelved');
        if(leaf.visible&&leaf.rotation.z>1&&leaf.rotation.z<2&&p.y>top.position.y-105)events.add('reading');
        if(p.y>top.position.y+70&&p.z>140)events.add('lobbed');
        if(p.y>top.position.y+30&&p.z<0)events.add('slipped out');
        if(p.y<top.position.y-300&&p.y>press.position.y+240){
          if(p.distanceTo(car.position)<.01)events.add('delivered');
          else if(leaf.visible)events.add('flying back');
          if(width===900){
            const x=450+(p.x-450)/(1-p.z/2440);
            assert.ok(x>39&&x<120,'Keep the book inside the left margin on phones');
          }
        }
      });
    }
    for(const record of log)for(const evt of ['stamped','delivered','shelved','reading','flying back'])
      assert.ok(record.has(evt),evt);
    assert.ok(log.some(r=>r.has('lobbed'))&&log.some(r=>r.has('slipped out')));
  }
});

test('Only a visitor click wakes the pocket editions, and they return to their shelf',()=>{
  const scene=new T.Scene(),mine=station(scene),plan=floors(1600);
  mine.layout(plan);
  const books=scene.getObjectsByProperty('name','Pocket edition');
  assert.equal(books.length,3);
  const roost=books.map(b=>b.position.clone());
  const tick=t=>mine.update({...plan,t,dt:.05,centre:plan.rows[4],span:950});
  mine.activate(4,0);
  for(let f=0;f<40;f++)tick(f*.05);
  books.forEach((b,i)=>assert.ok(b.position.equals(roost[i])));
  mine.activate(4,2,true);
  for(let f=40;f<80;f++)tick(f*.05);
  books.forEach(b=>assert.ok(b.position.y>85));
  for(let f=80;f<140;f++)tick(f*.05);
  books.forEach((b,i)=>assert.ok(b.position.equals(roost[i])));
});
