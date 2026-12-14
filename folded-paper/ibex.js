import {V,T,Cuts,S,group,colour,at,row,L,ivory,gold,foil,lamp,brass,ink} from './craft.js';
import {figure,profile} from './folds.js';
import {viewEdge} from './portrait.js';
const snow=0xfff9ee,ochre=0xd48829,cream=0xf3ddbf,umber=0xad793f;
const bone=[snow,0xfff2dc,0xe7caa9,0xbf9968];
const rivet=(c,p,r)=>{
  for(const [z,h,w,k] of [[0,2,1,0x884513],[2,1,.91,0xe6a136],[3,.72,.71,0xb47422],[3.72,.4,.53,0xffc44d],[4.1,.5,.29,0x713d12]]){
    c.rod(p.clone().add(V(0,0,z)),p.clone().add(V(0,0,z+h)),r*w,k,foil,r*w,16);
  }
  c.ball(p.clone().add(V(-.3*r,.41*r,4)),r*.17,r*.15,.62,snow,lamp,6);
};

// A single tapered sweep for the keratin, then individual rolled bands
// normal to its tangent. The far horn follows the same arc in profile.
function crown(c,p,s){
  const curve=new T.CubicBezierCurve3(p(1437,568,s*7),p(1447,498,s*12),p(1554,502,s*18),p(1549,569,s*20));
  const point=(t,a,scale=1)=>{
    const axis=curve.getTangentAt(t);
    const n=V(-axis.y,axis.x,0).normalize(),b=V().crossVectors(axis,n);
    const r=scale*(.53+9.45*Math.pow(1-t,.59));
    return curve.getPointAt(t).addScaledVector(n,r*Math.cos(a)).addScaledVector(b,r*Math.sin(a));
  };
  const ring=(a,b,r,R,k)=>{
    const da=Math.PI/8;
    for(let i=0;i<16;i++){
      const t=i*da;
      c.quad(point(a,t,r),point(b,t,R),point(b,t+da,R),point(a,t+da,r),k,foil);
    }
  };
  for(let n=0;n<14;n++){
    const t=n/14,u=(n+1)/14;
    ring(t,t+.009,1.05,1.035,n?0xffce79:0xffd888);
    ring(t+.009,t+.041,1.035,1,colour(0xffb83d,1.08-.47*t));
    ring(t+.041,u-.004,1,.98,colour(0xdb8723,1.2-.44*t));
    ring(u-.004,u,.98,1.05,0x834405);
    if(s===1&&n<10)c.line([point(t,.83,1.06),point(t+.004,1.34,1.06)],.68,0xffdf9a,lamp);
  }
}

function head(parent,small=false){
  const g=group(parent),c=new Cuts(),{p,form}=profile(1444,579);
  form(c,[
    [1409,595,1413,602,0,3],[1413,590,1417,602,0,6],
    [1427,568,1431,596,0,11,.34],[1444,564,1448,593,0,13,.44],
    [1454,572,1455,586,0,9]
  ],[snow,0xfff8eb,0xfbe7ca,0xbd8d4e]);
  c.line([p(1410,595,3),p(1427,568,3),p(1443,564,3)],1.05,0xc38940);
  c.rod(p(1409,596),p(1413,601),3.1,0x734223,foil,2.1,6);
  c.line([p(1412,598,5),p(1416,597,6),p(1427,593,10)],.78,umber);
  c.tri(p(1416,601,3),p(1425,607,3),p(1422,598,4),0x975f26);
  for(const s of [-1,1]){
    const v=(x,y,z)=>p(x,y,z*s);
    const tip=v(1472,554,18),heel=v(1446,568,8),mid=v(1456,565,17);
    c.tri(heel,tip,mid,snow);c.tri(mid,tip,v(1462,568,19),ivory);
    c.tri(mid,v(1462,568,19),v(1447,574,13),0xc68c3e);
    c.tri(mid,heel,v(1447,574,13),0xe7c391);
    c.tri(v(1452,570,17),v(1467,559,19),v(1460,567,20),0x985318);
    rivet(c,v(1453,574,12),4.1);
    const eye=v(1433,576,11.8);
    if(small)c.ball(eye,5.1,5.7,2,0x3a1f12);
    else{
      c.tri(v(1427,579,11),v(1439,572,14.2),v(1437,578,14),0x552909);
      c.ball(eye,3.4,2.6,1.85,0x47210e);
      c.line([v(1427,576,12),v(1434,572,14),v(1442,572,14)],.69,0x996127);
    }
    c.ball(v(1432,575,13.9),.84,.75,.56,ivory,lamp);
    if(small)c.rod(v(1436,568,6),v(1457,547,10),5.1,ochre,foil,1,7);
    else crown(c,p,s);
  }
  c.finish(g);return g;
}

function hatch(body){
  const parts=new Cuts(),pivot=group(body,V(44,109,0));
  const baby=group(body,V(16,95,0)),skull=head(baby,true);
  skull.scale.setScalar(.63);skull.position.y=15;
  parts.rod(V(0,-21,0),V(0,15,0),12,snow,undefined,8,6);
  parts.rod(V(0,3,0),V(0,6,0),10,ochre,foil);
  parts.ball(V(-4,3,9),2,3,2,brass,foil);
  parts.finish(baby);
  parts.box(V(-28,-1,0),56,2,32,cream);
  parts.box(V(-28,.2,0),55,.7,30,snow);
  parts.box(V(-28,-2,0),52,1,27,0x915927);
  parts.rod(V(0,-1,-16),V(0,-1,16),1.25,brass,foil);
  parts.rod(V(-14,-3,10),V(-14,-3,14),1.3,brass,foil);
  parts.finish(pivot);
  const foreleg=group(body);
  parts.rod(V(),V(0,1,0),2.9,ivory,undefined,2.2,5);parts.finish(foreleg);
  const hoof=group(body);
  parts.ball(V(),3.2,3,3.2,ink);parts.finish(hoof);
  const up=V(0,1,0),grip=V(),span=V();
  return a=>{
    const open=S(a,0,.56)*(1-S(a,2.39,3.17));
    const peek=S(a,.27,.94)*(1-S(a,2.12,2.96));
    const reach=S(a,1.77,2.26)*(1-S(a,2.96,3.1));
    pivot.rotation.z=-.157-open*1.32;
    // Collapse the telescoping neck into the well, never below the belly.
    baby.visible=peek>.025;
    baby.scale.setScalar(S(peek,0,.59));
    baby.position.y=103+30*peek;
    skull.rotation.y=.2+S(a,.86,1.39)*.93+S(a,1.62,2.13)*1.48;
    skull.rotation.z=Math.sin(6*a)*.12;
    // Grip is defined in lid space. The hoof follows it through the
    // closing arc while the shoulder retreats into the access well.
    grip.set(-14,-3,14).applyQuaternion(pivot.quaternion).add(pivot.position);
    foreleg.visible=hoof.visible=reach>.001;
    foreleg.position.copy(baby.position).add(V(3,3,7));
    span.subVectors(grip,foreleg.position);
    foreleg.scale.y=span.length()*reach;
    foreleg.quaternion.setFromUnitVectors(up,span.normalize());
    hoof.position.copy(foreleg.position).lerp(grip,reach);
  };
}

export function ibex(scene,actions,land,world){
  const root=figure(scene,1510,730,816),c=new Cuts(),{p,form}=profile(1510,730);
  root.name="Origami ibex";
  const neck=group(root,p(1480,621)),local=profile(1480,621);
  const face=head(neck);
  face.name="Ibex head";
  face.position.copy(local.p(1444,579));
  local.form(c,[
    [1438,589,1454,571,0,9],[1449,606,1462,585,0,13,.33],
    [1458,631,1484,600,0,15,.44],[1472,649,1507,616,0,17,.31],
    [1483,656,1508,638,0,15]
  ],[snow,0xfff5e2,0xe5cfaf,0xc9ae8b]);
  const N=local.p;
  c.line([N(1464,640,9),N(1469,617,15.8),N(1481,603,11),N(1487,601,4)],1.24,0x724316);
  c.line([N(1467,639,8),N(1472,618,16),N(1483,605,11)],.62,0xffcf73);
  c.finish(neck);
  // The two flanks meet at a recessed well. Leave the back open for the kid.
  for(const s of [-1,1]){
    const v=(x,y,z)=>p(x,y,z*s);
    const shoulder=v(1470,625,11),withers=v(1497,612,15),loin=v(1555,621,15);
    const hip=v(1580,637,10),rump=v(1576,653,12),belly=v(1534,666,13);
    const chest=v(1483,657,14),rib=v(1497,649,23),point=v(1546,642,21);
    c.tri(shoulder,withers,rib,cream);
    c.tri(shoulder,rib,chest,0xd5a86c);
    c.tri(withers,loin,rib,snow);
    c.tri(rib,loin,point,0xf7e4ca);
    c.tri(loin,point,hip,cream);
    c.quad(hip,rump,belly,point,0xc89d67);
    c.tri(rib,belly,point,0xe0bc8c);
    c.tri(belly,chest,rib,0xbc945b);
    c.line([chest,rib,loin,hip],.58,0xc3a068);
    c.line([withers,loin],.6,0x916534);
    c.quad(hip,loin,p(1555,621),p(1580,637),snow);
    c.quad(withers,shoulder,p(1470,625),p(1497,612),cream);
    c.quad(chest,belly,p(1534,666),p(1483,657),0xc29c6d);
  }
  c.box(p(1525,637),54,1,29,0x352718);
  c.finish(root);
  const tail=group(root,p(1574,641));
  form(c,[[1572,634,1576,649,0,5],[1585,642,1584,659,0,5],[1599,666,1598,667,-1,.42]],bone);
  for(const m of c.finish(tail))m.position.copy(tail.position).negate();
  // Distinct near and far legs. Taper each cannon bone on both sides of
  // the knee, then fold the fetlock back out to a split brass hoof.
  c.finish(root);
  const legs=[];
  const joint=(back,far)=>{
    const hinge=group(root,p(back?1558:1487,back?644:647,far?-14:19));
    for(const part of c.finish(hinge))part.position.copy(hinge.position).negate();
    legs.push({hinge,back,far});
  };
  for(const far of [true,false]){
    const z=far?-14:19;
    const palette=far?[0xffedd8,0xffe7bd,0xe4c095,0xb99267]:bone;
    const limb=rows=>form(c,rows.map(([x,y,u,v,r,d=0])=>[x,y,u,v,z+d,r]),palette);
    const boot=(x,y)=>{
      form(c,[[x-2,y-11,x+4,y-9,z,3],[x-6,y-6,x+6,y-7,z,5],
        [x-9,y-1,x+5,y+1,z,5,.64]],[0xe99e36,0xf5b345,0x98501f,0x4a311b],.52,foil);
      c.line([p(x-9,y-1,z+1),p(x+5,y+1,z+2)],.94,0x483424);
      c.line([p(x-1,y-7,z+5),p(x-3,y,z+5.1)],.72,0x814714);
    };
    if(far){
      limb([[1488,639,1510,640,10],[1494,657,1506,658,8],[1498,686,1508,685,5],
        [1501,694,1509,691,4],[1504,714,1511,714,3],[1501,721,1508,722,4]]);
      boot(1505,731);joint(false,true);
      limb([[1558,634,1576,636,12],[1554,665,1578,659,12],[1564,682,1580,673,8],
        [1596,708,1605,697,6],[1600,708,1607,705,5],[1608,736,1615,736,3],
        [1605,744,1613,745,4]]);
      rivet(c,p(1602,703,z+4),4.5);boot(1608,754);joint(true,true);
      continue;
    }
    limb([[1471,626,1484,605,10,-6],[1475,648,1509,616,13],
      [1480,650,1498,636,11],[1483,657,1495,660,7],[1483,677,1493,677,5],
      [1482,685,1492,685,5],[1485,692,1491,692,4],[1483,711,1489,712,3.3],
      [1478,720,1485,720,4]]);
    c.tri(p(1473,628,28),p(1498,619,32),p(1486,650,32),0xfaf0d9);
    c.tri(p(1498,619,32),p(1507,619,26),p(1486,650,32),0xc69851);
    c.line([p(1472,620,21),p(1477,614,25),p(1499,616,31)],1.05,0x8c5015);
    c.line([p(1477,647,26),p(1485,656,28),p(1487,678,24)],.81,0x9a6327);
    rivet(c,p(1499,619,31),7.5);rivet(c,p(1487,648,31),5.9);
    rivet(c,p(1487,685,23),3);boot(1479,728);joint(false,false);
    limb([[1542,640,1557,622,9,-4],[1538,656,1579,645,15],
      [1546,676,1572,663,13],[1554,681,1569,674,10],
      [1571,705,1582,696,6],[1572,708,1580,705,5],
      [1569,730,1576,733,3.5],[1563,739,1571,740,4]]);
    c.tri(p(1541,653,29),p(1557,644,35),p(1551,676,31),snow);
    c.tri(p(1557,644,35),p(1577,646,25),p(1568,674,31),0xe0c49d);
    c.tri(p(1557,644,35),p(1568,674,31),p(1551,676,31),0xf4dfc4);
    c.line([p(1541,653,29),p(1557,644,35),p(1557,628,24)],.99,0xaf6b26);
    c.line([p(1551,676,31),p(1568,674,31),p(1577,646,25)],.66,0xaa7132);
    rivet(c,p(1557,643,35),6.3);rivet(c,p(1576,702,24),4.7);
    boot(1565,746);joint(true,false);
  }
  c.finish(root);
  const play=hatch(root);
  const home=root.position.clone();
  const inset=()=>world.portrait?208:0;
  // At the edge of the shelf the grass takes over from the rock. Sample
  // the same folded bank the trees stand on, at the depth of the hooves.
  const pace=112,brake=.68,clearance=205,contour=1+(home.z-786)/(930-786);
  function footing(x){
    const shelf=730+.19*(x-home.x);
    return L(shelf,row(land.bank(x,contour))-5,S(x,1640,1760));
  }
  const path=(x,k)=>land.bank(x,k).add(V(0,8,0));
  // Hoof beats are timed between actual landing sites on the bank. The
  // outcrop has one high drop and a broad switchback onto the footpath.
  const course=[home,path(1303,3.7),path(1170,4.57),path(1032,4.6),
    path(925,4.3),path(843,3.7),path(770,2.72),path(692,2.1),
    path(620,1.93),path(544,1.69),path(470,1.14),at(382,767,490),at(289,733,372)];
  const route=new T.CatmullRomCurve3(course);
  let start=-10,interest=0,last=-10,clicks=0,flee=-30,pending=Infinity;
  let glance=0,tilt=0,greeting=-10,alert=false,hurry=Infinity,tempted=-10;
  // The seat is on the hinged hatch. Finish closing it before a visitor
  // settles into the saddle. Both figures use the same moving reference.
  let passenger=null,clock=0,seatAt=0,homeAt=-10,trip=null,visited=true;
  const busy=()=>passenger||clock<homeAt||Number.isFinite(pending);
  const seat=p(1528,631,2);
  world.saddle={
    get active(){return !!busy()},
    mount(bot,hit){
      if(busy()||
        ((hit.x-1518+inset())/114)**2+((hit.y-617)/130)**2>1)return false;
      passenger=bot;clicks=0;seatAt=Math.max(clock+.48,start+3.24);
      pending=seatAt+.62;
      return true;
    },
    release(bot){if(passenger===bot)passenger=null},
    pose(bot){
      if(passenger!==bot)return null;
      return {point:root.localToWorld(seat.clone()),size:root.scale.x,visible:root.visible,
        tilt:root.rotation.z,yaw:root.rotation.y,landing:S(clock,seatAt-.48,seatAt),
        wait:Math.max(0,seatAt-.48-clock),off:Number.isFinite(pending)?0:S(clock,homeAt,homeAt+.82)};
    }
  };
  function charge(t,full=false){
    // On the second tap the kid shuts the lid in a hurry. The seat still
    // has to clear before the first bound, just as it does for a rider.
    hurry=t;
    if(full)tempted=t;
    pending=t+Math.max(full?1.12:.62,(start+3.19-t)/2);
    clicks=0;
  }
  const action={name:'Origami ibex',moving:true,duration:3.5,z:816,get x(){return 1503-inset()},y:630,w:215,h:246,run(t){
    if(busy())return;
    clicks=t-last<3.95?clicks+1:1;last=t;
    if(clicks===2)charge(t);
    else {start=t;hurry=Infinity}
  }};
  actions.push(action);
  return (t,pointer,dt,still)=>{
    clock=t;
    if(!busy()&&!still&&world.automaticFlights!==false&&t>=world.meadow?.ripeAt)charge(t,true);
    if(t>=pending){
      flee=t;pending=Infinity;homeAt=Infinity;
      visited=false;trip=null;
    }
    const a=t-start+Math.max(0,t-hurry),time=t-flee;
    // Pick the entry point as we leave the trees, after any grazing.
    // Include the forward lean of the horns and the rider. Once walking,
    // keep the same world position even if the window changes width.
    if(!visited&&time>=6.5){
      visited=true;
      trip=world.meadow?.graze(flee+6.5);
    }
    const walkAt=flee+8+(trip?.duration??0);
    if(homeAt===Infinity&&t>=walkAt){
      const distance=viewEdge(world,1,home.z-120)+clearance+inset()-home.x;
      homeAt=walkAt+distance/pace+brake/2;
    }
    const grazing=trip&&time<6.5+trip.duration?trip.sample(time-6.5):null;
    const running=time<6.5||!!grazing,returning=t>=walkAt&&t<homeAt;
    const moving=t<homeAt;
    action.hidden=moving;
    root.visible=running||returning||!moving;
    const sniff=Math.sin(Math.PI*S(t-tempted,0,1.1))**2;
    const annoyed=Number.isFinite(pending)?1-sniff:clicks*(1-S(t-last,.23,.82))*.18;
    // Count steps by ground covered, slowing only as the hooves settle.
    const remaining=returning?homeAt-t:0;
    const walkLeft=pace*(remaining<brake?remaining*remaining/(2*brake):remaining-brake/2);
    const step=grazing?grazing.step:running?time*12/6.5:-walkLeft/46;
    const u=step-Math.floor(step),beat=Math.sin(Math.PI*u);
    const run=grazing?grazing.run:running?S(time,0,.18):S(remaining,0,brake);
    const size=grazing?grazing.size:running?L(1,.225,S(time,-.5,6.46)):1;
    const dip=grazing?.dip??0;
    let pitch=0;
    if(grazing){
      root.position.copy(grazing.point);
    }else if(running){
      root.position.copy(route.getPoint(time/6.5));
      root.position.y+=beat*size*(step<1?128:step<4?66:46);
    }else if(returning){
      const x=home.x+walkLeft;
      const slope=(footing(x+76)-footing(x-28))/104;
      pitch=Math.atan(.19)-Math.atan(slope);
      root.position.copy(at(x,footing(x)-beat*4*run,home.z));
    }else root.position.copy(home);
    if(world.portrait){
      if(!grazing)root.position.x-=inset()*(running?1-S(step,0,1.7):1);
      if(pointer)pointer={...pointer,x:pointer.x+inset()};
    }
    root.scale.setScalar(size);
    root.rotation.y=grazing?.yaw??0;
    root.rotation.z=pitch+.16*dip+run*(running?.09*Math.cos(u*Math.PI*2):.023*Math.sin(step*Math.PI));
    // Lift a forefoot slowly, paw forwards and plant it sharply.
    // The far foot answers on alternate beats, leaving three planted.
    const distance=pointer&&!moving?Math.hypot(pointer.x-1490,pointer.y-628):Infinity;
    if(!passenger&&!alert&&distance<112){
      if(t-greeting>2.6)greeting=t;
      alert=true;
    }else if(distance>160)alert=false;
    const follow=1-Math.exp(-dt*5.8);
    interest+=((1-S(distance,54,179))-interest)*follow;
    glance+=((pointer?Math.tanh((pointer.x-1460)/87):0)-glance)*follow;
    tilt+=((pointer?Math.tanh((pointer.y-604)/87):0)-tilt)*follow;
    const idle=passenger||moving||a<3.6||annoyed>0?0:1;
    const paw=(x)=>S(x,0,.36)*(1-S(x,.41,.536));
    const stamp=idle*Math.max(paw(t-greeting-.27),paw(t%23-4.4)+.6*paw(t%23-5.1)+paw(t%23-17.3));
    const shift=idle*paw(t%23-11.9);
    for(const {hinge,far,back} of legs){
      const gait=running?Math.sin(Math.PI*2*(u+.14*far+(back?.48:0))):
        Math.sin(step*Math.PI+(back===far?0:Math.PI));
      const lift=back?0:far?shift:stamp+paw(t-tempted-.2);
      hinge.rotation.z=run*(running?.57:.24)*gait-.155*lift;
      hinge.scale.y=1+dip*(back?.089:-.071)-run*(running?.14:.06)*Math.max(0,gait)-.18*lift;
    }
    world.ibex=root.visible?{x:root.position.x,y:row(root.position),r:73*size}:null;
    const look=S(a,0,.6)*(1-S(a,2.95,3.4));
    neck.rotation.z=.011*Math.sin(t*1.67)+.082*look+annoyed*.17+run*.13;
    face.rotation.y=.25*look+.018*Math.sin(t*.78)+annoyed*.26*Math.sin(18*t);
    face.rotation.z=.027*Math.sin(t*1.5)+.11*look+run*.079*Math.sin(2*Math.PI*u);
    const quiet=(passenger||moving?0:1-run)*(1-look)*(1-annoyed),cycle=t%16.8;
    const gesture=(start,length)=>Math.sin(Math.PI*S(cycle,start,start+length))**2*quiet;
    const nod=gesture(2.7,2.4),listen=gesture(9.2,3.1);
    tail.rotation.z=.16+gesture(.62,1.58)*(.56+.28*Math.sin(14*t))+gesture(12,1.7)*.65;
    neck.rotation.z+=.19*nod-.11*listen+.052*(stamp+shift);
    face.rotation.z+=.17*nod+.034*gesture(5,1.2)*Math.sin(t*15);
    // Follow the pointer with the neck and muzzle after the hoof tap.
    const attention=quiet*interest;
    neck.rotation.z+=attention*(-.14+.1*tilt);
    face.rotation.y+=.51*listen*(1-interest)+attention*(.53+.24*glance);
    face.rotation.z+=.14*tilt*attention;
    tail.rotation.z+=idle*.51*paw(t-greeting)*(.8+.2*Math.sin(18*t));
    neck.rotation.z-=.21*sniff;
    face.rotation.z+=sniff*(.16+.08*Math.sin(19*t));
    if(grazing){
      const nibble=Math.sin(grazing.chew*38)*dip;
      neck.rotation.z+=1.52*dip+.057*nibble;
      face.rotation.z-=.87*dip+.14*nibble;
      tail.rotation.z+=dip*.58+.21*nibble;
      face.localToWorld(trip.mouth.set(-32,-20,0));
    }
    play(a);
  };
}
