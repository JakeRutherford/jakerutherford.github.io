import {T,V,group,Cuts,at,row,ivory,gold,brass,foil,lamp,ink,S,L,clamp} from './craft.js';
import {approach,centre} from './opening.js';
import {wateringCan,pour,meadow,sampler} from './irrigation.js';
import {wet,waterLanding,swimPath} from './routes.js';
import {atHeight,portraitWidth,project} from './portrait.js';
import {pasture} from './pasture.js';
import {boardFlight,descend,splash} from './parachute.js';

const trims=[0xe86319,0x118b8b,0xdd3828],shell=0xfff2d4;
export function worker(scene,id,irrigating=true){
  const root=group(scene),body=group(root,V(0,22,0)),c=new Cuts(),trim=trims[id];
  const head=group(body,V(0,25,0)),arms=[],legs=[];
  // Scored, slightly oversized helmets, smoked faceplates and signal lamps.
  c.disc(V(0,-4,0),12,10,shell,undefined,15,10);
  c.disc(V(0,4,0),15,7,ivory,undefined,11,10);
  c.disc(V(0,8,0),11,2,trim,undefined,8,10);
  c.ball(V(0,-1,7),13,8.5,9,0x142934,undefined,12);
  for(const s of [-1,1]){
    c.ball(V(s*5,0,15.8),1.65,3.1,1,0xcefff6,lamp);
    c.rod(V(12*s,0,0),V(15*s,0,0),5,trim,foil,4.8);
    c.rod(V(15*s,0,0),V(16*s,0,0),2.5,gold,foil);
  }
  c.line([V(-9,5,9),V(0,6.7,14),V(9,5,9)],.61,0x63a9b5);
  c.rod(V(-8,6,-2),V(-10,14,-4),.77,ink);
  c.ball(V(-10,14,-4),2.1,2.1,2.1,0xff9724,lamp);
  c.finish(head);
  c.disc(V(0,9,0),8,17,shell,undefined,11,8);
  c.disc(V(0,15,0),11,3,trim,undefined,11,8);
  c.disc(V(0,2,0),9,5,ink,undefined,9,8);
  c.box(V(0,10,-9),15,17,7,trim);
  c.box(V(0,9,10),7,5,1,ink);
  c.box(V(0,9,11),4,1,1,0x74f5df,lamp);
  c.finish(body);
  for(const s of [-1,1]){
    const arm=group(body,V(11*s,13,0)),leg=group(body,V(5*s,0,0));
    c.ball(V(),4,4,4,trim);
    c.rod(V(),V(3*s,-10,1),3.1,ivory,undefined,2.75,6);
    c.ball(V(3*s,-10,1),3.2,3.2,3.2,ink);
    c.rod(V(3*s,-10,1),V(3*s,-16,6),3.85,shell,undefined,2.9,6);
    c.ball(V(3*s,-17,7),3.3,3.1,3.2,ink);
    c.finish(arm);
    c.rod(V(),V(0,-10,1),3.96,ivory,undefined,3,7);
    c.ball(V(0,-10,1),3.43,3.4,3.4,brass,foil);
    c.rod(V(0,-10,1),V(0,-18,0),3.4,shell,undefined,4.1,7);
    c.box(V(0,-18.8,2),8,5.5,13,ink);c.box(V(0,-17.2,3),8.1,3,11,trim);
    c.finish(leg);
    arms.push(arm);legs.push(leg);
  }
  if(!irrigating)return {root,body,head,arms,legs};
  const can=wateringCan(body);
  const wake=group(scene);
  for(const s of [-1,1]){
    c.tri(V(10*s,5,1),V(19*s,6,-23),V(25*s,5,-39),0xd2e8d7);
    c.tri(V(9*s,5,-7),V(11*s,5,-11),V(17*s,6,-29),0x86c1b8);
  }
  c.finish(wake,false);
  return {root,body,head,arms,legs,can,wake};
}

// The boardwalk is single-file. On land the crew can walk across the
// whole meadow, including the grass around the two rows of seed pots.
export function crew(scene,land,world,actions){
  const bank=(x,t)=>land.bank(x,t).add(V(0,7,0));
  const pier=(z)=>V(819,17,z);
  const trail=new T.CatmullRomCurve3(approach.map(([x,t])=>bank(x,t)));
  const quay=new T.CatmullRomCurve3([pier(578),pier(667),pier(727),pier(795),bank(821,1.61),bank(819,2.04),bank(850,2.47)]);
  const people=[],garden=meadow(scene,land,world),supply=world.irrigation;
  const wild=world.flowers??[],map=pasture(land.bank,trail,garden,wild,world.walkable);
  delete world.walkable;
  const taps=[map.ground(V(812,0,1040)),pier(604),map.ground(V(872,0,1081))];
  const intake=map.ground(V(838,0,993));
  const exit=trail.getPointAt(1);exit.x-=22;
  const visits=[0,0,0];
  let nextVisit=-1;
  let held=null,now=0,touchdown;
  function others(bot){
    return [{...world.hull,r:72},...people.filter(o=>o!==bot&&o.mode==='swim').map(o=>({...o.root.position,r:36})),
      ...people.filter(o=>o!==bot&&o.target&&(o.mode==='flight'||o.mode==='parachute')).map(o=>({...o.target,r:41}))];
  }
  function release(b,p,v){
    if(held!==b)return;
    held=null;world.dragging=false;
    if(world.glider?.board(b,p,now)){
      b.mode='glider';b.from=b.root.position.clone();b.begin=now;
      b.can.vessel.visible=b.wake.visible=false;
      return;
    }
    if(world.saddle?.mount(b,p)){
      b.mode='ride';b.from=b.root.position.clone();b.begin=now;
      b.end=map.landing(world.portrait?1190:1495,907);b.can.vessel.visible=false;
      return;
    }
    const start=p.screen??p;
    const end={x:start.x+v.x*.204,y:start.y+v.y*.174};
    const from=p.screen?atHeight(start,0):start;
    const to=p.screen?atHeight(end,0):end;
    const x=clamp(to.x,30,1640),y=clamp(to.y,602,991);
    const water=wet(from.x,from.y)||wet(x,y)||y<612;
    b.target=water?waterLanding(x,y,others(b)):null;
    if(b.target)b.end=b.target.clone().setY(-18);
    else b.end=p.screen?map.landing(end.x,end.y+20,true):map.landing(x,y+20);
    b.from=b.root.position.clone();
    b.begin=now;b.mode='flight';
    b.duration=.35+clamp(Math.hypot(v.x,v.y)/2100,0,.43);
    b.spin=clamp(v.x/650,-1.25,1.25);
  }
  const nextPlant=[0,0,0];
  function addWorker(rig,id){
    const guest=id>2,role=guest?2:id;
    const b={...rig,id,mode:'walk',phase:0,wait:0,turn:0,
      carrying:true,water:id===1?4:2,capacity:id===1?6:2,
      stream:rig.stream??=pour(scene,.82,1.5),probe:rig.probe??=sampler(scene),index:nextPlant[role],guest,rig};
    b.turn=id===1?0:-1.6;
    b.root.rotation.set(0,b.turn,0);
    rig.can.vessel.visible=!guest;
    rig.wake.visible=false;
    const action={name:['Orchard robot','Pier robot','Trail robot'][id],x:0,y:0,w:44,h:70,
      run(){
        if(b.mode!=='walk'||b.job)return;
        b.wait=now+1.65;b.wave=now;
      },
      grab(p){
        if(held)return false;
        cancelDelivery(b);resetRide(b);b.trip=null;b.visit=null;b.probe(now);
        b.mode='held';b.body.rotation.x=0;b.leave=null;b.target=null;held=b;world.dragging=true;b.hold=p;b.job=null;b.stream(now);
        return true;
      },
      move(p){if(held===b)b.hold=p},
      release:(p,v)=>release(b,p,v)};
    b.action=action;people.push(b);return b;
  }

  // Place the feet relative to the tool, never the other way around.
  // The two handles and downturned taps have their own service positions.
  const flowers=wild.map(f=>{
    const p=f.plant.position;
    const side=p.x<300||p.x>1300?-1:1;
    return {flower:f,stand:map.stand(p,45,side)??map.stand(p,55,side)};
  }).filter(v=>v.stand).sort((a,b)=>a.stand.x-b.stand.x);
  const west=flowers.filter(v=>v.stand.x<760),east=flowers.filter(v=>v.stand.x>990);
  function inMeadow(point,padding){
    const {x}=project(point.x,row(point),point.z);
    return Math.abs(x-centre)<portraitWidth/2-padding;
  }
  function visit(b,choices,i){
    if(!choices.length)return;
    const job=choices.slice(i).concat(choices.slice(0,i)).find(v=>
      (!world.portrait||inMeadow(v.stand,32)&&inMeadow(v.flower.plant.position,14))&&
      !people.some(o=>o.visit?.flower===v.flower));
    if(job)b.visit={...job,duty:'survey',target:job.flower.head.getWorldPosition(V())};
  }
  // Open mid-shift, with workers inspecting both ends of the meadow.
  for(let id=0;id<3;id++){
    const b=addWorker(worker(scene,id),id);
    actions.push(b.action);
    const start=id===1?pier(703):id===0?trail.getPointAt(.34):map.ground(V(926,0,1120));
    b.root.position.copy(start);
    const side=id===0?west:east;
    if(id!==1&&side.length){
      const x=id===0?482:1245;
      b.root.position.copy(map.landing(x,id===0?831:923));
      visit(b,side,id===0?0:side.length-1);
      visits[id]=1;
    }
  }
  // A pod stays with its carrier until the hands reach a free bay.
  // A taken or diverted robot releases the space immediately.
  function cancelDelivery(b){
    if(b.bay)b.bay.owner=null;
    b.bay=null;
    b.rig.basket?.position.set(0,4,-16);
  }
  function delivery(b,opening=false){
    const bays=world.post?.bays;
    const free=d=>!d.ready&&!d.owner;
    const bay=bays&&(free(bays[1])&&b.id===2?bays[1]:bays.find(free));
    if(!bay)return false;
    const stand=map.stand(bay.point,31,bay===bays[0]?-1:1);
    if(!stand)return false;
    bay.owner=b;b.bay=bay;bay.stand=stand;
    b.parcel(true);
    b.rig.basket.position.set(0,6,19);
    b.can.vessel.visible=false;
    if(opening){
      b.root.position.copy(stand);
      b.turn=b.root.rotation.y=Math.atan2(bay.point.x-stand.x,bay.point.z-stand.z);
    }
    return true;
  }
  function destination(b){
    if(b.leave)return {stand:exit};
    if(b.bay)return {stand:b.bay.stand,target:b.bay.point,duty:'load'};
    if(b.visit)return b.visit;
    if(b.guest){
      const trip=nextVisit++;
      const list=trip%2?west:east;
      if(trip>=0&&list.length){
        visit(b,list,Math.floor(trip/2)%list.length);
        if(b.bay)return {stand:b.bay.stand,target:b.bay.point,duty:'load'};
    if(b.visit)return b.visit;
      }
      const plant=garden.fields[2][3];
      return {duty:'sample',target:plant.tip,stand:map.ground(plant.tip.clone().add(V(-34,0,12)))};
    }
    if(!b.carrying)return {filling:true,stand:taps[b.id],target:b.id===1?supply.tap:garden.taps[b.id]};
    if(b.id===1)return {stand:intake,target:garden.intake};
    const plant=garden.fields[b.id][b.index],duty=plant.phase;
    const stand=map.stand(plant.p,duty==='water'?42:32,1);
    return {stand,target:duty==='water'?plant.p:plant.tip,plant,duty};
  }
  function plan(b,rescue){
    const from=b.root.position;
    const trip=rescue?{rescue,stand:map.ground(V(773,0,955))}:destination(b);
    const {stand}=trip;
    const onPier=from.z<map.gate.z-1,forPier=stand.z<map.gate.z-1;
    const points=map.route(onPier?map.gate:from,forPier?map.gate:stand);
    if(onPier||forPier){
      const pierEnd=onPier?from:stand;
      const boards=[pier(710),pier(795),quay.getPointAt(.59)].filter(p=>p.z>pierEnd.z+3);
      if(onPier&&forPier){
        points.length=0;
        if(from.z<stand.z)points.push(...boards.filter(p=>p.z<stand.z));
        points.push(stand);
      }else if(onPier)points.unshift(...boards);
      else points.push(...boards.reverse(),stand);
    }
    trip.points=points;
    trip.anchor=from.clone();trip.checked=now;
    b.trip=trip;
    if(!b.guest&&!b.rig.loaded)b.can.vessel.visible=!trip.duty||trip.duty==='water';
  }
  function walk(b,t,dt){
    const p=b.root.position;
    b.gait=0;
    // Give swimmers a clear route off the ladder, even when a carrier
    // is on its way out to the wharf with a half-full can.
    const rescue=b.id===1&&!b.leave&&people.some(o=>o!==b&&
      (o.mode==='climb'||o.mode==='swim'||o.mode==='walk'&&o.root.position.z<856));
    if(rescue&&(b.trip?.filling||b.job?.filling||p.z<848&&!b.trip)){
      b.job=b.trip=null;b.wait=0;
    }
    if(b.job||t<b.wait)return;
    if(b.trip?.rescue&&!rescue)b.trip=null;
    if(!b.trip)plan(b,rescue&&!b.carrying);
    const {trip}=b;
    if(t-trip.checked>.62){
      if(p.z>=850&&trip.stand.z>=850&&trip.anchor.distanceTo(p)<9){
        const blocked=people.filter(o=>o!==b&&o.mode==='walk').map(o=>o.root.position);
        trip.points=map.route(p,trip.stand,blocked);
      }
      trip.checked=t;trip.anchor.copy(p);
    }
    const {points,stand}=trip;
    while(points.length>1&&p.distanceTo(points[0])<3)points.shift();
    const dest=points[0],dir=dest.clone().sub(p),d=dir.length();
    const animal=world.ibex;
    if(animal&&Math.hypot(animal.x-p.x,animal.y-row(p))<animal.r+18)return;
    if(d<.6){
      if(b.trip.rescue)return;
      p.copy(stand);
      if(b.leave){b.leave(b);return}
      b.job=b.trip;b.trip=null;
      return;
    }
    dir.divideScalar(d);
    if(p.z<848&&dir.z>0&&people.some(o=>o!==b&&o.mode==='walk'&&
      Math.abs(o.root.position.x-p.x)<36&&o.root.position.z>p.z&&o.root.position.z<p.z+39))return;
    const speed=b.leave||b.guest||b.visit?91:b.carrying?54:67;
    const stride=Math.min(d,speed*dt);
    p.addScaledVector(dir,stride);
    if(p.z>=850&&d>12)map.ground(p);
    b.turn=Math.atan2(dir.x,dir.z);
    b.phase+=stride*.19;b.gait=1;
  }
  function resume(b){
    b.mode='walk';b.wait=0;b.wave=-10;b.trip=b.job=null;b.gait=0;
    if(b.interrupted){
      // Keep the pod on the robot's back through a swim or ride.
      // Rebook a free bay once ashore, or take it to the underground nursery.
      b.interrupted=false;
      if(b.id===1||!delivery(b))send(b,b.depart);
      return;
    }
    // A deliberate placement next to a wildflower gives it priority.
    const p=b.root.position;
    if(b.id!==1&&!b.rig.loaded&&(p.x<600||p.x>1100)){
      const nearby=flowers.filter(v=>v.stand.distanceTo(p)<119)
        .sort((a,c)=>a.stand.distanceTo(p)-c.stand.distanceTo(p));
      visit(b,nearby,0);
    }
  }
  function nextSeed(b,t){
    const plants=garden.fields[b.id];
    b.index=nextPlant[b.id]=(b.index+1)%plants.length;
    if(b.id===2)world.scan=t;
    else world.pollinate=t;
    b.carrying=!b.rig.loaded&&(plants[b.index].phase!=='water'||b.water>.0001);
    // After a row blooms, visit a different wildflower on that side.
    if(!b.index&&b.job.duty==='water'){
      const list=b.id===0?west:east;
      if(list.length)visit(b,list,visits[b.id]++%list.length);
    }
    b.job=null;b.wait=t+.15;
  }
  function work(b,t,dt){
    const {job,can}=b;
    b.stream(t);b.probe(t);
    can.level(b.water/b.capacity);
    b.reach=0;
    const vessel=can.vessel;
    if(!job){
      const settle=1-Math.exp(-dt*14);
      vessel.rotation.x*=1-settle;
      vessel.position.y=L(vessel.position.y,2,settle);
      b.body.rotation.x*=1-settle;
      return;
    }
    const {target,filling,duty,plant,flower,stand}=job;
    const p=b.root.position;
    if(flower)flower.head.getWorldPosition(target);
    b.turn=Math.atan2(target.x-p.x,target.z-p.z);
    const aligned=Math.cos(b.turn-b.root.rotation.y)>.995;
    if(p.distanceTo(stand)>2){b.job=null;return}
    if(!aligned&&job.start==null)return;
    job.start??=t;
    const age=t-job.start;
    if(duty==='load'){
      const f=S(age,.09,1.05);
      b.reach=S(age,0,.64)*(1-S(age,1.07,1.54));
      b.body.rotation.x=.25*b.reach;
      if(b.bay){
        const local=b.body.worldToLocal(target.clone());
        const basket=b.rig.basket;
        basket.position.set(0,6,19).lerp(local,f);
        basket.position.y+=Math.sin(f*Math.PI)*9;
        if(f===1&&world.post.deposit(b.bay,b)){
          b.bay=null;
          b.parcel(false);
        }
      }
      if(age>=1.56){
        b.job=null;
        if(!b.guest)b.carrying=garden.fields[b.id][b.index].phase!=='water'||b.water>.0001;
      }
      return;
    }
    if(duty&&duty!=='water'){
      const gathering=duty==='collect',sampling=duty==='sample'||duty==='survey';
      const reach=S(age,0,.52)*(1-S(age,1.24,1.8));
      b.reach=reach;
      b.body.rotation.x=(flower?-.12:.32)*reach;
      if(gathering){
        if(age>.83&&!job.picked){job.picked=true;plant.pick(t);b.parcel?.(true)}
      }else{
        b.probe(t,b.body.localToWorld(V(1,12,20)),target,age);
        if(flower&&age>.55&&!job.visited){flower.tended=t;job.visited=true}
      }
      if(age<1.84)return;
      b.body.rotation.x=0;
      if(sampling){
        b.visit=b.job=null;
        if(b.guest){b.parcel(true);send(b,b.depart)}
        return;
      }
      if(!gathering)plant.pollinate(t);
      else supply.harvests=(supply.harvests||0)+1;
      nextSeed(b,t);
      if(gathering&&b.depart){
        const underground=supply.harvests%4===1&&people.length>=3;
        if(underground||(world.post&&!delivery(b)))send(b,b.depart);
      }
      return;
    }
    if(filling&&b.rig.loaded&&age>.25){
      b.parcel?.(false);supply.nursery+=.35;
      if(garden.fields[b.id]?.[b.index]?.phase!=='water'){
        b.carrying=true;b.job=null;return;
      }
      vessel.visible=true;
    }
    const carrier=b.id===1,lift=carrier&&!filling;
    const tilt=S(age,0,.42);
    vessel.position.y=2+(lift?14:filling?-3:0)*tilt;
    vessel.rotation.x=filling?0:(lift?.53:.93)*tilt;
    if(age<.42||!aligned)return;
    const top=filling?target:can.spout(),bottom=filling?can.mouth():target;
    // A pour must fall into the opening below it, even if a passing
    // worker bumped the carrier or the user interrupted the previous job.
    if(top.y<=bottom.y||Math.hypot(top.x-bottom.x,top.z-bottom.z)>7)return;
    // Dose the soil, keeping a partial pour on the plant if a worker
    // is picked up. A full can reaches two sites on the same outing.
    const source=carrier?'wharf':'store',amount=dt*(plant?1:b.capacity)*.69;
    const transferred=filling?Math.min(amount,supply[source],b.capacity-b.water):
      Math.min(amount,b.water,plant?.needed??Infinity);
    if(transferred>0)b.stream(t,top,bottom,1);
    if(filling){
      b.water+=transferred;supply[source]-=transferred;
    }else{
      b.water-=transferred;
      if(plant)plant.needed-=transferred;
      if(carrier){
        const stored=Math.min(8-supply.store,transferred*5/6);
        supply.nursery+=transferred-stored;supply.store+=stored;
      }
    }
    const ready=b.water>=b.capacity-.0001||(carrier&&b.water>=2&&supply.wharf<.0001);
    const watered=plant&&plant.needed<.0001;
    if(filling?ready:watered||b.water<.0001){
      if(watered){
        plant.water(t);
        supply.blooms[b.id]=Math.min(garden.fields[b.id].length,supply.blooms[b.id]+1);
        nextSeed(b,t);
      }else{
        b.job=null;b.carrying=b.water>.01;
      }
      b.wait=t+.24;
    }
  }
  function swim(b,t,dt){
    const pos=b.root.position;
    const side=pos.x>819?1:-1;
    const ladder=V(819+side*12,0,528);
    const distance=Math.hypot(pos.x-ladder.x,pos.z-ladder.z);
    const busy=people.some(o=>o.mode==='climb'||(o.mode==='walk'&&
      Math.abs(o.root.position.x-819)<44&&o.root.position.z<691));
    if(distance<26&&!busy){
      b.mode='climb';b.from=pos.clone();b.begin=t;return;
    }
    const obstacles=others(b);
    if(!b.route.length||t>b.check){
      b.route=swimPath(pos,ladder,obstacles);b.check=t+.56;
    }
    while(b.route.length&&Math.hypot(b.route[0].x-pos.x,b.route[0].z-pos.z)<6)b.route.shift();
    const node=b.route[0];
    if(node){
      const dir=node.clone().sub(pos).setY(0);
      const len=dir.length();
      dir.normalize();
      b.turn=Math.atan2(dir.x,dir.z);
      const next=pos.clone().addScaledVector(dir,Math.min(len,dt*116));
      if(obstacles.every(o=>{
        const d=Math.hypot(o.x-next.x,o.z-next.z);
        return d>=o.r-4||d>Math.hypot(o.x-pos.x,o.z-pos.z);
      }))pos.copy(next);
      else b.check=0;
    }
    pos.y=-20+2.3*Math.sin(5*t+b.id);b.phase+=dt*6.7;
  }
  function send(b,arrive){
    if(b.mode!=='walk'||b.leave)return;
    b.job=b.visit=b.trip=null;b.wait=0;b.stream(now);b.probe(now);b.body.rotation.x=0;
    cancelDelivery(b);
    b.leave=arrive;
  }
  function resetRide(b){
    world.saddle?.release(b);
    world.glider?.release(b);
    b.rig.chute?.open(0);
    b.root.visible=true;b.root.scale.setScalar(1);b.root.rotation.set(0,0,0,'XYZ');
    b.body.position.y=22;
    b.body.rotation.set(0,0,0);b.head.rotation.set(0,0,0);
    for(const limb of [...b.arms,...b.legs])limb.rotation.set(0,0,0);
  }
  function ride(b,t){
    const {point,landing,off,size,visible,tilt,yaw,wait}=world.saddle.pose(b);
    const {root,arms,legs}=b;
    const f=landing;
    root.visible=visible;root.scale.setScalar(size);
    const hold=b.from.clone().lerp(point,S(t-b.begin,0,.42));
    hold.y+=wait>0?60*S(t-b.begin,0,.42):60*(1-f);
    root.position.lerpVectors(hold,point,f).lerp(b.end,off);
    root.position.y+=50*Math.sin(Math.PI*f)+88*Math.sin(Math.PI*off);
    root.rotation.set(0,yaw-1.34,0);
    const seated=f*(1-off);
    b.body.position.y=22;
    b.body.rotation.x=seated*(.21+tilt+.05*Math.sin(t*11));
    b.head.rotation.y=.17*seated;
    for(let i=0;i<2;i++){
      const side=i?1:-1;
      legs[i].rotation.set(-.44*seated,0,side*1.22*seated);
      arms[i].rotation.set(-1.15,0,side*(.24+1.13*(1-seated)));
    }
    if(off===1){
      resetRide(b);resume(b);
      b.can.vessel.visible=!b.guest&&!b.rig.loaded;
    }
  }
  let serial=3;
  world.team={
    people,trail,send,delivery,
    remove(b){
      cancelDelivery(b);
      if(held===b){held=null;world.dragging=false}
      resetRide(b);b.stream(now);b.probe(now);b.wake.visible=false;b.body.rotation.x=0;
      b.rig.can.vessel.rotation.x=0;
      const i=people.indexOf(b);
      if(i>=0)people.splice(i,1);
    },
    arrive(rig,depart,parcel,u=1){
      const vacant=[1,2,0].find(id=>!people.some(o=>o.id===id));
      const b=addWorker(rig,vacant??serial++);
      b.depart=depart;b.parcel=parcel;
      b.water=0;b.carrying=false;
      b.root.position.copy(trail.getPointAt(u));
      b.root.position.x+=22;resume(b);
      return b;
    }
  };
  return (t,p,dt)=>{
    now=t;
    touchdown?.(t);
    world.swimmers.length=world.landings.length=0;
    for(const b of [...people]){
      const {root}=b;
      let tilt=0;
      if(b.mode==='ride'){ride(b,t);continue}
      if(b.mode==='glider'){
        boardFlight(b,world.glider,t);
        if(b.mode==='glider')continue;
        // The western cove is clear of both the skiff's channel and
        // the foreground launch rails, even through the portrait lens.
        b.target=waterLanding(668,727,others(b));
      }
      if(b.mode==='parachute'){
        if(!descend(b,t)){world.landings.push(b.target);continue}
        touchdown??=splash(scene);
        touchdown(t,b.target);
        resetRide(b);
        b.target=null;b.mode='swim';b.route=[];b.check=0;
        b.turn=0;
      }
      if(b.mode==='held'){
        root.position.copy(at(b.hold.x,b.hold.y+26,1650));b.turn=0;b.phase+=dt*5;
        tilt=.13*Math.sin(t*5);
      }else if(b.mode==='flight'){
        const f=S(t-b.begin,0,b.duration);
        root.position.lerpVectors(b.from,b.end,f);
        root.position.y+=(63+40*Math.abs(b.spin))*4*f*(1-f);
        tilt=b.spin*Math.sin(Math.PI*f);
        if(f>=1){
          if(b.target){b.mode='swim';b.route=[];b.check=0}
          else resume(b);
        }
      }else if(b.mode==='swim'){
        swim(b,t,dt);world.swimmers.push(root.position);
      }else if(b.mode==='climb'){
        const f=S(t-b.begin,0,1.14);
        root.position.lerpVectors(b.from,quay.getPointAt(.01),f);
        root.position.y+=Math.sin(Math.PI*f)*12;
        b.turn=0;b.phase+=dt*10;
        if(f>=1)resume(b);
      }else walk(b,t,dt);
      if(!people.includes(b))continue;
      root.rotation.z=tilt;
      // Reserve the splash zone before touchdown so the skiff can yield.
      if(b.mode==='flight'&&b.target)world.landings.push(b.target);
    }
    separate();
    for(const b of people){
      if(b.mode==='ride'||b.mode==='glider'||b.mode==='parachute')continue;
      const {root,head,body,arms,legs,can,wake}=b;
      const floating=b.mode==='swim',carried=b.mode==='flight'||b.mode==='held';
      const walking=b.mode==='walk'&&b.gait;
      work(b,t,dt);
      const turn=b.turn-root.rotation.y;
      root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*6));
      body.position.y=22+(walking?Math.abs(Math.sin(b.phase))*2:0);
      head.rotation.y=.29*Math.sin(t*2+b.id);
      head.rotation.x=floating?-.16:b.wait>t?.24:0;
      for(let j=0;j<2;j++){
        const s=j===0?-1:1,stride=s*Math.sin(b.phase);
        legs[j].rotation.x=carried?.55*stride:floating?.7+stride*.38:walking?.51*stride:0;
        arms[j].rotation.x=floating?1.4+.88*stride:carried?-1.7:
          b.mode==='climb'?-1.9+stride*.68:-.86-.33*b.reach-.045*(can.vessel.position.y-2);
        arms[j].rotation.z=s*(floating?1.04:carried?.68:.14-.58*b.reach);
        if(t-b.wave<1.3&&j===1)arms[j].rotation.z=2.4+.41*Math.sin(15*t);
      }
      wake.visible=floating;
      if(floating){wake.position.copy(root.position).setY(1);wake.rotation.y=root.rotation.y}
    }
    garden.update(t);
    for(const {action,root,mode} of people){
      action.x=root.position.x;action.y=row(root.position)-(mode==='swim'?42:29);
    }
  };
  function separate(){
    // Resolve any remaining overlaps after a jump or change of direction.
    // Give priority to a worker already in reach of its target.
    for(let pass=0;pass<3;pass++)for(const a of people){
      if(a.mode!=='walk')continue;
      for(const b of people){
        if(b.id<=a.id||b.mode!=='walk')continue;
        const p=a.root.position,q=b.root.position;
        if(Math.abs(p.y-q.y)>56)continue;
        let dx=p.x-q.x,dz=p.z-q.z;
        const dist=Math.hypot(dx,dz);
        if(dist>=37)continue;
        if(Math.min(p.z,q.z)<832&&Math.abs(p.x-819)<42){
          const first=dz<0?p:q,last=first===p?q:p;
          last.z=first.z+37;
        }else{
          if(dist<.001)dx=1;
          const k=(37-dist)/Math.hypot(dx,dz);
          const settling=o=>o.trip&&o.root.position.distanceTo(o.trip.stand)<12;
          const share=a.job?0:b.job?1:settling(a)?0:settling(b)?1:.5;
          p.x+=dx*k*share;q.x-=dx*k*(1-share);p.z+=dz*k*share;q.z-=dz*k*(1-share);
        }
      }
    }
  }
}
