import {T,V,Cuts,group,mesh,random,colour,dye,ivory,brass,gold,foil,paper,ink,lamp,tau,S,L} from './craft.js';

import {spiral} from './spiral.js';
// All decks share the surface's physical scale, stock and light materials.
// Increasing Z comes out of the mountain. The rock face is at Z=0,
// the back of the excavation at -500 and the front gantry at +140.
const {sin,cos,PI}=Math;
const steel=0x41627a,black=0x11212c,bronze=0xad5629,milk=0xfff2d5,
  amber=0xffb747,blue=0x78e1ed,ice=0xc4fff8,red=0xd9572c;
const Y=V(0,1,0),X=V(1,0,0);
const quat=(axis,t)=>new T.Quaternion().setFromAxisAngle(axis,t);
const point=(r,a,y=0)=>V(cos(a)*r,y,sin(a)*r);
const glass=new T.MeshPhysicalMaterial({color:0x97edef,roughness:.21,metalness:.12,transparent:true,opacity:.13,depthWrite:false,side:T.FrontSide});
const pulse=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending});
const glowTexture=(()=>{
  const data=new Uint8Array(64*64*4);
  for(let i=0;i<64*64;i++){
    const r=Math.min(1,Math.hypot(i%64-31.5,(i>>6)-31.5)/32);
    data.set([255,255,255,Math.round(255*(1-r)**3)],i*4);
  }
  const map=new T.DataTexture(data,64,64);map.magFilter=T.LinearFilter;map.needsUpdate=true;
  return map;
})();
const glows=new Map();
function halo(parent,p,r,tint=amber){
  if(!glows.has(tint))glows.set(tint,new T.SpriteMaterial({map:glowTexture,color:tint,
    blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:.72}));
  const f=new T.Sprite(glows.get(tint));f.position.copy(p);f.scale.set(r,r,1);parent.add(f);return f;
}
function tube(c,a,b,r=4,tint=brass){
  c.rod(a,b,r,tint,foil,r,10);
  for(const s of [.06,.94])c.rod(a.clone().lerp(b,s-.03),a.clone().lerp(b,s+.03),r*1.33,gold,foil);
}
function pane(c,x,y,z,w,h,d,tint=milk){
  c.box(V(x,y,z),w,h,d,ink);
  c.box(V(x,y+h*.5,z),w+2,3,d+2,tint);
  c.box(V(x,y+h*.25,z+d*.51),w*.9,1.35,1,gold,foil);
}
function boulder(c,p,w,h,d,tone,rnd){
  const apex=p.clone().add(V((rnd()-.5)*w,h,(rnd()-.5)*d)),feet=[],ridge=[];
  const n=5+Math.floor(rnd()*3);
  for(let j=0;j<n;j++){
    const a=j/n*tau,k=.63+.43*rnd();
    const f=V(cos(a)*w*k,0,sin(a)*d*k);
    feet.push(p.clone().add(f));
    ridge.push(p.clone().add(f.multiplyScalar(.54+rnd()*.44)).add(V(0,h*(.34+rnd()*.42),0)));
  }
  for(let j=0;j<n;j++){
    const i=(j+1)%n;
    c.quad(feet[i],feet[j],ridge[j],ridge[i],colour(tone,.44+.69*rnd()));
    c.tri(ridge[i],ridge[j],apex,colour(tone,1.11+.76*rnd()));
  }
}
function stone(c,p,h,r,lean,tint=0x74c8ca,spin=0){
  const l=V(lean,h,0),base=[],shoulder=[];
  for(let j=0;j<6;j++){
    const v=point(r,spin+j*tau/6);
    base.push(p.clone().add(v));shoulder.push(p.clone().addScaledVector(l,.68+.13*sin(j*1.6)).addScaledVector(v,.87));
  }
  const tip=p.clone().add(l);
  for(let j=0;j<6;j++){
    const i=(j+1)%6;
    c.quad(base[i],base[j],shoulder[j],shoulder[i],colour(tint,[.64,.94,.39,1.17,.54,.74][i]));
    c.tri(shoulder[i],shoulder[j],tip,j===0?milk:colour(tint,j%2?1.55:1.17));
    if(j<3)c.line([base[j],shoulder[j],tip],Math.min(.95,r*.049),0xbafaff);
  }
}
function beacon(parent,c,p,tint=amber,r=5){
  c.disc(p,r,r*2.6,tint,lamp,r,8);
  for(const s of [-1,1])c.disc(p.clone().add(V(0,s*1.39*r,0)),r*1.26,r*.44,brass,foil,r*1.26,8);
  halo(parent,p.clone().add(V(0,1,r*1.2)),r*17,tint);
}
function guard(c,a,b,h=30){
  const top=p=>p.clone().addScaledVector(Y,h);
  const n=Math.ceil(a.distanceTo(b)/54);
  for(let i=0;i<=n;i++){
    const p=a.clone().lerp(b,i/n);
    c.rod(p,top(p),1.65,bronze);c.disc(p,3.4,5,steel,foil,3.4,6);
  }
  c.rod(top(a),top(b),2,gold,foil);
  c.rod(a.clone().addScaledVector(Y,h*.53),b.clone().addScaledVector(Y,h*.53),.9,brass);
}
function catwalk(c,x,end,y,z,depth=57){
  const n=Math.ceil((end-x)/22);
  c.box(V((x+end)/2,y-10,z),end-x,12,depth,ink);
  for(let i=0;i<n;i++){
    const w=(end-x)/n;
    c.box(V(x+(i+.5)*w,y-3,z),w-.7,6,depth,i%4?0xba915c:0xd6ae72);
  }
  for(const s of [-1,1]){
    const k=z+s*depth*.5;
    guard(c,V(x,y,k),V(end,y,k),25);
    for(const h of [-5,-24])c.box(V((x+end)*.5,y+h,k),end-x,3,4,h===-5?ivory:brass,foil);
    for(let j=0;j<n;j++)c.rod(V(L(x,end,j/n),y-(j%2?24:5),k),V(L(x,end,(j+1)/n),y-(j%2?5:24),k),2,steel);
  }
}
function terminal(c,p,w){
  const {x,y,z}=p;
  pane(c,x,y+14,z,w,29,23);
  c.box(V(x,y+41,z-5),w+2,25,5,milk,undefined,quat(X,-.31));
  c.box(V(x,y+41,z-2),w-3,21,3,black,undefined,quat(X,-.31));
  for(let i=0;i<9;i++){
    const h=2+11*(.5+.5*sin(i*4.3));
    c.box(V(x+(i-4)*w/11.5,y+35+h*.5,z+1),w/17,h,2,i===4?amber:blue,lamp,quat(X,-.31));
  }
}
function lampShade(g,c,x,y,z,r=30){
  const p=V(x,y,z);
  tube(c,p,V(x,y+109,z),2.2,ink);
  c.disc(p,r,17,bronze,foil,r*.45,12);
  c.ring(V(x,y-8,z),r,1.6,ivory,undefined,12);
  c.disc(V(x,y-9,z),r*.89,3,0xfff9cf,lamp,r*.89,12);
  halo(g,V(x,y-14,z+4),r*5.5);
  c.disc(V(x,y-96,z),r*2.1,160,0xffcd87,pulse,r*.72,12);
}

// The shelves grow out of the cliff on the far side. Keep the shaft
// side open so the cableway, water and walkways share one air space.
function shelf(g,id){
  const c=new Cuts(),rnd=random(192+id);
  const quarry=id===1,stream=id===2,glasshouse=id===3,stacks=id===4,pier=id===5;
  const rock=quarry?0x804735:glasshouse?0x394f42:stacks?0x714337:0x314963;
  const r=()=>rnd()-.5;
  for(let i=0;i<34;i++){
    const x=235+158*rnd(),z=(stream||glasshouse?-34:94)-537*rnd();
    const h=142+rnd()*321;
    boulder(c,V(x,-284,z),34+rnd()*65,h,51+38*rnd(),rock,rnd);
    if(i%2)boulder(c,V(x,384,z-89),30+rnd()*81,-60-230*rnd(),59,rock,rnd);
  }
  for(let j=0;j<14;j++){
    const x=-341+j*52;
    boulder(c,V(x,-260,-468),85,316+236*rnd(),76,rock,rnd);
    if(j%3) boulder(c,V(x,341,-350),62,-47-89*rnd(),54,rock,rnd);
  }
  for(let j=0;j<7;j++){
    const x=266+j*17;
    if(!glasshouse&&!quarry&&!stacks)stone(c,V(x,-171,(stream?-52:65)+r()*60),64+rnd()*173,12+rnd()*19,r()*81,j%2?0x65b9cc:0x93dbd2,rnd());
  }
  for(let j=0;j<6;j++){
    const x=-256-rnd()*89;
    if(!quarry&&!stacks&&!stream)stone(c,V(x,-172,-64+r()*65),55+rnd()*159,17,35*r(),0x62c2c0,rnd());
    else boulder(c,V(x,-181,-71),39,65+rnd()*74,38,rock,rnd);
  }
  if(quarry){
    // Irregular benches of a fossil excavation, with visible bedding.
    for(let j=0;j<4;j++){
      const p=V(5,-110+j*64,-298-23*j);
      c.box(p,515-j*34,73,130,colour(rock,.75+j*.26));
      c.box(p.clone().add(V(0,23,4)),521-j*34,6,134,0xce8962);
      for(let i=0;i<15;i++)boulder(c,V(454*r(),p.y+23,p.z+55),24,41*rnd(),26,rock,rnd);
    }
  }
  // Layered, torn strata carry the excavation. Other rooms open onto
  // timber, structural steel, glass or the surface of an aqueduct.
  if(quarry||glasshouse){
    for(let i=0;i<4;i++){
      const n=29,top=-120-i*42,base=V(16,top,-90),points=[];
      for(let j=0;j<n;j++){
        const a=tau*j/n,u=Math.sign(cos(a))*Math.abs(cos(a))**.53;
        const v=Math.sign(sin(a))*Math.abs(sin(a))**.56;
        points.push(V(u*(284+31*r()+i*13),top,v*(298+22*r())-90));
      }
      for(let j=0;j<n;j++){
        const a=points[j],b=points[(j+1)%n],down=V(0,-49,-5);
        c.tri(base,a,b,colour(glasshouse?0x89924b:0xbe8952,1+.22*r()));
        c.quad(a,b,b.clone().add(down),a.clone().add(down),colour(rock,.89+.78*r()));
        c.rod(a,b,3.2,glasshouse?0xabba68:0xe0ae75);
      }
    }
    if(glasshouse){
      // Give each flower a pocket of soil between stones. A mature leaf
      // reaches .46 of the stem length to either side of its root.
      for(let j=0;j<11;j++){
        const x=(j-5)*49+6*r(),z=233+8*r(),h=26+17*rnd();
        const root=V(x,-201,z);
        c.disc(root,15,11,0x684d33,undefined,18,8);
        leaves(c,root.clone().add(V(0,5,0)),h,j,j%3?milk:amber);
        boulder(c,V(x+24,-219,z-7),10,19+18*rnd(),15,rock,rnd);
      }
      // A pair of terraced planters along the flank, clear of the
      // underside of the stairs and the spinning outer row of pots.
      for(const [x,y,z,h] of [[229,-120,-8,74],[300,-185,27,89]]){
        c.disc(V(x,y-24,z),21,48,rock,undefined,27,8);
        c.disc(V(x,y,z),24,3,0x684d33,undefined,24,8);
        leaves(c,V(x,y,z),h,x,ivory);
      }
    }else for(let j=0;j<34;j++){
      boulder(c,V(r()*556,-219,218+31*r()),25,20+49*rnd(),28,rock,rnd);
    }
  }else if(pier||stream){
    // Deep, stepped race and service docks. The water continues
    // under the footway and over the lip at the wheel.
    const wall=stream?405:711;
    for(let j=0;j<15;j++){
      const z=-394+43*j,w=stream&&z>0?wall:711;
      c.box(V(-302+w/2,-163,z),w,20,44,j%3?0x16768d:0x1e8393);
      for(let k=0;k<7;k++){
        const p=V(r()*(w-80)-302+w/2,-151,z+r()*35);
        c.tri(p,p.clone().add(V(14+42*rnd(),0,1)),p.clone().add(V(11,0,5)),k%3?0x6eccc6:milk);
      }
    }
    for(const z of [-197,52,128,177]){
      if(z===-197||z===52)c.box(V(stream?-72:-14,-136,z),stream?421:536,23,17,ink);
      else tube(c,V(-245,-134,z),V(stream?99:264,-134,z),7,brass);
    }
    for(let i=0;i<26;i++){
      const x=-251+i*20;
      if(stream&&x>120)break;
      const deep=x<-143||x>(pier?173:90);
      const len=deep?(pier?204:235):90;
      c.box(V(x,-126,193-len*.5+r()*7),19,12,len,pier?(i%3?0xba844c:0xd9a666):0x869c9c);
    }
    for(let j=0;j<6;j++){
      const x=-238+98*j;if(stream&&x>87)break;
      tube(c,V(x,-223,169),V(x,-102,169),7,steel);
      if(j%2===0)beacon(g,c,V(x,-94,169),amber,4);
    }
    if(pier)c.disc(V(0,-137,-109),208,36,steel,undefined,213,32);
    // The basin sits in the bedrock. A visible riveted dam holds the
    // front edge, and the return pipes turn down inside it.
    pane(c,-302+wall/2,-182,245,wall+7,64,21,0x73847b);
    c.box(V(-302+wall/2,-177,258),wall,7,5,bronze);
    for(let j=0;j<24;j++){
      const x=-288+j*30;if(stream&&x>82)break;
      boulder(c,V(x,-229,253+rnd()*17),20+32*rnd(),23+52*rnd(),33,rock,rnd);
      c.ball(V(x,-161,257),2.4,2.4,2.4,gold,foil);
    }
  }else if(stacks){
    for(let j=0;j<24;j++){
      const p=V(16,-130,181-j*24);
      c.box(p,545,20,23.4,j%3?0x996238:0x825132);
    }
    for(let j=0;j<5;j++){
      const p=V(-230+121*j,-151,33);
      c.box(p,22,27,353,0x543c2b);
      c.box(p.clone().add(V(0,3,177)),26,23,7,brass,foil);
      tube(c,p,V(p.x+25,-250,-151),9,brass);
    }
    pane(c,10,-139,190,548,16,14,0xf3c885);
    for(let j=0;j<3;j++){
      const x=235-j*32;
      c.box(V(x,-109,25),30,21,156,0xa0633e);
    }
  }else{
    // A cantilevered inspection lab with bevelled, laminated edges.
    for(let j=0;j<3;j++){
      const radius=[282,281,279][j],y=[-151,-137,-124][j];
      const k=[ink,bronze,ivory][j];
      c.box(V(25,y,-99),radius*2,14,529,k);
      c.box(V(24,y,175),412,14,52,k);
      for(const s of [-1,1]){
        c.box(V(25+s*221,y,156),101,14,53,k,undefined,quat(Y,s*.4));
      }
    }
    for(let i=0;i<12;i++){
      c.box(V(-184+37*i,-116,151),35,2,89,0x6591a0);
      c.box(V(-184+37*i,-116,189),32,2,4,i%3?ink:blue,lamp);
    }
    for(const s of [-1,1])pane(c,s*135,-159,158,85,22,93);
    c.box(V(0,-143,202),351,5,3,blue,lamp);
  }
  c.finish(g);
}

function architecture(g,id){
  const c=new Cuts(),z=-115;
  for(let j=0;j<9;j++){
    if(id===1||id===5||id===2&&j<6||id===3&&(j===0||j===8))continue;
    const a=-PI*(.12+.095*j);
    const post=point(286,a,0).add(V(0,0,z));
    const rot=quat(Y,-PI/2-a);
    const rack=(x,y,d,w,h,k,tint,mat)=>c.box(V(x,y,d).applyQuaternion(rot).add(post),w,h,k,tint,mat,rot);
    rack(0,12,-10,92,284,19,black);
    for(const s of [-1,1])rack(s*42,14,5,6,282,14,steel);
    for(const h of [-93,118])rack(0,h,6,85,7,9,brass,foil);
    if(id===3){
      // Two more terraces of seedlings, fed by the pipes in the end bays.
      const rnd=random(921+j);
      for(const y of [-85,6,97]){
        rack(0,y,16,83,13,39,0xa7693f);
        rack(0,y-7,22,78,3,30,0xe4f69b,lamp);
        if(y<90)for(const x of [-19,19]){
          const p=V(x,y+6,19).applyQuaternion(rot).add(post);
          leaves(c,p,22+rnd()*13,j+x,j%2?milk:0xe08046);
        }
      }
    }else if(id===4){
      const rnd=random(813+j);
      for(let f=0;f<5;f++){
        const y=f*39-87;
        rack(0,y,18,84,4,38,0xd69550);
        for(let b=0;b<8;b++){
          const h=19+16*rnd();
          rack(-34+b*9.4,y+2+h/2,18,8.6,h,24,[ivory,red,brass,steel,0x489089][Math.floor(rnd()*5)]);
          rack(-34+b*9.4,y+15,30.6,6,4,1,ivory);
        }
      }
    }else if(id===1||id===2){
      for(let k=0;k<3;k++)tube(c,V(26*k-24,-118,13).applyQuaternion(rot).add(post),V(26*k-24,122,13).applyQuaternion(rot).add(post),9,k===2?steel:brass);
    }else{
      for(let k=0;k<11;k++){
        const y=-78+17*k;
        rack(0,y,9,71,14,17,k%2?0x213344:0x263f4e);
        rack(-8,y+1,18,39+11*sin(j*3+k),3,2,k%4?0x608891:blue,k%4?paper:lamp);
        for(let i=0;i<3;i++)rack(19+5*i,y,18,2,3,1,(k+i+j)%3?amber:aquaTint(id),lamp);
      }
    }
    rack(0,136,7,80,22,30,milk);
    rack(0,130,24,68,5,3,id===4?amber:ice,lamp);
  }
  for(const a of [[-2.48,-.65],[-2.35],[-.75],[],[-2.28,-.85],[-1.47]][id]){
    const pos=point(222,a).add(V(0,0,z));
    lampShade(g,c,pos.x,132,pos.z,26);
  }
  // Ring girders and suspended service lines.
  if(id===4||id===0)for(const [rad,y] of [[271,148],[244,168],[230,155]]){
    const pts=Array.from({length:18},(_,j)=>point(rad,-PI*j/17,y).add(V(0,0,z)));
    c.line(pts,rad===271?13:5,rad===271?ivory:brass,foil);
  }
  catwalk(c,-360,-208,-119,43,73);
  // Tie the shelf back into the rock.
  for(const sign of [-1,1]){
    const a=V(sign*138,-157,88),k=V(sign*192,-253,-19);
    if(id===2&&sign===1)continue;
    c.rod(a,k,10,steel,foil,14);
    c.rod(a,V(sign*206,-177,26),6,bronze);
    c.rod(k,V(sign*224,-168,24),7,brass,foil);
    tube(c,V(sign*148,-172,96),V(sign*194,-254,4),3.8);
  }
  c.finish(g);
}
function aquaTint(id){return id===3?0xc7ffb2:0x92f7ee}

function pivot(g,p,angle){
  const base=group(g,p),c=new Cuts();
  base.rotation.y=angle;
  c.disc(V(0,11,0),31,22,ink);c.ring(V(0,21,0),28,3,amber,foil);
  c.disc(V(0,31,0),22,18,milk,undefined,16,12);
  c.finish(base);
  const shoulder=group(base,V(0,41,0));
  function knuckle(p,r){
    c.rod(p.clone().add(V(0,0,-r)),p.clone().add(V(0,0,r)),r,ink,undefined,r,12);
    for(const s of [-1,1]){
      c.rod(p.clone().add(V(0,0,r*s)),p.clone().add(V(0,0,r*s*1.12)),r*.78,brass,foil);
      c.ball(p.clone().add(V(0,0,r*s*1.1)),r*.44,r*.44,r*.26,gold,foil,8);
    }
  }
  const elbow=V(-30,95,0);
  knuckle(V(),18);
  c.rod(V(),elbow,14,ivory,undefined,11);
  tube(c,V(-15,4,0),V(-43,83,0),5,steel);
  c.finish(shoulder);
  const forearm=group(shoulder,elbow);
  knuckle(V(),16);
  const wrist=V(96,40,0);
  c.rod(V(),wrist,12,milk,undefined,7,8);
  tube(c,V(1,12,0),V(87,47,0),3.8,brass);
  knuckle(wrist,10);
  c.rod(wrist,V(115,16,0),6,ink);
  const end=V(115,15,0);
  c.ball(end,8,8,8,milk);
  for(const k of [-1,1])c.line([end,V(116,11,k*12),V(120,-5,k*8)],2.3,bronze,foil);
  c.ball(V(116,7,0),3.5,3.5,3.5,ice,lamp);
  halo(forearm,V(116,7,0),63,blue);
  c.finish(forearm);
  return (t,f)=>{
    shoulder.rotation.z=.17*sin(t*.86)-f*.19;
    forearm.rotation.z=.24*cos(t*.68)-.15-f*.45;
    base.rotation.y=angle+.29*sin(t*.51);
  };
}

function laboratory(g){
  const c=new Cuts(),table=V(0,-120,-87);
  const machine=group(g,table);
  c.disc(V(0,10,0),91,20,ink,undefined,96,20);
  c.disc(V(0,32,0),88,34,ivory,undefined,81,18);
  for(const [y,r] of [[18,93],[49,90],[59,87]]){
    c.disc(V(0,y,0),r,7,brass,foil,r,24);c.ring(V(0,y+4,0),r,1.6,y===59?ice:gold,y===59?lamp:foil);
  }
  c.disc(V(0,64,0),79,3,0x214556);
  c.disc(V(0,66,0),65,2,blue,lamp);
  for(let j=0;j<8;j++){
    const a=j*tau/8;
    const p=point(86,a,27);c.rod(p,p.clone().add(V(0,18,0)),3,bronze,foil);
  }
  c.finish(machine);
  const cluster=group(machine,V(0,68,0));
  stone(c,V(-25,0,-6),85,17,-17,0x4b99c8);
  stone(c,V(0,0,-11),125,29,14,0x95ece4);
  stone(c,V(0,0,17),71,15,23,0x3384ae);
  stone(c,V(22,0,3),62,9,24,0x93f1db);c.finish(cluster);
  const scanner=group(machine);
  c.ring(V(),78,3.6,bronze,foil);c.ring(V(0,3,0),76,2.2,ice,lamp);
  c.disc(V(),74,1,blue,pulse);
  for(const k of [-1,1]){
    c.box(V(0,0,k*78),32,9,11,ink);c.box(V(0,0,k*84),23,4,2,blue,lamp);
  }
  c.finish(scanner);
  halo(machine,V(0,109,0),340,0x4de7ff);
  const l=pivot(g,V(-163,-120,-95),-.17),r=pivot(g,V(151,-120,-121),PI+.15);
  terminal(c,V(-69,-120,83),79);terminal(c,V(106,-120,73),62);
  for(const s of [-1,1]){
    const p=V(s*108,173,-183);
    tube(c,p,V(s*108,260,-183),7,ink);
    tube(c,p,V(0,173,-119),6);
  }
  c.disc(V(0,164,-109),75,15,steel,foil,64,12);
  c.ring(V(0,155,-109),65,4,ice,lamp);
  c.disc(V(0,71,-109),84,159,blue,pulse,62,24);
  c.finish(g);
  return (t,f)=>{
    cluster.rotation.y=t*.32+f*PI;
    scanner.position.y=131+48*sin(t*1.54)+f*10;
    scanner.rotation.y=t*.6;r(t+2,f);l(t,f)
  };
}

function dig(g){
  const c=new Cuts(),shell=group(g,V(-12,24,-185));
  shell.rotation.order='YXZ';shell.rotation.y=-.49;shell.rotation.x=-.31;
  const r=a=>148*Math.exp(.146*a);
  const spiral=(a,k,z=0)=>V(cos(a)*r(a)*k,sin(a)*r(a)*k,z*r(a));
  for(let j=0;j<84;j++){
    const a=-18+j*.219,b=a+.219;
    const sect=(u,f)=>spiral(u-.16*sin(f*PI),.411+.589*f,.29*sin(f*PI));
    for(let i=0;i<6;i++){
      const f=i/6,n=(i+1)/6;
      const p=sect(a,f),q=sect(a,n),v=sect(b,f),w=sect(b,n);
      c.quad(p,q,w,v,colour(i%2?0xda9955:0xf6c279,.65+.28*sin(j*.49)**2));
      c.rod(p,q,.25+r(a)*.014,milk);
    }
  }
  c.finish(shell);
  const rng=random(20);
  for(let i=0;i<32;i++){
    const u=i*tau/32;
    boulder(c,V(127*cos(u),-120,-180+104*sin(u)),42,62+120*rng(),39,0x976142,rng);
  }
  for(const s of [-1,1]){
    tube(c,V(s*181,-120,-14),V(s*181,165,-14),8,steel);
    tube(c,V(s*181,125,-14),V(s*146,165,-14),5);
    beacon(g,c,V(s*181,178,-14));
  }
  pane(c,0,160,-14,396,15,28);
  terminal(c,V(131,-120,65),79);c.finish(g);
  const crane=group(g,V(-60,147,-14)),bucket=group(crane),cable=group(crane);
  c.box(V(),51,23,47,ivory);c.box(V(0,1,24),38,14,3,red);
  c.rod(V(0,-17,-13),V(0,-17,14),13,brass,foil);c.finish(crane);
  c.rod(V(),V(0,-1,0),1.8,black);c.finish(cable);
  c.disc(V(),19,12,brass,foil);
  for(const s of [-1,1])c.line([V(s*6,0,0),V(24*s,-19,0),V(14*s,-36,0)],4,milk);
  boulder(c,V(0,-34,0),24,26,19,0xc18149,rng);c.finish(bucket);
  return (t,f)=>{
    const x=sin(t*.54);
    crane.position.x=105*x;
    cable.scale.y=116+89*x*x-62*f;
    bucket.position.y=-cable.scale.y;
    bucket.rotation.y=t*.93;
  };
}


// Thin paper crests roll over at the foot of the cascade. Short folded
// darts follow ballistic arcs, emerging and landing inside the foam.
function cascade(parent,p){
  const base=group(parent,p),c=new Cuts(),rnd=random(55),crests=[],spray=[];
  for(let j=0;j<4;j++){
    const crest=group(base,V(-42+28*j,0,0));
    for(let k=0;k<10;k++){
      const x=36*rnd()-18,h=11+25*rnd(),z=13+rnd()*25;
      const foot=V(x-15,-6,z),tip=V(x+12*rnd(),h,6+rnd()*z),end=V(x+13,-6,z);
      const rib=V(x,.5*h,z+10);
      c.tri(foot,tip,rib,j%2?0x82d5dc:0x67beca);
      c.tri(rib,tip,end,milk);
    }
    c.finish(crest,false);crests.push(crest);
  }
  for(let k=0;k<12;k++){
    const drop=group(base);
    const a=V(0,9,0),b=V(0,-6,0),d=V(1,1,3);
    c.tri(a,V(-4,0,0),d,milk);c.tri(b,d,V(-4,0,0),0x7ac8cf);
    c.tri(a,d,V(4,1,0),ice);c.tri(b,V(4,1,0),d,0x98deff);c.finish(drop,false);
    spray.push({drop,x:rnd()*96-48,h:22+rnd()*26});
  }
  for(let j=0;j<4;j++){
    const a=V(-72-8*j,0,23+17*j),b=V(53+11*j,0,16+17*j);
    const m=V(-12,0,62+16*j);
    c.tri(a,m,m.clone().add(V(2,0,7)),milk);
    c.tri(b,m,m.clone().add(V(2,0,7)),0x60c1cd);
  }
  c.finish(base,false);
  return t=>{
    crests.forEach((o,i)=>o.scale.y=.94+.25*cos(t*5+3*i));
    spray.forEach(({drop,x,h},i)=>{
      const u=(i*.38+t*1.24)%1;
      drop.position.set(x*(1+.27*u),4*h*u*(1-u),7+u*42);
      drop.rotation.x=2.6*u;drop.rotation.z=x*-.012;
    });
  };
}

function flume(g,c,x,y,z){
  const chute=group(g,V(x,y,z)),flow=[];
  for(let j=0;j<8;j++){
    const u=(j-4)*12;
    const a=V(u,0,-53),b=V(u,-22,0),d=V(u,-298,27),e=V(11.8,0,0);
    c.quad(a,b,b.clone().add(e),a.clone().add(e),milk);
    c.quad(b,d,d.clone().add(e),b.clone().add(e),j%2?0x439fb4:0x9bdfd7);
    c.rod(b,d,1,ivory);
  }
  pane(c,0,-12,-42,126,19,70);c.finish(chute);
  for(let j=0;j<18;j++){
    const drop=group(chute,V((j%8-4)*12+6,0,6));
    c.tri(V(-5,0,0),V(0,34,0),V(0,-10,4),milk);
    c.tri(V(5,0,0),V(0,34,0),V(0,-10,4),0x81ced9);
    c.finish(drop,false);flow.push(drop);
  }
  return t=>flow.forEach((g,j)=>{
    const f=(t*1.08+j*.291)%1;
    g.position.y=-12-280*f**1.6;
    g.position.z=5+28*f**1.6;g.scale.y=S(f,0,.25)*(1-S(f,.87,1));
  });
}
function aquifer(g){
  const c=new Cuts();
  const spill=flume(g,c,-118,169,-163);
  const site=group(g,V(-27,7,-64));site.rotation.y=-.68;
  const rotor=group(site);
  for(const s of [-1,1]){
    const z=s*46;
    const torus=new T.TorusGeometry(126,6,6,40);
    c.geo(torus,V(0,0,z),brass,foil);torus.dispose();
    for(let j=0;j<14;j++){
      const a=j*tau/14,p=V(120*cos(a),120*sin(a),z);
      c.rod(V(0,0,z),p,3.8,bronze,foil,8.6,6);
      c.rod(p,p.clone().add(V(0,0,6*s)),7,ivory);
    }
  }
  for(let i=0;i<28;i++){
    const a=i*tau/28;
    c.box(V(121*cos(a),121*sin(a),0),31,4,89,i%2?0xd29858:ivory,undefined,quat(V(0,0,1),a+.26));
  }
  c.rod(V(0,0,-60),V(0,0,61),25,steel,foil);
  c.rod(V(0,0,61),V(0,0,72),19,gold,foil);
  c.finish(rotor);
  c.rod(V(0,0,-140),V(0,0,81),10,brass,foil);
  for(const s of [-1,1]){
    c.rod(V(0,0,72),V(74*s,-127,72),8,ink,undefined,17);
    c.rod(V(0,0,73),V(0,0,77),16,milk);
  }
  c.finish(site);
  c.box(V(-31,-126,-116),310,8,311,0x167385);
  pane(c,108,-152,101,19,72,290,0x689393);
  c.box(V(112,-120,144),53,6,49,0x926541);
  const rnd=random(92);
  for(let j=0;j<73;j++){
    const p=V(-103+rnd()*90,-104,-144+rnd()*79);
    c.ball(p,6+rnd()*17,3+rnd()*12,11,0xd1f1e2,undefined,6);
  }
  pane(c,137,-106,17,109,31,139);
  terminal(c,V(111,-90,33),54);c.finish(g);
  let time=0;
  return (t,f,dt)=>{
    time+=dt*(1+.94*f);
    rotor.rotation.z=.53*time;spill(time);
  };
}

function leaves(c,p,h,seed,tint){
  const stem=p.clone().add(V(0,h,0));
  c.rod(p,stem,h*.025,0x46763f,undefined,.73);
  for(let i=0;i<9;i++){
    const angle=i*2.42+seed,base=p.clone().add(V(0,h*i*.078,0));
    const l=h*(.46-.02*i),mid=base.clone().add(point(l*.58,angle,l*.71));
    const tip=base.clone().add(point(l,angle,l*.87));
    for(const s of [-1,1]){
      const edge=mid.clone().add(point(s*l*.33,angle+PI/2,-l*.18));
      c.quad(base,edge,tip,mid,s<0?0x7b9635:0xb2c75c);
    }
    c.line([base,mid,tip],.67,0xdee276);
  }
  for(let i=0;i<8;i++){
    const u=i*tau/8;
    const tip=stem.clone().add(point(h*.224,u,h*.14));
    const mid=stem.clone().add(point(h*.142,u,h*.062));
    for(const s of [-1,1])c.quad(stem,mid.clone().add(point(h*.056*s,u+PI/2,h*.043)),tip,mid,colour(tint,s>0?1:.69));
  }
  c.ball(stem,6,6,6,gold,foil,8);
}
function nursery(g){
  const c=new Cuts(),turntable=group(g,V(0,-119,-110));
  c.disc(V(),178,14,steel,foil,178,32);
  c.ring(V(0,9,0),174,3,brass,foil);
  c.disc(V(0,21,0),85,29,milk,undefined,91,18);
  leaves(c,V(0,36,0),122,0,milk);c.finish(turntable);
  const herbs=[];
  for(let i=0;i<10;i++){
    const p=point(134,tau*i/10,17);
    c.disc(p,24,22,0xc27445,undefined,31,10);
    c.ring(p.clone().add(V(0,12,0)),31,2,ivory);
    const herb=group(turntable,p.clone().add(V(0,11,0)));
    const f=new Cuts();leaves(f,V(),62+18*sin(i*5),i,[milk,amber,0xe77d8e][i%3]);f.finish(herb);
    herbs.push(herb);
  }
  c.finish(turntable);
  for(let j=0;j<4;j++){
    const a=j*tau/4+.76,foot=point(175,a,0).add(V(0,0,-110));
    const p=foot.clone().setY(120);
    tube(c,p,p.clone().setY(215),4,steel);
    beacon(g,c,p,0xc7ff88,8);
  }
  c.ring(V(0,128,-110),182,10,ivory,foil);
  c.ring(V(0,120,-110),180,4,0xe2ff97,lamp);
  terminal(c,V(-42,-120,93),67);c.finish(g);
  // Four pots start empty. Leave a pair free for back-to-back deliveries.
  // Once the bed fills, retract the oldest mature plant into the carousel.
  let phase=0;
  const pots=herbs.map((plant,i)=>{
    plant.name='Nursery pot '+i;
    return {plant,angle:tau*i/10,sown:i%3===0?null:-24+i,harvest:null};
  });
  function refresh(t){
    for(const pot of pots){
      if(pot.harvest!=null&&t-pot.harvest>=1.3)pot.sown=pot.harvest=null;
      const size=pot.sown==null?0:S(t-pot.sown,0,8)*(pot.harvest==null?1:1-S(t-pot.harvest,0,1.3));
      pot.plant.visible=size>0;
      pot.plant.scale.setScalar(size);
    }
  }
  const grow=(t,f,dt)=>{
    phase+=dt*(.12+f*.72);turntable.rotation.y=phase;
    refresh(t);
    herbs.forEach((h,i)=>h.rotation.x=.066*sin(t*1.8+i));
  };
  grow.sow=t=>{
    refresh(t);
    // Fill the empty pot nearest the worker, accounting for rotation.
    const reach=p=>cos(p.angle-phase-1.96);
    const open=pots.filter(p=>p.sown==null).sort((a,b)=>reach(b)-reach(a));
    if(!open.length)return false;
    open[0].sown=t;
    const crop=pots.filter(p=>p.sown!=null&&p.harvest==null);
    if(crop.length>8){
      const oldest=crop.sort((a,b)=>a.sown-b.sown)[0];
      if(t-oldest.sown>=8)oldest.harvest=t;
    }
    return true;
  };
  return grow;
}
function stacks(g){
  const c=new Cuts();
  for(const k of [-1,1]){
    tube(c,V(-85+k*48,-120,-282),V(-85+k*48,145,-282),6,brass);
    pane(c,132*k,-113,12,62,14,128);
  }
  catwalk(c,-236,-162,15,-236,56);
  catwalk(c,-8,202,15,-236,56);c.finish(g);
  const stage=group(g,V(-85,0,-235));
  pane(c,0,0,0,134,12,86);
  guard(c,V(-65,6,38),V(65,6,38),25);
  for(let j=0;j<6;j++)c.box(V(25,10+6*j,10),39,5,31,j%2?milk:red,undefined,quat(Y,j*.19));
  c.finish(stage);
  const desk=group(g,V(-16,-120,-13));desk.rotation.y=-.42;
  pane(c,0,28,0,203,56,75);
  for(let i=0;i<6;i++){
    c.box(V(-64,61+5*i,5),46,4,33,i%2?red:ivory,undefined,quat(Y,i*.14));
  }
  for(const s of [-1,1]){
    const rot=quat(V(0,0,1),s*.22);
    c.box(V(25+22*s,63,8),49,9,64,bronze,undefined,rot);
    c.box(V(25+22*s,67,8),48,8,60,milk,undefined,rot);
    for(let j=0;j<8;j++)c.box(V(25+22*s,71.6,21-j*5),31,1,1,0x895b3c,undefined,rot);
  }
  c.finish(desk);
  let phase=0;
  return (t,f,dt)=>{
    phase+=dt*(.58+f);
    stage.position.y=9+77*sin(phase);
  };
}
function reef(g){
  const c=new Cuts(),tank=group(g,V(0,-120,-109));
  c.disc(V(0,15,0),203,30,ink,undefined,211,28);
  c.disc(V(0,28,0),209,11,ivory,undefined,208,28);
  for(const h of [36,206,221]){
    c.ring(V(0,h,0),204,5,h===221?gold:brass,foil);
    c.ring(V(0,h-5,0),202,2,ice,lamp);
  }
  c.disc(V(0,121,0),199,175,0x28a1c1,pulse,199,32);
  c.disc(V(0,121,0),201,175,0x61d2e3,glass,201,32);c.finish(tank);
  const rnd=random(84);
  function branch(p,l,a,k,tint){
    const end=p.clone().add(V(l*sin(a),l*cos(a),l*rnd()*.4));
    c.rod(p,end,l*.15,tint,undefined,l*.067,5);
    if(k>0)for(const s of [-1,1])branch(end,l*(.61+.28*rnd()),a+s*(.31+.59*rnd()),k-1,tint);
  }
  for(let i=0;i<13;i++){
    const p=point(rnd()*109,i*2.4,34);
    boulder(c,p,29,22,22,steel,rnd);
    branch(p,21+rnd()*17,rnd()-.5,4,i%2?0xff6348:0xffb426);
  }
  c.finish(tank);
  halo(tank,V(0,161,-3),388,0x1799ff);
  const fish=[];
  for(let i=0;i<8;i++){
    const body=group(tank),tail=group(body,V(-15,0,0));
    for(const s of [-1,1]){
      const p=V(0,0,6*s),q=V(0,10,0),r=V(0,-8,0);
      c.quad(V(18,0,0),q,V(-16,0,0),p,ivory);
      c.quad(V(18,0,0),p,V(-16,0,0),r,red);
      c.ball(V(9,2,4*s),1.6,1.6,1.6,ink);
    }
    c.finish(body);c.tri(V(),V(-10,10,0),V(-12,-10,0),gold);c.finish(tail);
    fish.push({body,tail});
  }
  let phase=0;
  return (t,f,dt)=>{
    phase+=dt*(.53+f*.75);
    fish.forEach(({body,tail},i)=>{
      const a=i*.785-phase;
      body.position.copy(point(146+sin(i*4)*22,a,161+20*sin(i+t*1.1)));
      body.rotation.y=PI/2-a;tail.rotation.y=.59*sin(t*9+3*i);
    });
  };
}


function backing(g,plan,rooms){
  const {width,h,edge}=plan;
  const c=new Cuts(),rnd=random(512);
  // Fold the exposed strata back into each opening. The rock between
  // chambers stays near the cut plane so it can support the ledges and rails.
  const strata=[0x342a2c,0x202d39,0x212c39,0x34272a,0x202d37,0x172c3a,0x14313d];
  const bounds=rooms.map(({root},i)=>({p:root.position,n:i===1?2.6:i===4?4.2:3.2}));
  function absOffset(x,y){
    const sweep=23*sin(y*.012)+12*cos(y*.027);
    return Math.min(Math.abs(x-plan.x+sweep),Math.abs(x-plan.mouth+sweep)+Math.max(0,-y-edge-230));
  }
  function rockDepth(x,y){
    const gap=absOffset(x,y);
    let cut=Math.max(S(-y,h-515,h-360),1-S(gap,84,184));
    for(const {p,n} of bounds){
      if(Math.abs(y-p.y)>518||Math.abs(x-p.x)>618)continue;
      const lip=37*cos(x*.017+n)+16*sin(y*.043);
      const r=(Math.abs((x-p.x)/454)**n+Math.abs((y-p.y-lip)/339)**n)**(1/n);
      cut=Math.max(cut,1-S(r,.85,1.23));
    }
    return -48-47*rnd()-cut*611;
  }
  let last;
  const cols=Math.ceil((width+440)/52);
  for(let j=-8;j<h/51+17;j++){
    const pts=Array.from({length:cols+1},(_,i)=>{
      const x=-220+(width+440)*i/cols+23*rnd();
      const y=-j*51+22*cos(i*.47+j*.19)+14*sin(i*.13-j*.24)+11*rnd();
      return V(x,y,rockDepth(x,y));
    });
    const shade=strata[Math.min(6,Math.max(0,Math.floor(7*j*51/h)))];
    const tint=colour(shade,.57+.32*rnd());
    if(last)for(let i=1;i<pts.length;i++){
      const a=last[i-1],b=last[i],d=pts[i-1],e=pts[i];
      c.tri(a,d,b,colour(tint,.78+.34*rnd()));c.tri(b,d,e,colour(tint,.79+.31*rnd()));
    }
    if(j%4===0)c.line(pts,1.23,j%12?0x343943:0x493d38);
    last=pts;
  }
  for(let j=0;j<h/164+3;j++){
    for(const s of [0,1]){
      const x=s?width+68:-78;
      boulder(c,V(x,-164*j-edge-345,-43),width===900?96:89+rnd()*61,240+100*rnd(),103,0x243447,rnd);
    }
  }
  for(const m of c.finish(g,false))m.receiveShadow=false;
}
function connections(g,x,soil,docks,mobile){
  const c=new Cuts(),rnd=random(1012);
  // Suspended power and ventilation runs disappear into deeper galleries.
  // As the shaft descends they alternate between the two sides of the fault.
  for(const [i,y] of docks.entries()){
    const s=!mobile&&(i===1||i===4)?-1:1;
    const pos=(u,v,z)=>V(x+s*u,-y+v,z);
    const high=420+43*sin(i*4);
    const wire=t=>pos(67+703*t,L(286,high,t)-272*t*(1-t),-115-120*sin(t*PI));
    const samples=Array.from({length:31},(_,i)=>wire(i/30));
    tube(c,wire(0),pos(84,286,-136),6);
    tube(c,wire(1),pos(824,high+45,-260),6);
    c.line(samples,3.4,ink);
    c.line(samples.map((p,j)=>p.clone().add(V(0,39*sin(j*.1),-13))),2,brass);
    for(let j=1;j<9;j++){
      const p=wire(j/10);
      c.rod(p,p.clone().add(V(0,-14,0)),1.5,bronze);
      beacon(g,c,p.clone().add(V(0,-19,0)),i%2?amber:ice,4.3);
    }
    // The underside gets its own braces and pipes; each station
    // returns the line to a common vertical riser.
    const a=pos(84,-54,-136),b=pos(209,-107,-114);
    tube(c,a,b,7);
    tube(c,b,pos(420,-108,-91),7);
    for(let j=0;j<6;j++){
      const t=j/5;
      tube(c,pos(96+106*t,-10,11),pos(98+105*t,-53-t*58,-111),2.6,steel);
    }
    const edge=pos(192,-16,-113);
    for(let j=0;j<13;j++){
      const p=edge.clone().add(V(s*(156+rnd()*307),-76*rnd(),-294*rnd()));
      boulder(c,p,44+rnd()*79,-74-rnd()*132,113,0x263c48,rnd);
    }
  }
  // Paper roots still visible between the bands of earth at the entrance.
  function root(p,dir,len,n){
    const b=p.clone().add(V(dir*len,-len*.87,n===5?51:14));
    c.rod(p,b,n*.89,0x814928,undefined,Math.max(.48,n*.73),5);
    if(n<4){
      const s=dir>0?1:-1;
      const tip=b.clone().add(V(14*s,-17,5)),rib=b.clone().add(V(7*s,-10,9));
      c.tri(b,tip,rib,0x869839);
      c.quad(b,b.clone().add(V(13*s,-4,1)),tip,rib,0x47623b);
    }
    if(n>1){
      root(b,dir*.41+.82*rnd()-.43,len*.72,n-1);
      if(n>2)root(b,dir-.71+rnd()*1.51,len*.57,n-2);
    }
  }
  for(let j=0;j<16;j++){
    const u=(mobile?1:j%2?-1:1)*(195+rnd()*608);
    if(u>0&&u<(mobile?501:283))continue;
    root(V(x+u,-soil+11,-36),rnd()-.5,34+51*rnd(),5);
  }
  // Water descends from the turbine tailrace to the growing terraces.
  const start=docks[2]+34,end=docks[3]-64;
  const left=x+211;
  for(const s of [-1,1]){
    tube(c,V(left+s*33,-start,-142),V(left+s*33,-end,-142),6,brass);
  }
  for(let j=0;j<8;j++){
    const dx=left-26+j*7;
    c.box(V(dx,-(start+end)/2,-151),7,end-start,7,j%2?0x41859b:0x61b1ba);
  }
  for(let y=start;y<end;y+=92)c.box(V(left,-y,-146),86,6,27,bronze);
  tube(c,V(left,-end,-144),V(x+327,-end,-147),13,brass);
  c.finish(g);
  const streaks=[];
  for(let i=0;i<14;i++){
    const streak=group(g,V(left-23+7*(i%8),0,-143));
    c.tri(V(-2,0,0),V(0,51,1),V(3,-5,0),ice,lamp);
    c.finish(streak,false);streaks.push(streak);
  }
  return t=>streaks.forEach((p,j)=>{
    const u=(t*.56+.129*j)%1;
    p.position.y=-L(start,end,u);p.scale.y=S(u,0,.15)*(1-S(u,.87,1));
  });
}

const throatStock=paper.clone();
throatStock.onBeforeCompile=paper.onBeforeCompile;
throatStock.transparent=true;
throatStock.forceSinglePass=true;

// A torn, moss-edged opening at the end of the trail. Trace the back
// half of the rim into both walls of the cutaway, one fold at a time.
function caveMouth(g,{mouth,lip,ratio}){
  const root=group(g,V(mouth,-lip,0)),c=new Cuts(),rnd=random(432);
  root.name='Meadow opening';root.scale.setScalar(ratio);
  const layers=[
    // depth, half-width, exposed stone, interior
    [0,39,0xaeab54,0x7a6d45],[4,63,0x898537,0x544f37],
    [14,82,0x816946,0x353138],[25,92,0x70604a,0x2e2830],
    [43,94,0x776044,0x25242e],[55,89,0x66503b,0x22202c],
    [80,91,0x584133,0x1b1e2b],[96,84,0x55382a,0x191d2b],
    [128,91,0x4d372d,0x1d2230],[155,85,0x443635,0x19222e],
    [188,96,0x393136,0x171f2b],[220,109,0x312e30,0x1e2533],
    [269,135,0x2b2830,0x202634],[330,148,0x242631,0x1f2634],
    [407,158,0x232835,0x1d2633],[480,174,0x222735,0x1c2433]
  ];
  let previous;
  for(const [j,[d,w,rind,inside]] of layers.entries()){
    const line=[];
    for(let i=0;i<=10;i++){
      const f=(i-5)/5,side=Math.sign(f),edge=Math.abs(f);
      const uneven=Math.min(1,d/45);
      const spread=side*edge**2*(rnd()-.5)*19*uneven;
      const x=f*w+spread, y=-d+uneven*(rnd()-.5)*19;
      const depth=S(d,211,480);
      const z=-13+edge**3*(20+10*rnd())-depth*(86+18*rnd());
      const tone=edge===1?rind:edge>.7?colour(rind,.54):inside;
      line.push(dye(V(x,y,z),tone,.77+.27*rnd()));
    }
    if(previous){
      for(let k=1;k<line.length;k++){
        const a=previous[k-1],b=previous[k],e=line[k],f=line[k-1];
        if((k+j)%2){c.tri(a,f,b);c.tri(f,e,b)}
        else{c.tri(a,f,e);c.tri(a,e,b)}
      }
    }
    if(j===0)c.line(line,1.7,0xe9cb83);
    for(const i of [0,10]){
      if(!previous)continue;
      const a=previous[i],b=line[i],side=i?1:-1;
      const flake=V((a.x+b.x)*.5+side*(5+rnd()*13),.5*(a.y+b.y)+6,Math.min(a.z,b.z)-6);
      c.tri(a,flake,b,rind);
      if(j<6)c.rod(a,b,1.4,j<4?0xe3bf74:0xb68652);
    }
    previous=line;
  }
  // Loose chips and little clumps of grass sit on the two shoulders.
  for(const s of [-1,1]){
    for(const [i,[x,y,k]] of [[56,2,7],[71,8,11],[86,16,8],[97,27,12],[113,33,5]].entries()){
      const p=V(s*(x+4*rnd()),-y+2,7);
      boulder(c,p,k,k*(.6+.4*rnd()),k*.7,i%2?0x96805e:0xab986c,rnd);
      if(i===0||i===3){
        for(let n=0;n<5;n++){
          const base=p.clone().add(V(s*6,0,3)),tip=base.clone().add(V(s*(n*6-10),6+rnd()*11,-1));
          const mid=base.clone().lerp(tip,.47).add(V(0,3,3));
          for(const r of [-1,1])c.quad(base,mid.clone().add(V(r*2.7,1,-2)),tip,mid,r>0?0x8b9b34:0x62742c);
        }
      }
    }
  }
  // The shadows in the folded rock are painted into the vertices. The
  // deep occlusion stays put when the visible set of rooms changes.
  for(const m of c.finish(root,false)){
    m.receiveShadow=false;
    // Blend out before the near wall can turn back on itself under
    // perspective. The far rock is continuous behind this fold.
    const geometry=m.geometry,{position,color}=geometry.attributes;
    const inks=[];
    for(let i=0;i<position.count;i++){
      const y=-position.getY(i),x=position.getX(i);
      const alpha=1-S(y+Math.abs(x)*.45,172,383);
      inks.push(color.getX(i),color.getY(i),color.getZ(i),alpha);
    }
    geometry.setAttribute('color',new T.Float32BufferAttribute(inks,4));
    m.material=throatStock;
  }
}

function perches(g,{x,docks,width}){
  const c=new Cuts();
  for(const [i,y] of docks.entries()){
    const side=width!==900&&(i===1||i===4)?-1:1;
    const p=(u,h,z)=>V(x+side*u,-y+h,z);
    // Cap the existing footbridge with a short lantern-lit takeoff edge.
    pane(c,x+side*80,-y-8,43,41,12,80);
    c.rod(p(62,-2,3),p(62,-2,83),2.1,ivory);
    beacon(g,c,p(69,11,5),i%2?amber:blue,4.4);
    c.rod(p(74,-12,36),p(147,-92,-45),5,brass,foil);
    tube(c,p(84,-81,-17),p(204,-81,-17),5,brass);
    tube(c,p(84,-81,-17),p(84,-54,-136),5,brass);
    tube(c,p(84,286,-136),p(84,333,-255),6,brass);
  }
  c.finish(g);
}

function reservoir(g,w,h,x){
  const c=new Cuts(),rnd=random(4422),floor=group(g,V(0,-h+166,0));
  const basin=group(floor);
  for(let i=0;i<30;i++){
    const z=i*44-492;
    c.box(V(w*.5,-58,z),w+850,3,44,colour(i%3?0x166977:0x15576f,.33+.73*S(z,-501,79)));
    c.box(V(w*.5,-57,z+20),w+850,2,2,colour(0x327e89,.33+.73*S(z,-501,79)));
    for(let j=0;j<8;j++){
      const p=V(w*rnd(),-54,z+rnd()*22);
      c.tri(p,p.clone().add(V(21+43*rnd(),0,2)),p.clone().add(V(21,0,-8)),colour(j%3?0x4ba5ae:ivory,.17+.84*S(z,-501,137)));
    }
  }
  c.finish(basin,false);
  const shore=group(floor);
  for(let j=0;j<41;j++){
    const u=w*rnd(),r=38+45*rnd();
    boulder(c,V(u,-64,-458+46*sin(u*.017)),r,13+28*rnd(),r,0x163843,rnd);
  }
  c.finish(shore,false);
  for(let j=0;j<46;j++){
    const u=w-440*rnd(),z=-232-211*rnd();
    boulder(c,V(u,-71,z),55,60+242*rnd(),96,0x253f54,rnd);
  }
  for(let j=0;j<14;j++){
    const side=j%2?1:-1;
    stone(c,V(w-235+side*(83+104*rnd()),-59,-88+rnd()*78),42+rnd()*141,15+rnd()*24,side*35*rnd(),j%3?0x58adc9:0x84d6c9);
  }
  c.finish(floor);
  const stream=flume(floor,c,w-240,206,-125);
  const spray=cascade(floor,V(w-240,-54,-92));
  catwalk(c,x+48,x+211,0,44,98);
  pane(c,x,-19,43,110,15,98);
  for(const a of [-42,79,192])for(const z of [11,78])tube(c,V(x+a,-77,z),V(x+a,28,z),6,bronze);
  beacon(floor,c,V(x+181,38,9));
  c.finish(floor);
  const boat=group(floor);
  c.disc(V(),45,22,brass,foil,59,7);
  c.disc(V(0,11,0),62,6,ivory,undefined,62,7);
  c.rod(V(),V(0,126,0),2,brass);
  c.tri(V(0,123,0),V(-58,23,0),V(-3,23,17),milk);
  c.tri(V(0,112,0),V(40,27,-9),V(5,25,14),0xd56a25);
  c.finish(boat);boat.scale.z=.61;
  return t=>{
    boat.position.set(x+292+19*sin(t*.42),-46+2*sin(t*2),56);
    boat.rotation.y=-.48;boat.rotation.z=.042*sin(t*1.9);
    stream(t);spray(t);
  };
}

const workshops=[laboratory,dig,aquifer,nursery,stacks,reef];
export function station(scene){
  const rooms=workshops.map((make,i)=>{
    const root=group(scene);
    root.name=['Laboratory','Fossil dig','Hydroelectric plant','Grow room','Archive','Marine observatory'][i];
    shelf(root,i);architecture(root,i);
    return {root,run:make(root),start:-10};
  });
  let fixed,lower,flow;
  return {
    layout(plan){
      const {width,h,x,rows,docks,edge}=plan;
      if(fixed){
        fixed.traverse(o=>{if(o.isMesh)o.geometry.dispose()});
        scene.remove(fixed);
      }
      fixed=group(scene);
      caveMouth(fixed,plan);
      perches(fixed,plan);
      spiral(fixed,{x,docks});
      flow=connections(fixed,x,edge,docks,width===900);
      lower=reservoir(fixed,width,h,x);
      rooms.forEach(({root},i)=>{
        const side=width===1600&&(i===1||i===4)?-1:1;
        root.scale.x=side;
        root.position.set(x+side*423,-rows[i],0);
      });
      backing(fixed,plan,rooms);
    },
    activate(i,t){rooms[i].start=t},
    plant(t){return rooms[3].run.sow(t)},
    update(state){
      const {t,dt,centre,span}=state;
      lower(t);flow(t);
      for(const r of rooms){
        r.root.visible=Math.abs(-r.root.position.y-centre)<span*.5+581;
        if(!r.root.visible)continue;
        const u=t-r.start;
        r.run(t,S(u,0,.77)*(1-S(u,2.6,4.1)),dt);
      }
    }
  };
}
