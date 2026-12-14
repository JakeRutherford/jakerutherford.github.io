import {V,T,Cuts,L,S,random,at,row,colour,ivory,gold,foil} from './craft.js';

import {limits} from './routes.js';
import {approach} from './opening.js';

// A single outcrop has a weathered horizontal shelf, a bevel and a much
// steeper face. Each crease has an explicit counterpart on the next fold.
function ledge(c,profile,z,width,depth,seed){
  const rnd=random(seed);
  let prev;
  for(const [x,y,bx,by,tx,ty] of profile){
    const a=at(x,y,z+14*rnd());
    const b=at(bx,by,z+width+24*rnd());
    const d=at(tx,ty,z+depth+15*rnd());
    const base=at(tx,ty+98,d.z-7);
    if(prev){
      const [u,v,w,e]=prev;
      const pale=colour(0x9b9693,.83+.31*rnd());
      const tint=colour(0x727682,.77+.37*rnd());
      c.tri(u,a,v,pale);
      c.tri(a,b,v,colour(0x989190,.91+.22*rnd()));
      c.tri(v,b,w,tint);
      c.tri(b,d,w,colour(tint,.78+.47*rnd()));
      c.quad(w,d,base,e,0x555264);
      // Narrow planes catching the light beside a scored line.
      const bevel=b.clone().lerp(v,.10);
      const front=V(0,.7,1.55);
      c.tri(b.clone().add(front),bevel.add(front),w.clone().add(front),0x9e9993);
      c.line([u,a],.93,0xf3dfa6);
      c.line([v,b,w],.79,0xefd6ae);
      if(rnd()>.56)c.line([a,v],.67,0xe8cfa5);
    }
    prev=[a,b,d,base];
  }
}

function headlands(c){
  ledge(c,[[60,620,44,659,44,763],[86,597,108,631,142,780],[153,602,198,660,223,785],
    [230,649,254,681,289,800],[304,680,331,715,360,822],[349,700,380,745,395,836],
    [394,750,425,787,480,848],[444,792,473,811,519,877]],793,75,190,71);
  ledge(c,[[277,713,292,752,303,822],[371,661,397,721,459,814],[424,673,452,726,491,812],[487,669,524,708,555,818],
    [539,695,567,762,605,837],[581,753,610,786,652,839],[625,771,651,798,699,865],
    [657,787,677,812,719,870],[699,832,721,851,756,888],[744,866,757,876,768,889]],573,55,151,37);
  ledge(c,[[262,928,277,959,295,984],[346,845,391,904,434,978],[424,839,476,899,499,975],
    [465,874,487,914,515,989],[492,919,504,947,527,986]],1128,67,163,365);
  // The ibex stands on the full depth of this lip. The shelf slopes away
  // beneath the hind legs and breaks into two steep creases below it.
  ledge(c,[[1180,924,1154,963,1138,981],[1252,877,1246,915,1223,980],[1321,787,1306,821,1245,952],
    [1361,746,1339,795,1287,932],[1401,721,1370,768,1328,883],[1430,719,1415,771,1365,863],
    [1468,716,1438,735,1386,848],[1509,724,1495,746,1448,873],[1561,733,1547,763,1515,905],
    [1612,746,1589,773,1562,895],[1674,764,1669,793,1620,913],
    [1733,747,1710,797,1687,918]],761,176,384,877);
  ledge(c,[[1505,964,1490,988,1482,1000],[1588,900,1580,949,1574,985],[1660,866,1649,907,1640,968],
    [1731,855,1723,885,1716,955]],1124,65,120,457);
}

// Above the right bank the portrait camera sees the back of the promontory.
// Give the ibex a narrower perch on this side of the same rock, with a
// tapered foot clear of the workshop and the outer watering route.
export function portraitShore(scene,bank){
  const c=new Cuts();
  ledge(c,[[1145,820,1160,834,1190,861],[1178,771,1196,799,1213,860],
    [1202,739,1211,776,1236,858],[1233,718,1226,759,1252,851],
    [1260,716,1250,735,1273,854],[1301,724,1287,746,1297,874],
    [1353,733,1339,763,1326,874],[1404,746,1381,773,1348,881],
    [1496,763,1440,789,1416,903]],761,160,236,877);
  // Extend the two sloping banks to the actual cut edge of the lake.
  // Where the pier begins the grass already dips below water.
  let last;
  for(let x=381;x<=1610;x+=14){
    const p=bank(x,0),near=limits(x)[1];
    const foot=V(x,-9,Math.min(p.z-10,near-28));
    const roll=foot.clone().lerp(p,.53+.09*Math.sin(.039*x));
    roll.y+=S(p.y,0,30)*(3+1.6*Math.sin(.066*x));
    if(last){
      c.quad(last.p,p,roll,last.roll,0x9a993e);
      c.quad(last.roll,roll,foot,last.foot,0x797f39);
      c.line([last.roll,roll],.88,0xc2a854);
    }
    last={p,roll,foot};
  }
  const parts=c.finish(scene);
  return active=>{for(const m of parts)m.visible=active};
}

// Low, broken rock shelves leading into the water.
function shore(c,village){
  const rng=random(255);
  for(const [x,w,h] of [[535,47,27],[576,22,14],[611,48,26],[648,36,29],[694,24,11],
    [750,26,9],[797,39,22],[834,21,9],[895,30,15],[938,28,11],[980,20,9]]){
    // Locate the bank at this particular rock, including the overlap
    // from the rolled edges. Its back disappears under the grass.
    let lo=2.1,hi=6;
    for(let j=0;j<10;j++){
      const mid=.5*(lo+hi);
      if(village(x,mid).y>4)lo=mid;else hi=mid;
    }
    const p=village(x,lo),z=p.z+6;
    const y=row(p)+5;
    const a=at(x-w,y+1,z-30),b=at(x-w*.39,y-h*.45,z-12);
    const d=at(x+w*.18,y-h*.68,z),e=at(x+w*.68,y-h*.46,z-14);
    const f=at(x+w,y+7,z+26),g=at(x+w*.28,y-h*.35,z+24);
    const sole=(u)=>at(x+w*u,y+21,z+33);
    c.tri(a,b,g,0x9d9792);c.tri(b,d,g,0xa9a193);c.tri(d,e,g,0x938b88);
    c.tri(e,g,f,0x76767a);c.quad(a,g,sole(-.27),sole(-1),0x757785);
    c.quad(g,f,sole(.95),sole(-.27),colour(0x6c6c79,.77+.31*rng()));
    c.line([a,b,d,e,f],.7,0xffecc0);
    c.line([d,g,sole(.53)],.61,0xd6cdb4);
  }
}

function trail(c,surface,points,start,end,count){
  const path=new T.CatmullRomCurve3(points.map(([x,t])=>V(x,0,t*120)));
  let previous;
  for(let i=0;i<=count;i++){
    const f=i/count,p=path.getPoint(f),d=path.getTangent(f);
    const angle=Math.atan2(d.x,d.z)*(1-S(f,.74,1)),width=L(start,end,f);
    const w=width*(1+.043*Math.sin(i*2.39));
    const next=[-1,0,1].map(k=>{
      const t=(p.z-k*w*Math.sin(angle))/120;
      return surface(p.x+k*w*Math.cos(angle),Math.max(.001,t)).add(V(0,end>20?5.8:3.6,0));
    });
    if(i>0){
      for(let j=0;j<2;j++)c.quad(previous[j],previous[j+1],next[j+1],next[j],colour(0xffdcaa,1-.072*(Math.floor(i/3)%3)));
      for(const j of [0,2])c.line([previous[j],next[j]],width*.031,0xc2915b);
      if(i%3===0||end<20){
        c.line(next,end>20?1.42:.63,0xb67947);
        c.line(next.map(v=>v.clone().add(V(0,1.1,1.4))),end>20?.91:.4,0xffebbd);
      }
    }
    previous=next;
  }
}
export function path(scene,{bank,village,ground}){
  const c=new Cuts();
  trail(c,bank,[[395,.69],[508,1.6],...approach],12,40,54);
  trail(c,bank,[[819,.72],[820,1.28],[817,2.13],[816,3.27]],18,17,13);
  trail(c,village,[[678,3.65],[590,3.89],[523,4.27],[499,4.81],[530,5.09],[608,5.63]],7,11,36);
  trail(c,village,[[684,1.44],[610,1.78],[571,2.06],[614,2.48],[551,3.24],[565,3.87]],4,7,36);
  trail(c,village,[[645,3.78],[730,3.69],[781,4],[834,3.62]],6,7,32);
  let prior;
  for(const [x,t,h] of [[493,1.22,36],[625,1.41,39],[778,1.81,43],[864,2.14,38],[916,2.66,35]]){
    const p=bank(x,t);
    const top=p.clone().add(V(0,h,0)),pin=top.clone().add(V(0,-7,0));
    c.rod(p.clone().add(V(0,-3,0)),top,4.3,0xa55a23,undefined,3.45,7);
    c.disc(top,5.45,4.6,gold,foil,5.3,7);
    c.disc(pin,5,3,ivory);
    if(prior&&x!==864){
      const mid=prior.clone().lerp(pin,.5).add(V(0,-.31*prior.distanceTo(pin),0));
      c.line(new T.QuadraticBezierCurve3(prior,mid,pin).getPoints(12),1.89,ivory);
    }
    prior=pin;
  }
  c.finish(scene);
  headlands(c);
  shore(c,village);
  const ledges=c.finish(scene);
  for(const m of ledges)m.material=ground;
  return ledges;
}
