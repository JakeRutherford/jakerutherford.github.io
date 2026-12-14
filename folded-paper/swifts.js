import {V,T,group,at,Cuts,S,ivory,ink,gold,random} from './craft.js';

// A startled flock banks out of the branches, folds its wings to dive,
// then glides over the pass. Each path terminates behind the ridge.
export function swifts(scene,world){
  const birds=[],r=random(935);
  for(let i=0;i<7;i++){
    const body=group(scene),wings=[],c=new Cuts();
    const nose=V(17,0,0);
    for(const sign of [-1,1]){
      c.tri(nose,V(-16,1,5*sign),V(-6,4,0),ivory);
      c.tri(nose,V(-16,1,5*sign),V(-4,-3,0),ink);
      const wing=group(body);
      c.tri(V(9,2,0),V(-5,5,sign*19),V(-8,0,0),ivory);
      c.tri(V(-5,5,sign*19),V(-8,0,0),V(-23,0,sign*34),i%2?0x273a4a:0x445871);
      c.finish(wing);wings.push(wing);
    }
    c.finish(body);
    body.visible=false;
    const d=90*r(),z=100*r();
    const flight=new T.CatmullRomCurve3([
      at(103+1.6*d,387+d,550),at(245+2*d,304+d,853),
      at(532+2*d,192+d*.58,410+z),at(785+d,313+d,-74+z),
      at(1040+d,244+d*.43,-270+z),at(1205+d*.36,154+d*.24,-381+z),at(1380+d,127+d*.33,-610+z),
      at(1750,211+d,-900)
    ]);
    birds.push({body,wings,flight,delay:i*.155+.2*r(),duration:7.8+1.64*r()});
  }
  let start=-20,over=false;
  return (t,p)=>{
    const entered=p&&p.x<(world.portrait?471:348)&&p.y>226+p.x*.53&&p.y<667;
    if(entered&&!over&&t-start>11)start=t;
    over=entered;
    for(const {body,wings,flight,delay,duration} of birds){
      const a=(t-start-delay)/duration;
      body.visible=a>=0&&a<1;
      if(!body.visible)continue;
      body.position.copy(flight.getPoint(a));
      const tangent=flight.getTangent(a);
      // The trees and launch corridor have their own clearance volumes.
      if(world.launch){
        const dx=body.position.x-world.launch.x;
        body.position.z+=109*(1-S(Math.abs(dx),30,156));
      }
      body.rotation.order='YXZ';
      body.rotation.y=Math.atan2(-tangent.z,tangent.x);
      body.rotation.z=Math.asin(tangent.y);
      body.rotation.x=.76*Math.sin(10*a+delay);
      body.scale.setScalar(.84-.62*a);
      const beat=Math.cos(22*(t-delay))*(1-S(a,.15,.52))*.83-.31;
      wings[0].rotation.x=-beat;wings[1].rotation.x=beat;
    }
  };
}
