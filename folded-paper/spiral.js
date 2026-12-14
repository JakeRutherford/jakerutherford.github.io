import {Cuts,V,brass,foil,ink,ivory,gold,lamp,tau,L} from './craft.js';

// Geometry and navigation share the same centreline, so changing the
// text size adds steps without changing where either landing meets it.
export function stairPoint({x,docks},u,r=75){
  const a=2*tau*u;
  return V(x+620-Math.cos(a)*r,-L(docks[2],docks[3],u),146+Math.sin(a)*r);
}
export function spiral(g,plan){
  const c=new Cuts(),{x,docks}=plan;
  const hole=V(x+620,-docks[2]+48,146),foot=V(x+620,-docks[3]-42,146);
  c.rod(hole,foot,14,ink,undefined,14,12);
  const n=64;
  for(let i=0;i<n;i++){
    const f=i/n,next=(i+1)/n;
    const a=stairPoint(plan,f,21),b=stairPoint(plan,f,101);
    const d=stairPoint(plan,next,101),e=stairPoint(plan,next,21);
    const h=a.y-3;
    a.y=b.y=d.y=e.y=h;
    c.quad(a,b,d,e,i%2?0xb97439:0xd8a157);
    c.rod(a,b,1.35,ivory);
    const down=V(0,-7,0);
    c.quad(d,b,b.clone().add(down),d.clone().add(down),ink);
    c.quad(d,e,e.clone().add(down),d.clone().add(down),brass);
    if(i%2===0){
      c.rod(stairPoint(plan,f,0),b,3,ink);
      c.rod(b,b.clone().add(V(0,29,0)),1.7,brass);
    }
    const top=b.clone().add(V(0,29,0));
    const low=stairPoint(plan,next,101);low.y+=26;
    c.rod(top,low,2,gold,foil);
    if(i%8===0)c.ball(top,4,6,4,0xffcb61,lamp);
    if(i%4===0)c.disc(stairPoint(plan,f,0),22,9,brass,foil,19,10);
  }
  c.disc(hole,19,13,brass,foil,17,8);
  c.disc(hole.clone().add(V(0,10,0)),8,14,0xffc349,lamp,8,8);
  c.finish(g);
}
