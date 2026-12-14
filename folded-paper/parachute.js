import {T,V,Cuts,group,ivory,gold,foil,S,L,tau} from './craft.js';

const {sin,cos,PI}=Math;
const forward=new T.Quaternion().setFromAxisAngle(V(0,1,0),PI);
const seat=V(0,2,12);

// Twelve pleated panels with a scalloped skirt, a vent and paired risers.
// Keep the folded bundle behind the helmet until the lines pull taut.
function parachute(root){
  const c=new Cuts(),pack=group(root,V(0,36,-15)),silk=group(pack);
  pack.name='Paper parachute';
  const polar=(a,r,y)=>V(r*cos(a),y,r*sin(a));
  for(let i=0;i<12;i++){
    const a=i*tau/12,b=(i+1)*tau/12,m=(a+b)/2;
    const colour=i%2?0xfff4d5:0xf36723;
    for(const edge of [a,b]){
      const rim=polar(edge,47,54),tip=polar(m,52,50);
      const crease=polar(edge,36,75),peak=polar(m,38,80);
      c.quad(polar(edge,5,85),crease,peak,polar(m,5,87),colour);
      c.quad(crease,rim,tip,peak,colour);
      c.quad(rim,tip,polar(m,52,46),polar(edge,47,50),0x12717a);
      c.rod(rim,tip,.64,gold,foil,.64,4);
    }
    if(i%3!==0){
      const shoulder=V(Math.sign(cos(a))*9,0,0);
      c.rod(shoulder,polar(a,47,50),.66,ivory,undefined,.5,4);
    }
  }
  c.finish(silk);
  return {pack,open(amount){
    pack.visible=amount>0;
    pack.position.z=-24+23*amount;
    silk.scale.set(.05+.95*amount,Math.sqrt(amount),.05+.95*amount);
  }};
}

// The rider stays in the surface scene for picking. Copy the wing's
// complete transform, including its bank and its diminishing scale.
export function boardFlight(b,plane,t){
  const {root,body,head,legs,arms}=b;
  const f=S(t-b.begin,0,.38);
  root.position.lerpVectors(b.from,plane.root.localToWorld(seat.clone()),f);
  root.position.y+=42*sin(PI*f);
  root.scale.setScalar(L(1,plane.root.scale.x,f));
  root.quaternion.copy(plane.root.quaternion).multiply(forward);
  body.position.y=22-7*f;
  body.rotation.x=.21*f;
  head.rotation.y=.38*sin(4*(t-b.begin));
  for(const [i,s] of [-1,1].entries()){
    legs[i].rotation.set(-.86*f,0,s*.22);
    arms[i].rotation.set(-.45,0,s*(1.45+.24*sin(6*t+i)));
  }
  if(plane.jumpDue(t)){
    plane.release(b);
    b.mode='parachute';
    b.begin=t;
    b.from=root.position.clone();
    b.departure=root.quaternion.clone();
    b.size=root.scale.x;
    b.rig.chute??=parachute(root);
  }
}

const glideTime=4.8;
export function descend(b,t){
  const {root,body,head,arms,legs,target,from}=b;
  const age=t-b.begin,f=S(age,0,glideTime),turn=S(age,0,.72);
  const open=S(age,.24,.77)*(1-S(age,4.32,4.76));
  const swing=sin(3.8*age)*open;
  // Carry the aircraft's momentum into the jump, then turn downwind
  // towards open water. The last few metres are a short feet-first drop.
  root.position.lerpVectors(from,target,f);
  root.position.x-=Math.min(82,from.x*.25)*(1-Math.exp(-4*age))*(1-S(age,.65,3.9));
  root.position.x+=12*swing;
  root.position.y=L(from.y,10,Math.max(0,(age-.48)/4.32))
    +35*sin(PI*S(age,0,1.25))+4*swing-30*S(age,4.52,glideTime);
  root.scale.setScalar(L(b.size,1,S(age,.18,4.38)));
  root.rotation.set(0,Math.sign(target.x-from.x)*.38*open+.21*swing,.18*swing,'YXZ');
  root.quaternion.slerp(b.departure,1-turn);
  body.position.y=15+7*turn;
  body.rotation.x=.21*(1-turn);
  head.rotation.y=.38*sin(3*age)*open;
  b.rig.chute.open(open);
  for(const [i,s] of [-1,1].entries()){
    arms[i].rotation.set(-.45*(1-turn),0,s*(1.45+1.17*open));
    legs[i].rotation.set(-.86*(1-turn)+s*.43*sin(7*age)*open,0,s*.22);
  }
  return age>=glideTime;
}

// A short crown of folded spray at the point of impact. It stays on the
// water while the swimmer's normal wake follows the robot to the ladder.
export function splash(scene){
  const crown=group(scene),wash=group(scene),c=new Cuts();
  let start=-10;
  for(let i=0;i<11;i++){
    const a=tau*i/11;
    const point=(r,h,w=0)=>V(r*cos(a)-w*sin(a),h,r*sin(a)+w*cos(a));
    const peak=point(25+7*sin(i*8),21+10*cos(i*13),3);
    c.tri(point(10,0,-6),point(19,3),peak,0x93dcde);
    c.tri(point(19,3),point(12,0,5),peak,0xf9f7e7);
  }
  c.finish(crown,false);
  const rim=(a,r)=>V(cos(a)*r,0,sin(a)*r);
  for(let i=0;i<18;i++){
    const a=i*tau/18,b=a+tau/18;
    c.tri(rim(a,36),rim(b,36),rim(a,31),ivory);
  }
  c.finish(wash,false);
  return (t,at)=>{
    if(at){
      start=t;
      crown.position.copy(at).setY(1);
      wash.position.copy(at).setY(1.5);
    }
    const u=t-start;
    crown.visible=u<.48;
    wash.visible=u<.76;
    if(crown.visible){
      const r=.55+S(u,0,.48)*.9;
      crown.scale.set(r,sin(PI*u/.48),r);
    }
    if(wash.visible)wash.scale.setScalar(.35+.98*S(u,0,.76));
  };
}
