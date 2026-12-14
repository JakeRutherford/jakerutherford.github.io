import {tank,pour,faucet} from './irrigation.js';
import {V,Cuts,group,ivory,gold,brass,ink,foil,lamp,S,tau} from './craft.js';

// Irrigation skiff, carrying a folding photovoltaic vane between two hulls.
function skiff(scene){
  const c=new Cuts(),boat=group(scene),sail=group(boat,V(7,14,0));
  for(const s of [-1,1]){
    const keel=V(2,-5,s*18),bow=V(63,20,s*18),stern=V(-45,15,s*18);
    for(const k of [-1,1]){
      const a=V(-26,13,s*18+k*7),b=V(23,13,s*18+k*8);
      c.tri(stern,keel,a,0xc87033);
      c.tri(keel,a,b,0x174353);
      c.tri(keel,b,bow,ivory);
      c.tri(a,b,stern,0xeedbba);
      c.tri(b,bow,V(-5,9,s*18),ivory);
      c.line([stern,a,b,bow],1.06,0xffbe56,foil);
    }
    const end=V(-49,24,s*23);
    c.tri(V(-18,12,s*18),end,V(-41,12,s*16),0xe45224);
    c.line([end,V(-18,12,s*18)],.9,ivory);
    c.ball(V(30,14,s*26),2,1.2,1.1,0xb0ffed,lamp);
    c.box(V(0,10,s*10),54,4,21,ivory);
    c.box(V(-18,15,s*16),12,6,8,0x996125);
  }
  c.rod(V(8,11,0),V(8,73,0),1.44,brass,foil);
  c.disc(V(8,73,0),5,2,ivory);
  c.ball(V(8,76,0),2,2,2,0xff7b1f,lamp);
  c.box(V(19,14,0),22,8,16,ink);c.box(V(19,19,0),24,2,17,ivory);
  c.finish(boat);
  const tip=V(0,57,0);
  for(const s of [-1,1]){
    let prev=V();
    for(let j=1;j<=6;j++){
      const u=j/6;
      const e=V(s*(s<0?45:29)*u,3+7*u**4,(j%2?3:-2)+s*4*u);
      c.tri(prev,tip,e,s>0?0xffebc1:j===6?0xe48936:0x306980);
      c.line([prev,e,tip],.62,0xffdf9a);
      prev=e;
    }
  }
  c.finish(sail);
  const wake=group(boat);
  for(const s of [-1,1]){
    const a=V(18,6,s*21),b=V(-49,6,s*37),d=V(-98,5,s*49);
    c.tri(a,b,V(-41,5,s*26),0x8cc5c2);
    c.tri(a,d,b,ivory);
  }
  c.finish(wake,false);
  return {boat,sail,wake};
}

// Two nested pipes fold flat on the stern between stops. An elbow
// swings outside the port hull so the intake never crosses the sail.
function pump(scene){
  const c=new Cuts(),up=V(0,1,0),axis=V();
  function pipe(){
    const part=group(scene);
    c.rod(V(),up,3.35,0x265562);
    c.rod(V(),V(0,.54,0),5.1,ivory,undefined,4.6);
    for(const y of [.07,.48,.92])c.rod(V(0,y,0),V(0,y+.056,0),5.3,brass,foil);
    c.rod(V(0,.56,0),V(0,.89,0),3.55,0x4dc9d8,lamp);
    c.finish(part);
    return (a,b)=>{
      part.position.copy(a);
      axis.subVectors(b,a);part.scale.y=axis.length();
      part.quaternion.setFromUnitVectors(up,axis.normalize());
    };
  }
  const upper=pipe(),lower=pipe(),elbow=group(scene),nozzle=group(scene);
  elbow.name='Pump elbow';nozzle.name='Pump nozzle';
  c.ball(V(),7.5,7.5,7.5,gold,foil);
  c.ball(V(0,0,4),4.9,4.9,4.8,ink);
  c.ball(V(0,0,8),2.7,2.7,1.3,0xb9faf6,lamp);c.finish(elbow);
  c.disc(V(0,3,0),5,12,ink);c.disc(V(0,-3,0),6,4,gold,foil);
  c.disc(V(0,9,0),5.9,4,ivory);c.finish(nozzle);
  const tip=V(),base=V(),joint=V(),rest=V();
  return (boat,a,b,open,loading)=>{
    const side=loading?1:-1;
    // Stowed points are in boat coordinates, extended points are in
    // world coordinates. Both hoses stay attached as the vessel turns.
    rest.set(-48,46,0);boat.localToWorld(rest);
    base.set(-26,51,0);boat.localToWorld(base);
    joint.lerpVectors(a,b,.47);joint.x+=side*(loading?12:57);
    joint.y=loading?a.y+42:b.y+14;
    elbow.position.lerpVectors(base,joint,S(open,0,.87));
    tip.lerpVectors(rest,b,S(open,.18,1));
    tip.y+=18*Math.sin(Math.PI*open);
    nozzle.position.copy(tip);
    upper(a,elbow.position);lower(elbow.position,tip);
    return tip;
  };
}

export const landing=V(819,17,572);
export function harbour(scene,world,actions){
  const c=new Cuts();
  const dock=group(scene,landing);
  // The end of the boardwalk is shallow enough for a robot to haul
  // itself up. Two ladders are available if one berth is occupied.
  for(let j=0;j<16;j++){
    const z=j*15;
    c.box(V(0,-2,z),53,4,14.2,j%3?0xe4c491:0xf3d4ab);
    if(j%5===0){
      for(const side of [-1,1]){
        const foot=V(side*24,-18,z);
        c.disc(foot,3.4,54,0x745330);c.disc(foot.clone().add(V(0,27,0)),4,3,gold,foil);
        c.disc(foot.clone().add(V(0,29,0)),2.25,1.6,0xffdf86,lamp);
      }
    }
  }
  for(const side of [-1,1]){
    c.box(V(22*side,-6,111),4,8,234,ink);
    for(const x of [4,19])c.rod(V(x*side,-28,-5),V(x*side,2,-1),1.2,brass,foil);
    for(let j=0;j<5;j++)c.box(V(11*side,-j*5,-2-j),17,1.6,2,ivory);
  }
  c.finish(dock);
  const {boat,sail,wake}=skiff(scene);
  // The stern tank faces the pump at both ends of the route. It takes on
  // meltwater at the falls and empties into the tank beside the pier.
  c.box(V(-37,13,0),29,4,30,ink);c.finish(boat);
  const stern=tank(boat,V(-37,16,0),12,22),stream=pour(scene,1.29,0),arm=pump(scene);
  c.box(V(-36,0,7),29,5,31,ink);c.finish(dock);
  const wharf=tank(dock,V(-36,2,7),13,28);
  const landings=world.landings=[];
  const water=world.irrigation={wharf:4,store:4,source:0,capacity:6,nursery:0,blooms:[0,0,0],
    outlet:wharf.vessel.localToWorld(V(5,29,0)),
    tap:faucet(scene,wharf.vessel.localToWorld(V()),.82,.572)};
  const action={name:'Irrigation skiff',moving:true,z:222,x:979,y:705,w:113,h:83,run(){summoned=true}};
  actions.push(action);
  let angle=2.54,velocity=.27,hold=0,summoned=false,stop=Math.PI;
  // Leave a 94-unit channel in front of both rescue ladders.
  const position=f=>V(1034-202*Math.cos(f)+74*Math.sin(f),2,328+106*Math.cos(f));
  return (t,p,dt)=>{
    const next=position(angle+.21);
    // Yield on approach. Keep departing if a swimmer needs the berth
    // behind the skiff, particularly in the narrow inlet at the falls.
    const inChannel=pos=>{
      const distance=Math.hypot(pos.x-world.hull.x,pos.z-world.hull.z);
      const ahead=Math.hypot(pos.x-next.x,pos.z-next.z);
      return ahead<100&&ahead<distance;
    };
    const occupied=world.swimmers.some(inChannel)||landings.some(inChannel);
    const target=occupied||hold>t?0:(summoned?.72:.405)*(.36+.64*S(stop-angle,0,.46));
    velocity+=(target-velocity)*(1-Math.exp(-dt*(occupied?12:5)));
    angle+=velocity*dt;
    if(angle>=stop){
      angle=stop===tau?0:Math.PI;
      stop=angle===0?Math.PI:tau;
      if(!angle)summoned=false;
      velocity=0;hold=t+4.5;
    }
    world.hull.copy(position(angle));
    boat.position.copy(world.hull);
    boat.rotation.y=Math.atan2(106*Math.sin(angle),202*Math.sin(angle)+74*Math.cos(angle));
    boat.rotation.x=.024*Math.sin(t*1.7);
    const remaining=hold-t,docked=S(remaining,0,.81)*(1-S(remaining,3.55,4.5));
    sail.rotation.y=-.50+.19*Math.sin(angle*2)-.71*docked;
    sail.rotation.z=-.08*docked;
    const mouth=stern.vessel.localToWorld(V(0,23,0));
    const loading=angle===Math.PI;
    const inlet=loading?V(1301,6,179):water.outlet.clone().add(V(-3,75,0));
    const tip=arm(boat,mouth,inlet,docked,loading);
    const rate=docked>.999?2.42:0;
    const move=Math.min(rate*dt,loading?water.capacity-water.source:Math.min(water.source,8-water.wharf));
    if(loading)water.source+=move;
    else {water.source-=move;water.wharf+=move}
    stream(t,tip,water.outlet,!loading&&move>0?1:0);
    stern.level(water.source/water.capacity);wharf.level(water.wharf/8);
    wake.visible=velocity>.05;
    wake.scale.x=.4+S(velocity,.028,.39);
    Object.assign(action,{z:boat.position.z,x:boat.position.x,y:610+.315*boat.position.z-26});
  };
}
