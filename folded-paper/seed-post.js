import {T,V,Cuts,group,at,ivory,brass,gold,foil,lamp,ink,S,tau} from './craft.js';
import {pour} from './irrigation.js';
import {rosette} from './planting.js';

const {sin,cos,PI}=Math;
const white=0xfff7de,teal=0x187e83,orange=0xe55221;
const base=V(1035,68,993),pad=V(1065,132,970);
const yaw=.95,pitch=.32;
const direction=V(0,0,-1).applyEuler(new T.Euler(pitch,yaw,0,'YXZ'));

// A low terrace inside the existing stone retaining wall. The pipe still
// taps the shore cistern, so these plants respond to the pier crew's work.
function terrace(scene,bank){
  const c=new Cuts(),deck=group(scene,base),rim=group(deck);
  rim.scale.z=.61;
  c.disc(V(0,-19,0),141,32,0x685243,undefined,145,32);
  c.disc(V(0,-2,0),151,6,ink,undefined,151,32);
  c.disc(V(0,1,0),137,2,0x675338,undefined,137,32);
  c.ring(V(0,2,0),141,1.35,gold,foil,32);
  c.ring(V(0,-6,0),149,1.85,brass,foil,32);
  for(let j=0;j<24;j++){
    const a=tau*j/24;
    const p=(r,u,h)=>V(r*cos(a+u),h,r*sin(a+u));
    const wedge=(r,h)=>[p(r,-.121,h),p(r,.121,h)];
    const [l,r]=wedge(151,-5),[b,d]=wedge(147,-32),[e,f]=wedge(145,-5);
    c.quad(l,r,d,b,[0xbcaa93,0x9b8f81,0xbba58b][j%3]);
    c.quad(l,r,f,e,ivory);
    if(j%3===0)c.ball(p(146,0,2),2.4,1.4,2.4,0x9ce3d8,lamp);
  }
  c.finish(rim);
  const flowers=[];
  for(let i=0;i<7;i++){
    const back=i<4;
    const x=back?916+i*21:927+(i-4)*21,z=back?975:1010;
    const root=group(scene,V(x,70,z));
    const h=back?42-(i%2)*7:23+(i%2)*6;
    rosette(c,V(),9.6,h*.57,i*1.51);
    c.rod(V(),V(0,h,0),1.12,0x6c852f,undefined,.75);
    for(let k=0;k<6;k++){
      const a=k*tau/6+i;
      const side=V(-sin(a)*2.8,cos(a)*2.8,2.4),v=V(cos(a),sin(a),0);
      const foot=V(0,h,0),rib=foot.clone().addScaledVector(v,5).add(V(0,0,3));
      const tip=foot.clone().addScaledVector(v,9);
      for(const s of [-1,1])c.quad(foot,foot.clone().addScaledVector(v,4).addScaledVector(side,s),tip,rib,
        [0xf9b01e,white,0xed6342,0xb895cf][i%4]);
    }
    c.ball(V(0,h,3),2.8,2.8,2.3,0xffb731,foil,7);
    c.finish(root);flowers.push(root);
  }
  const source=bank(856,2.96).add(V(13,23,0));
  const spout=V(940,144,990);
  c.line([source,at(888,882,1035),V(895,142,990),V(902,153,990),V(935,153,990),spout],2.5,brass,foil);
  for(const p of [source,V(895,123,990),spout])c.ball(p,4.5,4.5,4.5,ivory);
  c.disc(spout,4,6,ink,undefined,5);
  c.finish(scene);
  const water=pour(scene,.9,2);
  let last=0,until=0;
  return (t,volume)=>{
    if(volume>last)until=t+.45;
    last=volume;
    water(t,spout,V(943+15*sin(t*4),75,990),t<until?1:0);
    flowers.forEach((f,i)=>{
      f.scale.setScalar(.68+.32*S(volume,.4*i,.4*i+.87));
      f.rotation.z=.05*sin(8*t+i)*S(until-t,-1,0);
    });
  };
}

// Both wings hinge on the keel. The coloured underside is visible as
// the glider banks over the lake. Its local forward direction is -Z.
function glider(scene){
  const c=new Cuts(),root=group(scene),hinges=[];
  root.name='Seed glider';root.visible=false;
  root.rotation.order='YXZ';
  const nose=V(0,0,-74),tail=V(0,-10,41);
  for(const s of [-1,1]){
    c.tri(nose,tail,V(4*s,1,46),s===1?teal:0x0e4858);
    c.line([nose,V(4*s,1,46)],.86,gold,foil);
    c.finish(root);
    const g=group(root);
    const heel=V(4*s,1,46),tip=V(62*s,1,54),crease=V(18*s,4.5,21);
    const outer=nose.clone().lerp(tip,.7),band=V(33*s,1,50);
    c.tri(nose,heel,crease,0xe4c48e);
    c.tri(nose,crease,outer,white);
    c.tri(heel,band,crease,ivory);
    c.tri(crease,band,outer,white);
    c.tri(outer,band,tip,orange);
    c.tri(outer,tip,V(62*s,13,54),0xba361a);
    c.line([nose,tip,V(62*s,13,54)],.9,ivory);
    c.line([heel,crease,nose],.58,0xf9bf5d);
    c.tri(heel,V(17*s,2,34),V(27*s,1,49),teal);
    c.finish(g);hinges.push(g);
  }
  return {root,fold:f=>hinges.forEach((h,i)=>h.rotation.z=(i?1:-1)*f*1.30)};
}

function cradle(scene){
  const c=new Cuts(),stand=group(scene,V(pad.x,70,pad.z));
  stand.rotation.y=yaw;
  c.disc(V(),63,6,ink,undefined,61,18);
  c.ring(V(0,4,0),57,2.1,gold,foil,24);
  c.disc(V(0,6,0),48,6,teal,undefined,43,18);
  for(const s of [-1,1]){
    c.box(V(16*s,10,0),9,6,87,ivory);
    c.box(V(16*s,14,0),5,4,87,brass,foil);
    for(let j=0;j<5;j++)c.box(V(25*s,9,j*11-20),5,3,4,j%2?gold:ink);
  }
  c.box(V(0,5,-8),29,16,145,ink);
  c.finish(stand);
  const rig=group(stand);
  const rails=group(rig,V(0,44,0));
  rails.rotation.x=pitch;
  for(const s of [-1,1]){
    const x=17*s;
    c.rod(V(x,0,47),V(x,0,-71),2.7,ivory);
    c.rod(V(x,.5,44),V(x,.5,51),3.2,teal);
    c.rod(V(x,0,-69),V(x,0,-76),3.1,orange);
    c.rod(V(x,2,-70),V(x,2,44),1,gold,foil);
    for(const z of [-29,29]){
      c.box(V(x,7,z),7,15,6,brass,foil);
      c.ball(V(x,15,z),3.5,2,3.5,0x97f3e6,lamp);
    }
  }
  c.finish(rails);
  const axles=[];
  for(const s of [-1,1]){
    for(const z of [-26,26]){
      const x=17*s,h=44-z*Math.tan(pitch);
      c.disc(V(x,14,z),4.2,12,ink);
      c.disc(V(x,21,z),4.3,4,orange);
      const piston=group(stand,V(x,18,z));
      c.finish(stand);
      c.disc(V(0,.5,0),2.55,1,gold,foil);c.finish(piston);
      axles.push({piston,h});
    }
  }
  return f=>{
    rig.position.y=-15*f;
    for(const {piston,h} of axles)piston.scale.y=h-18+rig.position.y;
  };
}

// A pod is carried in a basket, then rolled into the belly of the plane
// along the brass runner. The two ports have independent reservations.
function port(scene,x,z){
  const c=new Cuts(),point=V(x,77,z),load=group(scene,point);
  const berth=group(scene,point);
  c.box(V(0,-10,0),37,15,28,ink);
  c.box(V(0,-4,0),39,4,30,ivory);
  c.box(V(0,-2,0),30,3,23,teal);
  for(const s of [-1,1]){
    c.rod(V(17*s,-4,12),V(17*s,2,12),2,brass,foil);
    c.ball(V(17*s,2,12),2.35,2.35,2.35,0xffba43,lamp);
  }
  c.finish(berth);
  const elbow=V(pad.x,85,1038),under=V(pad.x,pad.y-16,pad.z);
  const route=new T.CatmullRomCurve3([point,elbow,under]);
  for(const s of [-1,1])c.line(route.getPoints(14).map(p=>p.add(V(5*s,-6,0))),1.45,brass,foil);
  for(const s of [-1,1])c.rod(V(x+s*13,42,z+1),V(x+s*13,68,z+1),2.45,brass,foil);
  c.finish(scene);
  c.disc(V(),10,7,0xb64a20,undefined,12,8);
  c.ring(V(0,4,0),11,1.47,ivory,undefined,8);
  for(let i=0;i<5;i++){
    const a=i*tau/5;
    c.ball(V(6*cos(a),6,6*sin(a)),4.2,5.5,4.2,0xffa014,undefined,6);
  }
  c.ball(V(0,8,0),4,5,4,0xffd94a,lamp,6);
  c.finish(load);
  load.name='Seed cartridge';load.visible=false;
  return {point,route,load,ready:false,owner:null};
}

// Every seed has a landing place on a grass terrace. Work across the
// slope in three passes, allowing the previous flowers to go to seed.
function hillside(scene,village){
  const c=new Cuts(),patches=[];
  for(let j=0;j<3;j++){
    const patch=group(scene),drops=[];
    patch.name='Alpine wildflowers';
    for(let i=0;i<9;i++){
      // Stay downhill of both chalets and above the rocky high-water line.
      const x=702-18*i-5*j+3*sin(i*4+j);
      const foot=village(x,4.61+j*.204+.044*sin(i*2.6)-.17*S(x,627,698));
      const height=8+4*cos(i*4+j)**2;
      const plant=group(patch,foot),tip=V(0,height,0);
      const tint=[0xffc637,0xff6033,white][(i+2*j)%3];
      c.rod(V(),tip,1,0x668129,undefined,.74,5);
      for(const s of [-1,1])c.tri(V(),V(s*7,height*.68,0),V(0,height*.53,2),0xc2d448);
      for(let k=0;k<5;k++){
        const a=k*tau/5;
        const b=tip.clone().add(V(6*cos(a),5*sin(a),.5));
        const m=tip.clone().add(V(3*cos(a),3*sin(a),2.4));
        for(const s of [-1,1]){
          const p=tip.clone().add(V(3*cos(a)+s*2*sin(a),3*sin(a)-s*2*cos(a),1));
          c.tri(tip,p,m,tint,lamp);c.tri(p,b,m,tint,lamp);
        }
      }
      c.ball(tip.clone().add(V(0,0,2)),2.25,2.25,2,0xec8a0b,undefined,6);
      c.finish(plant);
      const seed=group(scene);
      c.ball(V(),3,5,3,0xffac24,undefined,6);
      c.tri(V(),V(0,10,0),V(6,13,0),white);
      c.tri(V(),V(0,10,0),V(-6,12,2),ivory);c.finish(seed,false);
      seed.visible=plant.visible=false;
      drops.push({seed,plant,foot,release:Infinity,retire:Infinity});
    }
    patches.push(drops);
  }
  return {send(t,j,curve){
    const patch=patches[j%3];
    for(const [i,d] of patch.entries()){
      // Release above the correct terrace, just upwind of its landing place.
      let lo=.39,hi=.93;
      for(let k=0;k<13;k++){
        const mid=(lo+hi)/2;
        if(curve.getPointAt(mid).x>d.foot.x+37)lo=mid;else hi=mid;
      }
      d.origin=curve.getPointAt(hi);d.release=t+hi*flightTime;
      patches[(j+1)%3][i].retire=t+1.85+i*.085;
      d.retire=Infinity;
    }
  },update(t){
    for(const patch of patches)for(const d of patch){
      const a=t-d.release;
      d.seed.visible=a>=0&&a<1;
      if(d.seed.visible){
        d.seed.position.lerpVectors(d.origin,d.foot,a);
        d.seed.position.y+=34*a*(1-a);
        d.seed.position.x+=8*sin(a*tau)*sin(PI*a);
        d.seed.rotation.y=a*9;
      }
      const growth=S(a,1,1.85)*(1-S(t-d.retire,0,1.1));
      d.plant.visible=growth>.01;
      if(d.plant.visible)d.plant.scale.setScalar(growth);
    }
  }};
}

const flightTime=5.3;
function flight(j){
  const drift=29*sin(j*2.4);
  return new T.CatmullRomCurve3([
    pad,pad.clone().addScaledVector(direction,95),
    at(875,611+drift,675),at(949,501+drift,370),
    at(842,464,219),at(681,480+drift*.4,164),
    at(491,489+drift*.5,129),at(254,405+drift,51),at(-130,357,-43)
  ]);
}

export function seedPost(scene,{bank,village},actions,world){
  const irrigate=terrace(scene,bank),lift=cradle(scene),field=hillside(scene,village);
  const bays=[port(scene,985,1093),port(scene,1121,1074)];
  const planes=[glider(scene),glider(scene)];
  const cargo=bays[0].load.clone();
  scene.add(cargo);
  cargo.name='Airborne seeds';
  const post=world.post={bays,departures:0,deliveries:0,
    deposit(bay,worker){
      if(bay.owner!==worker||bay.ready)return false;
      bay.owner=null;bay.ready=true;post.deliveries++;
      return true;
    }};
  // One pod from the previous shift is ready at opening. Subsequent
  // departures need the crew to bring actual pods from the fields or nursery.
  bays[1].ready=true;
  let docked=planes[0],outbound,loading,departed=-20,loadedAt=0,next=2.6;
  let requested=false,route,flutter=-10;
  const action={name:'Seed glider',z:970,x:1063,y:795,w:160,h:122,
    run(t){requested=true;flutter=t}};
  actions.push(action);
  return (t,p,dt,still)=>{
    irrigate(t,world.irrigation.nursery);
    if(!loading&&t-departed>2.35){
      const ready=bays.find(b=>b.ready);
      if(ready){
        loading=ready;
        loadedAt=t;
      }
    }
    const since=t-loadedAt;
    if(loading&&since>1.38&&(requested||t>=next)&&t-departed>flightTime&&!still){
      loading.ready=false;
      loading=null;requested=false;
      outbound=docked;docked=planes[1-planes.indexOf(outbound)];
      route=flight(post.departures);
      field.send(t,post.departures,route);
      post.departures++;
      departed=t;next=t+12.5;
    }
    const u=t-departed;
    lift(S(u,.28,.94)*(1-S(u,1.33,2.52)));
    const rise=S(u,1.08,2.54);
    docked.root.visible=rise>0;
    docked.root.position.copy(pad);
    // Start with even the folded wingtips below the hatch.
    docked.root.position.y-=139*(1-rise);
    docked.root.rotation.set(pitch*rise,yaw,0,'YXZ');
    docked.fold(1-S(u,2.06,3.47)*.92);
    const hover=p?1-S(Math.hypot(p.x-action.x,p.y-action.y),22,112):0;
    const response=1-S(t-flutter,0,.83);
    if(u>3.47)docked.fold(.08+.18*hover*(.5+.5*sin(4*t))+.43*response*sin(PI*response));
    for(const b of bays){
      b.load.visible=b.ready;
      if(b.ready){
        const f=b===loading?S(since,0,1.27):0;
        b.load.position.copy(b.route.getPointAt(f));
        b.load.scale.setScalar(1-.38*f);
      }
    }
    cargo.visible=false;
    if(outbound){
      const f=Math.min(1,u/flightTime);
      const v=route.getTangentAt(f),root=outbound.root;
      root.position.copy(route.getPointAt(f));
      root.rotation.set(Math.asin(v.y),Math.atan2(-v.x,-v.z),
        -.82*sin(f*PI*3.5)*S(f,0,.16), 'YXZ');
      root.scale.setScalar(1-.62*S(f,.02,.64));
      outbound.fold(.08*(1-S(f,0,.13)));
      // Carry the same gold load all the way to the sowing pass.
      cargo.visible=root.position.x>510;
      if(cargo.visible){
        cargo.position.copy(root.position).addScaledVector(V(0,-16,0),root.scale.x);
        cargo.scale.setScalar(.62*root.scale.x*S(root.position.x,510,752));
      }
      if(f===1){root.visible=false;root.scale.setScalar(1);outbound=null}
    }
    field.update(t);
  };
}
