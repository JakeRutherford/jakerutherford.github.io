import {atDepth} from './portrait.js';
import {W,portraitWidth} from './dimensions.js';
import {T,mesh,V,Cuts,at,group,S,L,random,tau,ivory,gold,brass,foil,lamp,ink} from './craft.js';

const vermilion=0xe34b25,pearl=0xfff8ea,slate=0x315365;
function windFarm(scene){
  const c=new Cuts(),fans=[];
  for(const [x,y,h] of [[382,366,86],[483,373,105],[583,401,77]]){
    const tower=group(scene,at(x,y,-605));
    tower.scale.setScalar(h/90);
    c.disc(V(0,-5,0),9,28,slate,undefined,6);
    for(const s of [-1,1]){
      c.rod(V(6*s,0,0),V(0,90,0),2.6,pearl,undefined,1.1,6);
      c.tri(V(6*s,0,0),V(0,90,0),V(0,35,4),s<0?pearl:0x89afbd);
    }
    c.finish(tower);
    const hub=group(tower,V(0,90,0));
    hub.name='Yaw joint';hub.rotation.order='YXZ';
    hub.rotation.y=-.39;hub.rotation.x=-.18;
    c.rod(V(0,0,-11),V(0,0,12),4,slate,undefined,6);
    c.finish(hub);
    const rotor=group(hub,V(0,0,13));
    rotor.name='Turbine blades';
    for(let j=0;j<3;j++){
      const p=(x,y,z=0)=>V(x,y,z).applyAxisAngle(V(0,0,1),j*tau/3);
      const a=p(-1,3),b=p(-6,18),d=p(8,42),e=p(3,20,2),rib=p(-1,19,4);
      c.tri(a,b,rib,0xa4c7d3);c.tri(b,rib,d,0xe2e8df);
      c.tri(a,rib,e,pearl);c.tri(e,rib,d,pearl);
      c.tri(d,p(3,33,1),p(6,33,1),vermilion);
      c.line([a,b,d],.68,ivory);
    }
    c.rod(V(),V(0,0,4),5,gold,foil,3);
    c.ball(V(0,0,5),2.3,2.3,2.3,ivory);
    c.finish(rotor);
    fans.push({rotor,hub,x,y:y-h*.949,angle:x,speed:1});
  }
  return (t,p,dt)=>{
    for(const a of fans){
      const dx=p?p.x-a.x:0,dy=p?p.y-a.y:0;
      const breeze=p?1-S(Math.hypot(dx,dy),24,139):0;
      const turn=1-Math.exp(-dt*5.5);
      a.hub.rotation.y+=(-.39+breeze*(.29+.94*Math.tanh(dx/54))-a.hub.rotation.y)*turn;
      a.hub.rotation.x+=(-.18+.22*breeze*Math.tanh(dy/46)-a.hub.rotation.x)*turn;
      a.speed+=(1+(2.53*1.3-1)*breeze+.12*Math.sin(t*.56+a.x)-a.speed)*(1-Math.exp(-dt*2.6));
      a.angle-=dt*a.speed*(.57+.12*Math.cos(a.x));
      a.rotor.rotation.z=a.angle;
    }
  };
}

function spaceport(scene,actions,world){
  const base=group(scene,at(879,482,-601)),c=new Cuts(),rnd=random(87);
  // The launch lift drops back into the ridge. A new vehicle rises out
  // of the same bay after the paper exhaust has cleared.
  c.disc(V(0,-1,0),37,10,0x53717c,undefined,29,12);
  c.disc(V(0,-22,0),32,38,0x78939f,undefined,26,12);
  for(let i=0;i<10;i++){
    const a=tau*i/10;
    c.rod(V(32*Math.cos(a),-43,32*Math.sin(a)),V(24*Math.cos(a),-3,24*Math.sin(a)),2.3,ivory);
  }
  c.disc(V(0,5,0),28,3,ivory);
  c.ring(V(0,7,0),19,1.4,gold,foil);
  c.disc(V(0,7,0),12,1,ink);
  for(const x of [-23,-16]){
    c.rod(V(x,3,-4),V(x,66,-4),1.45,slate);
    for(let j=0;j<6;j++){
      c.rod(V(-23,j*10+6,-4),V(-16,j*10+14,-4),.94,brass);
      c.box(V(-19,j*10+6,-4),9,1.35,6,pearl);
    }
  }
  c.rod(V(-20,65,-4),V(-20,78,-4),.86,slate);
  c.box(V(-19,66,-4),12,4,8,vermilion);
  c.finish(base);
  const beacon=group(base,V(-20,78,-4));
  c.ball(V(),2.4,2.4,2.4,0xff4a14,lamp);c.finish(beacon);
  const arm=group(base,V(-16,52,-4));
  c.box(V(7,0,0),15,2.7,3,ivory);c.finish(arm);
  const rocket=group(base);
  rocket.name="Launch vehicle";
  c.disc(V(0,26,0),8,40,pearl,undefined,7,10);
  c.disc(V(0,47,0),7,7,slate,undefined,6.9,10);
  c.disc(V(0,55,0),6.9,10,pearl,undefined,3,10);
  c.disc(V(0,62,0),3,5,vermilion,undefined,.1,8);
  c.disc(V(0,5,0),7,7,ink,undefined,5);
  c.disc(V(0,15,0),8.4,6,vermilion);
  for(const s of [-1,1]){
    c.tri(V(5*s,4,0),V(6*s,25,0),V(16*s,1,0),vermilion);
    c.disc(V(10*s,15,0),3.1,27,0xed9731,undefined,2.6,7);
    c.disc(V(10*s,30,0),2.7,5,pearl,undefined,0,7);
  }
  c.finish(rocket);
  const jet=group(rocket);
  c.disc(V(0,-14,0),.6,32,0xff8a25,lamp,7,6);
  c.disc(V(0,-6,3),.5,20,0xffef9b,lamp,6,6);
  c.finish(jet);
  // A concertina of paper unfolds behind the launch. The base rolls up
  // behind it, keeping the trail attached until it clears the canvas.
  const ribbon=group(base,V(0,9,0));
  for(let i=0;i<21;i++){
    const fold=(j,u)=>V((.86-j*.023)*u+(j%2?1:-1)+.019*j,j/21,j%2?1:3);
    for(const s of [-1,1])c.quad(fold(i,0),fold(i,6*s),fold(i+1,6*s),fold(i+1,0),s<0?0xebdad0:0xfff6e6,lamp);
  }
  c.finish(ribbon,false);
  const paperClouds=[];
  for(let i=0;i<32;i++){
    const curl=group(base),r=5+10*rnd(),factor=(i%2?1:-1)*rnd();
    for(let j=0;j<5;j++){
      const a=tau*j/5;
      c.ball(V(r*.58*Math.cos(a),r*.43*Math.sin(a),rnd()*4),r*.75,r*.71,r*.75,
        j%2?0xfff2d4:0xd8dedd,undefined,6);
    }
    c.finish(curl,false);
    paperClouds.push({curl,factor,delay:.12*i,i});
  }
  let start=-30,next=15;
  const launch=t=>{if(t-start>=9.7){start=t;next=t+43}else if(t-start>4.5)next=start+9.71};
  actions.push({name:'Ridge beacon',z:-601,x:869,y:444,w:76,h:93,run:launch});
  return t=>{
    if(t>next)launch(t);
    // Clear the top of the actual sky before resetting the pad. The
    // portrait lens and a wrapped introduction both lengthen the climb.
    const age=t-start,u=Math.max(age-.86,0);
    const extra=Math.max(0,(565-(world.skyTop??0))/.949-1490);
    const rise=42*u*u+4*u+extra*S(u,3.5,5.9);
    const load=S(age,7.7,9.64);
    const move=age<6.85;
    const climb=move?rise:-69*(1-load);
    rocket.position.set(move?rise*.019:0,8+climb,-1);
    rocket.visible=age<6.85||load>0;
    rocket.scale.setScalar(move?1-.36*S(rise,150,810):load);
    if(!move)rocket.position.y=8;
    jet.visible=age>.45&&move;
    jet.scale.y=(.92+.13*Math.sin(t*31))*S(age,.45,1.24);
    arm.rotation.z=(S(age,.03,.75)-S(age,9.14,9.7))*1.63;
    beacon.scale.setScalar(1+.34*Math.cos(t*5.8));
    const lower=rise*S(age,3.28,5.75);
    ribbon.position.set(.019*lower,9+lower,-5);
    ribbon.scale.y=Math.max(0,rise-lower-6);
    ribbon.visible=age>1.18&&age<5.75;
    world.launchTime=age;
    world.launch=age<5.9?{x:879+rise*.019,y:437-.95*rise}:null;
    for(const {curl,factor,delay,i} of paperClouds){
      const k=age-.52-delay,d=Math.max(0,delay-.42);
      curl.visible=k>0&&k<2.45;
      if(!curl.visible)continue;
      const h=42*d*d;
      const width=1-S(h,0,152);
      curl.position.set(factor*(6+width*(14+27*k))+h*.019+6*k,8+h+6*k,5+i*.41);
      curl.rotation.z=factor*k*.55;
      curl.scale.setScalar((.53+width*.56)*S(k,0,.37)*(1-S(k,.73,2.45)));
    }
  };
}

// Folded lifting bodies. The canards and nacelles sit on opposite sides
// of the centre crease, banking with the ship as it follows its corridor.
function liner(scene,trim){
  const g=group(scene),c=new Cuts();
  const bow=V(65,1,0),stern=V(-47,1,0),keel=V(0,-10,0),spine=V(4,11,0);
  for(const s of [-1,1]){
    const cheek=V(18,1,15*s),tail=V(-35,1,13*s),tip=V(-54,8,47*s),fold=V(-21,6,23*s);
    c.tri(bow,cheek,spine,pearl);c.tri(cheek,spine,tail,0xffedce);
    c.tri(stern,tail,spine,trim);
    c.tri(keel,tail,stern,slate);c.tri(keel,tail,cheek,0x5c7888);
    c.tri(keel,cheek,bow,0xc4d6d9);
    c.line([stern,tail,cheek,bow],1.24,trim);
    c.tri(V(5,11,0),V(24,3,14*s),V(50,4,0),0x183649);
    c.tri(cheek,fold,tip,pearl);c.tri(tail,fold,tip,0xe1b982);
    c.tri(cheek,tail,fold,ivory);
    c.tri(tip,V(-37,6,s*36),V(-62,20,s*48),trim);
    c.rod(V(-46,2,s*17),V(-17,2,s*17),5.4,slate,undefined,3.1);
    c.rod(V(-48,2,s*17),V(-46,2,s*17),4.4,gold,foil);
    c.rod(V(-50,2,s*17),V(-48,2,s*17),3.2,0xfff4ba,lamp);
    for(let j=0;j<6;j++)c.box(V(-23+6*j,3,s*(13.9+j*.24)),3.5,1.76,1.67,0x1a485b);
  }
  c.finish(g,false);return g;
}
// Sample each engine in world space. A strip stays in the air after
// a turn, and even after its aircraft leaves the opposite edge.
function contrail(scene,mat,life,width,opacity){
  const n=88,geo=new T.BufferGeometry(),indices=[],samples=[];
  const positions=new T.BufferAttribute(new Float32Array(n*6),3);
  const tints=new T.BufferAttribute(new Float32Array(n*8),4);
  for(let i=1;i<n;i++){
    const k=i*2;indices.push(k-2,k-1,k,k,k-1,k+1);
  }
  geo.setAttribute('position',positions);geo.setAttribute('color',tints);geo.setIndex(indices);
  const strip=mesh(scene,geo,mat,false);
  strip.frustumCulled=false;strip.visible=false;
  strip.name='Contrail';
  return (t,p)=>{
    strip.visible=!!p;
    if(!p){samples.length=0;return}
    // A breakpoint change moves the flight corridor in one frame.
    if(samples.length&&Math.abs(samples[0].p.y-p.y)>150)samples.length=0;
    // Store the wrap immediately, even between normal samples, so a
    // trail cannot draw across the whole sky for a single frame.
    if(!samples.length||Math.abs(p.x-samples[0].p.x)>500||t-samples[0].t>=life/(n-3)){
      samples.unshift({p:p.clone(),t});if(samples.length>=n)samples.pop();
    }
    for(let i=0;i<=samples.length;i++){
      const v=i?samples[i-1].p:p,age=i?(t-samples[i-1].t)/life:0;
      const end=i>1&&Math.abs(samples[i-2].p.x-v.x)>500;
      const a=opacity*(1-S(age,.03,1))*(end?0:1);
      const w=width*(.65+age*1.23),y=v.y+age*(4+2*Math.sin(v.x*.035));
      positions.setXYZ(2*i,v.x,y-w,v.z);
      positions.setXYZ(2*i+1,v.x,y+w,v.z);
      for(let j=0;j<2;j++){
        tints.setXYZW(2*i+j,1,.99,.94,a);
        if(end)tints.setW(2*i-2+j,0);
      }
    }
    geo.setDrawRange(0,samples.length*6);
    positions.needsUpdate=tints.needsUpdate=true;
  };
}

function cirrus(scene){
  const layers=[],c=new Cuts(),rnd=random(779);
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,opacity:0,depthWrite:false});
  mat.forceSinglePass=true;
  // Scalloped paper cut-outs with a second, cooler fold along the foot.
  for(const [x,y,w,h] of [[240,209,262,23],[581,231,156,11],[1523,172,301,26],[1721,216,156,14],[793,141,176,12],[-335,171,272,21],[2250,112,232,13],[2580,148,190,16],[-821,211,347,24]]){
    const cloud=group(scene,at(x,y,-1510));
    cloud.name='Cirrus';cloud.visible=false;
    let last;
    const peaks=Array.from({length:7},(_,i)=>[(i+1)/8,(.22+.78*rnd())*(1-.17*Math.abs(i-3)),.12+.13*rnd()]);
    for(let i=0;i<=90;i++){
      const f=i/90,u=w*(f-.5),size=Math.sin(Math.PI*f);
      const rise=Math.max(...peaks.map(([a,b,r])=>b*Math.sqrt(Math.max(0,1-((f-a)/r)**2))));
      const a=V(u,1.34*h*rise*S(f,0,.16)*(1-S(f,.84,1))+.07*h*size,0),b=V(u,h*.1*size,3*size),d=V(u,-.19*h*size,0);
      if(last){
        c.quad(last.a,a,b,last.b,0xfffcf2,mat);c.quad(last.b,b,d,last.d,0xcde4eb,mat);
      }
      last={a,b,d};
    }
    c.finish(cloud,false);layers.push({cloud,x,v:1.15+1.4*rnd()});
  }
  return t=>{
    if(t<=.55)return;
    mat.opacity=.47*S(t,.55,4.8);
    for(const a of layers){
      a.cloud.visible=true;
      a.cloud.position.x=(a.x+1250+t*a.v)%4200-1250;
    }
  };
}

export function sky(scene,actions,world){
  const turbines=windFarm(scene),launch=spaceport(scene,actions,world),clouds=cirrus(scene);
  // Count time spent actually animating the surface. A slow boot, a
  // hidden tab or a reduced-motion still can't advance the first flyby.
  let airTime=0;
  const vapour=new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,
    depthWrite:false,toneMapped:false});
  vapour.forceSinglePass=true;
  const prototypes=[liner(scene,vermilion),liner(scene,0x2b7b86)];
  const fleet=[
    [.65,24,170,.84,-245,1],[2.7,33,138,.54,-614,-1],[4.15,33,148,.39,-652,-1],
    [6.8,67,201,.185,-1140,1],[1.4,82,128,.13,-1260,-1],[11,94,177,.115,-1190,1]
  ].map(([delay,duration,height,size,z,dir],i)=>{
    const trails=i===0?[-17,17]:[0],life=i>2?13:6.2;
    // A wing cut is shared by every aircraft in the same livery.
    const ship=i<2?prototypes[i]:prototypes[i%2].clone();
    if(i>=2)scene.add(ship);
    ship.name='Airliner '+(i+1);
    ship.visible=false;
    ship.rotation.order='YXZ';
    return {ship,delay,duration,height,size,z,dir,life,phase:null,dodge:0,
      jets:trails.map(offset=>({offset,draw:contrail(scene,vapour,life,i>2?.76:1.15,i>2?.69:.84)}))};
  });
  // The phone's perspective lens sees farther across the distant lanes.
  // Start the whole craft beyond its own edge, including the wing tips.
  function boundary(v,side){
    const width=world.skyWidth??(world.portrait?portraitWidth:W);
    const x=(W+side*width)/2;
    const edge=world.portrait?atDepth({x,y:0},v.z-56).x:x;
    return edge+side*(78*v.size+4);
  }
  return (t,p,dt)=>{
    airTime+=dt;
    turbines(t,p,dt);launch(t);clouds(airTime);
    for(const [i,v] of fleet.entries()){
      if(airTime<v.delay)continue;
      if(v.phase===null){
        v.phase=.5+(boundary(v,-v.dir)-835)*v.dir/2240;
      }
      v.phase+=dt/v.duration;
      if(v.phase>=1.43)v.phase-=1.86;
      const f=v.phase,x=835+v.dir*(f-.5)*2240;
      // Once the last wisp has cleared the view, skip the engine samples
      // and GPU uploads until the next pass.
      // A wide camera can see the end of a trail after its aircraft
      // has wrapped, so count that remaining distance across the seam.
      const before=(x-boundary(v,-v.dir))*v.dir<0;
      const beyond=(x-boundary(v,v.dir))*v.dir+(before?1.86*2240:0);
      if(beyond>2240*v.life/v.duration){
        if(v.ship.visible)for(const jet of v.jets)jet.draw(airTime,null);
        v.ship.visible=false;
        continue;
      }
      v.ship.visible=true;
      const z=v.z+56*Math.sin(tau*f);
      const r=v.height-(world.portrait&&i<3?185:0)+(i?8:14)*Math.cos(f*tau+.7)-24*(1-S(Math.abs(x-1326),38,196));
      // Predict the crossing. Keep forward speed throughout the bank
      // and turn in depth as the launch passes the flight level.
      const ahead=(886-x)*v.dir,eta=ahead*v.duration/2240;
      if(i<3&&ahead>0&&world.launchTime+eta>2.36&&world.launchTime+eta<5.25&&world.launchTime<5){
        v.dodge=1;
      }
      if(ahead< -214||ahead>500)v.dodge=0;
      const detour=v.dodge*(1-S(Math.abs(ahead),12,210));
      v.bank=L(v.bank||0,detour,1-Math.exp(-dt*5));
      const deflect=i?-1:1;
      v.ship.position.copy(at(x,r+deflect*(i?39:57)*v.bank,z+deflect*152*v.bank));
      v.ship.rotation.set(.27*Math.sin(tau*f)+deflect*.91*v.bank,i===0||v.dir===1?-.15:Math.PI+.2,
        .088*Math.sin(tau*f+.7)-deflect*.39*Math.sin(ahead*.016)*v.bank);
      v.ship.scale.setScalar(v.size*(.89+.18*Math.sin(f*Math.PI)));
      for(const jet of v.jets)jet.draw(airTime,v.ship.localToWorld(V(-50,2,jet.offset)));
    }
  };
}
