import {V,T,Cuts,group,at,row,colour,foil,brass,gold,ivory,S,tau,random,lamp,ink,L} from './craft.js';
import {pour} from './irrigation.js';
import {rosette} from './planting.js';
import {profile,figure} from './folds.js';

function planting(scene){
  const rnd=random(201),c=new Cuts(),bed=group(scene,at(1035,858,993));
  const edge=group(bed);edge.scale.z=.61;
  c.disc(V(0,-15,0),139,29,0x72502f,undefined,139,32);
  // Irregular wedges with chamfered edges and deeply recessed joints.
  const count=23;
  for(let i=0;i<count;i++){
    const angle=(i+.2)*tau/count;
    const width=1.6*rnd()+.7;
    const height=2+rnd()*4;
    const rim=(r,a,h)=>V(r*Math.cos(angle+a),h,r*Math.sin(angle+a));
    const section=(inset,y)=>{
      const a=(width+inset)/151,b=tau/count-a;
      return [rim(153-inset,a,y),rim(153-inset,b,y),rim(128+inset,b,y),rim(128+inset,a,y)];
    };
    const foot=section(-.8,-32),band=section(0,height-2.75),top=section(2,height);
    const shade=.92+.34*rnd();
    for(let j=0;j<4;j++){
      const n=(j+1)%4;
      c.quad(foot[j],foot[n],band[n],band[j],colour(j===0?0xb1a49b:0x716556,shade));
      c.quad(band[j],band[n],top[n],top[j],colour(0xccbaaa,shade));
    }
    c.quad(...top,colour(0xd3c3ae,shade));
    c.line([top[3],top[0],top[1]],.59,0xffe3bd);
  }
  c.finish(edge);
  const crops=[];
  // Leave both rails and the circular travel of the scanner clear.
  // The back row grows taller, with the heads staggered between rows.
  for(const [j,z] of [-14,9].entries()){
    const row=j===1?[-96,-80,-64]:[-103,-87,-71];
    for(const [i,x] of row.entries()){
      const crop=group(bed,V(x,-.75,z)),root=V();
      crops.push(crop);
      rosette(c,root,6,11+rnd()*4,rnd()*tau);
      const h=31-8*j+rnd()*2;
      const tip=root.clone().add(V(0,h,0));
      c.line([root,tip],.78,0x79841f);
      const tint=[0xb390cd,0xd0a6cc,0xffbb26,0x8f63aa,0xe1b5c5][(i+2*j)%5];
      for(let k=0;k<5;k++){
        const a=k*tau/5+i;
        c.ball(tip.clone().add(V(3.1*Math.cos(a),3.1*Math.sin(a),0)),1.66,1.66,1.42,tint,undefined,6);
      }
      c.ball(tip.clone().add(V(0,0,.84)),1.82,1.82,1.35,0xf7bf32,undefined,6);c.finish(crop);
    }
  }
  c.finish(bed);
  for(const r of [129,154]){
    c.ring(V(0,6,0),r,1.25,0x3b5557);
    c.ring(V(0,7.4,0),r,.65,0xffbf6a,lamp);
  }
  c.finish(edge);
  for(let i=0;i<12;i++){
    const a=i*tau/12;
    c.disc(V(141*Math.cos(a),6,86*Math.sin(a)),3.9,4,ink);
    c.disc(V(141*Math.cos(a),9,86*Math.sin(a)),2.1,2,0x8ce6d9,lamp);
  }
  c.finish(bed);
  return crops;
}

function planter(scene){
  const c=new Cuts(),human=figure(scene,1020,865,1014);
  const lower=profile(1020,865);
  const twill=[0x708979,0x38615f,0x253f43,0x162e38];
  const linen=[0xfff7de,0xfff1d9,0xf5dab8,0xc29767];
  const skin=[0xffd199,0xefaf72,0xcd8453,0xa96135];
  const leather=[0x824119,0x764121,0x57311c,0x412717];
  for(const s of [-1,1]){
    const z=s*11,dy=s*2;
    const boot=lower.form(c,[
      [994,843+dy,992,865+dy,z,4],[998,840+dy,998,866+dy,z,8],
      [1005,850+dy,1006,863+dy,z,8],[1016,850+dy,1017,861+dy,z,6]
    ],leather);
    c.line([boot[0][0],boot[0][2],boot[0][4],boot[1][4],boot[2][4]],1.21,0x392116);
    c.line([boot[1][0],boot[1][2],boot[1][4]],.94,0xe8bd78);
    lower.form(c,[[1003,847+dy,1008,860+dy,z,6],[1010,844+dy,1019,863+dy,z,8],
      [1034,847+dy,1035,864+dy,z,10],[1049,844+dy,1051,862+dy,z,8],[1054,846+dy,1058,858+dy,z,6]],twill);
    const thigh=lower.form(c,[[1001,815,999,839,z,7],[1018,818,1007,846,z,11],
      [1031,828,1016,850,z,13],[1054,840,1042,855,z,12],
      [1059,844,1054,860,z,9],[1061,849,1058,856,z,6]],twill,.66);
    if(s>0){
      const p=lower.p;
      c.line([thigh[2][2],thigh[3][2],thigh[4][2]],.41,0xa89755);
      c.tri(p(1020,830,23),p(1038,836,23),p(1032,834,26),0x454127);
      c.tri(p(1017,838,24),p(1031,844,24),p(1025,845,26),0x847e41);
      c.line([p(1018,851,21),p(1047,855,22)],.64,0x343220);
    }
  }
  // Apron skirt lies over the far knee, with a shorter ivory back panel.
  lower.form(c,[[1028,817,1043,819,-2,12],[1024,829,1058,832,-4,17],[1045,846,1069,839,-5,14],
    [1058,852,1072,837,-6,7]],0x453f25);
  lower.form(c,[[1003,809,1018,817,8,14],[995,827,1012,825,9,14],[994,837,1009,842,8,13],
    [996,841,1005,847,9,9]],linen);
  c.finish(human);
  const torso=group(human,lower.p(1016,819));
  const {p,form}=profile(1016,819);
  const shirt=form(c,[[1003,815,1029,827,0,13],[1006,805,1036,818,0,18,.29],
    [1014,792,1043,808,0,19,.34],[1028,782,1053,797,0,17],[1039,778,1053,787,0,11]],linen);
  c.tri(p(1007,808,14),p(1033,796,18),p(1013,815,19),0xfff9e5);
  c.tri(p(1013,815,19),p(1036,801,19),p(1029,817,16),0xe7ca9f);
  c.line([p(1001,811,11),p(1015,818,18),p(1030,821,15),p(1036,819,10)],2.4,0x6b5c2d);
  c.line([p(1001,811,12),p(1015,818,20),p(1031,821,17)],.7,0xc5a65d);
  c.line([p(1004,814,12),p(1000,829,21),p(1002,842,21)],1.12,0x8d7940);
  c.line([p(1008,814,19),p(1016,800,20),p(1029,789,19),p(1041,786,16),p(1051,794,15)],1.67,0x765431);
  c.line([p(1007,812,20),p(1016,798,21),p(1029,787,20),p(1041,785,17)],.62,0xffda88);
  c.line([shirt[1][0],shirt[2][0],shirt[3][0],shirt[4][0]],.74,ivory);
  form(c,[[1035,781,1049,793,0,7],[1049,772,1057,781,0,7],[1053,768,1060,780,0,6]],skin);
  form(c,[[1030,780,1046,793,0,13],[1037,777,1053,790,0,12],[1042,777,1055,785,0,9]],linen);
  // Fully bent elbow, folded cuffs and separate fingers reaching over the bed.
  for(const near of [false,true]){
    const z=near?17:-12;
    const elbow=near?1053:1063,end=near?1076:1082,y=near?839:832;
    const sleeve=form(c,[[1039,795,1049,789,z,6],[1037,800,1052,796,z,9],
      [elbow-9,820,elbow+3,814,z+1,8,.31],[elbow-6,829,elbow+5,820,z+1,7],
      [elbow-2,831,elbow+6,824,z+1,6]],linen);
    form(c,[[elbow-5,828,elbow+6,818,z+1,7],[elbow+2,831,elbow+5,822,z+3,6],
      [end-5,y+2,end-1,y-6,z+4,5]],linen,.37);
    form(c,[[end-7,y+2,end-3,y-8,z+4,6],[end-3,y+3,end+1,y-6,z+4,5.7]],linen,.42);
    form(c,[[end-3,y+2,end,y-5,z+4,4],[end+5,y+5,end+7,y-2,z+5,4],
      [end+10,y+5,end+12,y+1,z+5,3]],skin);
    for(let j=0;j<4;j++){
      c.rod(p(end+7+j,y+2,z+7-j),p(end+12+j,y+7-1.1*j,z+7-j),1.08,0xe2a269,undefined,.77,6);
    }
    c.line([sleeve[1][2],sleeve[2][2],sleeve[3][2],p(end-7,y-3,z+10)],.41,0xc59d72);
  }
  c.finish(torso);
  const head=group(torso,p(1056,779)),skull=profile(1056,779),q=skull.p;
  skull.form(c,[[1053,763,1072,763,1,8],[1053,771,1079,771,0,13],
    [1058,780,1075,781,0,11,.42],[1061,788,1070,788,0,7.5],[1065,790,1069,789,0,3]],skin);
  c.tri(q(1074,777,6),q(1077,782,4),q(1071,783,6),0xf3b786);
  c.line([q(1070,778,9),q(1073,779,8)],.52,0x60371d);
  const hair=[0x482516,0x6a3b1f,0x482416,0x372016];
  skull.form(c,[[1055,756,1066,755,0,5],[1049,761,1076,759,0,11],[1047,764,1079,763,0,13],[1047,768,1081,770,1,14],
    [1050,774,1078,773,1,13],[1053,777,1062,775,1,10]],hair,.56);
  c.ball(q(1059,775,13),2.3,3.45,1.5,0xe8ae74);
  c.ball(q(1048,758),7.5,7.9,6.7,0x562f1c);
  c.rod(q(1051,762),q(1053,764),5.6,brass,foil);
  for(let i=0;i<5;i++){
    const arc=new T.QuadraticBezierCurve3(q(1050,759+i,6),q(1060,752+i*4,17),q(1079,769+i,8));
    c.line(arc.getPoints(9),.53,i%2?0x603419:0x946035);
    const curl=new T.QuadraticBezierCurve3(q(1042+i,762,5),q(1045+i,754,8),q(1050+i,752,3));
    c.line(curl.getPoints(6),.52,0xa26a34);
  }
  c.line([q(1078,770,5),q(1080,775,4),q(1078,780,5)],.75,0x3f2216);
  // The field researcher wears a folded optical visor and a sensor
  // pack. A slim amber edge keeps the silhouette of the face visible.
  c.quad(q(1060,771,17),q(1083,769,9),q(1078,781,9),q(1061,778,17),0x15455a);
  c.line([q(1057,774,18),q(1081,771,12),q(1084,773,7)],1.51,0xeeb854,foil);
  c.line([q(1071,775,18),q(1080,774,14)],.91,0x9bf7f3,lamp);
  c.rod(q(1057,775,13),q(1057,775,19),5.3,ivory,undefined,5.3,10);
  c.rod(q(1057,775,19),q(1057,775,20),3.4,0x256573);
  c.ball(q(1057,775,21),1.5,1.5,1,0xffcb63,lamp);
  c.finish(head);
  const pack=group(torso,p(1014,793,1));pack.rotation.z=-.84;
  c.box(V(),13,29,23,ink);
  c.box(V(-1,0,4),13,26,21,ivory);
  c.box(V(-5,0,16),6,19,2,0xe45e20);
  for(let i=0;i<3;i++)c.box(V(-6,i*5-5,17),4,2,1,0xffde98,lamp);
  c.rod(V(-5,6,-1),V(-7,24,-1),.95,ink);
  c.ball(V(-7,24,-1),2,2,2,0xff9a3f,lamp);
  c.finish(pack);
  return {torso,head};
}

export function gardener(scene,{bank},actions,world){
  const c=new Cuts();
  const crops=planting(scene);
  // The blue riser runs from the shore tank, up and over the bed wall.
  const tap=bank(856,2.96).add(V(13,23,0)),spout=at(954,795,989);
  const inlet=at(889,831,1000);
  c.line([tap,at(886,885,1039),inlet,at(902,790,989),at(954,786,989),spout],3,brass,foil);
  for(const p of [tap,inlet,spout])c.ball(p,5.8,5.8,5.8,ivory);
  c.disc(spout,3.8,9,ink);c.finish(scene);
  const sprinkle=pour(scene,.9,1);
  let flow=0,received=0;
  const {torso,head}=planter(scene);
  const rover=group(scene,bank(1212,1.57));rover.rotation.y=-.68;rover.scale.setScalar(1.38);
  c.box(V(0,16,0),65,7,35,0x462919);
  c.box(V(0,24,0),71,13,39,0xffecc7);
  c.box(V(0,31,0),71,1.2,40,0xdfac5e,foil);
  c.box(V(0,34,0),51,8,30,0xaa712e);
  for(const z of [-10,-2,6,14])c.box(V(25.5,34,z),1,7,1,0x744217);
  for(const y of [32,34,36])c.box(V(0,y,15.2),51,.46,.43,0x643c1e);
  c.box(V(0,26,20),10,4,1,0xe2bc69);
  for(const x of [-24,24])for(const z of [-20,20]){
    const dir=Math.sign(z);
    c.rod(V(x,11,z-5),V(x,11,z+5),10.8,0x37322d,undefined,10.8,16);
    c.rod(V(x,11,z),V(x,11,z+dir*5.6),7.1,0xce842f,foil,7.1,16);
    c.rod(V(x,11,z+dir*5.6),V(x,11,z+dir*6.3),4.4,brass,foil);
    c.rod(V(x,11,z+dir*6.4),V(x,11,z+dir*7),3,ivory,foil);
    c.ball(V(x,25,z),1.8,1.8,1.8,brass,foil);
  }
  // The moving pot seats in the clear corner nearest the gripper.
  for(const x of [-20,-10,0,10,20])for(const z of [-8,7]){
    if(z>0&&x>0)continue;
    rosette(c,V(x,37.8,z),4.6,13+3*Math.cos(x),x*.6);
  }
  for(const x of [-19,-10,0,10,19])c.box(V(x,34,15),1,6,1,0xf4cf94);
  c.disc(V(-29,48,1),1.8,43,brass,foil);
  c.disc(V(-29,58,1),3,4,gold,foil);c.finish(rover);
  const dish=group(rover,V(-29,68,1));
  c.disc(V(),9.5,4,ivory,undefined,15);c.disc(V(0,2.4,0),5,2,gold,foil);c.finish(dish);
  // On the left, a compact rail follows the curve of the planting bed.
  // Its optical head sweeps the seedlings before each transplant.
  const can=group(scene,at(952,855,990)),scan=group(can);
  for(const side of [-1,1]){
    c.rod(V(-36,4,side*31),V(35,4,side*31),1.72,brass,foil);
  }
  c.finish(can);
  for(const side of [-1,1]){
    const track=new T.CubicBezierCurve3(V(0,3,-31),V(0,69,-31),V(0,69,31),V(0,3,31));
    if(side===1)c.line(track.getPoints(16),1.86,ivory);
    c.line(track.getPoints(16).map(p=>p.add(V(side*2,0,0))),.79,gold,foil);
    c.disc(V(0,4,31*side),4,6,ink);
  }
  c.box(V(0,49,2),13,8,13,ink);
  c.box(V(0,54,2),14,4,14,ivory);
  c.box(V(0,44,2),7,2,9,0x8de9e2,lamp);
  c.finish(scan);
  c.ring(V(0,3,0),34,2,ink);  c.finish(can);
  const nursery=group(scene,at(1122,863,1016));
  c.disc(V(0,2,0),20,9,ink,undefined,22,10);
  c.ring(V(0,6,0),20,1.75,gold,foil);
  c.disc(V(0,7,0),15,3,0x654126);
  c.finish(nursery);
  const sapling=group(scene);
  c.disc(V(0,4,0),6,8,0xba5e27,undefined,9,8);
  c.ring(V(0,8,0),9,1.25,ivory);
  c.rod(V(0,6,0),V(0,20,0),1.16,0x618532);
  for(let j=0;j<7;j++){
    const a=j*tau/7,tip=V(Math.cos(a)*15,19+j*2,Math.sin(a)*15);
    const crease=V(tip.x*.5,18,tip.z*.5);
    for(const s of [-1,1]){
      const edge=crease.clone().add(V(s*5*Math.sin(a),-3,-s*5*Math.cos(a)));
      c.quad(V(0,9,0),edge,tip,crease,s>0?0x8dba3b:0xbcd453);
    }
    c.line([V(0,9,0),crease,tip],.51,0xefe595);
  }
  c.finish(sapling);
  const bloom=group(sapling,V(0,28,0));
  c.rod(V(0,-14,0),V(),.95,0x92ae28);
  for(let j=0;j<8;j++){
    const a=j*tau/8;
    c.rod(V(),V(10*Math.cos(a),6,10*Math.sin(a)),1.8,0xffb527,undefined,4.3,5);
  }
  c.ball(V(0,5,0),4.4,4.4,4.4,0xfff2bc);
  c.finish(bloom);

  // A two-stage telescoping arm, articulated at both ends. The pot
  // follows the gripper until the jaws actually reach the socket.
  const joint=group(scene),tool=group(scene),fingers=[];
  c.ball(V(),6.4,6.4,6.4,gold,foil);
  c.rod(V(0,0,4),V(0,0,7),3.7,ink);c.finish(joint);
  c.disc(V(),6,9,ink);c.disc(V(0,3,0),7,4,0xffe8bf);
  c.finish(tool);
  for(const s of [-1,1]){
    const finger=group(tool);
    c.line([V(),V(11*s,-2,0),V(11*s,-14,0),V(9*s,-16,0)],1.85,brass,foil);
    c.finish(finger);fingers.push(finger);
  }
  function boom(){
    const shaft=group(scene),up=V(0,1,0),axis=V();
    c.rod(V(),up,2.48,0x475d66);
    c.rod(V(),V(0,.58,0),4.18,ivory,undefined,3.87,7);
    c.rod(V(0,.51,0),V(0,.61,0),4.3,0xe1772b);c.finish(shaft);
    return (a,b)=>{
      shaft.position.copy(a);axis.subVectors(b,a);
      shaft.scale.y=axis.length();shaft.quaternion.setFromUnitVectors(up,axis.normalize());
    };
  }
  const upper=boom(),lower=boom();
  // One pot per socket. Lower the mature flower through the receiving
  // ring before a fresh plug rises from the rover's tray.
  sapling.name='Rover transplant';
  let start=-22;
  const action={name:"Seed rover",x:1212,y:row(rover.position)-42,w:111,h:102,run(t){
    if(t-start>=7.8)start=t;
  }};
  actions.push(action);
  return t=>{
    const total=world.irrigation.nursery;
    if(total>received)flow=t+.35;
    received=total;
    const aim=at(954+7*Math.sin(t*4),845,988);
    sprinkle(t,spout,aim,t<flow?1:0);
    for(const [i,crop] of crops.entries()){
      const grown=S(total,.48*i,.48*i+.72);
      crop.scale.setScalar(.28+.72*grown);
      crop.rotation.z=.068*Math.sin(9*t+i)*S(flow-t,-.7,0);
    }
    if(t-start>29)start=t;
    const dt=t-start;
    const clearing=dt<1.09;
    const offer=S(dt,0,1.35)*(1-S(dt,5.9,7.74));
    const transport=S(dt,2,4);
    const lift=S(dt,1.63,2.54)*(1-S(dt,3.41,4.35));
    const planted=dt>=4.35;
    torso.rotation.z=-.006+.018*Math.sin(t*1.51)+.18*offer;
    head.rotation.z=.037*Math.sin(t*1.51+.7)+.17*offer;
    dish.rotation.z=.035*Math.sin(t*2)+.37*offer;
    rover.position.copy(bank(1212-47*offer,1.57-.1*offer));rover.position.y+=2.5;
    action.x=rover.position.x;action.y=row(rover.position)-43;
    const scanning=t-world.scan;
    scan.position.x=23*Math.sin(t*.83+(scanning<2.4?tau*S(scanning,0,2.4):0));
    const socket=nursery.position.clone().add(V(0,8,0));
    const pickup=rover.localToWorld(V(15,38,7));
    const base=rover.localToWorld(V(-19,33,15));
    const point=pickup.clone().lerp(socket,transport);
    point.y+=lift*82;
    const retract=S(dt,4.85,6.15);
    const dock=base.clone().add(V(10,39,21));
    tool.position.copy(point).add(V(0,21,0));
    tool.position.lerp(dock,1-S(dt,.5,1.62)+retract);
    tool.position.y+=36*Math.sin(retract*Math.PI);
    joint.position.lerpVectors(base,tool.position,.51).add(V(-21,28+offer*24,7));
    upper(base,joint.position);lower(joint.position,tool.position);
    const grip=S(dt,1.22,1.65)-S(dt,4.32,4.71);
    fingers.forEach((f,i)=>f.rotation.z=(i?1:-1)*(.41-.4*grip));
    sapling.visible=dt<1.04||dt>1.14;
    if(clearing){
      sapling.position.copy(socket);sapling.position.y-=72*S(dt,0,1.04);
      sapling.scale.setScalar(1.57);bloom.scale.setScalar(1);
    }else{
      sapling.position.copy(planted?socket:point);
      sapling.scale.setScalar((.87+.7*S(dt,4.4,6.48))*S(dt,1.14,1.61));
      bloom.scale.setScalar(.01+.99*S(dt,5.59,6.9));
    }
  };
}
