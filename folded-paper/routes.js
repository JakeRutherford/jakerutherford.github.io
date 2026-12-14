import {V,row,sin,clamp} from './craft.js';

// Coordinates of the unobstructed waterline at the far and near banks.
// Distances and collision radii below are in the lake plane, not pixels.
const shoreline=[
  [526,692,697],[595,678,726],[651,669,792],[712,657,820],
  [775,652,837],[856,636,841],[943,626,821],[1010,619,810],
  [1102,613,796],[1150,616,782],[1202,643,773],[1270,653,759],
  [1336,665,732],[1400,664,711],[1455,668,691]
];
export function limits(x){
  const i=Math.max(1,shoreline.findLastIndex(p=>p[0]<=x)+1);
  const a=shoreline[i-1],b=shoreline[Math.min(i,shoreline.length-1)];
  const f=clamp((x-a[0])/(b[0]-a[0]||1),0,1);
  return [(a[1]+f*(b[1]-a[1])-610)/sin,(a[2]+f*(b[2]-a[2])-610)/sin];
}
export function wet(x,y){
  if(x<526||x>1455)return false;
  const [a,b]=limits(x),z=(y-610)/sin;
  return z>=a&&z<=b;
}
const step=16,cols=61,rows=48;
const grid=Array.from({length:cols*rows},(_,i)=>{
  const x=496+(i%cols)*step,z=Math.floor(i/cols)*step;
  const [a,b]=limits(x);
  if(x<551||x>1430||z<a+16||z>b-16||z>535&&Math.abs(x-819)<45)return null;
  return V(x,0,z);
});
function closest(point,available){
  let best=Infinity,index;
  grid.forEach((p,i)=>{
    if(!p||!available(p))return;
    const d=(p.x-point.x)**2+(p.z-point.z)**2;
    if(d<best){index=i;best=d}
  });
  return index;
}
export function waterLanding(x,y,obstacles){
  return grid[closest(V(x,0,(y-610)/sin),p=>obstacles.every(o=>Math.hypot(o.x-p.x,o.z-p.z)>o.r))].clone();
}

// A* around the boardwalk, boat and other swimmers. Reject diagonals
// across a blocked corner. Re-plan when the next stretch becomes unsafe.
export function swimPath(start,end,obstacles){
  const clear=p=>obstacles.every(o=>(o.x-p.x)**2+(o.z-p.z)**2>o.r**2);
  const origin=closest(start,clear),goal=closest(end,clear);
  if(origin==null||goal==null)return [];
  const costs=new Float32Array(grid.length).fill(Infinity);
  const previous=new Int32Array(grid.length).fill(-1);
  const todo=new Set([origin]),visited=new Set();
  costs[origin]=0;
  while(todo.size){
    let n,best=Infinity;
    for(const i of todo){
      const f=costs[i]+grid[i].distanceTo(grid[goal]);
      if(f<best){n=i;best=f}
    }
    if(n===goal){
      const result=[];
      while(n!==-1){result.unshift(grid[n]);n=previous[n]}
      if(result.length>1&&result[0].distanceToSquared(start)<step*step)result.shift();
      return result;
    }
    todo.delete(n);visited.add(n);
    const free=i=>grid[i]&&clear(grid[i]);
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
      const i=n+a+b*cols;
      if(visited.has(i)||!free(i)||a&&b&&(!free(n+a)||!free(n+b*cols)))continue;
      const g=costs[n]+(a*b?step*Math.SQRT2:step);
      if(g<costs[i]){
        costs[i]=g;previous[i]=n;todo.add(i);
      }
    }
  }
  return [];
}

export function nearestTrail(trail,x,y){
  let min=Infinity,best=0;
  for(let j=0;j<=90;j++){
    const p=trail.getPointAt(j/90);
    const d=(p.x-x)**2+(row(p)-y)**2;
    if(d<min){min=d;best=j/90}
  }
  return best;
}
