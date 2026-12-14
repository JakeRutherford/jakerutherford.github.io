import {V,at,row,group,Cuts,clamp,L,S,brass,gold,foil,ivory,lamp,tau} from './craft.js';
import {centre,rim} from './opening.js';
import {worker} from './crew.js';
import {stairPoint} from './spiral.js';

const {sin,cos,abs,sign}=Math;
const names=['Orchard','Pier','Trail','Laboratory','Quarry','Turbine','Nursery','Library','Print room','Courier'];
const workplaces=[[282,512],[300,575],[286,511],[340,503],[302,562],[295,559]];
const stepToward=(x,y,d)=>x+clamp(y-x,-d,d);

// The exact same rig is reparented between the daylight and cave cameras.
// Equipment belongs to the shift, the sample basket stays with the carrier.
function basket(rig){
  const g=group(rig.body,V(0,4,-16)),c=new Cuts();
  c.box(V(),24,15,12,brass);
  for(const h of [-6,6])c.box(V(0,h,0),26,2,14,ivory);
  for(let j=0;j<5;j++){
    const u=j*tau/5;
    c.ball(V(7*cos(u),11+2*sin(j),4*sin(u)),4,6,4,gold,undefined,6);
  }
  c.ball(V(0,15,1),4,4,4,0xffd340,lamp,6);
  c.finish(g);g.visible=false;
  rig.basket=g;
  return loaded=>{
    g.position.set(0,4,-16);
    rig.loaded=g.visible=loaded;
  };
}

// A folded three-blade rotor sits on a telescoping collar above the
// helmet. Its hinge and tips move with the same rig as the flight.
function rotor(rig){
  const hub=group(rig.root,V(0,55,0)),c=new Cuts();
  hub.name='Flight rotor';hub.visible=false;
  c.rod(V(),V(0,20,0),1.8,brass,foil);
  c.disc(V(0,19,0),5,5,gold,foil,4,8);
  c.ball(V(0,23,0),3,3,3,0x9ffff9,lamp,7);
  c.finish(hub);
  const blades=group(hub,V(0,19,0));
  for(let i=0;i<3;i++){
    const arm=group(blades);arm.rotation.y=i*tau/3;
    const rib=V(31,2,2),tip=V(39,1,5);
    c.quad(V(3,0,0),V(13,1,-5),V(32,0,-3),rib,ivory);
    c.quad(V(3,0,0),rib,V(30,-1,9),V(11,0,4),0xe0b465);
    c.tri(V(32,0,-3),tip,rib,brass);
    c.tri(rib,tip,V(30,-1,9),0xe57834);
    c.finish(arm);
  }
  return (open,dt=0)=>{
    hub.visible=open>.01;
    hub.scale.y=.2+.8*open;
    blades.scale.setScalar(.06+.94*open);
    blades.rotation.y+=dt*17*open;
  };
}

function pose(a,p,yaw,walking,t,dt){
  const {root,head,arms,legs,body}=a.rig;
  root.position.copy(p);
  const delta=yaw-root.rotation.y;
  root.rotation.y+=Math.atan2(sin(delta),cos(delta))*(1-Math.exp(-dt*10));
  root.rotation.z=0;
  a.beat+=dt*(walking?11:2);
  body.position.y=22+(walking?abs(sin(a.beat))*2.7:0);
  body.rotation.x=walking?.09:.08+.11*sin(t*3);
  head.rotation.y=.22*sin(a.beat*.37);
  head.rotation.x=walking?0:.23;
  for(let j=0;j<2;j++){
    const stride=(j?1:-1)*sin(a.beat);
    legs[j].rotation.x=walking?.61*stride:0;
    arms[j].rotation.x=walking?-.22-.55*stride:-.87+.42*stride;
    arms[j].rotation.z=(j?1:-1)*.15;
  }
}

export function traffic(scene,surface,mine){
  const {world}=surface,team=world.team;
  const actors=[];
  let next=6,index=0;
  let stops,layout,time=0,nextStair=2.4;
  function add(rig,slot,level,distance){
    const id=actors.length,parcel=basket(rig);
    const a={rig,slot,id,name:names[id]+' robot',parcel,level:slot?-1:level,distance,
      mode:slot?'field':'work',rotor:rotor(rig),beat:id,wait:0,job:id%2,visits:0,last:0};
    actors.push(a);
    if(slot){slot.parcel=parcel;slot.depart=()=>enter(a)}
    else{
      rig.can.vessel.visible=rig.wake.visible=false;
      surface.scene.add(rig.wake);
    }
    return a;
  }
  for(const b of team.people)add(b.rig,b);
  for(let j=0;j<6;j++)add(worker(scene,(j+1)%3),null,j+1,335+j%3*94);
  const first=add(worker(scene,0),null,0,0);
  field(first);
  if(world.post)team.delivery(first.slot,true);

  function detach(a){
    if(a.slot){
      const b=a.slot;
      a.equipment={id:b.id,water:b.water,carrying:b.carrying,seeds:!!b.bay||b.interrupted};
      team.remove(b);a.slot=null;
    }
    a.rig.can.vessel.visible=false;
    a.rotor(0);a.air=null;
    a.jump=null;a.upAfterStair=false;
  }
  function field(a,drop,u=1){
    const {rig}=a;
    surface.scene.add(rig.root);
    rig.root.scale.setScalar(1);
    const bringingSeeds=world.post&&!drop&&rig.loaded;
    a.mode='field';a.level=-1;a.parcel(false);
    const b=a.slot=team.arrive(rig,()=>enter(a),a.parcel,u);
    if(bringingSeeds&&b.guest)team.delivery(b);
    if(drop&&a.equipment?.id===b.id){
      b.water=a.equipment.water;b.carrying=a.equipment.carrying;
    }
    const seeds=drop&&a.equipment?.seeds;
    a.equipment=null;
    if(drop&&b.action.grab(drop.p)){
      const origin=drop.p.origin??drop.p;
      rig.root.position.copy(at(origin.x,origin.y+26,1630));
      b.action.release(drop.p,drop.v);
      if(seeds){
        b.interrupted=true;
        a.parcel(true);
        b.can.vessel.visible=false;
      }
    }
  }
  function trailPoint(p){
    const {mouth,lip,ratio}=layout;
    return V(mouth+(p.x-centre)*ratio,-lip+(rim-row(p))*ratio,0);
  }
  function enter(a){
    const {root}=a.rig,origin=trailPoint(root.position);
    detach(a);scene.add(root);
    a.level=0;a.distance=0;a.wait=0;
    root.position.copy(origin);root.scale.setScalar(layout.ratio);
    launch(a,a.rig.loaded?4:1);
  }
  function depart(a,to){
    a.mode='departure';a.dest=to;
  }
  function launch(a,to,redirect=false){
    const origin=a.rig.root.position.clone();
    const taken=new Set(actors.filter(b=>b!==a&&b.mode==='fly').map(b=>b.air.lane));
    // Keep returning workers on the right of the trail and outgoing
    // ones on the left. Reserve a deeper lane for further traffic.
    const preferred=to===0?1:0;
    let lane=preferred;
    if(taken.has(lane))lane=1-preferred;
    while(taken.has(lane))lane++;
    const distance=abs(-origin.y-stops[to]);
    a.dest=to;a.mode='fly';
    const duration=1.58+Math.min(7,distance/452);
    // Two simultaneous deliveries share the bridge, not the touchdown point.
    const busy=actors.some(b=>b!==a&&b.dest===to&&b.mode==='fly'&&b.air.pad===92&&
      Math.abs(b.air.start+b.air.duration-time-duration)<1.05);
    a.air={origin,lane,redirect,start:time,duration,pad:busy?143:88};
  }
  function fly(a,dt){
    const {origin,lane,redirect,start,duration}=a.air;
    const age=time-start,remaining=duration-age;
    const {width,mouth,ratio,lip}=layout;
    const out=S(age,0,.78),land=1-S(remaining,0,.78);
    const end=a.dest===0?trailPoint(team.trail.getPointAt(1)):V(layout.x+side(a.dest)*a.air.pad,-stops[a.dest],48);
    if(a.dest===0)end.x+=22*ratio;
    // Take off vertically at the trail's end. Only fan out into the
    // cavern after clearing the narrower rock opening, in either direction.
    const rise=redirect?0:a.level===0?25*ratio:68,settle=a.dest===0?25*ratio:68;
    const y=L(origin.y+rise,end.y+settle,S(age,.48,duration-.48))
      -rise*(1-S(age,0,.53))-settle*(1-S(remaining,0,.53));
    const depth=-y-lip;
    const clear=S(depth,104*ratio,width===900?282:347);
    const k=L(ratio,1.04,clear);
    const direction=lane%2?1:-1;
    const track=L(mouth,layout.x,clear);
    const drift=sin(2.1*time+a.id)*7*clear;
    const offset=direction*(38+9*clear)+(width===900?33*clear:0);
    const z=L(25,140,clear)+Math.floor(lane/2)*93+(lane%2)*33;
    const p=origin.clone().lerp(V(track+k*offset+drift,0,k*z),out).lerp(end,land);
    p.y=y;
    a.rig.root.scale.setScalar(k);
    const open=(redirect?1:S(age,0,.27))*S(remaining,0,.26);
    pose(a,p,.42*(land*side(a.dest)-(1-out)*side(a.level)),false,time,dt);
    a.rotor(open,dt);
    const {body,arms,legs}=a.rig;
    body.rotation.x=.05*sin(5*age);
    arms.forEach((arm,i)=>{
      arm.rotation.set(-.27,0,(i?1:-1)*(.15+.62*open));
      legs[i].rotation.x=.25*open*sin(age*5+i*Math.PI);
    });
    if(remaining<=0){
      a.level=a.dest;a.distance=a.air.pad;a.mode='exit';a.lane=7;
      a.air=null;a.wait=0;
      if(a.level===0)field(a);
    }
  }
  function dispatch(a){
    if(a.mode==='field'){
      const b=a.slot;
      if(b.mode!=='walk')return;
      team.send(b,()=>enter(a));
    }else if(a.mode==='work'||a.mode==='departure'||a.mode==='approach'||a.mode==='exit'&&a.level>0){
      detach(a);depart(a,0);
    }else if(a.mode==='spiral'){
      a.upAfterStair=true;
    }else if(a.mode==='fly'){
      launch(a,a.dest===0?1:0,true);
    }
  }
  function take(a){
    a.daylight=a.rig.root.parent===surface.scene;
    detach(a);a.mode='held';
  }
  function put(a,drop){
    if(drop.p){field(a,drop);return}
    const {level,distance,origin}=drop;
    scene.add(a.rig.root);
    a.level=level;a.distance=distance;a.wait=0;
    if(level===0){
      a.rig.root.position.copy(origin??trailPoint(team.trail.getPointAt(1)));
      launch(a,a.daylight?1:0);
    }else{
      if(origin)a.jump={origin,start:time};
      a.mode='work';a.job=0;
      if(level===7)a.wait=time+1;
    }
  }
  function changeFloors(plan){
    const floors=[plan.lip,...plan.docks,plan.h-166];
    if(stops){
      for(const a of actors){
        if(a.mode==='fly'){
          const p=a.air.origin;
          const ratio=(p.x-layout.x)*side(a.level);
          p.x=a.level===0?plan.mouth+(p.x-layout.mouth)*plan.ratio/layout.ratio:plan.x+ratio*sideFor(plan,a.level);
          p.y+=stops[a.level]-floors[a.level];
        }
      }
    }
    stops=floors;layout={...plan};
  }
  function sideFor(plan,level){return plan.width===1600&&(level===2||level===5)?-1:1}
  function side(level){return sideFor(layout,level)}
  function walk(a,dt){
    const level=a.level,s=side(level),d=a.distance;

    let goal=d;
    if(a.mode==='approach'){
      goal=545;
      if(abs(d-goal)<1){
        a.mode='spiral';a.progress=level===3?0:1;
      }
    }else if(a.mode==='exit'){
      goal=215;
      if(d>=goal-1){
        a.mode='work';a.job=0;a.wait=0;
      }
    }else if(a.mode==='departure'){
      // Launch from the room end of the footbridge, clear of both
      // receiving pads, even if a carrier is landing at this instant.
      goal=204;
      if(abs(d-goal)<1&&!a.jump){launch(a,a.dest);return}
    }else if(level===7){
      goal=164;
      if(time>a.wait+2)depart(a,6);
    }else{
      goal=workplaces[level-1][a.job];
      if(abs(goal-d)<1&&time>=a.wait){
        if(!a.wait){
          a.visits++;
          a.wait=time+1.65+.31*(a.id%4);
          if(a.rig.loaded&&(level!==4||mine.plant?.(time)!==false)){
            a.parcel(false);world.irrigation.samples=(world.irrigation.samples||0)+1;
          }
          if(a.job===0)mine.activate(level-1,time);
        }else{a.job=1-a.job;a.wait=0}
      }
    }
    const walking=abs(goal-d)>1;
    a.distance=stepToward(d,goal,dt*(a.mode==='work'?72:105));
    const u=a.distance;
    // Crews pass on opposite sides of the bridge. The aisle bows
    // forward around the equipment on each shelf.
    const aisle=level>0&&level<7?S(u,197,315)*[0,99,80,103,103,87,108][level]:0;
    const offset=a.mode==='exit'?12:0;
    a.lane=L(a.lane||0,offset,1-Math.exp(-dt*8));
    const p=V(layout.x+s*u,-stops[level],43+aisle+a.lane);
    if(a.jump){
      const f=S(time-a.jump.start,0,.46);
      p.lerp(a.jump.origin,1-f);p.y+=152*f*(1-f);
      if(f===1)a.jump=null;
    }
    a.rig.root.scale.setScalar(1.04);
    const heading=walking?s*sign(goal-d)*Math.PI/2:Math.PI-.6*s;
    pose(a,p,heading,walking,time,dt);
  }
  function onSpiral(a,dt){
    const dir=a.level===3?1:-1;
    a.progress=clamp(a.progress+dir*dt/9.5,0,1);
    const angle=2*tau*a.progress+(dir===1?0:Math.PI);
    const p=stairPoint(layout,a.progress);
    p.y+=3;
    pose(a,p,angle,true,time,dt);
    if(a.progress===(dir===1?1:0)){
      a.level=7-a.level;a.distance=545;a.mode='work';a.job=0;a.wait=0;
      nextStair=time+5;
      if(a.upAfterStair){a.upAfterStair=false;depart(a,0)}
    }
  }
  function planTrip(){
    if(time>nextStair&&!actors.some(a=>a.mode==='approach'||a.mode==='spiral')){
      const choices=actors.filter(a=>a.mode==='work'&&(a.level===3||a.level===4)&&!a.jump);
      const who=choices.sort((a,b)=>a.last-b.last)[0];
      if(who){
        who.mode='approach';who.last=time;who.parcel(true);nextStair=time+12;
      }
    }
    // Give the watering crews priority when a shift on the surface is vacant.
    if(time<next)return;
    const idle=actors.filter(a=>a.mode==='work'&&a.level<7&&a.visits>0&&!a.jump);
    if(!idle.length)return;
    const count=i=>actors.filter(a=>a.level===i&&a.mode==='work').length;
    const vacancy=[0,1,2].some(i=>!team.people.some(b=>b.id===i));
    const from=idle.sort((a,b)=>count(b.level)-count(a.level)||a.last-b.last||b.visits-a.visits)[0];
    const empty=[1,2,3,4,5,6].filter(i=>i!==from.level&&!count(i));
    const inbound=actors.some(a=>(a.mode==='departure'||a.mode==='fly')&&a.dest===0);
    const target=!inbound&&(vacancy||!index&&team.people.length<4)?0:
      (empty[0]??(from.level===6?5:from.level+1));
    from.last=time;from.parcel(true);depart(from,target);index=(index+1)%4;
    next=time+6.6;
  }
  function step(t,dt){
    time=t;planTrip();
    for(const a of actors){
      if(a.mode==='field'||a.mode==='held')continue;
      if(a.mode==='fly')fly(a,dt);
      else if(a.mode==='spiral')onSpiral(a,dt);
      else walk(a,dt);
    }
    for(const a of actors){
      if(a.mode!=='work')continue;
      for(const b of actors){
        if(b===a||b.level!==a.level||!['exit','work','departure'].includes(b.mode))continue;
        const p=a.rig.root.position,q=b.rig.root.position;
        const dx=p.x-q.x;
        if(abs(dx)<40&&abs(p.z-q.z)<35){
          const lane=a.id<b.id?-1:1;
          p.z+=lane*20*(1-S(abs(dx),19,40));
        }
      }
    }
  }
  return {actors,step,changeFloors,take,put,dispatch,side};
}
