import {T,V,Cuts,S,at,row,colour,mesh,group,random} from './craft.js';
import {spruce} from './forest.js';
import {blossom} from './bloom.js';
import {planting,blade} from './planting.js';

// The outer slopes are built only if the desktop lens reaches them.
// Continue the ridgeline using the original cut and fibres, varying the
// height and pitch of each crease as it turns away from the lake.
function range(root,ridge,side){
  const g=ridge.geometry.clone(),v=g.attributes.position;
  for(let i=0;i<v.count;i++){
    const p=V().fromBufferAttribute(v,i);
    const u=(p.x-565)*1.14;
    const distance=Math.max(u,-75);
    const x=side<0?-distance:1672+distance;
    const y=side<0?252+(row(p)-291)*.68+42*Math.sin(u*.01):
      215+(row(p)-291)*.53+24*Math.cos(u*.013)+55*(1-S(u,-155,15));
    const z=-1480+(p.z+1050)*.27;
    const fall=215*(1-S(u,-75,0));
    v.setXYZ(i,x,at(x,y+fall,z).y,z);
  }
  g.computeVertexNormals();
  mesh(root,g,ridge.material,false);
}

function slope(root,side,rnd){
  const c=new Cuts(),inks=[0x718366,0x607751,0x435e43,0x364f39,0x394634];
  let last;
  for(let j=-2;j<=32;j++){
    const d=j*34,x=side<0?-d:1672+d;
    const crest=(side<0?341:297)+24*Math.sin(d*.023)-52*S(d,0,440)+rnd()*17;
    const band=[];
    for(let i=0;i<=inks.length;i++){
      const p=at(x,crest+i*122+21*Math.cos(d*.011+i*1.3)+rnd()*18,-711+i*246);
      band.push(p);
      if(j>0&&i<4){
        const h=(42+26*i+102*rnd()**2)*(.67+.5*S(d,0,190));
        spruce(c,p,h,colour(i<1?0x5b7858:0x355333,.6+rnd()*.7),4);
      }
      if(last&&i){
        c.tri(last[i-1],last[i],p,colour(inks[i-1],.81+rnd()*.26));
        c.tri(last[i-1],p,band[i-1],colour(inks[i-1],.84+rnd()*.32));
      }
    }
    last=band;
  }
  c.finish(root,false);
}

export function panorama(scene,{bank},world){
  const root=group(scene),rng=random(391),trees=[],c=new Cuts(),bed=planting([]);
  const ridge=scene.getObjectByName('Snowline');
  for(const side of [-1,1]){
    range(root,ridge,side);slope(root,side,rng);
  }
  // Set the nearest crowns on separate planes behind the outer pasture.
  for(const [x,z,h] of [[-158,293,563],[-311,498,643],[-510,361,429],[-728,563,742],[-907,283,415],
    [1792,366,501],[1899,547,703],[2095,327,515],[2196,549,376],[2391,434,692],[2580,565,826]]){
    const p=at(x,row(bank(x,.55)),z);
    const tree=group(root,p),wood=new Cuts();
    spruce(wood,V(),h,x<0?0x3a5939:0x505f30,h>540?9:7,(b,axis)=>b.finish(group(tree,axis)),true);
    wood.finish(tree);
    trees.push({tree,x,y:row(p)-h*.56,h});
  }
  for(const side of [-1,1]){
    const edge=side<0?-68:1750;
    for(let i=0;i<11;i++){
      const x=edge+side*(i*84+23*rng()),p=bank(x,3.5+1.15*rng());
      const daisy=(i%3===1)===(side<0);
      const flower=blossom(root,bed,p,19+15*rng(),78+96*rng(),
        daisy?0xfff9df:0xffbf1d,daisy?8:5,daisy?.76:.44,rng);
      if(flower)world.borders.push(flower);
    }
    for(let i=0;i<132;i++){
      const p=bank(edge+side*rng()*920,3.16+1.78*rng());
      const h=(1-.6*i/132)*(60+107*rng());
      blade(c,bed,p,(i%2?-1:1)*h*(.38+.49*rng()),h,h*(.18+.7*rng()),.19*h,
        colour(0x8a9429,.72+.6*rng()),-rng()*33);
    }
  }
  c.finish(root);
  return {root,sway(t,p,dt){
    for(const {tree,x,y,h} of trees){
      const d=p?Math.hypot(y-p.y,1.6*(x-p.x)):h;
      const bend=d<h*.7?.042*(1-S(d,0,h*.7))*Math.tanh((x-p.x)/65):0;
      tree.rotation.z+=(bend+.005*Math.sin(t*1.5+x)-tree.rotation.z)*(1-Math.exp(-5*dt));
    }
  }};
}
