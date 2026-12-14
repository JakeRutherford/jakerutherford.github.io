import {V,L,S} from './craft.js';

// Muzzle positions, in the same contours as the flowers. The lower bank
// runs east along the shore. The gap between the houses leads back uphill.
const shore=[[446,4.36],[541,4.5],[559,4.68],[595,4.8],[616,5.03],
  [651,4.78],[682,4.64],[711,4.55],[745,4.45]];
const uphill=[[523,3.92],[563,3.02],[594,2.8],[636,2.85],[644,2.29],[672,2.03]];
const ridge=[[607,2.15],[575,2.5],[538,2.7],[530,2.24],[450,2.17]];

export function grazingRun(village,flowers,now,wait){
  const stops=[...shore,...uphill,...ridge].map(([x,k])=>({
    x,k,point:village(x,k),plants:[]
  }));
  for(const d of flowers){
    const nearest=stops.reduce((a,b)=>d.foot.distanceToSquared(a.point)<d.foot.distanceToSquared(b.point)?a:b);
    nearest.plants.push(d);
  }

  // Compile a finite set of bounds and mouthfuls once. The glider can
  // sow behind the animal without ever extending this trip.
  const segments=[],mouth=V();
  let from={x:285,k:4.64,yaw:-Math.PI},elapsed=wait,lastBite=0;
  function go(x,k,right,plants=[]){
    const to={x,k,yaw:right?-Math.PI:0};
    const distance=Math.hypot(x-from.x,92*(k-from.k));
    const bounds=Math.max(1,Math.round(distance/66));
    const turn=from.yaw!==to.yaw;
    const travel=Math.max(turn?.36:.16,distance/226);
    const hold=plants.length?.48+.016*plants.length:0;
    const arrive=elapsed+travel;
    if(hold){
      for(const [i,d] of plants.entries()){
        d.bite=now+arrive+.29+i*.016;
        d.mouth=mouth;
        lastBite=d.bite;
      }
    }
    segments.push({from,to,bounds,travel,arrive,depart:arrive+hold,hold});
    elapsed=arrive+hold;
    from=to;
  }
  const visit=(s,right)=>{
    if(s.plants.length)go(s.x+(right?-26:26),s.k,right,s.plants);
  };
  // Turn back for the first bite so the hillside pine doesn't hide the head.
  visit(stops[0],false);
  for(const stop of stops.slice(1,shore.length))visit(stop,true);
  if(stops.slice(shore.length).some(s=>s.plants.length)){
    go(552,4.6,from.x<552);
    go(549,3.92,false,stops[shore.length].plants);
    for(const stop of stops.slice(shore.length+1,shore.length+uphill.length))visit(stop,true);
    // Follow the upper contour back behind the firs, clear of the roofs.
    if(from.k>2.8)go(557,2.65,true);
    for(const stop of stops.slice(shore.length+uphill.length))visit(stop,false);
    go(291,2.13,false);
  }else go(285,4.66,false);

  return {duration:elapsed,lastBite,mouth,
    sample(time){
      if(time<wait)return null;
      const s=segments.find(s=>time<s.depart);
      const f=S(time,s.arrive-s.travel,s.arrive);
      const step=f*s.bounds,beat=Math.sin(Math.PI*(step%1));
      const x=L(s.from.x,s.to.x,f),k=L(s.from.k,s.to.k,f);
      const turnAt=(s.to.x>s.from.x)===(s.to.yaw<0)?0:.46;
      const yaw=L(s.from.yaw,s.to.yaw,S(f,turnAt,turnAt+.54));
      const size=L(.246,.295,S(k,2,4.85));
      const point=village(x,k);
      point.y+=3.6+beat*size*(s.travel>.29?56:28);
      const chew=time-s.arrive;
      const dip=S(chew,0,.2)*(1-S(chew,s.hold-.18,s.hold));
      const run=S(beat,0,.58);
      return {point,yaw,step,size,run,dip,chew};
    }
  };
}
