import {T,V,S,clamp,row} from './craft.js';
import {project,portraitWidth} from './portrait.js';
import {centre} from './opening.js';
import {soil} from './irrigation.js';

// The walkable sheet follows the contours of the cut paper, in XZ.
// Leave a boot's width before each drop, rock shelf and planted bed.
const step=10,cols=167,rows=51;
const radius=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const index=(x,z)=>Math.round(x/step)+cols*Math.round((z-820)/step);
export function pasture(bank,trail,garden,flowers,fits){
  const path=trail.getSpacedPoints(38);
  const seeds=garden.fields.flat();
  const clear=(x,z)=>{
    if(x<34||x>1635||z<840||z>1310)return false;
    if(z<995&&x<505 || z<900&&x<750 || z<865&&Math.abs(x-819)>20)return false;
    if(z<917&&x>865 || x>1170&&z<Math.min(1170,981+1.3*(x-1170)))return false;
    if(x<518&&x>268&&z>1100||x>1470&&z>1240)return false;
    if(z>1200&&Math.abs(x-836)<86)return false;
    if(((x-1035)/178)**2+((z-993)/116)**2<1)return false;
    if(Math.hypot(x-856,z-1040)<36)return false;
    if(Math.hypot(x-778,z-903)<21||Math.hypot(x-864,z-946)<22||Math.hypot(x-625,z-845)<23)return false;
    if(seeds.some(({p})=>(p.x-x)**2+(p.z-z)**2<30**2))return false;
    return !flowers.some(({plant,size})=>{
      const p=plant.position;
      return (p.x-x)**2+(p.z-z)**2<Math.min(size+17,40)**2;
    });
  };
  // Calculate the foot height once. The trail boards stand slightly
  // above the meadow, with a small step down on either side.
  const nodes=Array.from({length:cols*rows},(_,i)=>{
    const x=i%cols*step,z=820+Math.floor(i/cols)*step;
    if(!clear(x,z))return null;
    const p=soil(bank,x,z);
    let road=0;
    if(x>560&&x<900){
      const d=Math.min(...path.map(q=>radius(p,q)));
      road=Math.max(1-S(d,24,39),z<1088?1-S(Math.abs(x-819),13,22):0);
    }
    p.y+=2.3+4.6*road;
    if(fits&&!fits(new T.Box3(V(x-12,p.y+5,z-12),V(x+12,p.y+58,z+12))))return null;
    return p;
  });
  const links=nodes.map((p,i)=>{
    const list=[];
    if(p)for(let x=-1;x<=1;x++)for(let z=-cols;z<=cols;z+=cols){
      if((x||z)&&nodes[i+x]&&nodes[i+z]&&nodes[i+x+z])list.push(i+x+z);
    }
    return list;
  });
  // Flood from the gate once so that a throw never lands on an island
  // behind a hedge or in the middle of a planter.
  const gate=index(820,850),connected=new Set([gate]);
  for(const i of connected)for(const j of links[i])connected.add(j);
  const nearest=score=>{
    let best=Infinity,id;
    for(const i of connected){
      const d=score(nodes[i]);
      if(d<best){best=d;id=i}
    }
    return id;
  };
  const closest=p=>nearest(q=>(q.x-p.x)**2+(q.z-p.z)**2);
  function landing(x,y,portrait=false){
    // Compare the actual projected footings on the sloping foreground.
    // A long flick towards either edge still lands within reach.
    if(portrait)return nodes[nearest(p=>{
      const q=project(p.x,row(p),p.z);
      if(Math.abs(q.x-centre)>portraitWidth/2-32)return Infinity;
      return (q.x-x)**2+(q.y-y)**2;
    })].clone();
    return nodes[nearest(p=>(p.x-x)**2+2.5*(row(p)-y)**2)].clone();
  }
  function stand(target,reach,side){
    const n=nearest(p=>{
      const d=radius(p,target);
      if(Math.abs(d-reach)>5)return Infinity;
      // Prefer looking diagonally towards the viewer, with the flower
      // clear of the worker's helmet in the fixed camera.
      return (d-reach)**2+.028*((p.x-target.x-side*reach*.63)**2+(p.z-target.z+reach*.78)**2);
    });
    return nodes[n];
  }
  function line(i,j,free){
    const a=nodes[i],b=nodes[j],n=Math.ceil(radius(a,b)/4);
    for(let k=1;k<n;k++){
      const f=k/n;
      if(!free(index(a.x+f*(b.x-a.x),a.z+f*(b.z-a.z))))return false;
    }
    return true;
  }
  // Routes are planned once per errand. Smooth the grid corners without
  // allowing shortcuts through a flower or across the lip of the cave.
  function route(from,to,blocked=[]){
    const s=closest(from),goal=closest(to);
    const free=i=>nodes[i]&&(i===s||i===goal||blocked.every(p=>radius(p,nodes[i])>=36));
    const queue=[s],parent=new Int32Array(nodes.length).fill(-1);
    parent[s]=s;
    for(let k=0;k<queue.length&&parent[goal]<0;k++){
      const i=queue[k];
      for(const j of links[i])if(parent[j]<0&&free(j)){parent[j]=i;queue.push(j)}
    }
    // A visitor may briefly occupy a narrow gap. Keep the original
    // terrain route if there is no clear way around them yet.
    if(parent[goal]<0)return route(from,to);
    const path=[goal];
    while(path[0]!==s)path.unshift(parent[path[0]]);
    const points=[from.clone()];
    let k=0;
    while(k<path.length-1){
      let j=path.length-1;
      while(j>k+1&&!line(path[k],path[j],free))j--;
      points.push(nodes[path[j]]);k=j;
    }
    if(points.length>1)points.pop();
    points.push(to.clone());
    return points;
  }
  function ground(p){
    const x=clamp(p.x/step,1,cols-2),z=clamp((p.z-820)/step,0,rows-2);
    const i=Math.floor(x),j=Math.floor(z);
    let h=0,total=0;
    for(let a=i;a<=i+1;a++)for(let b=j;b<=j+1;b++){
      const node=nodes[a+cols*b];if(!node)continue;
      const w=(1-Math.abs(a-x))*(1-Math.abs(b-z));
      total+=w;h+=node.y*w;
    }
    if(total>0)p.y=h/total;
    return p;
  }
  return {landing,stand,route,ground,gate:nodes[gate]};
}
