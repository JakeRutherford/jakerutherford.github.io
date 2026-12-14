import {T,V,row,colour,dye,random} from './craft.js';

const {sin,cos,PI}=Math;
const bounds=(points,pad)=>new T.Box3().setFromPoints(points).expandByScalar(pad);

// The paper never stretches. Keep the swept volume of each blossom free
// and fit the static undergrowth between those volumes once at build time.
// Each arch is tested one cross-section at a time, so blades can grow
// underneath taller neighbours without cutting through them.
export function planting(ledges){
  const bins=new Map(),faces=[];
  function add(box,triangle,foliage=false){
    for(let i=Math.floor(box.min.x/48);i<=Math.floor(box.max.x/48);i++){
      if(!bins.has(i))bins.set(i,[]);
      bins.get(i).push({box,triangle,foliage});
    }
  }
  for(const m of ledges){
    const a=m.geometry.attributes.position;
    const point=i=>V().fromBufferAttribute(a,i);
    for(let i=0;i<a.count;i+=3){
      const tri=new T.Triangle(point(i),point(i+1),point(i+2));
      if(Math.max(tri.a.z,tri.b.z,tri.c.z)<675)continue;
      add(bounds([tri.a,tri.b,tri.c],0),tri);
    }
  }
  function fits(b,walking=false){
    for(let i=Math.floor(b.min.x/48);i<=Math.floor(b.max.x/48);i++){
      for(const {box,triangle,foliage} of bins.get(i)||[]){
        if(walking&&!triangle&&!foliage)continue;
        if(b.intersectsBox(box)&&(!triangle||b.intersectsTriangle(triangle)))return false;
      }
    }
    return true;
  }
  function place(boxes,foliage=false){
    if(!boxes.every(box=>fits(box)))return false;
    for(const b of boxes)add(b,null,foliage);
    return true;
  }
  function flower(base,mid,tip,size){
    // Match the extrema of the whole stem's rocking motion in bloom.js.
    const sweep=p=>[-.05,.17].map(a=>V(p.x*cos(a)-p.y*sin(a),p.y*cos(a)+p.x*sin(a),p.z).add(base));
    const crown=sweep(tip),joint=sweep(mid);
    const b=bounds(crown,size*1.52+1);
    if(!place([b,bounds([base,...joint],size*.067+1.6),bounds([...joint,...crown],size*.067+1.6)]))return false;
    const centre=crown[0].clone().lerp(crown[1],.5);
    faces.push({p:centre,r:1.24*size+.5*crown[0].distanceTo(crown[1])});
    // Leave enough of the stalk visible to show where the flower grows.
    const neck=joint[0].clone().lerp(joint[1],.5);
    faces.push({p:neck,r:6+.5*joint[0].distanceTo(joint[1])});
    return true;
  }
  function bell(points,sign,size){
    const p=points.at(-1).clone().add(V(sign*6,-size*.55,7));
    const boxes=[bounds([p],size*.7+5)];
    for(let j=1;j<points.length;j++)boxes.push(bounds([points[j-1],points[j]],2.45));
    if(!place(boxes,true))return false;
    faces.push({p,r:size*.66+2});return true;
  }
  // Even when physically clear, a blade nearer the viewer shouldn't
  // obscure the face of a flower through any part of its opening motion.
  function clearView(v){
    // A small sightline between the two tall buttercups lets the
    // pollinator's operator remain visible behind the taller leaves.
    if(v.z>1040&&Math.abs(v.x-190)<15&&row(v)<799)return false;
    for(const {p,r} of faces){
      if(v.z>p.z-9&&(p.x-v.x)**2+(row(p)-row(v))**2<r*r)return false;
    }
    return true;
  }
  function reserve(base,height,r){
    const p=base.clone().add(V(0,height,0));
    add(bounds([base,p],r+3));
    faces.push({p,r:r+5},{p:base,r:r-1});
  }
  // The walking map already has circular bounds for flowers and pots.
  // Reuse these detailed leaf, bell and rock volumes for the other gaps.
  return {flower,bell,place,clearView,reserve,walkable:box=>fits(box,true)};
}

// An arched leaf tapers to a single attachment in the grass. The two
// wings are folded away from a scored midrib. The roll at the point
// narrows on tight bends, so it cannot fold through its own underside.
export function blade(c,bed,base,reach,rise,turn,width,tint,skew){
  const curve=new T.CubicBezierCurve3(V(),V(.04*reach,1.06*rise,0),
    V(.53*reach,1.34*rise,skew*.4),V(reach,turn,skew));
  const ribs=[],boxes=[],n=rise>55?16:9;
  for(let j=0;j<=n;j++){
    const t=j/n,v=curve.getPoint(t);
    // Distribute the twist along the ribbon. An abrupt change of the
    // normal at the highest point would crease the inside edge twice.
    const roll=t**1.35*(turn>rise?1.12:2.56)*Math.sign(reach);
    const w=Math.min(.38*Math.abs(reach),width)*sin(PI*t)**.84;
    const rib=[-1,-.48,0,.48,1].map(u=>{
      const point=base.clone().add(v).add(V(cos(roll)*u*w,-sin(roll)*u*w-.17*w*u*u,w*(.27*u-.46*Math.abs(u))));
      return dye(point,tint,(.44+.81*sin(2.25*t))*(1+.19*u-.14*Math.abs(u)));
    });
    if(!rib.every(bed.clearView))return false;
    if(j)boxes.push(bounds([...ribs[j-1],...rib],.93));
    ribs.push(rib);
  }
  if(!bed.place(boxes,true))return false;
  for(let j=1;j<=n;j++){
    const a=ribs[j-1],b=ribs[j];
    for(let k=0;k<4;k++)c.quad(a[k],b[k],b[k+1],a[k+1]);
    if(rise>44){
      c.line([a[0],b[0]],.53,0xf8d789);c.line([a[4],b[4]],.51,0xffdf86);
      c.line([a[2],b[2]],.38,0xd0ba55);
    }
  }
  return true;
}

export function undergrowth(c,bank,bed){
  const rnd=random(8861);
  const palette=[0x839125,0xb0a936,0x6e8123,0x89962a,0x859227,0x66721b];
  // The large outer curls set the silhouette. Shorter blades grow in
  // their lee, staggered in depth rather than fanning from a common root.
  for(const [x,t,reach,h,w] of [
    [-8,3.02,121,133,32],[23,3.43,-68,156,34],[45,3.7,104,123,31],
    [161,3.32,-73,89,23],[191,3.56,124,106,23],[298,3.51,84,72,19],
    [23,4.64,75,129,27],[76,4.75,-99,151,21],[95,4.82,84,78,19],
    [146,4.61,-53,95,18],[188,4.85,110,70,18],[302,4.66,48,106,17],
    [452,4.84,35,47,9],[524,4.75,-67,68,16],[560,4.83,70,79,17],[673,4.82,-42,64,13],
    [1050,4.8,-33,72,12],[1105,4.8,67,51,18],[1326,4.62,-68,72,17],
    [1410,4.73,35,59,14],[1361,4.86,78,65,16],[1453,4.81,-59,79,17],[1483,4.82,78,88,16],
    [1528,4.62,-49,98,19],[1593,4.68,75,81,20],[1640,4.77,-69,99,18],
    [1686,4.71,-45,114,21]
  ]){
    const tint=palette[Math.floor(rnd()*palette.length)];
    for(let j=0;j<7;j++){
      const p=bank(x+(j?rnd()*18-9:0),t+(j?rnd()*.44-.25:0));
      const f=1-.055*j;
      if(blade(c,bed,p,reach*f,h*f,h*f*(.32+.45*rnd()),w*f,tint,-10-rnd()*27))break;
    }
  }
  for(const [start,end,back,front,height,tries] of [
    [-30,326,3.04,4.91,106,142],[305,369,3.15,4.8,65,33],[460,709,3.52,4.88,59,96],
    [1041,1144,4.14,4.9,57,58],[1297,1702,4.05,4.9,98,144]
  ]){
    for(let j=0;j<tries;j++){
      const p=bank(start+rnd()*(end-start),back+rnd()*(front-back));
      const h=height*(.26+.69*rnd())*(1-.42*j/tries);
      const k=colour(palette[j%palette.length],.77+rnd()*.31);
      const upright=j%3===0;
      const reach=h*((upright?.12:.37)+(upright?.41:.54)*rnd())*(j%2?-1:1);
      const tip=h*((upright?.98:.29)+.46*rnd());
      blade(c,bed,p,reach,h,tip,h*(.1+.156*rnd()),k,7-rnd()*26);
    }
  }
  // Tapered leaves in the gaps between the taller stems.
  for(const [x,t,h] of [[212,3.68,66],[266,4.3,61],[332,4.61,66],[500,4.75,58],
    [566,4.64,59],[1058,4.87,52],[1099,4.73,52],[1351,4.8,62],[1411,4.66,66],[1486,4.64,83]]){
    for(let j=0;j<10;j++){
      const p=bank(x+rnd()*42-21,t-.22*rnd()),r=h*(.56+.34*rnd());
      blade(c,bed,p,(j%2?-1:1)*r*(.37+.27*rnd()),r,r*1.05,r*.16,palette[j%6],-8);
    }
  }
  // Small alpine flowers above the path, and along the lake margin.
  for(const [start,end,back,front,height] of [[538,613,3.05,3.55,32],[1276,1297,.57,1.49,19]]){
    for(let j=0;j<112;j++){
      const p=bank(start+rnd()*(end-start),back+rnd()*(front-back));
      const tip=p.clone().add(V(0,(.4+rnd()*.6)*height,1));
      const r=1.8+rnd()*2.6;
      if(!bed.clearView(tip)||!bed.place([bounds([p,tip],1.2),bounds([tip],r+1)]))continue;
      c.rod(p,tip,.86,0x6c7721);
      c.disc(tip,2.2,5,j%4?0xffdd91:0xfff2df,undefined,r,5);
    }
  }
}

// Small cultivated plants occupy individual cells in the glasshouse,
// nursery and seed tray. Each folded leaf stays in its own sector of
// the rosette, including the wide part of the blade just below the tip.
export function rosette(c,p,radius,height,turn){
  const palette=[0x667d21,0x96a62d,0xb9bd2c,0x72862c,0xa3ae34];
  for(let j=0;j<5;j++){
    const angle=turn+2*PI*j/5,x=cos(angle),z=sin(angle);
    const h=height*(.84+.16*cos(turn*3+j*2));
    const k=palette[j];
    let m,l,r;
    for(let step=0;step<=6;step++){
      const t=step/6,u=radius*(.21+.76*t**1.5);
      const w=.6*u*sin(PI*t)**.73;
      const axis=p.clone().add(V(x*u,h*sin(1.95*t),z*u));
      const left=axis.clone().add(V(z*w,-.7*w,-x*w));
      const right=axis.clone().add(V(-z*w,-.51*w,x*w));
      if(step){
        const level=.62+.82*t;
        c.quad(m,l,left,axis,colour(k,level));c.quad(m,axis,right,r,colour(k,level*.75));
        if(radius>8)c.line([m,axis],.36,0xddbe68);
      }
      m=axis;l=left;r=right;
    }
  }
}
