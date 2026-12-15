import {V,Cuts,group,at,colour,ivory,lamp,clamp,random,S,L,foil,gold,ink} from './craft.js';
import {paperShadow} from './lighting.js';

// The crease beneath the windows follows the entire train, dipping to
// meet the magnet shoes under the two tapered cabs.
function capsule(rail,side,length){
  const car=group(rail),c=new Cuts(),body=group(car);
  if(side<0)body.rotation.y=Math.PI;
  const rows=[[-39,20,9],[-35,21,10],[-19,21,10],[7,21,10],[14,20,9.9],
    [21,18,9.6],[29,14,9],[35,10,7],[39,8,3],[40,6,.2]];
  const ribs=[[0,0],[.93,0],[1,.12],[1,.31],[1,.39],[.97,.46],[.91,.8],[.79,.89],[.51,.99],[0,1]];
  for(const s of [-1,1]){
    let prev;
    for(const [x,h,w] of rows){
      const section=ribs.map(([r,u])=>V(x,3+u*(h-3),w*r*s));
      const tint=[ink,0x263441,0xbf291d,0xf54320,0xffe8a0,0x132c3d,0x2c4954,0xfff4d9,0xfffced];
      if(prev)for(let j=0;j<9;j++){
        c.quad(prev[j],section[j],section[j+1],prev[j+1],tint[j],j===3||j===4?lamp:undefined);
        if(j===6)c.line([prev[j],section[j]],.43,0x64bdca,lamp);
      }
      prev=section;
    }
    for(const x of [-35,-9,10]){
      c.line([V(x,10,s*10),V(x-3,19,s*8.6)],1.04,ivory);
    }
    for(let j=0;j<8;j++)c.line([V(-31+j*5,12,9.96*s),V(-29+j*5,12,9.96*s)],.7,0xffd882,lamp);
    c.line([V(25,5,9.4*s),V(35,6,7.5*s),V(39,6,3*s)],.85,0xc9fcff,lamp);
  }
  c.box(V(-39,11,0),1.3,16,17,ink);
  c.box(V(-8,2,0),57,3,14,0x233340);
  c.box(V(-15,21,0),29,1,10,0xdb321d);
  for(const m of c.finish(body,false)){
    // The tunnel continues unseen behind its collar. Clip at the back
    // of the lining, not at the outer lip of the portal.
    m.material=m.material.clone();
    m.material.onBeforeCompile=(s,renderer)=>{
      paperShadow(s,renderer);
      s.vertexShader='varying float along;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nalong=(modelMatrix*vec4(position,1.)).x;');
      s.fragmentShader='varying float along;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',
        'if(along<989.0||along>'+length.toFixed(2)+')discard;');
    };
  }
  return car;
}

function portal(parent,x,s){
  const c=new Cuts();
  // Recessed mouth, cut stone voussoirs and a copper lip facing up-track.
  const point=(a,r,d)=>V(x+s*(d+Math.cos(a)*r*.52),6+r*Math.sin(a),Math.cos(a)*r);
  const mid=V(x+s*13,5,-4);
  for(let j=0;j<24;j++){
    const a=j*Math.PI/24,b=(j+1)*Math.PI/24;
    const A=point(a,19,0),B=point(b,19,0);
    c.tri(point(a,19,14),point(b,19,14),mid,0x101927);
    c.quad(A,B,point(b,19,14),point(a,19,14),0x333340);
    c.quad(A,B,point(b,26,0),point(a,26,0),j%3===0?0xc1b5a6:0xe3d7c3);
    c.line([A,B],1.34,gold,foil);
    c.line([point(a,16,4),point(b,16,4)],.95,0xffd585,lamp);
    c.quad(point(a,26,0),point(b,26,0),point(b,28,28),point(a,28,28),0x767583);
  }
  for(const d of [-1,1]){
    c.box(V(x+s*d*11,1,d*22),7,13,8,0xd6cab6);
    c.box(V(x+s*d*12,5,d*23),7,2,8,0xc3853a);
  }
  const top=V(x+s*32,26,17),toe=V(x+s*13,-36,34);
  c.tri(top,point(0,25,0),point(.94,26,0),0x6f787c);
  c.tri(top,toe,point(0,25,0),0x797a70);
  c.tri(top,toe,V(x+s*71,-53,32),0x647387);
  c.tri(top,V(x+s*62,-6,9),V(x+s*71,-53,32),0x576b49);
  c.line([top,toe],.64,ivory);
  const rock=V(x+s*42,-20,52),bottom=V(x+s*45,-61,51);
  c.tri(toe,top,rock,0x647d91);c.tri(toe,rock,bottom,0x708098);
  c.tri(top,rock,V(x+s*63,-36,49),0xa4a952);
  c.line([top,rock,bottom],.71,ivory);
  c.finish(parent);
}
export function railway(scene,actions,world){
  const c=new Cuts(),rnd=random(188);
  const start=982,end=1420,grade=.117;
  const rail=group(scene,at(start,456,-77));rail.rotation.z=grade;
  const size=(end-start)/Math.cos(grade);
  const cars=[-1,1].map(s=>capsule(rail,s,1406));
  const leaves=[];
  function deck(a,b,hinge,sign){
    const part=group(rail,V(hinge,0,0)),x=(a+b)/2-hinge,len=b-a;
    c.box(V(x,-3,0),len,4,16,0xc2a47f);
    c.box(V(x,-5.3,0),len,1.9,19,0x74563c);
    c.box(V(x,-1.6,9),len,1.5,1.5,0xffefd2);
    c.box(V(x,.35,0),len,1.6,10,0x553f30);
    for(const z of [-8,8]){
      c.box(V(x,4.2,z),len,1,1.1,0xead6a2);
      for(let i=a;i<b;i+=9)c.box(V(i-hinge,1,z),.8,7,1,0xe1c995);
    }
    if(sign){
      c.rod(V(0,-2,8),V(0,-2,15),4.2,0xc7802c,foil);
      c.rod(V(0,-2,15),V(0,-2,16),2,0xffe5a2,lamp);
      c.box(V(x,-5.2,9.8),len,1.54,1,0xe3a151,foil);
      leaves.push({part,sign});
    }
    c.finish(part);return part;
  }
  deck(0,141,0,0);deck(232,size,0,0);
  deck(141,186.5,141,-1);deck(186.5,232,232,1);
  portal(rail,21,-1);portal(rail,size-32,1);
  const pillars=[[-23,45],[46,129],[129,192],[244,155],[350,93],[457,60]];
  const plumb=(x,h,z)=>V(x-h*Math.tan(grade),-h,z);
  for(let i=1;i<pillars.length-1;i++){
    const [x,h]=pillars[i];
    const cross=t=>{
      const w=9.1+10*t,d=8+5*t;
      const loc=(dx,z)=>plumb(x+dx,7+t*h,z);
      return [loc(-w,6),loc(-1,6+d),loc(w,3),loc(w,-9),loc(-w,-9)];
    };
    const bands=Math.ceil(h/5.7);
    for(let j=0;j<bands;j++){
      const a=cross(j/bands),b=cross((j+1)/bands);
      for(let m=0;m<4;m++){
        const k=[0xe7d6cb,0xb7b9c2,0x7e7974,0xc7b39b][m];
        const parts=3+Math.floor(j/bands*2);
        for(let n=0;n<parts;n++){
          const u=n/parts,v=(n+1)/parts;
          const top=t=>a[m].clone().lerp(a[m+1],t);
          const bottom=t=>b[m].clone().lerp(b[m+1],t);
          c.quad(top(u),top(v),bottom(v),bottom(u),colour(k,.9+.16*rnd()));
        }
        if(m<2)c.line([a[m],a[m+1]],.18,colour(k,.72));
      }
    }
    c.line([cross(0)[1],cross(1)[1]],.53,0xf4dfc0);
    for(const side of [-1,1]){
      const cap=t=>plumb(x+side*t,7,9);
      c.quad(cap(12),cap(8),plumb(x+side*8,24,9),plumb(x+side*12,19,9),0xdbc3a9);
      c.line([plumb(x+side*9,25,8),cap(10),cap(15)],.72,ivory);
    }
  }
  // Thin, self-supporting arch rings with open spandrels. Their soffits
  // recede behind the pale leading edge, darkest at the springlines.
  for(let i=1;i<pillars.length;i++){
    if(i===3)continue;
    const x=pillars[i-1][0]+9,span=pillars[i][0]-9-x;
    const rib=(j,h,z)=>{
      const a=j*Math.PI/32;
      return plumb(x+span*(1-Math.cos(a))/2,29-20.5*Math.sin(a)+h,z);
    };
    for(let j=0;j<32;j++){
      const a=rib(j,0,7),b=rib(j+1,0,7);
      c.quad(a,b,rib(j+1,0,-8),rib(j,0,-8),0x765334);
      c.quad(a,b,rib(j+1,-3.5,7),rib(j,-3.5,7),0xb89f81);
      c.line([a,b],.88,0xffe6bb);
      if(j<2||j>=30||j===5||j===26){
        const p=rib(j,-2,6);
        c.rod(p,V(p.x,-5,6),1.1,0xdec4a1);
      }
    }
  }
  c.finish(rail);
  // Each carriage loses support independently. Keep both halves down
  // until the rear car has cleared the deck, then let the mechanism reset.
  const impacts=[];
  for(const side of [-1,1]){
    const fan=group(scene,V(1166+side*12,0,23));
    for(let i=0;i<11;i++){
      const a=i*2.4,h=12+30*rnd(),d=13+rnd()*32;
      const p=V(Math.cos(a)*d,h,Math.sin(a)*d);
      const k=V(-Math.sin(a)*6,0,Math.cos(a)*6);
      c.tri(V(),p,p.clone().multiplyScalar(.57).add(k),0xf8eedc);
      c.tri(V(),p,p.clone().multiplyScalar(.57).sub(k),0x91c6cd);
    }
    c.finish(fan,false);fan.visible=false;impacts.push(fan);
  }
  let falling=false,centre=204,dir=1,speed=65,opened=0,armed=false,crash=-10,call=-10;
  const summon=t=>{call=t};
  actions.push({name:'Mountain railway',z:-77,x:1187,y:435,w:364,h:66,run(t){
    if(armed||t-crash<3.35)return;
    armed=true;summon(t);
  }});
  actions.push({name:'Chalet',z:-4,x:735,y:570,w:132,h:84,run:summon});
  const gap=186.5;
  return (t,p,dt)=>{
    const age=t-crash;
    const target=armed||t-call<3?145:p&&Math.abs(p.y-430)<48&&p.x>start&&p.x<end?95:65;
    speed+=(target-speed)*(1-Math.exp(-dt*4));
    // A late click queues the next crossing. Don't drop the track out
    // from under a carriage that has already made it to the far side.
    const along=(centre-gap)*dir;
    const release=armed&&(along<=-10||along>=127);
    opened+=((release||age<2.19?1:0)-opened)*(1-Math.exp(-dt*6));
    for(const {part,sign} of leaves)part.rotation.z=sign*1.46*S(opened,0,1);
    if(falling&&age>=3.35){
      falling=false;centre=dir>0?size+75:-75;dir*=-1;
    }
    if(age>=3.35){
      // Run below ground only long enough for the last tail light to pass.
      centre+=dir*speed*dt;
      if(centre>size+79||centre< -79)dir*=-1;
      if(release&&(centre-gap)*dir>=-69&&(centre-gap)*dir<6){
        crash=t;falling=true;armed=false;
      }
    }
    const elapsed=t-crash;
    cars.forEach((car,i)=>{
      const first=(i===1)===(dir===1);
      const u=elapsed-(first?0:.76);
      const diving=elapsed<3.35&&u>=0;
      car.visible=!diving||u<1.45;
      if(!diving){
        const advance=elapsed<3.35?elapsed*106*dir:0;
        car.position.set(centre+(i?40:-40)+advance,0,0);
        car.rotation.set(0,0,0);
      }else{
        // The train tips over the lip and pitches forward into the gorge.
        const z=98*S(u,.21,1.14);
        const h=194*u*u;
        const overhang=clamp((centre-gap)*dir+40,-29,29);
        const x=gap+dir*(overhang*(1-S(u,0,.5))+(first?9:-9)*S(u,.5,1));
        car.position.set(x-h*Math.tan(grade),-h+z*.12,z);
        car.rotation.set(.49*u,0,-dir*(1.32*S(u,0,.54)+.23*u));
      }
      const s=(u-.89)/.85;
      const fan=impacts[i];
      fan.visible=s>0&&s<1;
      if(fan.visible){
        const scale=.21+1.36*s;
        fan.scale.set(scale,1.26*Math.sin(Math.PI*Math.sqrt(s)),scale);
      }
    });
    world.bridgeOpen=opened;
  };
}
