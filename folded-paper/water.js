import {V,T,mesh,Cuts,at,sin,colour,ivory,group,S,random,dye} from './craft.js';
import {limits,wet} from './routes.js';

// Shingle the basin with separate sheets of matte stock. Their edge
// profile is cut once. Pick the whole strip from its resting outline so
// it never drops out from under a stationary pointer as it lifts.
export function lake(scene,world){
  const c=new Cuts(),sheets=[],rnd=random(201);
  const rows=[-72,-30,2,36,76,122,174,234,302,378,458,550,647,752,834];
  const edge=(x,i)=>rows[i]+12*Math.sin(.011*x+3.21*i)+6*Math.cos(.024*x-i)+3*Math.sin(.053*x+i*2);
  const tones=[0x265769,0x28667a,0x1e7282,0x227383,0x187985,0x117381,0x168591,0x16828d,0x128c92,0x198d90,0x118c91,0x158889,0x137478,0x186870];
  const strip=(x,z)=>tones.findIndex((_,i)=>z<=edge(x,i+1));
  function clearance(x,z){
    const [far,near]=limits(x);
    return S(Math.min(z-far,near-z),6,58)*S(x,526,600)*(1-S(x,1398,1455));
  }
  for(let i=0;i<rows.length-1;i++){
    let prev;
    for(let x=404;x<=1676;x+=12){
      const [far,near]=limits(x);
      const lo=Math.max(edge(x,i),far-85),hi=Math.min(edge(x,i+1)+6,near+46);
      const tone=tones[i],k=.84+.08*Math.cos(x*.011+i*1.7)-.36*S(Math.abs(x-985),275,550);
      // Pinch the final cross-section to a point at the bank. Skipping
      // it entirely leaves a square end on a curved paper shoreline.
      const span=Math.max(0,hi-lo);
      const z=Math.min(near+46,Math.max(lo,far-85));
      const open=S(span,0,10),y=-1+2.35*open;
      const crease=lo===edge(x,i)?2.4*open:0;
      const a=dye(V(x,y,z),tone,k*.75),b=dye(V(x,y+crease,z+2*open),tone,k*1.19);
      const d=dye(V(x,-1,z+span),tone,k*.77);
      if(prev&&(span>0||prev.valid)){
        c.quad(prev.a,a,b,prev.b);c.quad(prev.b,b,d,prev.d);
        c.quad(prev.a,a,V(x,-3,z),V(prev.a.x,-3,prev.a.z),0x10445b);
        // A fixed dark underside is revealed along the cut edge.
        c.quad(prev.d,d,V(x,-12,d.z),V(prev.d.x,-12,prev.d.z),0x095162);
      }
      prev={a,b,d,valid:hi>lo};
    }
    const [sheet]=c.finish(scene,false);
    sheet.name='Water sheet '+i;sheet.receiveShadow=false;
    const pos=sheet.geometry.attributes.position;
    pos.setUsage(T.DynamicDrawUsage);
    const rest=Float32Array.from({length:pos.count},(_,k)=>pos.getY(k));
    // All exposed points rise together. Only the hidden ends tucked
    // into the bank and the lower rim stay fastened to the lake bed.
    const lift=rest.map((y,k)=>y<-2?0:clearance(pos.getX(k),pos.getZ(k)));
    sheets.push({pos,rest,lift,height:0,tabs:[]});
  }
  // Continuous backing lies below the cut edges, inside the same banks.
  let last;
  for(let x=404;x<=1676;x+=6){
    const [a,b]=limits(x),u=V(x,-4,a-115),v=V(x,-4,b+96);
    if(last)c.quad(last.u,u,v,last.v,0x165768);
    last={u,v};
  }
  for(const m of c.finish(scene,false))m.receiveShadow=false;
  for(let i=0;i<32;i++){
    const x=586+rnd()*840,z=97+565*rnd(),w=13+46*rnd();
    if(![x-w,x,x+w].every(u=>wet(u,606+z*sin)&&wet(u,615+z*sin)))continue;
    if(Math.abs(x-819)<w+30&&z>520)continue;
    const tab=group(scene,V(x,4,z));
    const a=V(-w,0,0),b=V(w,0,0),m=V(.21*w,1.1,-6),tip=V(-.12*w,0,-10);
    c.tri(a,m,b,i%4===0?0xfceebc:0x82ced0);c.tri(a,m,tip,0x47b5c0);c.tri(tip,m,b,0x268892);
    c.finish(tab,false);
    sheets[strip(x,z)].tabs.push({tab,weight:clearance(x,z)});
  }
  return (t,p,dt)=>{
    const over=p&&!world.dragging&&wet(p.x,p.y);
    const pick=over?strip(p.x,(p.y-610)/sin):-1;
    for(const [i,sheet] of sheets.entries()){
      const {pos,rest,lift,tabs,height}=sheet;
      const target=i===pick?7:0;
      if(height===target)continue;
      const h=height+(target-height)*(1-Math.exp(-dt*(target?19:9)));
      sheet.height=Math.abs(h-target)<.015?target:h;
      for(let k=0;k<pos.count;k++)pos.setY(k,rest[k]+lift[k]*sheet.height);
      for(const {tab,weight} of tabs)tab.position.y=4+sheet.height*weight;
      pos.needsUpdate=true;
    }
  };
}

// A cascade of cut ribbons. The long pleats run from the river over
// the lip of the cliff. Shorter paper tongues accelerate along those
// same curves, then feed a row of rotating rolls at the foot.
export function falls(scene){
  const streams=[],foam=[],c=new Cuts();
  const channels=[
    [1380,1333,10,13],[1397,1343,13,26],[1417,1369,14,18],
    [1438,1385,11,21],[1426,1374,6,32],[1406,1355,7,35],[1391,1325,5,38]
  ];
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});
  const strips=[],index=[],colors=[];
  const point=V();
  for(const [n,[x,tail,w,z]] of channels.entries()){
    const course=new T.CatmullRomCurve3([
      at(x+32,476,z-64),at(x+11,477,z-22),at(x-3,482,z+8),
      at(x-21,505+(n%3)*4,z+35),at(tail+9,576,z+64),
      at(tail,626,z+91),at(tail-10,643,z+98),at(tail-21,680,z+110)
    ]);
    const samples=course.getPoints(168);
    const sample=f=>{
      const i=Math.floor(Math.min(.9999,f)*168);
      return point.lerpVectors(samples[i],samples[i+1],f*168-i);
    };
    const cross=(f,u)=>{
      const k=sample(f),r=w*(.96+.43*f);
      return k.clone().add(V(u*r,-1.3*Math.abs(u),5.5*(1-Math.abs(u))));
    };
    let last;
    for(let j=0;j<=52;j++){
      const f=j/52;
      const band=[-1,-.68,.26,1].map(u=>cross(f,u));
      if(last)for(let k=0;k<3;k++){
        const tint=[0xb5d3da,0xfff6e4,0x8fb9ca][k];
        const light=1-.35*S(f,.35,.96);
        c.quad(last[k],band[k],band[k+1],last[k+1],colour(tint,light));
      }
      last=band;
    }
    // Different lengths and scores break the edge into overlapping tabs.
    for(let j=0;j<3;j++){
      const base=strips.length/3;
      streams.push({base,n,tail,w,z,sample,shift:j/3+n*.143,span:.117+.077*Math.sin(1.9*n+3*j)**2});
      for(let k=0;k<=12;k++){
        for(const tint of [0x80b3c0,0xffffff,0xc2dfe1]){
          strips.push(0,0,0);colors.push(...colour(tint).toArray());
        }
        const i=base+k*3;
        if(k)for(const a of [i,i+1])index.push(a-3,a,a+1,a-3,a+1,a-2);
      }
    }
  }
  for(const m of c.finish(scene,false))m.receiveShadow=false;
  const geo=new T.BufferGeometry();
  const verts=new T.Float32BufferAttribute(strips,3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',verts);geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(index);
  const curtain=mesh(scene,geo,mat,false);curtain.frustumCulled=false;curtain.receiveShadow=false;
  for(const [x,r,z] of [[1287,11,148],[1304,16,149],[1324,26,159],[1354,23,156],[1379,20,157],[1398,15,152],[1414,9,154]]){
    const roll=group(scene,V(x,1,z));roll.rotation.y=-.69+.21*Math.sin(x);
    const spool=group(roll);
    let prev;
    for(let j=0;j<=41;j++){
      const a=j*.226,radius=r*(1-.34*j/41);
      const edge=V(-r*.84,radius*Math.sin(a),radius*Math.cos(a));
      const end=edge.clone().add(V(1.68*r,0,0));
      if(prev){
        c.quad(prev.edge,prev.end,end,edge,0xefe9db);
        c.line([prev.edge,edge],.78,ivory);
      }
      prev={edge,end};
    }
    c.finish(spool,false);foam.push({spool,r});
  }
  // A thin folded fan breaks into individual cut-paper drops. The
  // drops land in the basin on staggered ballistic arcs.
  const spray=[],rnd=random(442);
  for(let i=0;i<38;i++){
    const s=i%2?1:-1,tab=group(scene);
    const h=4+10*rnd(),a=V(0,h,0),b=V(-h*.29,0,0),d=V(h*.29,0,0),rib=V(0,-h*.29,h*.32);
    c.tri(a,b,rib,0xfdf6e5);c.tri(a,rib,d,0x8fc9d6);c.tri(b,rib,d,0xdaf1eb);
    c.finish(tab,false);
    spray.push({tab,x:1342+s*rnd()*44,z:157+rnd()*25,dx:s*(16+rnd()*48),dz:20+53*rnd(),
      h:14+rnd()**2*39,delay:rnd(),spin:s*rnd()*4});
  }
  let time=0,speed=1;
  return (t,p,dt)=>{
    speed+=((p?1+.34*(1-S(Math.hypot(p.x-1370,p.y-563),30,102)):1)-speed)*(1-Math.exp(-4*dt));
    time+=speed*dt;
    for(const {sample,base,n,shift,span,w} of streams){
      const cycle=(time*(.68+.045*n)+shift)%1;
      const head=1.32*(.26*cycle+.74*cycle*cycle);
      for(let j=0;j<=12;j++){
        const f=j/12,u=Math.min(1,Math.max(0,head-span*(1-f)));
        const k=sample(u),i=base+j*3;
        const lift=Math.sin(Math.PI*f)*Math.min(1,6*u,8*(1-u));
        const b=w*(.19+.63*lift)*Math.min(1,16*u,12*(1-u));
        const x=k.x+.18*w*Math.sin(3*n+u*5);
        verts.setXYZ(i,x-b,k.y,k.z+8.1);
        verts.setXYZ(i+1,x+.17*b,k.y+2*lift,k.z+8.7+9*lift);
        verts.setXYZ(i+2,x+b,k.y,k.z+8.1);
      }
    }
    verts.needsUpdate=true;geo.computeVertexNormals();
    for(const {spool,r} of foam)spool.rotation.x=-time*31/r;
    for(const a of spray){
      const u=(time/Math.sqrt(a.h/54)+a.delay)%1;
      a.tab.position.set(a.x+a.dx*u,3+4*a.h*u*(1-u),a.z+a.dz*u);
      a.tab.rotation.z=a.spin*u;
      a.tab.scale.setScalar(Math.min(1,7*u,6*(1-u)));
    }
  };
}
