import {V,T,Cuts,group,S,ivory,gold,brass,foil,ink,lamp,tau} from './craft.js';

const aqua=0x19bdd0,bronze=0xc06925;
// Brass hoops stay fixed. A roll of blue card inside the cage indicates
// the actual water level, from the skiff to each of the three cans.
export function tank(parent,origin,r,h){
  const c=new Cuts(),vessel=group(parent,origin);
  for(const y of [0,h]){
    c.disc(V(0,y,0),r+1,2,bronze,foil,r+1,12);
    c.ring(V(0,y+1,0),r,.92,gold,foil,12);
  }
  c.disc(V(0,h+1,0),r-1,.5,ink);
  for(let j=0;j<6;j++){
    const a=tau*j/6;
    c.rod(V(r*Math.cos(a),0,r*Math.sin(a)),V(r*Math.cos(a),h,r*Math.sin(a)),.86,ivory);
  }
  c.finish(vessel);
  const fill=group(vessel);
  c.disc(V(0,h*.5,0),r-.5,h,aqua,undefined,r-.5,12);
  c.disc(V(0,h,0),r-.4,1.4,0xaff9f2,lamp);c.finish(fill,false);
  return {vessel,level:f=>fill.scale.y=Math.max(.035,f)};
}

// Fold-out sampler. Its petals track the short trip from the robot's
// hand to the stigma and back. Only deploy it at a flowering plant.
export function sampler(scene){
  const probe=group(scene),c=new Cuts(),wings=[];
  c.ball(V(),6,4,5,0xefa21d,foil,8);
  c.ball(V(0,-3,0),2,3,2,ivory,lamp,6);
  c.disc(V(0,3,0),3.5,3,ink,undefined,3,7);
  c.finish(probe,false);
  for(const s of [-1,1]){
    const wing=group(probe);
    const tip=V(s*13,3,-2);
    c.quad(V(),V(5*s,4,5),tip,V(6*s,6,0),0xfff0b5);
    c.tri(V(),V(7*s,2,-6),tip,ivory);
    c.finish(wing,false);wings.push(wing);
  }
  probe.visible=false;
  return (t,base,target,age)=>{
    probe.visible=!!target;
    if(!target)return;
    const f=S(age,0,.57)*(1-S(age,1.06,1.69));
    probe.position.lerpVectors(base,target,f);
    probe.position.y+=f*(11+4*Math.sin(t*13))+73*f*(1-f);
    probe.position.x+=6*f*Math.sin(9*t);
    probe.rotation.y=.5*Math.sin(7*t);
    probe.scale.setScalar(.04+.96*S(age,0,.19)*(1-S(age,1.46,1.72)));
    wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*Math.sin(24*t)*.75);
  };
}

// A short stream of individually folded drops travels from the actual
// mouth of a spout to its receiver. It tails off when the pour ends.
export function pour(scene,size=1,arc=17){
  const c=new Cuts(),drops=[];
  for(let i=0;i<11;i++){
    const drop=group(scene);
    const tip=V(0,4,0),base=V(0,-3,0),rib=V(0,0,2.1);
    c.quad(tip,V(-2.3,0,0),base,rib,0xe1fffc,lamp);
    c.quad(tip,rib,base,V(2.4,0,0),aqua,lamp);
    c.finish(drop,false);drop.scale.setScalar(size);drop.visible=false;drops.push(drop);
  }
  return (t,a,b,rate=0)=>{
    for(const [i,g] of drops.entries()){
      const f=(i/11+2.17*t)%1;
      g.visible=rate>0&&f<rate;
      if(!g.visible)continue;
      g.position.lerpVectors(a,b,f);
      g.position.y+=4*f*(1-f)*arc;
      g.rotation.z=Math.atan2(a.x-b.x,b.y-a.y+4*arc*(1-2*f));
      g.rotation.y=.45*Math.sin(i*2);
    }
  };
}

export function wateringCan(body){
  const can=tank(body,V(0,2,18),11,14),c=new Cuts();
  const spout=V(0,17,10);
  c.rod(V(0,4,7),spout,2.9,gold,foil,2.1);
  c.rod(spout,V(0,19,12),3.6,ivory,undefined,4.6);
  for(const s of [-1,1])c.rod(V(9*s,10,0),V(14*s,10,0),2,bronze);
  c.finish(can.vessel);
  return {...can,spout:()=>can.vessel.localToWorld(V(0,20,13)),mouth:()=>can.vessel.localToWorld(V(0,16,0))};
}

// Stagger the pots across the two grass shelves. Consecutive pairs
// share a watering trip, leaving room for the worker beside each pot.
const beds=[
  [[395,1040],[523,1073],[676,1025],[644,1220],[733,1162]],[],
  [[1240,1194],[1175,1270],[981,1244],[918,1144],[1008,1150]]
];
export const soil=(bank,x,z)=>bank(x,z<=930?1+(z-786)/144:z<=1045?2+(z-930)/115:z<=1205?3+(z-1045)/160:4+(z-1205)/130);
// Stagger the faces in the fixed view as well as on the ground. Leave
// room for the mature head and the adjacent plant's soil ring.
const stemHeight=i=>[25,31,23,30,23][i];

// Protect the new flowers at full height before placing the meadow
// around them. Keep foreground leaves out of the view of their faces.
export function reserveBeds(bank,bed){
  for(const row of beds)for(const [i,[x,z]] of row.entries()){
    const p=soil(bank,x,z);
    bed.reserve(p,stemHeight(i)+3,16);
  }
}

function seed(scene,land,x,z,tint,variant){
  const p=soil(land.bank,x,z);
  const c=new Cuts(),root=group(scene,p);
  c.disc(V(0,1,0),14,4,0x774d2c,undefined,12,8);
  c.ring(V(0,3,0),12,1.3,0xd7a25f,undefined,8);c.finish(root);
  const stalk=group(root,V(0,3,0)),h=stemHeight(variant);
  c.rod(V(),V(0,h,0),1.6,0x608333,undefined,1.15);
  for(const s of [-1,1]){
    const a=V(0,3,0),b=V(13*s,19,0),m=V(6*s,11,4);
    c.quad(a,m,b,V(3*s,16,-3),0x90a526);
    c.tri(a,V(s*11,8,1),m,0x57781b);
    c.tri(b,V(s*11,8,1),m,0xd9c555);
  }
  c.finish(stalk);
  const crown=group(stalk,V(0,h,0));crown.rotation.x=.85;
  c.ball(V(),4.7,4,4.7,gold,foil,8);
  for(let j=0;j<7;j++){
    const a=tau*j/7;
    const point=(r,o,y)=>V(r*Math.sin(a)+o*Math.cos(a),y,r*Math.cos(a)-o*Math.sin(a));
    const u=point(3,0,0),v=point(13.5,0,2),rib=point(10,0,4);
    for(const s of [-1,1])c.quad(u,point(9,s*3.6,1),v,rib,tint);
  }
  c.finish(crown);
  // A successful second visit dusts the flower. On the third visit
  // the pod is ripe enough to gather and a fresh stalk can sprout.
  const pod=group(stalk,V(0,h,0));
  crown.name='Petals';pod.name='Ripe pod';
  for(let j=0;j<6;j++){
    const a=j*tau/6;
    c.ball(V(5*Math.cos(a),3,5*Math.sin(a)),3.8,6,3.8,0xff9724,foil,6);
  }
  c.ball(V(0,6,0),5,5,5,0xffe06d,lamp,6);c.finish(pod);
  let born,watered,dusted,cut=-100;
  return {needed:1,p:p.clone().add(V(0,6,0)),tip:p.clone().add(V(0,h+6,0)),
    get phase(){return born==null?'water':dusted==null?'pollinate':'collect'},
    water(t){born??=t;watered=t},
    pollinate(t){dusted??=t;watered=t},
    pick(t){cut=t;dusted=undefined;born=undefined;this.needed=1},
    update(t){
      const growth=born===undefined?1-S(t-cut,0,.95):S(t-born,0,2.7);
      // The flower folds shut before its seed pod opens on the same
      // stem. Harvesting leaves a bare stem until the next watering.
      const age=dusted==null?0:t-dusted;
      const petals=born==null?0:S(growth,.3,1)*(1-S(age,0,.74));
      const fruit=S(age,.74,1.95);
      pod.visible=fruit>0;
      pod.scale.setScalar(fruit);
      stalk.scale.setScalar(.22+.78*growth);
      crown.visible=petals>0;
      crown.scale.setScalar(petals);
      crown.rotation.z=.14*Math.sin(t*1.6+x);
      stalk.rotation.z=.077*Math.sin((t-(watered||0))*6)*(1-S(t-(watered??-10),0,2.3));
    }};
}

// Short, downturned outlets leave room for a can under each lip.
export function faucet(scene,base,x,z){
  const c=new Cuts(),at=(r,h)=>base.clone().add(V(x*r,h,z*r));
  const tip=at(26,52);
  c.line([at(10,20),at(19,25),at(19,56),at(26,56),tip],2,brass,foil);
  c.disc(tip,3,3,gold,foil);c.finish(scene);
  return tip;
}

export function meadow(scene,land,world){
  const shoulder=land.bank(856,2.96).add(V(0,2,0));
  const reservoir=tank(scene,shoulder,17,36);
  const fields=beds.map((row,id)=>row.map(([x,z],i)=>seed(scene,land,x,z,[0xff613c,0xffcb23,0xfff3de,0xe17d9f,0xa585ea][(i+id)%5],i)));
  const intake=shoulder.clone().add(V(-4,38,-10));
  const taps=[faucet(scene,shoulder,-1,0),null,faucet(scene,shoulder,.36,.933)];
  const supply=world.irrigation;
  return {
    fields,intake,taps,shoulder,
    update(t){
      reservoir.level(supply.store/8);
      for(const row of fields)for(const plant of row)plant.update(t);
    }
  };
}
