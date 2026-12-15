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

test('A delivery opens the distant nursery once, before the visitor gets there',()=>{
  const scene=new T.Scene(),mine=station(scene),plan=floors(900);
  mine.layout(plan);
  const view=(centre,t)=>mine.update({...plan,centre,span:960,t,dt:.033});
  view(plan.lip,0);
  const grow=scene.getObjectByName('Grow room');
  assert.equal(grow.visible,false);
  assert.equal(grow.children.length,0);
  assert.equal(mine.plant(1),true);
  const contents=[...grow.children];
  const pots=Array.from({length:10},(_,i)=>grow.getObjectByName('Nursery pot '+i)).filter(Boolean);
  assert.equal(pots.length,10);
  view(plan.rows[3],10);
  assert.equal(pots.filter(p=>p.visible).length,7);
  view(plan.lip,11);
  view(plan.rows[3],12);
  assert.equal(grow.children.length,contents.length);
  assert.ok(contents.every((o,i)=>grow.children[i]===o));
  assert.equal(pots.filter(p=>p.visible).length,7);
});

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
  const mine=station(scene),plan=floors(1600);
  mine.layout(plan);
  mine.update({...plan,t:0,dt:0,centre:plan.rows[4],span:1010});
  const room=scene.getObjectByName('Library'),orbit=room.getObjectByName('Orrery');
  const ledge=room.getObjectsByProperty('name','Library ledge');
  assert.ok(ledge.length>0);
  // The maximum vertex distance from the spindle bounds the whole sweep,
  // even when the rings turn on several axes between animation frames.
  const point=new T.Vector3(),face=new T.Triangle();
  let radius=0;
  scene.updateMatrixWorld(true);
  const spindle=orbit.getWorldPosition(new T.Vector3());
  orbit.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const positions=mesh.geometry.attributes.position;
    for(let i=0;i<positions.count;i++){
      point.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld);
      radius=Math.max(radius,point.distanceTo(spindle));
    }
  });
  assert.ok(radius>0);
  for(const mesh of ledge){
    const {index,attributes:{position}}=mesh.geometry;
    const vertex=i=>index?index.getX(i):i;
    for(let i=0;i<(index?.count??position.count);i+=3){
      face.setFromAttributeAndIndices(position,vertex(i),vertex(i+1),vertex(i+2));
      for(const v of [face.a,face.b,face.c])v.applyMatrix4(mesh.matrixWorld);
      face.closestPointToPoint(spindle,point);
      assert.ok(point.distanceTo(spindle)>radius+12,'Leave daylight around the orbit');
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
  mine.update({...plan,t:0,dt:0,centre:plan.rows[3],span:900});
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

test('The press sends new copies up for inspection and the librarian files accepted books',()=>{
  for(const width of [1600,900]){
    const scene=new T.Scene(),mine=station(scene),plan=floors(width);
    mine.layout(plan);
    const library=scene.getObjectByName('Library'),press=scene.getObjectByName('Printing press');
    const platen=press.getObjectByName('Letterpress platen');
    const line=scene.getObjectByName('Book line'),car=line.getObjectByName('Book carriage');
    const stamped=new Set(),delivered=new Set(),read=new Set();
    for(let frame=0;frame<1300;frame++){
      mine.update({...plan,t:frame*.04,dt:.04,centre:plan.rows[4],span:1200});
      const below=library.position.y-car.position.y;
      if(below>49&&below<140&&Math.abs(car.position.x-plan.x)>53)
        assert.ok(car.position.z<-34,'The carriage must pass behind the upper footbridge');
      for(const book of line.children){
        if(book.name!=='Bound volume')continue;
        const p=book.position,leaf=book.getObjectByName('Turning page');
        if(platen.position.y<-17&&Math.abs(p.x-press.position.x)<1&&Math.abs(p.y-press.position.y+26)<1){
          assert.ok(!read.has(book),'An inspected copy cannot return to the press');
          stamped.add(book);
        }
        if(p.y<library.position.y-300&&p.y>press.position.y+240){
          assert.ok(p.distanceTo(car.position)<.01,'Books travel between rooms by carriage only');
          delivered.add(book);
          if(width===900){
            const x=450+(p.x-450)/(1-p.z/2440);
            assert.ok(x>39&&x<120,'Keep the book inside the left margin on phones');
          }
        }
        if(leaf.visible&&leaf.rotation.z>1&&leaf.rotation.z<2)read.add(book);
      }
    }
    const filed=library.getObjectsByProperty('name','Shelved volume');
    assert.ok(filed.length>=2);
    assert.ok(filed.every(book=>read.has(book)));
    assert.ok(filed.some(book=>stamped.has(book)&&delivered.has(book)));
    assert.ok(delivered.size>=3,'New copies should keep arriving');
  }
});

test('A rejected copy tumbles down the shaft, splashes once and never reappears',()=>{
  for(const width of [1600,900]){
    const scene=new T.Scene(),mine=station(scene),plan=floors(width);
    mine.layout(plan);
    const book=scene.getObjectByName('Bound volume'),splash=scene.getObjectByName('Book splash');
    const brows=scene.getObjectByName('Frown');
    mine.activate(4,0,true);
    let annoyed=false,released=false,descending=false,impacts=0,wet=false;
    for(let frame=0;frame<1000;frame++){
      const oldY=book.position.y;
      const centre=released?plan.h-200:plan.rows[4];
      mine.update({...plan,t:frame*.04,dt:.04,centre,span:400});
      if(brows.visible)annoyed=true;
      if(book.parent===scene){
        assert.ok(annoyed);
        released=true;
        assert.equal(book.getObjectByName('Turning page').visible,false);
        if(descending)assert.ok(book.position.y<oldY);
        if(book.position.y<-plan.rows[4]-220){
          descending=true;
          assert.ok(Math.abs(book.position.x-plan.x)<55);
        }
      }
      if(splash.visible&&!wet){
        impacts++;
        assert.ok(descending);
        assert.equal(book.parent,null);
        assert.equal(splash.position.y,112-plan.h);
        assert.ok(oldY>splash.position.y&&oldY-splash.position.y<120,'Only splash on contact');
        assert.ok(splash.position.z<-90,'The book lands beyond the walkway');
      }
      wet=splash.visible;
      if(impacts)assert.equal(book.parent,null);
    }
    assert.equal(impacts,1);
    assert.ok(!wet);
  }
});

test('Full shelves descend as a unit, leaving a clean row for new deliveries',()=>{
  const scene=new T.Scene(),mine=station(scene),plan=floors(1600);
  mine.layout(plan);
  const library=scene.getObjectByName('Library');
  let first,lowered=false;
  for(let frame=0;frame<2500;frame++){
    mine.update({...plan,t:frame*.08,dt:.08,centre:plan.rows[4],span:1200});
    if(frame%10)continue;
    const books=library.getObjectsByProperty('name','Shelved volume');
    if(!books.length)continue;
    first??=books[0];
    const locations=books.map(b=>b.getWorldPosition(new T.Vector3()));
    assert.equal(new Set(locations.map(p=>p.toArray().join(','))).size,books.length);
    assert.ok(books.length<=14);
    assert.ok(books.includes(first));
    if(books.length>7){
      assert.equal(first.getWorldPosition(new T.Vector3()).y,library.position.y-88);
      lowered=true;
    }
  }
  assert.ok(lowered);
});
