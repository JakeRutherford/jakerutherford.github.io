import {T,V,Cuts,ivory,lamp,tau,S} from './craft.js';
import {grazingRun} from './grazing.js';

const {sin,cos,PI}=Math;
// Each pair is an x and a contour on the village terrain. Leave the
// paths, roofs, trunks and rocky foreshore clear in both camera views.
const clearings=[
  [[589,4.8],[617,4.79],[644,4.99],[628,4.6],[605,4.62],[634,4.82],[604,4.91],[627,5.04],[587,4.56]],
  [[528,2.66],[536,2.87],[545,2.45],[545,2.63],[522,2.9],[522,2.48],[515,2.73],[516,2.34],[555,2.31]],
  [[728,4.54],[694,4.41],[743,4.44],[715,4.4],[703,4.68],[685,4.7],[762,4.35],[677,4.41],[718,4.71]],
  [[571,3.2],[560,2.83],[647,3.04],[612,2.81],[630,2.75],[646,2.76],[570,2.72],[549,2.96],[544,3.71]],
  [[438,4.26],[443,4.59],[462,4.28],[461,4.63],[449,4.16],[429,4.61],[426,4.16],[462,4.01],[506,4.09]],
  [[669,1.99],[689,1.95],[652,2.15],[650,2.5],[645,2.02],[641,2.28],[638,2.59],[633,2.41],[631,2.07]],
  [[553,4.76],[539,4.52],[568,4.33],[569,4.76],[538,4.76],[552,4.29],[561,4.52],[526,4.63],[578,4.94]],
  [[593,2.47],[577,2.37],[540,2.2],[585,2.63],[567,2.51],[531,2.35],[550,2.1],[608,2.09],[528,2.11]],
  [[660,4.79],[674,4.9],[645,4.65],[662,5.03],[618,5.15],[606,5.21],[693,4.86],[665,4.55],[597,5.12]],
  [[457,2.16],[438,2.17],[516,2.01],[539,1.97],[529,3.64],[516,3.93],[621,2.21],[590,2.07],[618,1.97]]
];

// Share the paper cuts across the whole hillside. Only the transforms
// change while the seeds drift down and the petals open.
function batch(scene,c,name,size){
  const [part]=c.finish(new T.Group(),false);
  const mesh=new T.InstancedMesh(part.geometry,part.material,size);
  mesh.name=name;
  mesh.count=0;
  mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(mesh);
  return mesh;
}
function cutFlowers(scene,size){
  const c=new Cuts();
  const tip=V(0,13,0);
  c.rod(V(0,-2,0),tip,.84,0x54642b,undefined,.65,5);
  for(const s of [-1,1]){
    const leaf=V(s*6,9,0);
    c.tri(V(),leaf,V(0,7,1),0xaac544);
    c.tri(V(),leaf,V(s*4,4,1),0x658c39);
  }
  c.ball(tip.clone().add(V(0,0,2)),2.3,2.3,2,0xffab10,undefined,6);
  const stems=batch(scene,c,'Alpine wildflowers',size);
  for(let k=0;k<5;k++){
    const a=k*tau/5,edge=V(6.6*cos(a),6.6*sin(a),1.1);
    const mid=V(3.8*cos(a),3.8*sin(a),2.3);
    for(const s of [-1,1]){
      const side=V(3.9*cos(a)+s*2.65*sin(a),3.9*sin(a)-s*2.65*cos(a),.35);
      c.quad(V(),side,edge,mid,s<0?0xdac6ae:0xffffff,lamp);
    }
  }
  const petals=batch(scene,c,'Wildflower petals',size);
  // A saffron seed with a pair of pale, folded wings.
  c.ball(V(),3.7,5,3.7,0xff9620,undefined,6);
  for(const s of [-1,1]){
    const keel=V(s*3,7,3),end=V(9*s,11,0);
    c.tri(V(),keel,end,ivory);
    c.tri(V(),V(0,12,0),keel,0xffdc77);
  }
  return {stems,petals,seeds:batch(scene,c,'Falling seeds',size)};
}

export function hillside(scene,village){
  const plots=clearings.map(points=>points.map(([x,t])=>({
    foot:village(x,t),size:.78+.22*cos(x*3.7)**2,release:Infinity,sprout:Infinity,bite:Infinity
  })));
  // First visit the whole hillside in small clusters. A second sweep
  // fills the gaps between them, without reusing a single planting site.
  const patches=[...plots.map(p=>p.slice(0,5)),...plots.map(p=>p.slice(5))];
  const all=patches.flat();
  const {stems,petals,seeds}=cutFlowers(scene,all.length);
  const pose=new T.Object3D(),tint=new T.Color();
  const mixes=[[0xff6b34,0xffad21,0xfff4cb,0xff9534],[0xe66c81,0xfff1cd,0xb197f9,0xffba42]];
  let patch=patches[0],occupied=0,ripeAt=Infinity,resume=0;
  // Reserve individual planting sites at takeoff. Prefer a whole cluster
  // over a lone gap, even when a bite straddles two different seed drops.
  function vacancies(){
    patch=[];
    for(const group of patches){
      const free=group.filter(d=>d.release===Infinity);
      if(free.length>patch.length)patch=free;
    }
  }

  return {
    get coverage(){return occupied/all.length},
    get ripeAt(){return ripeAt},
    graze(t){
      // A charge right after page load can just beat the first seed to
      // the hill. Let that drop open while the ibex is behind the firs.
      const first=Math.min(...all.map(d=>d.sprout));
      if(first>t+1.5)return null;
      const wait=Math.max(0,first+1.8-t);
      const living=all.filter(d=>d.sprout<=t+wait);
      const trip=grazingRun(village,living,t,wait);
      // Seeds still in the air, and any sown during the run, wait in
      // the soil until the last bite. A replanted site can't be eaten twice.
      resume=trip.lastBite+1;
      for(const d of all)if(d.sprout>t+wait)d.sprout=Math.max(d.sprout,resume);
      ripeAt=Infinity;
      return trip;
    },
    get altitude(){
      if(!patch.length)return 0;
      const depth=patch.reduce((sum,d)=>sum+d.foot.z,0)/patch.length;
      return 1-S(depth,-147,87);
    },
    send(t,route,duration,delivered){
      if(!patch.length)return false;
      const palette=delivered?mixes[1]:mixes[0];
      for(const [i,d] of patch.entries()){
        let lo=.39,hi=.93;
        for(let k=0;k<13;k++){
          const mid=(lo+hi)/2;
          if(route.getPointAt(mid).x>d.foot.x+38)lo=mid;else hi=mid;
        }
        d.origin=route.getPointAt(hi);
        d.origin.y-=8;
        d.release=t+hi*duration;
        d.sprout=Math.max(d.release+1,resume+.12*i);
        // Stagger the opening of the petals within each cluster.
        d.unfurl=2.7+.48*i+.26*sin(d.foot.x);
        d.colour=palette[(i+occupied+1)%palette.length];
      }
      occupied+=patch.length;
      vacancies();
      if(!patch.length)ripeAt=Math.max(...all.map(d=>d.sprout+d.unfurl+.2))+2;
      return true;
    },
    update(t){
      let flying=0,growing=0,cleared=false;
      for(const d of all){
        const age=t-d.release;
        if(age<0)continue;
        const {foot,size}=d;
        if(age<1){
          pose.position.lerpVectors(d.origin,foot,age);
          pose.position.y+=38*age*(1-age);
          pose.position.x+=10*sin(age*tau+foot.x)*sin(PI*age);
          pose.rotation.set(.23,age*7,.6*sin(age*9+foot.x));
          pose.scale.setScalar((.58+.5*S(age,0,.43))*(1-S(age,.83,1)));
          pose.updateMatrix();
          seeds.setMatrixAt(flying++,pose.matrix);
          continue;
        }
        if(t>=d.bite){
          d.release=d.sprout=d.bite=Infinity;
          d.mouth=null;
          occupied--;
          cleared=true;
          continue;
        }
        if(t<d.sprout)continue;
        const growth=t-d.sprout+1;
        const pull=d.mouth?S(t,d.bite-.23,d.bite):0;
        const sway=.06*sin(1.9*t+.042*foot.x);
        const height=S(growth,1,d.unfurl)*size*(1-pull);
        pose.position.copy(foot);
        pose.rotation.set(0,0,sway);
        pose.scale.setScalar(height);
        pose.updateMatrix();
        stems.setMatrixAt(growing,pose.matrix);
        pose.position.x-=13*height*sin(sway);
        pose.position.y+=13*height*cos(sway);
        pose.rotation.set(-.28,.13*cos(foot.x),sway+foot.x);
        // Pluck the head from the stem and tuck it into the moving muzzle.
        if(pull)pose.position.lerp(d.mouth,pull);
        pose.scale.setScalar(size*S(growth,d.unfurl-.85,d.unfurl+1.2)*(1-pull*pull));
        pose.updateMatrix();
        petals.setMatrixAt(growing,pose.matrix);
        petals.setColorAt(growing++,tint.set(d.colour));
      }
      if(cleared){ripeAt=Infinity;vacancies()}
      stems.count=petals.count=growing;
      seeds.count=flying;
      if(growing)petals.instanceColor.needsUpdate=true;
      for(const mesh of [stems,petals,seeds])if(mesh.count)mesh.instanceMatrix.needsUpdate=true;
    }
  };
}
