// Run with node --test tests/vegetation.mjs. Work from the emitted
// triangles, independently of the boxes used to lay out the garden.
import test from 'node:test';
import assert from 'node:assert/strict';
import {T,V,Cuts,paper,row} from '../folded-paper/craft.js';
import {landscape} from '../folded-paper/valley.js';
import {path} from '../folded-paper/path.js';
import {forest} from '../folded-paper/forest.js';
import {wildflowers,garden} from '../folded-paper/bloom.js';
import {planting} from '../folded-paper/planting.js';
import {meadow} from '../folded-paper/irrigation.js';

const terrain=new T.Scene(),land=landscape(terrain,null);
const bank=terrain.children.filter(m=>m.material===land.ground);
const ledges=path(terrain,land);
const trail=terrain.children.filter(m=>m.isMesh&&!bank.includes(m)&&!ledges.includes(m));

function part(label,objects){
  const triangles=[],box=new T.Box3();
  for(const obj of objects)obj.traverse(m=>{
    if(!m.isMesh)return;
    const v=m.geometry.attributes.position;
    const point=i=>V().fromBufferAttribute(v,i).applyMatrix4(m.matrixWorld);
    for(let i=0;i<v.count;i+=3){
      const a=point(i),b=point(i+1),c=point(i+2);
      const bounds=new T.Box3().setFromPoints([a,b,c]);
      if(bounds.max.z<0)continue;
      box.union(bounds);triangles.push({a,b,c,bounds});
    }
  });
  return {label,box,triangles};
}

const rocks=part('rock ledges',ledges),road=part('trail',trail),ground=part('meadow',bank);
const ray=new T.Ray(),hit=V(),dir=V();
function pierces(p,q,t){
  dir.subVectors(q,p);
  const length=dir.lengthSq();
  if(length<1e-12||!ray.set(p,dir.normalize()).intersectTriangle(t.a,t.b,t.c,false,hit))return false;
  const distance=p.distanceToSquared(hit);
  return distance>1e-7&&distance<length-1e-7;
}
function cuts(a,b){
  return pierces(a.a,a.b,b)||pierces(a.b,a.c,b)||pierces(a.c,a.a,b);
}
function separate(first,second){
  if(!first.box.intersectsBox(second.box))return;
  const near=second.triangles.filter(t=>t.bounds.intersectsBox(first.box));
  for(const a of first.triangles){
    if(!a.bounds.intersectsBox(second.box))continue;
    for(const b of near){
      if(a.bounds.intersectsBox(b.bounds)&&(cuts(a,b)||cuts(b,a))){
        assert.fail(first.label+' meets '+second.label+' at '+hit.toArray().map(Math.round));
      }
    }
  }
}

test('leaves, bluebells and wildflowers have room to open and sway',()=>{
  const field=new T.Scene(),c=new Cuts(),bed=planting(ledges);
  // Record the start of each accepted cut in the combined static mesh.
  const starts=[];
  for(const key of ['bell','place']){
    const accept=bed[key];
    bed[key]=(...args)=>{
      if(!accept(...args))return false;
      starts.push({key,offset:c.use(paper).p.length/3});
      return true;
    };
  }
  const flowers=wildflowers(field,c,land.bank,bed);
  assert.equal(flowers.length,13);
  assert.equal(starts.filter(s=>s.key==='bell').length,5);
  assert.ok(starts.length>100);
  const batch=part('undergrowth',field.children.filter(o=>o.isMesh));
  const fixed=[rocks,road];
  for(const [i,{key,offset}] of starts.entries()){
    const end=starts[i+1]?.offset??batch.triangles.length*3;
    const triangles=batch.triangles.slice(offset/3,end/3);
    assert.ok(triangles.length>0);
    const box=new T.Box3();
    for(const t of triangles)box.union(t.bounds);
    const piece={label:key+' '+i,triangles,box};
    for(const other of fixed)separate(piece,other);
    fixed.push(piece);
  }
  // Inspect the irrigated flowers at full size as well as the original
  // wildflowers, so new planting cannot grow through the foreground.
  const nursery=new T.Scene();
  const garden=meadow(nursery,land,{irrigation:{store:0}});
  for(const plant of garden.fields.flat())plant.water(0);
  garden.update(3);
  nursery.updateMatrixWorld();
  for(const root of nursery.children){
    if(!root.isGroup)continue;
    const plant=part('irrigation '+Math.round(root.position.x),[root]);
    for(const other of fixed)separate(plant,other);
    fixed.push(plant);
  }
  // Sweep in both directions to test open and closed petals at either limit.
  for(const direction of [-1,1])for(let step=0;step<=10;step++){
    const plants=[];
    for(const f of flowers){
      f.plant.rotation.z=.06+direction*(step-5)*.022;
      for(const [i,petal] of f.petals.entries()){
        petal.rotation.x=step===0?-.30:step===10?.09:-.25+step*.029+.05*(i%2?1:-1);
      }
      f.plant.updateMatrixWorld();
      const plant=part('bloom '+Math.round(f.x),[f.plant]);
      for(const other of [...plants,...fixed])separate(plant,other);
      plants.push(plant);
      const stalk=part('stalk',f.plant.children.filter(m=>m.isMesh));
      const petals=f.petals.map((o,i)=>part('petal '+i,[o]));
      for(const [i,p] of petals.entries()){
        separate(p,stalk);separate(p,petals[(i+1)%petals.length]);
      }
    }
  }
});

test('moving fir crowns clear the terrain and neighbouring trees',()=>{
  const stand=new T.Scene();
  forest(stand,land);
  const rear=part('rear trees',[stand.children[0]]);
  const crowns=[];
  for(const tier of stand.children.filter(o=>o.isGroup)){
    const x=tier.position.x;
    for(const side of [-1,0,1]){
      tier.rotation.set(side?.043:0,0,side*.099);
      tier.updateMatrixWorld();
      const crown=part('fir at '+x,[tier]);
      for(const other of [ground,rocks,road,rear])separate(crown,other);
      for(const other of crowns)if(x!==other.x)separate(crown,other.crown);
      crowns.push({x,crown});
    }
  }
  assert.ok(crowns.length>0);
});

test('The ten watered flowers read separately and each seed pod replaces its petals',()=>{
  const scene=new T.Scene(),garden=meadow(scene,land,{irrigation:{store:0}});
  const plants=garden.fields.flat();
  const petals=[],pods=[];
  scene.traverse(o=>{
    if(o.name==='Petals')petals.push(o);
    if(o.name==='Ripe pod')pods.push(o);
  });
  assert.equal(plants.length,10);
  assert.equal(petals.length,plants.length);
  assert.equal(pods.length,plants.length);
  for(const p of plants)p.water(0);
  garden.update(3);
  const heads=petals.map(o=>o.getWorldPosition(V()));
  for(const [i,p] of heads.entries()){
    for(const [j,q] of heads.entries()){
      if(i===j)continue;
      const ring=plants[j].p;
      assert.ok(Math.hypot(p.x-q.x,row(p)-row(q))>28,'Adjacent flowers overlap on screen');
      assert.ok(Math.hypot(p.x-ring.x,row(p)-row(ring))>23,'Blossom hides the neighbouring bed');
    }
    plants[i].pollinate(3);
  }
  for(let t=3;t<=6;t+=.04){
    garden.update(t);
    for(const [i,pod] of pods.entries())assert.ok(!pod.visible||!petals[i].visible);
  }
  assert.ok(pods.every(o=>o.visible));
  for(const p of plants)p.pick(6);
  garden.update(6.1);
  assert.ok([...pods,...petals].every(o=>!o.visible));
});

test('Each mechanical petal stays within its own radial sector through closing and reopening',()=>{
  const scene=new T.Scene(),actions=[];
  const tick=garden(scene,land,actions,{pollinate:-5},ledges);
  const toggle=actions.find(a=>a.name==='Solar flower');
  const petals=Array.from({length:10},(_,i)=>scene.getObjectByName('Solar petal '+i));
  const point=V(),inverse=new T.Matrix4(),transform=new T.Matrix4();
  let clearance=Infinity,height=0;
  for(let frame=0;frame<=160;frame++){
    const t=frame/60;
    if(frame===1||frame===81)toggle.run(t);
    tick(t,toggle,1/60);
    // All the collectors have the same mechanical stroke. Transform the
    // actual meshes, including their trims and hinges, back to local space.
    for(const petal of petals){
      petal.updateWorldMatrix(true,true);
      inverse.copy(petal.matrixWorld).invert();
      petal.traverse(m=>{
        if(!m.isMesh)return;
        transform.multiplyMatrices(inverse,m.matrixWorld);
        const pos=m.geometry.attributes.position;
        for(let i=0;i<pos.count;i++){
          point.fromBufferAttribute(pos,i).applyMatrix4(transform);
          clearance=Math.min(clearance,point.z*Math.tan(Math.PI/petals.length)-Math.abs(point.x));
          height=Math.max(height,point.y);
        }
      });
    }
  }
  assert.ok(height>100,'Collector did not finish folding');
  assert.ok(clearance>.1,'Metalwork crossed a sector boundary by '+(-clearance));
});
