import {V,T,Cuts,S,group,colour,ivory,gold,brass,foil,lamp,ink,at,row,tau,dye,random} from './craft.js';
import {rosette} from './planting.js';
const {sin,cos}=Math;
const wood=0x7d4226,trim=0xebbb71,slate=0x9a8f80;
const glass=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.113,side:T.DoubleSide,depthWrite:false});

function chalet(scene,p,yaw,size){
  const house=group(scene,p);house.scale.set(size*1.09,size*.9,size*.87);house.rotation.y=yaw;
  house.rotation.x=-.105;
  const c=new Cuts();
  c.box(V(0,-6,0),80,31,55,0xb1966b);
  c.box(V(0,14,0),78,23,54,0xffecbe);
  c.box(V(0,32,0),81,22,56,wood);
  for(const sign of [-1,1]){
    c.tri(V(-41,42,sign*28),V(41,42,sign*28),V(0,67,sign*28),wood);
    c.quad(V(0,68,-38),V(0,68,38),V(50*sign,39,38),V(50*sign,39,-38),slate);
    c.line([V(0,68,38),V(50*sign,39,38),V(50*sign,39,-38)],2.1,trim);
    for(let j=0;j<7;j++)c.line([V(0,68,34-j*11),V(50*sign,39,34-j*11)],.57,0x717476);
    for(let j=-1;j<=1;j++){
      c.box(V(40*sign,30,j*17),2,12,10,trim);
      c.box(V(41*sign,30,j*17),1,9,7,0xffce63,lamp);
    }
  }
  c.box(V(-23,58,-14),9,32,9,ivory);c.box(V(-23,74,-14),12,3,12,slate);
  c.box(V(0,23,31),86,4,12,trim);
  c.box(V(0,29,38),87,2,2,wood);
  for(let j=-8;j<=8;j++)c.box(V(j*5,26,38),2,6,2,wood);
  for(let j=-1;j<=1;j++)for(const y of [12,34,49]){
    if(y===49&&j)continue;
    const x=j*23,z=y===12?28:29;
    if(!j&&y===12){c.box(V(0,10,28),12,20,2,wood);continue}
    c.box(V(x,y,z),12,13,2,y===12?wood:trim);
    c.box(V(x,y,z+1),8,9,2,0xffcf64,lamp);
    c.box(V(x,y,z+2),1,10,1,wood);
  }
  for(let j=-2;j<=2;j++){
    c.box(V(j*18,11,29),1.8,26,2,wood);
    c.box(V(j*18,6,29),3,5,2,trim);
  }
  for(const side of [-1,1]){
    for(let j=0;j<4;j++)c.box(V(41*side,13,-23+j*15),1.8,21,1.4,wood);
    c.line([V(0,65,37),V(49*side,37,37)],1.8,wood);
  }
  c.box(V(0,-1,0),96,6,69,0xa19c94);
  // Low window boxes under the balcony.
  c.box(V(18,1,36),45,4,8,0x824721);
  for(let i=0;i<18;i++){
    const p=V(2.5*i,4+2*sin(i*71)**2,37+sin(2*i));
    c.rod(p.clone().add(V(0,-4,0)),p,2.3,0x59732e,undefined,1.45,4);
    c.ball(p,1.52,1.8,1.6,i%4?0xf29d77:0xffedaa,undefined,5);
  }
  c.finish(house);
}
// The base is viewed from just below the level of the turntable. A cut
// through the outer masonry exposes a second, illuminated window drum.
function observatory(scene,actions){
  const base=group(scene,at(1326,270,-405)),c=new Cuts();
  base.rotation.x=-.408;
  c.disc(V(0,-50,0),69,27,0xbfa98b,undefined,66,64);
  c.disc(V(0,-23,0),62,28,0x97501b,lamp,62,64);
  const radial=(a,y,r)=>V(r*sin(a),y,r*cos(a));
  const count=16,pitch=tau/count;
  for(let i=0;i<count;i++){
    const origin=i*pitch-.113;
    const loc=(u,y,r=66)=>radial(origin+u/66,y,r);
    // Recess, voussoirs and a divided amber pane in each real opening.
    const arch=[[-5.7,-42],...Array.from({length:13},(_,i)=>[-5.7*cos(i*tau/24),-24+5.7*sin(i*tau/24)]),[5.7,-42]];
    for(let j=1;j<arch.length;j++){
      const [a,b]=arch[j-1],[d,e]=arch[j];
      const from=loc(a,b),to=loc(d,e);
      c.quad(from,to,loc(d,e,61),loc(a,b,61),0x995728);
      c.quad(from,to,loc(d,-7),loc(a,-7),0xecd9be);
      c.line([from,to],.62,0xa0663b);
      c.quad(loc(a,b,62.3),loc(d,e,62.3),loc(d,-43,62.3),loc(a,-43,62.3),(i+1)%16>2?0xbf6212:0xffb02e,lamp);
    }
    for(const x of [5.7,13]){
      const next=x===13?pitch*66-5.7:13;
      c.quad(loc(x,-43),loc(next,-43),loc(next,-7),loc(x,-7),0xe1cbb1);
    }
    c.line([loc(0,-39,62.7),loc(0,-18,62.7)],.65,0xffdd89,lamp);
    c.line([loc(-5,-25,63),loc(5,-25,63)],.46,0xffdb7e,lamp);
    c.line([loc(12,-42),loc(12,-7)],.41,0xb19478);
    c.ball(loc(0,-11,66.5),1.55,1.55,1.55,gold,foil,7);
  }
  for(const [h,r,d,k] of [[-9,67,2,0x775439],[-5.5,68,5.5,0xd3b795],[-2,71,2,0x744121],[0,71.5,2.5,0xeab172]]){
    c.disc(V(0,h,0),r,d,k,undefined,r,64);
  }
  c.finish(base);
  const dome=group(base),shells=[];
  c.disc(V(),66,1,0x2e2019);
  c.geo(new T.SphereGeometry(62,40,20,0,Math.PI,0,Math.PI/2).rotateY(Math.PI),V(),0x1b1717);
  const mount=V(-16,9,32);
  for(const side of [-1,1]){
    const foot=V(-18,0,32+side*10);
    c.rod(foot,mount.clone().add(V(-6,10,side*9)),3.3,0x784828,foil);
    c.line([foot.clone().add(V(-6,0,1)),foot.clone().add(V(-9,17,0)),mount.clone().add(V(5,4,side*10))],1.1,0xecac53,foil);
    c.rod(mount,mount.clone().add(V(0,0,side*12)),7.8,brass,foil);
  }
  c.finish(dome);
  for(const side of [-1,1]){
    const half=group(dome);
    // Cut each half into gores. The leading edge curves in at the crown
    // and flares out at the sill. Roll a bead along the exposed edge.
    const arch=(a,j,inner=0)=>{
      const t=j*tau/88;
      const radius=cos(t);
      return V(side*((61-inner)*radius*sin(a)+8), (65-inner)*sin(t),(67-inner)*radius*cos(a));
    };
    for(let i=0;i<44;i++){
      const meridian=step=>Array.from({length:23},(_,j)=>arch(.43+step*.0615,j));
      const m=meridian(i),n=meridian(i+1);
      for(let j=0;j<22;j++){
        const k=side<0?(i<8?0xd58f58:0xe6a278):(i<8?0xde9762:0xcc8565);
        const tone=(a,b)=>dye(arch(.43+a*.0615,b),k,(.66+.41*sin(b*.107))*(1+.22*cos((a%10)*.49)));
        c.quad(tone(i,j),tone(i,j+1),tone(i+1,j+1),tone(i+1,j),k,foil);
        if(!i)c.quad(m[j],m[j+1],arch(.43,j+1,4),arch(.43,j,4),0x743911);
      }
      if(i%10===0)c.line(m,i?.69:1.7,i?0xffd597:0xfec061,foil);
      if(!i)c.line(m.map(p=>p.clone().add(V(-side*.71,.32,1.18))),.56,0xffe098,lamp);
      c.line([m[0],n[0]],1,0xffcd72,foil);
    }
    c.finish(half);shells.push({half,side});
  }
  const telescope=group(dome,mount);
  // A splayed white optical tube in a fork mount. The objective is
  // made from nested rings of blue stock, including two cut reflections.
  for(const [lo,hi,r,end,k] of [[-12,0,8,9,ink],[0,7,10,10,brass],[7,36,9.5,12,0xfff4d8],
    [15,18,10.6,10.9,0x286078],[32,35,12,12.8,gold],[36,55,12.4,16.7,0xfff9e9],
    [55,60,17,17,0x163650],[60,61,17.3,17.3,gold]]){
    c.rod(V(0,0,lo),V(0,0,hi),r,k,k===gold?foil:undefined,end,32);
  }
  c.geo(new T.TorusGeometry(15.4,1.6,8,36),V(0,0,61.4),0xffdf95,foil);
  c.ball(V(0,0,61),14,14,3.7,0x155882,foil,24);
  c.ball(V(-2,1,62),11,11,3.25,0x38a5c2,foil,24);
  c.ball(V(-4,5,65),5,2.1,.8,0xf4fffa,lamp,12);
  c.ball(V(6,-6,64),1.9,1.9,1,0xa4e7fe,lamp);
  for(const z of [15,28])c.rod(V(-8,5,z),V(-12,12,z),1.35,gold);
  c.rod(V(-12,12,11),V(-12,12,34),3,ivory,undefined,4);
  c.rod(V(-12,12,34),V(-12,12,36),4,0x1c495b);
  c.finish(telescope);
  let watch=false,aim=0,alt=0;
  actions.push({name:'Observatory',z:-405,x:1326,y:254,w:154,h:119,run(){watch=!watch}});
  return (t,p,dt)=>{
    const near=p?1-S(Math.hypot(p.x-1326,p.y-251),46,162):0;
    const turn=near*(p?.x-1326||0)*.0042;
    const ease=1-Math.exp(-dt*3.4);
    aim+=(turn+(watch?-.24:0)-aim)*ease;
    alt+=((watch?.34:0)-alt)*ease;
    dome.rotation.y=aim-.041;
    telescope.rotation.set(-.595-alt+.016*sin(t*.74),.527,0,'YXZ');
    for(const {half,side} of shells)half.position.x=side*(4+near*1.4+alt*7);
  };
}

// A skewed footprint follows the contour of the outcrop. u runs from the
// far bay to the gable, v crosses the span and h rises from the deck.
function greenhouse(scene){
  const c=new Cuts(),rnd=random(779),g=group(scene);
  const P=(u,v,h)=>at(1411+105*u+141*v,462-12*u-24*v-h,94+102*u-128*v);
  const roofGlass=glass.clone();roofGlass.opacity=.39;
  const frame=0xbe8747,edge=0xffdf98;
  const beam=(p,q,width=1.5)=>{
    c.rod(p,q,width,frame,foil,width,7);
    const lip=V(-.45*width,.68*width,.58*width);
    c.line([p.clone().add(lip),q.clone().add(lip)],width*.34,edge,lamp);
  };
  // A stack of folded flanges, each with a dark reveal beneath it.
  for(const [h,k] of [[-6,0x673916],[-3,0xb37935],[0,0xa5822d]]){
    c.quad(P(0,0,h),P(0,1,h),P(1,1,h),P(1,0,h),k);
    for(const [a,b,d,e] of [[0,0,1,0],[1,0,1,1],[0,1,1,1],[0,0,0,1]]){
      c.quad(P(a,b,h),P(d,e,h),P(d,e,h+3),P(a,b,h+3),k);
      if(h===0)beam(P(a,b,h+2),P(d,e,h+2),2.1);
    }
  }
  // The four paired brackets have solid webs and taper into the rock.
  for(let i=0;i<4;i++){
    const x=1464+23*i;
    const foot=at(x,502-i*.55,57);
    const block=at(x,500-i*.55,53);
    c.box(block,7,8,12,0x58412a);
    c.rod(block,foot.clone().add(V(0,0,4)),2.7,0xad7339,foil);
    for(const side of [-1,1]){
      const u=.13+i*.26+(side>0?.48:0);
      const lip=P(Math.min(1,u),Math.max(0,u-1)*.86,-5);
      const rear=at(x,460-i*4,2);
      const bend=new T.QuadraticBezierCurve3(foot,at(x+side*5,469,90+14*i),lip);
      let prev=foot;
      for(let j=1;j<=14;j++){
        const p=bend.getPoint(j/14),inset=V(4,-.4,-5);
        c.tri(prev,p,rear,side>0?0x815128:0x663f22);
        c.quad(prev,p,p.clone().add(inset),prev.clone().add(inset),0x9b5b24);
        c.line([prev,p],1.27,0xe4ae54,foil);prev=p;
      }
    }
  }
  // Glazed vault with a shallow ridge and an asymmetrical projecting eave.
  const profile=[[0,3],[0,53],[.014,60],[.045,65],[.26,81],[.48,99],[.52,101],[.56,101],[.61,99],[.8,82],[.97,66],[1,61],[1,3]];
  const rib=u=>profile.map(([v,y])=>P(u,v,y-3*(1-u)));
  const bays=[0,.212,.442,.72,1];
  for(let i=0;i<bays.length;i++){
    const arc=rib(bays[i]);
    for(let j=1;j<arc.length;j++){
      beam(arc[j-1],arc[j],i===4?2.38:1.48);
      if(i>0){
        const last=rib(bays[i-1]),roof=j>1&&j<12;
        const pane=roof?0xf1f6ff:0xfff1d1;
        c.quad(last[j-1],arc[j-1],arc[j],last[j],pane,roof?roofGlass:glass);
        if(roof&&j<=7){
          const a=arc[j-1].clone().lerp(last[j-1],.62),b=arc[j].clone().lerp(last[j],.62);
          c.quad(a,b,b.clone().lerp(last[j],.23),a.clone().lerp(last[j-1],.56),0xffffff,roofGlass);
        }
      }
      if(!i||i===4)c.tri(arc[j-1],arc[j],P(bays[i],.5,5),0xdde9dc,glass);
    }
  }
  for(const k of [1,4,6,9,11])beam(rib(0)[k],rib(1)[k]);
  for(const u of [0,1]){
    for(const v of [.24,.46,.67,.89]){
      beam(P(u,v,3),P(u,v,64+72*Math.min(v,1-v)),1.76);
    }
    beam(P(u,0,56),P(u,1,60),1.75);
    beam(P(u,.24,57),P(u,.53,100),1.25);
    beam(P(u,.78,59),P(u,.53,100),1.25);
  }
  for(const part of c.finish(g))if(part.material.transparent)part.castShadow=false;
  // The deck spans 146 by 190 units. Leave a strip clear of the
  // window mullions, and keep the taller fronds under the ridge.
  for(let i=0;i<6;i++)for(let j=0;j<8;j++){
    const u=(i+.5)/6,v=(j+.5)/8;
    const h=27+13*rnd()+18*Math.sin(v*Math.PI);
    rosette(c,P(u,v,1.9),10.4,h,rnd()*tau);
  }
  c.finish(g);
}

export function village(scene,land,actions){
  for(const [x,t,yaw,size] of [[733,3.61,.396,1.19],[460,3.19,.42,.84],[687,1.46,.52,.69],[609,4.12,.46,.52]]){
    chalet(scene,land.village(x,t),yaw,size);
  }
  greenhouse(scene);
  return observatory(scene,actions);
}
