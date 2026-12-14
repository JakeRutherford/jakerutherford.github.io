import {T,V,Cuts,group,foil,lamp,gold,brass,ivory,ink,tau,S,L,random} from './craft.js';
import {worker} from './crew.js';

const {PI,sin,cos}=Math;
const enamel=0x0c595d,teal=0x238884,wood=0x733524,walnut=0x43252a,vermilion=0xcd4927;
const cream=0xfff3d4,lit=0xffdc83;
const cycle=17;
const dock=V(-213,-26,10),feed=V(147,-26,10),slot=V(64,-38,-198);
const polar=(x,y,z,r,a)=>V(x+cos(a)*r,y+sin(a)*r,z);
function hoop(c,x,y,z,r,w,col=brass,mat=foil,n=32){
  for(let i=0;i<n;i++){
    c.rod(polar(x,y,z,r,tau*i/n),polar(x,y,z,r,tau*(i+1)/n),w,col,mat,w,6);
  }
}

// Two bound signatures pivot on a common spine. The same crease opens for
// reading, turns a leaf, and lets a discarded book fly on its own pages.
function volume(parent,tint){
  const root=group(parent),hinge=group(root),left=group(hinge),right=group(hinge),leaf=group(hinge);
  root.name='Bound volume';leaf.name='Turning page';
  const c=new Cuts(),gilding=[];
  for(const s of [-1,1]){
    c.box(V(s*19,-6,0),39,2.6,54,tint);
    c.box(V(s*18,-2.6,0),36,5,51,cream);
    c.box(V(s*18,-2,25.6),35,.7,.35,0xc28949);
    for(const z of [-21,21])c.box(V(s*19,-7.42,z),30,.8,1.2,gold,foil);
    for(const x of [4,34])c.box(V(s*x,-7.42,0),1.2,.8,42,gold,foil);
    for(let j=0;j<4;j++){
      const a=j*PI/2+PI/4;
      c.box(V(s*19+7*cos(a),-7.5,7*sin(a)),8,.8,8,gold,foil,
        new T.Quaternion().setFromAxisAngle(V(0,1,0),PI/4));
    }
    for(let j=0;j<8;j++)c.box(V(s*18,.16,-17+j*4.9),j%4===3?15:25,.46,1.35,j?ink:vermilion);
    for(const part of c.finish(s<0?left:right))if(part.material===foil)gilding.push(part);
  }
  c.box(V(18,.48,0),36,.6,50,ivory);
  for(let j=0;j<6;j++)c.box(V(18,1,-12+4*j),22,.5,1,ink);
  c.finish(leaf);
  return {root,gilding,pose(open,flip=0,flutter=0){
    hinge.position.x=-19*(1-open);
    const angle=open*(.26+flutter);
    left.rotation.z=-PI*(1-open)-angle;
    right.rotation.z=angle;
    leaf.visible=open>.95;
    leaf.rotation.z=L(angle,PI-angle,flip);
  }};
}

function flywheel(g,x,y,z,r,paint){
  const c=new Cuts(),wheel=group(g,V(x,y,z));
  hoop(c,0,0,0,r,r*.096,paint);
  hoop(c,0,0,4,r*.88,2.5,gold);
  for(let i=0;i<8;i++){
    const a=i*PI/4;
    c.rod(V(),polar(0,0,0,r,a),r*.087,paint,foil,r*.045,7);
    c.ball(polar(0,0,6,r,a),3,3,3,gold,foil,6);
  }
  for(const [d,w,k] of [[-13,.22,enamel],[7,.17,brass],[15,.11,gold]])
    c.rod(V(0,0,d),V(0,0,d+12),w*r,k,foil,w*r,14);
  c.finish(wheel);
  return wheel;
}

function printingPress(g,{tube,beacon,halo}){
  const c=new Cuts(),rnd=random(419);
  // Pigeonholes of movable type, cut into the rock behind the machine.
  for(let i=0;i<5;i++){
    const x=(i-2)*108;
    c.box(V(x,4,-311),105,254,70,walnut);
    for(let j=0;j<8;j++)for(const s of [-1,1]){
      const y=-101+j*30,z=-273+6*rnd();
      c.box(V(x+25*s,y,z),48,27,27,j%2?0x86432b:0x9c5830);
      c.box(V(x+25*s,y+2,z+14),25,9,2,brass,foil);
      c.box(V(x+25*s,y+2,z+16),19,5,2,ivory);
      c.rod(V(x+25*s-8,y-6,z+19),V(x+25*s+8,y-6,z+19),1.8,gold,foil);
    }
    c.box(V(x,136,-307),109,12,95,wood);
    c.box(V(x,131,-263),109,4,6,gold,foil);
  }
  c.finish(g);
  // Continuous ivory stock unwinds through a pair of guides at the left.
  const stand=group(g,V(-156,55,-98)),reel=group(stand);
  stand.rotation.y=-1.06;
  c.rod(V(0,0,-41),V(0,0,41),67,ivory,undefined,67,36);
  for(const r of [16,37,54,60])hoop(c,0,0,42,r,1.14,0xe2c291,undefined,24);
  c.rod(V(0,0,42),V(0,0,52),16,brass,foil,16,14);
  c.rod(V(0,0,52),V(0,0,54),9,ink,undefined,9,14);
  c.box(V(0,0,55),13,3,1,brass,foil);c.finish(reel);
  for(const w of [-52,57]){
    c.rod(V(0,0,w),V(-36,-175,w),8,enamel,foil);
    c.rod(V(0,0,w),V(36,-175,w),8,enamel,foil);
    c.ball(V(0,0,w),9,9,9,brass,foil,8);
  }
  const path=[[67,0],[67,-65],[58,-76],[20,-76]];
  for(let i=1;i<path.length;i++){
    const [a,b]=path[i-1],[x,y]=path[i];
    c.quad(V(a,b,-41),V(a,b,41),V(x,y,41),V(x,y,-41),cream);
  }
  for(const [x,y] of [[67,0],[58,-66]]){
    c.rod(V(x,y,-53),V(x,y,53),10,ink,foil,10,14);
    c.rod(V(x,y,53),V(x,y,57),6,gold,foil);
  }
  c.finish(stand);
  const proof=group(stand,V(67.7,0,0));
  // Two columns, a drop capital and rubrics travel with the stock.
  for(let i=0;i<2;i++)for(let j=0;j<9;j++){
    const y=-j*5;
    const inset=i||j>=4?0:16;
    c.box(V(0,y,(i?17:-17)-inset/2),.86,j?1.85:3,(j===8?22:31)-inset,j?ink:vermilion);
  }
  for(const sign of [-1,1])
    c.rod(V(0,1,-9),V(0,-15,-9+sign*6.5),1.5,vermilion);
  c.box(V(0,-10,-9),1.2,2,9,vermilion);
  const [type]=c.finish(proof,false);
  const rest=type.geometry.attributes.position.array.slice();
  const pages=[type,type.clone()];
  pages[1].geometry=type.geometry.clone();proof.add(pages[1]);
  // The belt bed and copper rollers share a height with the carriage.
  c.box(V(-7,-75,1),366,86,77,enamel);
  c.box(V(-7,-115,1),372,10,88,ink);
  for(const y of [-104,-53,-40])c.box(V(-7,y,42),362,4,5,brass,foil);
  for(let i=0;i<23;i++){
    const x=i*16-183;
    c.rod(V(x,-41,-23),V(x,-41,47),7.5,ink,foil,7.5,10);
    c.ball(V(x,-41,48),4,4,2,gold,foil,6);
  }
  // A cast iron platen with a window through the arch, a brass worm,
  // polished guide columns and a crank linked to the running flywheel.
  for(const s of [-1,1]){
    const x=s*71;
    c.box(V(x,33,-88),31,227,64,enamel);
    c.box(V(x,147,-57),48,15,106,enamel);
    tube(c,V(x,-45,-43),V(x,146,-43),9,brass);
    for(const y of [-5,105,139])c.disc(V(x,y,-43),15,11,ink,foil,15,10);
    c.disc(V(x,165,-62),7,19,gold,foil,10,8);
  }
  c.box(V(0,130,-40),178,23,104,enamel);
  c.box(V(0,145,-40),184,8,112,brass,foil);
  c.box(V(0,125,13),141,3,3,gold,foil);
  c.disc(V(0,152,7),27,16,ink,foil,29,16);
  c.disc(V(0,160,7),26,7,gold,foil,20,16);
  const lever=group(g,V(0,0,10));
  const f=new Cuts();
  f.rod(V(-61,0,0),V(61,0,0),3.8,ink,foil);
  for(const s of [-1,1])f.ball(V(s*61,0,0),9,9,9,brass,foil,8);
  f.finish(lever);
  const head=group(g,V(0,0,10));head.name='Letterpress platen';
  f.box(V(0,7,0),108,15,73,brass,foil);
  f.box(V(0,21,0),101,16,67,enamel);
  f.box(V(0,29,0),94,3,66,gold,foil);
  f.disc(V(0,42,0),21,25,ink,foil,15,14);
  f.disc(V(0,113,0),11,148,brass,foil,11,14);
  f.disc(V(0,187,0),13,11,gold,foil,13,14);
  for(let i=0;i<15;i++)f.disc(V(0,58+i*7,0),14,3,gold,foil,14,14);
  f.rod(V(0,14,30),V(0,14,64),7,ink,foil);
  f.ball(V(0,14,62),9,9,6,gold,foil,8);
  f.finish(head);
  c.rod(V(154,16,-135),V(154,16,39),10,brass,foil);
  const wheel=flywheel(g,154,16,54,77,vermilion);
  const pin=group(wheel,V(44,0,11));
  f.ball(V(),9,9,7,brass,foil,8);f.finish(pin);
  const arm=group(g);
  f.rod(V(),V(0,1,0),5.4,brass,foil,5.4,8);f.finish(arm);
  for(let i=0;i<8;i++){
    const p=V(-145,-115+8*i,75),q=new T.Quaternion().setFromAxisAngle(V(0,1,0),.08*sin(i*4));
    c.box(p,62,7,45,i%3?cream:vermilion,undefined,q);
  }
  beacon(g,c,V(-79,160,-50),lit,5);
  const flash=halo(g,V(0,-11,32),161,0xffb134);
  c.finish(g);
  let turns=0;
  return (u,dt,boost)=>{
    const stroke=S(u,2,2.68)*(1-S(u,3.7,4.58));
    const pumping=.5-.5*cos(u*tau);
    head.position.y=L(32+13*pumping,-18,stroke);
    lever.position.y=head.position.y+187;
    lever.rotation.y=stroke*4+pumping*.36;
    turns+=dt*(1.55+3*boost);
    wheel.rotation.z=-turns;reel.rotation.z=-turns*.3;
    // The guides mask both ends of the moving impression.
    for(const [i,page] of pages.entries()){
      const pos=page.geometry.attributes.position;
      const shift=64*i-(turns*20.1)%64;
      for(let j=0;j<pos.count;j++)pos.setY(j,Math.max(-62,Math.min(0,rest[j*3+1]+shift)));
      pos.needsUpdate=true;
    }
    const start=V(0,head.position.y+14,67),end=pin.position.clone().applyQuaternion(wheel.quaternion).add(wheel.position);
    arm.position.copy(start);arm.scale.y=start.distanceTo(end);
    arm.quaternion.setFromUnitVectors(V(0,1,0),end.sub(start).normalize());
    flash.visible=stroke>.85;
    flash.scale.setScalar(76+75*sin(PI*S(u,2.6,3.8)));
  };
}

// The three little pocket editions roost on top of the reference shelf.
// Start them in sequence and let them land in their original places.
function pocketEditions(g){
  const books=[vermilion,enamel,0xec9e29].map((colour,i)=>{
    const book=volume(g,colour);
    book.root.scale.setScalar(.73);
    book.root.name='Pocket edition';
    const x=23+41*i;
    const route=new T.CatmullRomCurve3([
      V(x,32,-201),V(x,94,-167),V(-45,113+17*i,-76),
      V(-178,117+18*i,18),V(-80,109+25*i,118),
      V(117,109+27*i,65),V(151,116+12*i,-77),V(x,94,-167),V(x,32,-201)
    ]);
    return {...book,route};
  });
  return time=>{
    for(const [i,{root,route,pose}] of books.entries()){
      const t=time-i*.38;
      const f=T.MathUtils.clamp(t/3.55,0,1);
      const wing=S(f,.03,.14)*(1-S(f,.85,.97)),beat=sin(9*tau*f);
      root.position.copy(route.getPointAt(f));
      root.position.y+=wing*beat*8;
      root.rotation.set(.38*wing,sin(tau*f)*wing,.32*wing*cos(tau*f));
      pose(wing,0,.34+.52*beat);
    }
  };
}

function library(g,{halo,tube}){
  const c=new Cuts(),rnd=random(433);
  // A reference shelf at arm's height. Leave the middle bay open.
  const oak=0x9c582c;
  c.box(V(64,-40,-236),131,160,9,walnut);
  for(const x of [0,128])c.box(V(x,-40,-202),7,160,71,wood);
  for(const y of [-114,-81,-49,-13,23]){
    c.box(V(64,y,-202),134,6,70,oak);
    c.box(V(64,y+1,-166),135,2,3,brass,foil);
    for(let j=0;j<10;j++){
      if(y===-49&&j>=2&&j<=7||y===23)continue;
      const h=17+7*rnd();
      c.box(V(11.5+j*11.7,y+3+h/2,-192),10.5,h,40,
        [vermilion,teal,ivory,brass,ink][Math.floor(5*rnd())]);
      c.box(V(11.5+j*11.7,y+11,-171),8,2,2,cream);
    }
  }
  // A library ladder and a runner stitched to the floor.
  for(const x of [-153,-110])tube(c,V(x,-117,-148),V(x+17,113,-277),3.6,wood);
  for(let j=0;j<=9;j++){
    const f=j/9;
    tube(c,V(-153+17*f,-110+220*f,-151-124*f),V(-110+17*f,-110+220*f,-151-124*f),2.8,brass);
  }
  for(const [y,x,w,k] of [[-119,281,171,0x7d3028],[-118,271,161,gold],[-117,264,154,0x9e4231],[-116,247,137,0x2b5954]]){
    c.box(V(-10,y,-19),x,1,w,k);
  }
  for(let j=0;j<16;j++)for(const s of [-1,1])
    c.box(V(-123+j*15,-117,-19+s*88),5,2,12,ivory);
  // An astronomical model on a pedestal with independent tilted rings.
  const base=V(181,-120,12);
  c.disc(base.clone().add(V(0,7,0)),43,14,wood,undefined,35,12);
  c.disc(base.clone().add(V(0,40,0)),20,60,brass,foil,9,12);
  c.disc(base.clone().add(V(0,72,0)),35,8,ink,undefined,40,16);
  c.disc(base.clone().add(V(0,100,0)),4,50,brass,foil,4,10);
  const orbit=group(g,base.clone().add(V(0,135,0)));
  orbit.name='Orrery';
  const metal=new Cuts();
  metal.ball(V(),23,23,23,0xef952e,undefined,12);
  metal.ring(V(),21,3,lit,lamp);
  for(let j=0;j<3;j++){
    const ring=group(orbit);ring.rotation.x=j*.65-.82;
    const r=36+10*j;
    const part=new Cuts();
    part.ring(V(),r,1.6,brass,foil,32);
    part.ball(V(j===1?-r:r,0,0),5+j,5+j,5+j,[ivory,teal,vermilion][j],undefined,8);
    part.finish(ring);
  }
  metal.finish(orbit);
  halo(g,orbit.position,107);
  // A banker's lamp above the return desk.
  c.box(V(-197,-82,-60),70,77,66,wood);
  c.box(V(-197,-43,-60),83,6,73,brass,foil);
  for(const y of [-101,-81,-61]){
    c.box(V(-197,y,-25),60,15,4,oak);
    c.ball(V(-197,y,-22),4,3,3,brass,foil);
  }
  tube(c,V(-190,-43,-62),V(-190,42,-62),3);
  c.box(V(-190,47,-57),45,14,23,teal);
  c.box(V(-190,40,-57),44,3,22,lit,lamp);
  halo(g,V(-190,38,-42),89);
  c.finish(g);
  const bot=worker(g,1,false),{root,body,head,legs}=bot;
  root.name='Librarian';root.scale.setScalar(1.86);
  for(const arm of bot.arms)arm.visible=false;
  for(const s of [-1,1]){
    hoop(c,6*s,-1,16.8,5.95,.87,gold,foil,14);
    c.rod(V(12*s,-1,16.8),V(14*s,1,4),.68,brass);
  }
  c.box(V(0,9.6,0),27,3,25,enamel,undefined,new T.Quaternion().setFromAxisAngle(V(0,1,0),.38));
  c.ball(V(0,11,0),2,2,2,gold,foil,8);
  c.line([V(0,12,0),V(16,12,4),V(17,4,4)],.61,gold,foil);
  c.disc(V(17,2,4),1.8,5,vermilion,undefined,.6,6);
  c.finish(head);
  for(const s of [-1,1])c.tri(V(0,15,10.8),V(7*s,18,10.8),V(7*s,12,10.8),vermilion);
  c.finish(body);

  // Articulated reach keeps both mitts on the cover, including the turn
  // from the counter to the bookcase. The service robots use the front aisle.
  const arms=[-1,1].map(side=>{
    const hand=group(g),elbow=group(g);
    c.ball(V(),8,8,8,ink,undefined,8);c.finish(hand);
    c.ball(V(),8.4,8.4,8.4,brass,foil,8);c.finish(elbow);
    const link=tint=>{
      const arm=group(g);
      c.rod(V(),V(0,1,0),6,tint,undefined,5,8);c.finish(arm);
      return (a,b)=>{
        arm.position.copy(a);arm.scale.y=a.distanceTo(b);
        arm.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());
      };
    };
    return {side,hand,elbow,upper:link(enamel),lower:link(cream)};
  });
  let phase=0;
  return (u,open,held,toss,dt,boost)=>{
    phase+=dt*(.57+boost*3);
    orbit.rotation.set(.27*cos(phase),phase,.37);
    const shelf=S(u,.6,3.4)*(1-S(u,5.65,7.55));
    const read=S(u,5.65,7.55)*(1-S(u,10.63,12.58));
    const front=toss?S(u,10.63,12.58):0;
    const put=toss?0:S(u,10.63,12.58);
    const back=S(u,13.06,15.78);
    const turn=-1.5-1.64*(shelf+put)+1.5*(read+front);
    const yaw=L(turn,-1.5,back);
    const x=L(-158+222*(shelf+put)+147*(read+front),-158,back);
    const z=L(10-105*(shelf+put)-23*read+33*front,10,back);
    const gait=sin(11*u)*Math.max(sin(PI*shelf),sin(PI*read),sin(PI*front),sin(PI*put),sin(PI*back));
    root.position.set(x,-119+3*Math.abs(gait),z);
    root.rotation.y=yaw;
    legs[0].rotation.x=.47*gait;legs[1].rotation.x=-.47*gait;
    const throwUp=toss?S(u,12.03,12.46)*(1-S(u,12.59,13.16)):0;
    head.rotation.x=.14*read+.13*held-.32*throwUp+.045*sin(5*u);
    head.rotation.y=.29*sin(5*u)*read+.42*sin(3*u)*(1-held);
    body.rotation.x=.1*held-.18*throwUp;
    const local=(a,b,d)=>V(a,b,d).applyAxisAngle(V(0,1,0),yaw).add(root.position);
    const reach=S(u,2.92,3.78)*(1-S(u,5.1,5.98))+(toss?0:S(u,12.2,13));
    const p=local(0,77-26*read+54*throwUp,48+9*read);
    p.lerp(dock,1-S(u,.35,1.13)).lerp(slot,reach);
    if(toss)p.lerp(V(-11,12,98),S(u,12.1,12.53));
    const angle=L(yaw*S(u,.3,1.6),-PI,reach);
    for(const {side:s,hand,elbow,upper,lower} of arms){
      const shoulder=local(s*20,66,0);
      const grip=V(s*(21+16*open),0,3).applyAxisAngle(V(0,1,0),angle).add(p);
      hand.position.copy(local(s*30,34,13+12*s*gait)).lerp(grip,held);
      elbow.position.lerpVectors(shoulder,hand.position,.5).add(local(s*14,-13,1).sub(root.position));
      upper(shoulder,elbow.position);lower(elbow.position,hand.position);
    }
    return {p,angle,read};
  };
}

function cableway(g,plan,top,bottom){
  const phone=plan.width===900;
  const shaft=plan.x,side=phone?1:-1;
  const upper=V(shaft+side*151,top.y-4,1);
  const lower=V(shaft+143,bottom.y+55,32);
  // Curve behind the library footbridge before descending. This keeps
  // the carriage clear of both the landing pad and the robot flight lanes.
  const path=new T.CatmullRomCurve3([
    top,upper,V(shaft+side*91,top.y-42,-76),
    V(shaft+side*24,top.y-104,-83),V(shaft,top.y-208,4),
    ...(phone?[V(shaft,L(top.y,bottom.y,.5),28)]:[]),
    V(shaft,bottom.y+205,36),V(shaft+57,bottom.y+136,43),lower,bottom
  ]);
  const c=new Cuts();
  const pts=path.getSpacedPoints(Math.ceil(path.getLength()/12));
  const rails=[[],[]];
  for(const [j,p] of pts.entries()){
    const d=path.getTangentAt(j/(pts.length-1));
    const cross=V(-d.y,d.x,0).normalize();
    const mid=p.clone().add(V(0,-24,-34));
    rails.forEach((rail,i)=>rail.push(mid.clone().addScaledVector(cross,i?10:-10)));
    if(j%3===0)c.rod(rails[0][j],rails[1][j],2.1,ink,foil);
    if(j%12===0){
      c.ball(rails[1][j],3.2,3.2,3.2,lit,lamp,8);
      c.rod(mid,mid.clone().add(V(0,-21,-183)),3,ink,foil);
    }
  }
  c.line(rails[0],2.4,brass,foil);
  c.line(rails[1],2,gold,foil);
  c.finish(g);
  return path;
}

export function bookworks(scene,archive,press,tools){
  const tend=library(archive,tools),print=printingPress(press,tools);
  const route=group(scene),c=new Cuts(),car=group(route);
  route.name='Book line';car.name='Book carriage';
  c.box(V(0,-11,0),67,7,68,enamel);
  c.box(V(0,-16,0),50,5,52,brass,foil);
  for(const s of [-1,1]){
    c.box(V(0,-7,s*32),67,5,3,gold,foil);
    c.box(V(0,-27,s*12),33,19,5,ink,foil);
    c.ball(V(s*25,-10,35),3.5,3.5,3.5,lit,lamp,6);
  }
  c.ball(V(0,-24,-31),13,13,10,brass,foil,12);
  c.rod(V(0,-24,-31),V(0,-24,-5),5,ink,foil);
  c.finish(car);
  const books=[volume(route,vermilion),volume(route,teal)];
  const world=(room,p)=>V(room.position.x+p.x*room.scale.x,room.position.y+p.y,p.z);
  const printed=world.bind(null,press),shelved=world.bind(null,archive);
  const flutter=pocketEditions(archive);
  let track,returnPath,tumble,escape,clock=7.8,throwOn=-1,flight=5;
  flutter(flight);
  function layout(fixed,plan){
    const top=shelved(dock),bottom=printed(dock);
    track=cableway(fixed,plan,top,bottom);
    const phone=plan.width===900,shaft=plan.x+(phone?66:24);
    // A lob clears the aisle. A shelved book waits for the librarian
    // to walk away, then slips out of its cubby under its own steam.
    const edge=shelved(V(phone?-276:-164,-94,287));
    tumble=new T.CatmullRomCurve3([
      shelved(V(-11,12,98)),shelved(V(-58,98,174)),shelved(V(-119,52,235)),edge
    ]);
    escape=new T.CatmullRomCurve3([
      shelved(slot),shelved(V(64,-38,-120)),shelved(V(77,27,-52)),
      shelved(V(39,68,95)),shelved(V(-57,17,215)),edge
    ]);
    returnPath=new T.CatmullRomCurve3([
      edge,V(shaft,top.y-235,315),
      // Stop the spline bowing out of the viewport over a tall column of text.
      ...(phone?[V(shaft,L(top.y,bottom.y,.38),318),V(shaft,L(top.y,bottom.y,.64),315)]:[]),
      V(shaft,bottom.y+272,312),
      printed(V(-155,195,140)),printed(V(12,213,152)),
      printed(V(160,163,84)),printed(V(195,73,-8)),printed(V(194,-17,-5)),printed(feed)
    ]);
  }
  function update(state,attention,power){
    const {dt,centre,span}=state;
    route.visible=archive.visible||press.visible||
      (centre+span/2>-archive.position.y&&centre-span/2<-press.position.y);
    if(!route.visible)return;
    if(flight<4.4)flutter(flight+=dt);
    clock+=dt*(1+power*.72+attention*.32);
    const u=clock%cycle,round=Math.floor(clock/cycle);
    const toss=round%3===0||round===throwOn;
    const open=S(u,6.86,7.68)*(1-S(u,10.24,11.13));
    const grip=S(u,0,.36)*(1-S(u,3.77,4.2))+S(u,4.72,5.11)*(1-S(u,12.54,13.1));
    const {p,angle,read}=tend(u,open,grip,toss,dt,attention);
    print(u,dt,power);
    const out=books[round%2],back=books[(round+1)%2];

    // A print cycle runs in parallel with a lending cycle. The empty
    // carriage returns while the other volume is under the press.
    const travel=S(u,1.15,5.56)*(1-S(u,8.1,15.93));
    car.position.copy(track.getPointAt(travel));
    const enter=S(u,0,1.91),leave=S(u,4.73,7.92);
    const bed=feed.clone().lerp(V(0,-26,10),enter).lerp(dock,leave);
    back.root.position.copy(u>=8.1?car.position:printed(bed));
    back.root.rotation.set(0,0,0);
    back.pose(0);
    // The press stamps a gold blossom into a plain cover. Lose the foil
    // behind the flywheel, while the returned book is out of sight.
    for(const part of back.gilding)part.visible=u>=3;

    const release=toss?12.54:14;
    if(u<release){
      out.root.position.copy(shelved(p));
      out.root.rotation.set(.5*read,archive.scale.x*angle,0,'YXZ');
      out.pose(open,S((u-7.5)%1.27,.24,.91));
    }else{
      const f=(u-release)/(cycle-release),join=toss?.23:.32;
      const wing=S(f,toss?.11:.065,toss?.23:.15)*(1-S(f,.81,.93));
      const beat=sin(tau*(u-release)*1.86);
      const pos=f<join?(toss?tumble:escape).getPointAt(f/join)
        :returnPath.getPointAt((f-join)/(1-join));
      pos.y+=beat*12*wing;
      pos.x+=sin(f*tau*2)*14*wing;
      out.root.position.copy(pos);
      const tilt=toss?tau*S(f,0,join):0;
      const yaw=toss?0:archive.scale.x*-PI*(1-S(f,.06,join));
      out.root.rotation.set(.31*wing+tilt,yaw+.4*wing*sin(tau*f),.26*wing*sin(3*tau*f),'YXZ');
      out.pose(wing,0,.45+.51*beat);
    }
  }
  return {layout,update,toss(){
    if(flight>=4.4)flight=0;
    const round=Math.floor(clock/cycle);
    if(throwOn!==round)throwOn=round+(clock%cycle>=10.63?1:0);
  }};
}
