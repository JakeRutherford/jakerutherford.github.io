import {V,T,S,row,group,Cuts,random,colour,tau,gold,ivory,foil,brass,dye,ink,lamp} from './craft.js';
import {atDepth} from './portrait.js';
import {planting,undergrowth} from './planting.js';
import {reserveBeds} from './irrigation.js';
const {sin,cos}=Math;
// Two folded halves meet along a centre vein. The angle at the base is
// animated separately from the curl and crease of the petal.
function petal(c,length,width,curl,tint,count){
  let prev;
  for(let i=0;i<=12;i++){
    const u=i/12;
    const half=width*sin(u*Math.PI)**.83*(.62+.61*u);
    // Tuck each petal inside its angular sector even at maximum curl.
    const radius=length*(.14+.955*u)-.296*Math.max(0,curl)*u**2.1;
    const w=Math.min(half,.92*radius*Math.tan(Math.PI/count));
    const p=V(0,curl*(u**2.1),length*u),a=p.clone().add(V(-w,w*.28,0)),b=p.clone().add(V(w,w*.28,0));
    if(prev){
      const tone=.69+.58*u;
      dye(p,tint,tone*.86);dye(a,tint,tone*1.2);dye(b,tint,tone);
      c.quad(prev[0],prev[1],p,a,tint);
      c.quad(prev[1],prev[2],b,p,colour(tint,.87));
    }
    prev=[a,p,b];
  }
}

function bluebell(c,bed,p,dx,h,size){
  const sign=Math.sign(dx);
  const stalk=new T.QuadraticBezierCurve3(p,p.clone().add(V(dx*.2,h*1.47,0)),p.clone().add(V(dx,h,12)));
  const points=stalk.getPoints(14);
  if(!bed.bell(points,sign,size))return false;
  c.line(points,1.92,0x646821);
  c.line(points.map(k=>k.clone().add(V(-.82,0,1.26))),.72,0xf5cf67);
  const tip=points.at(-1);
  for(let i=0;i<6;i++){
    let prev;
    const strip=(j,u)=>{
      const a=(i+u)*tau/6,t=j/9,r=size*(.075+.32*sin(t*2.39)+.3*t**4);
      const point=tip.clone().add(V(r*cos(a)+sign*t*10,-size*t*(.81+sin(u*Math.PI)*.19),r*sin(a)+t*13));
      return dye(point,colour(0x693b87).lerp(colour(0xc69dda),t*t*.84),.8+u*.4);
    };
    for(let j=0;j<=9;j++){
      const l=strip(j,0),m=strip(j,.5),b=strip(j,1);
      if(prev){
        c.quad(prev.l,l,m,prev.m,0x9263bb);
        c.quad(prev.m,m,b,prev.b,0xba7cd3);
        if(j===9)c.line([l,m,b],.83,0xffdbce);
        c.line([prev.l,l],.43,0xeec7d3);
      }
      prev={l,m,b};
    }
  }
  return true;
}

export function blossom(scene,bed,p,size,h,tint,n,tilt,r){
  const tip=V(size*(r()-.5)*.39,h,0);
  const mid=tip.clone().multiplyScalar(.59).add(V(5,0,-2));
  if(!bed.flower(p,mid,tip,size))return;
  const stem=new Cuts(),plant=group(scene,p);
  const stalk=[V(0,-2,0),mid,tip],radius=.92+size*.047;
  stem.line(stalk,radius,0x576625);
  stem.line(stalk.map(v=>v.clone().add(V(-.38*radius,0,.73*radius))),.35*radius,0xf2cf6c);
  const head=group(plant,tip);head.rotation.x=tilt;head.scale.setScalar(1.14);
  head.rotation.z=.41*(r()-.5);
  stem.finish(plant);
  const heart=new Cuts();
  heart.disc(V(),size*.29,size*.23,gold,foil,size*.18,9);
  for(let i=0;i<8;i++)heart.ball(V(size*.18*cos(tau*i/8),size*.15,size*.18*sin(tau*i/8)),size*.09,size*.17,size*.068,0xffdf62,undefined,6);
  heart.finish(head);
  const part=new Cuts();
  petal(part,size,size*(n>6?.216:.45),size*(n>6?-.43:.66),tint,n);
  const template=group(head);part.finish(template);
  const petals=[];
  for(let i=0;i<n;i++){
    const hinge=group(head);hinge.rotation.y=i*tau/n;
    const petal=i?template.clone():template;
    hinge.add(petal);petal.position.z=size*.14;
    petals.push(petal);
  }
  return {plant,head,size,x:p.x+tip.x,y:row(p.clone().add(tip)),petals,bloom:0};
}
export function wildflowers(scene,c,bank,bed){
  const r=random(619),flowers=[];
  reserveBeds(bank,bed);
  // Stagger the faces in both height and depth, with space for the
  // daisies to nod in the breeze and the buttercups to open fully.
  for(const [x,t,size,h,k,n,tilt] of [
    [112,4.07,40,142,0xfffceb,8,.77],[221,3.12,21,79,0xffb810,6,.41],
    [274,3.65,22,104,0xffd42e,5,.6],[323,4.2,24,114,0xffb50c,5,.45],
    [506,4.79,20,75,0xffaf06,6,.4],[568,4.08,29,78,0xfffae1,8,.8],
    [1358,4.85,23,73,0xfff6d5,8,.82],[1422,4.12,32,85,0xfffae1,8,.77],
    [1494,4.91,32,155,0xffb806,5,.36],[1653,4.87,16,71,0xffc61a,6,.57],
    [1053,4.74,17,62,0xfffaf2,7,.77],[1101,4.28,17,49,0xffac15,6,.44],
    [680,4.81,15,41,0xffc225,5,.38]
  ]){
    const flower=blossom(scene,bed,bank(x,t),size,h,k,n,tilt,r);
    if(flower)flowers.push(flower);
    else console.warn('Unplaced flower',x);
  }
  for(const [x,t,dx,h,size] of [
    [124,4.66,48,124,36],[277,4.8,-45,88,31],[583,4.75,29,62,21],
    [1624,4.39,-34,95,32],[1686,3.91,-46,96,34]
  ])if(!bluebell(c,bed,bank(x,t),dx,h,size))console.warn('Unplaced bell',x);
  undergrowth(c,bank,bed);
  c.finish(scene);
  return flowers;
}

// Each collector is two rigid leaves hinged along a radial spar. The leaves
// close down its sides first, freeing the space needed to raise the spar.
function collector(parent,c,i,count){
  const joint=group(parent);
  joint.name='Solar petal '+i;
  joint.rotation.y=tau*i/count;
  const card=group(joint,V(0,3,23)),wings=[];
  c.rod(V(0,3,13),card.position,2.4,brass,foil);
  c.rod(V(-4,3,23),V(4,3,23),3,ivory,foil);
  c.finish(joint);
  c.rod(V(),V(0,0,103),1.1,ivory,foil,.78);
  c.ball(V(0,0,103),1.56,1.56,1.56,gold,foil);
  c.finish(card);
  for(const side of [-1,1]){
    const wing=group(card,V(side,0,0));
    let prev;
    for(let j=0;j<=14;j++){
      const u=j/14,z=2+99*u;
      const w=Math.min(23*sin(Math.PI*u)**.68*(.68+.55*u),.29*(23+z)-2);
      const base=V(0,0,z),edge=V(side*w,0,z),below=V(side*w,-1.3,z);
      if(prev){
        const metal=i%2?0xdd8544:0xe8a951;
        c.quad(prev.base,prev.edge,edge,base,colour(metal,.69+.54*u));
        c.quad(prev.edge,prev.below,below,edge,0xb46b32,foil);
        c.rod(prev.edge,edge,.73,ivory);
        if(j>1&&j<14){
          const cell=(a,b,t)=>a.clone().lerp(b,t).add(V(0,.45,0));
          const lo=cell(prev.base,prev.edge,.1),hi=cell(prev.base,prev.edge,.86);
          c.quad(lo,hi,cell(base,edge,.86),cell(base,edge,.1),j%2?0x366274:0x244b5c,foil);
          c.rod(lo,hi,.49,0xffbd5b,foil);
        }
      }
      prev={base,edge,below};
    }
    c.finish(wing);wings.push({wing,side});
  }
  return fold=>{
    for(const {wing,side} of wings)wing.rotation.z=side*(.22-1.33*S(fold,0,.79));
    card.rotation.x=-.025-1.32*S(fold,.24,1);
  };
}

export function garden(scene,{bank,village},actions,world,ledges){
  const bed=planting(ledges);
  const c=new Cuts(),flowers=wildflowers(scene,c,bank,bed);
  world.walkable=bed.walkable;
  // The outer borders are decorative, outside the gardeners' work area.
  world.flowers=flowers.slice();
  world.borders=flowers;
  const foot=village(499,1.45);foot.y+=3;
  const stem=group(scene,foot);
  c.disc(V(0,2,0),31,9,ink,undefined,25);c.ring(V(0,6,0),26,2.3,gold,foil);
  for(let i=0;i<12;i++){
    const a=i*tau/12;
    c.rod(V(27*cos(a),0,27*sin(a)),V(6*cos(a),27,6*sin(a)),2.1,brass,foil);
  }
  c.disc(V(0,15,0),6,26,gold,foil,5);c.disc(V(0,28,0),18,6,ivory);
  c.finish(stem);
  const head=group(stem,V(0,37,0));head.rotation.x=.024;head.rotation.z=-.159;
  const rotor=group(head,V(0,4,0));
  c.disc(V(0,-5,0),15,12,brass,foil,19);c.ring(V(0,4,0),15,2.4,gold,foil);
  for(let i=0;i<12;i++)c.box(V(16*cos(i*tau/12),4,16*sin(i*tau/12)),4,4,4,ivory);
  c.disc(V(0,6,0),9,5,0xffc34c,lamp);c.finish(rotor);
  const petals=Array.from({length:10},(_,i)=>collector(head,c,i,10));
  const centre={x:foot.x,y:row(foot)-30};
  let closed=false,unfold=0,burst=-20;
  actions.push({name:'Solar flower',z:foot.z,...centre,w:239,h:105,run(t){closed=!closed;burst=t}});
  return (time,p,dt)=>{
    const distance=(x,y,z)=>{
      if(!p)return 2000;
      const v=world.portrait?atDepth(p,z):p;
      return Math.hypot(v.x-x,v.y-y);
    };
    const near=1-S(distance(centre.x,centre.y,foot.z),22,159);
    unfold+=((closed?1:.068*(1-near))-unfold)*(1-Math.exp(-dt*4.7));
    rotor.rotation.y=.76*time;
    head.rotation.y=.19*Math.sin(time*.46);
    for(const fold of petals)fold(unfold);
    for(const f of flowers){
      const wave=time-burst-Math.abs(f.x-centre.x)*.001;
      const tending=time-(f.tended??-10);
      const close=Math.max(S(tending,0,.56)*(1-S(tending,1.1,2.7)),1-S(distance(f.x,f.y,f.plant.position.z),3,130),S(wave,0,.44)*(1-S(wave,.66,1.27)));
      f.bloom+=(close-f.bloom)*(1-Math.exp(-dt*5.4));
      f.plant.rotation.z=.047*sin(time*1.5+.018*f.x)+.12*f.bloom;
      f.petals.forEach((v,i)=>v.rotation.x=-.25+f.bloom*.29+.05*sin(time+i*2+f.x));
    }
  };
}
