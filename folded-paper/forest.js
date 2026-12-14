import {V,S,Cuts,random,at,row,group,colour,tau,dye} from './craft.js';
const {sin,cos}=Math;

// Each bough has a valley fold and two scored peaks. The lighter edge
// wraps down around the thickness of the card at the lifted tips.
function boughs(c,p,h,tint,tiers,animate,outer){
  const large=h>400;
  const sectors=5,steps=large&&!outer?10:6;
  const profile=outer?[0,.37,.61,.78,.88,.95,1]:[0,.23,.39,.54,.66,.76,.84,.91,.953,.982,1];
  const trunk=h*.026;
  c.rod(p.clone().add(V(0,-24,0)),p.clone().add(V(0,h*.71,0)),trunk,0x694727,undefined,h*.009,8);
  for(let j=0;j<=4;j++){
    const a=.32+j*.63;
    c.rod(p.clone().add(V(trunk*cos(a),-6,trunk*sin(a))),
      p.clone().add(V(trunk*.68*cos(a),h*.34,trunk*.68*sin(a))),.64,0xac7b42,undefined,.38,4);
  }
  for(let j=0;j<tiers;j++){
    const f=j/tiers,base=h*(.14+.79*f+.011*cos(j*2+p.x));
    const radius=h*(large?.265:.293)*(1-.904*f)*(1+.055*sin(j*2+p.x));
    const height=Math.min(h-base,h*(.391-.17*f));
    const axis=p.clone().add(V(0,base+height,0));
    // Let the lowest folds hang over the foot of the tree. The next
    // tier follows partway so the layers keep their overlap.
    const drop=h>300?.073:h>200?.052:0;
    axis.y-=h*drop*Math.max(0,1-j*.55);
    const cuts=new Cuts();
    const points=(i,t)=>{
      const s=i%steps/steps;
      const peak=1-Math.abs(s*2-1);
      const a=tau*i/(sectors*steps)+.28+.115*sin(j*2.3+p.x)-.019*j;
      const flare=.14*t+.24*t*t+.62*t**3.45;
      const u=radius*flare*(1-.107*peak+.057*cos(3*a+j));
      const lift=.035+.088*(1-peak)**1.62+.026*sin(a*3+j);
      const y=-height*(t+.34*t*(1-t)-lift*t**5)+u*sin(a)*(.034+.075*cos(1.83*j+p.x));
      // The trees form a series of folded fans. Narrow each crown in
      // depth along the view axis, preserving the profile of the cut.
      const z=u*sin(a);
      const point=V(u*cos(a),y-.54*z*.332,.46*z);
      // Follow the rock silhouette, leaving a few slivers of bark.
      if(!outer&&j<2&&h>300){
        const x=p.x+point.x;
        const stop=x<150?601:x<315?601+.48*(x-150):x<610?680+.19*(x-315):756;
        const excess=row(axis)+.315*point.z-.949*point.y-stop;
        if(excess>-10)point.y+=Math.max(0,excess+10)**2/(Math.max(0,excess+10)+10)*1.09;
      }
      const shadow=.081+1.02*S(t,.47,.982);
      const light=.79+.29*cos(a*2.7-.1)+.09*sin(a*4.12)+.27*peak;
      return dye(point,tint,light*shadow*(.95+.41*f));
    };
    const thick=large?2.1:1.02;
    for(let n=0;n<steps*sectors;n++){
      let last;
      for(const t of profile){
        const a=points(n,t),b=points(n+1,t);
        if(last){
          cuts.quad(last.a,a,b,last.b);
          if(n%steps===0||n%steps===steps/2){
            const w=.003*radius+.061;
            cuts.rod(last.a,a,w,n%steps?0xb5ad74:0xefd698,undefined,w,4,true);
          }
        }
        last={a,b};
      }
      const a=last.a.clone(),b=last.b.clone(),lift=V(0,-thick,0);
      cuts.quad(a,b,b.clone().add(lift),a.clone().add(lift),0xe8a447);
      cuts.quad(a,b,points(n+1,.994).clone().add(V(0,.3,0)),points(n,.994).clone().add(V(0,.3,0)),0xffebac);
    }
    animate(cuts,axis,radius,height,j);
  }
}

export function spruce(c,p,h,k,tiers,animated,outer=false){
  if(animated)return boughs(c,p,h,k,tiers,animated,outer);
  const count=h>42?10:7;
  if(h>41)c.rod(p.clone().add(V(0,-5,0)),p.clone().add(V(0,h*.7,0)),h*.042,0x573d20,undefined,h*.014,5);
  for(let j=0;j<tiers;j++){
    const f=j/tiers,base=h*(.07+.89*f),radius=h*(tiers===6?.157:.255)*(1-.88*f);
    const height=Math.min(h-base,h*(.48-.14*f));
    const top=p.clone().add(V(0,base+height,0));
    const pt=(i,t)=>{
      const a=i*tau/count+.27+j*.57;
      const u=radius*(.31*t+.69*t*t)*(1+.14*(i%2));
      return dye(top.clone().add(V(u*cos(a),-height*(t-.065*t**6),u*sin(a))),k,(.24+.93*t)*(.74+.73*f));
    };
    for(let n=0;n<count;n++){
      const a=pt(n,.71),b=pt(n+1,.71),x=pt(n,1),y=pt(n+1,1);
      c.tri(dye(top,k,.55+f),a,b);
      c.quad(a,x,y,b);
      if(h>86)c.quad(x.clone(),y.clone(),y.clone().add(V(0,-.83,0)),x.clone().add(V(0,-.83,0)),0xcdad54);
    }
  }
}

export function forest(scene,{hill,cliff,village,bank}){
  const r=random(496),c=new Cuts(),tiers=[];
  for(let i=0;i<175;i++){
    const x=150+1570*r(),t=.41+r()*2.33;
    const p=hill(x,t);
    if(row(p)>553||x>870&&x<1260&&t>1.15||x>1190&&x<1430)continue;
    const h=(20+39*r()**2)*(.76+t*.21);
    spruce(c,p,h,colour(0x486a50,.74+.8*r()),3);
  }
  // A broken belt of firs follows the crest behind the copper flower.
  for(let j=0;j<58;j++){
    const x=245+j*8+r()*6,t=.79+r()*.45;
    const p=hill(x,t);
    spruce(c,p,21+r()*41,colour(0x45644b,.81+r()*.41),3);
  }
  for(let i=0;i<145;i++){
    const x=1170+r()*545,t=r()*3.6,p=cliff(x,t);
    if(p.y<7||row(p)>490||x>1265&&x<1426&&t<1.44||x<1470&&t>1.4)continue;
    spruce(c,p,18+r()**2*50,colour(0x476442,.61+.72*r()),4);
  }
  // Short spruces break the skyline where the two rock shelves meet.
  for(const [x,y,z,h] of [
    [1131,386,-342,22],[1146,381,-341,31],[1164,370,-339,29],[1183,360,-341,46],[1210,343,-339,32],[1234,325,-346,36],[1248,319,-343,25],
    [1396,310,-343,36],[1417,317,-341,32],[1436,322,-341,22],[1443,323,-345,16],[1456,326,-340,18],
    [1551,350,-314,81],[1589,335,-315,82],[1640,328,-315,109],[1667,319,-319,120],
    [997,477,-145,21],[1023,487,-146,29],[1052,489,-146,34],[954,510,-155,35],[978,490,-145,46],[1003,484,-162,30],[1038,473,-165,26],[1064,492,-170,32],
    [1268,490,-146,48],[1298,490,-146,61],[1326,482,-142,41],[1347,466,-150,38],
    [1415,419,-233,61],[1431,414,-226,88],[1454,433,-229,110],[1485,430,-228,71],[1539,416,-229,106]
  ]) spruce(c,at(x,y,z),h,colour(0x476333,.7+.56*r()),4);
  for(let j=0;j<71;j++){
    const x=335+r()*658,t=r()*1.21;
    if(x<656&&x>375||Math.abs(x-687)<56||x<813&&t>.81)continue;
    const p=village(x,t);
    if(p.y>0)spruce(c,p,23+r()*48,colour(0x425f38,.77+r()*.45),4);
  }
  for(const [x,t,h] of [[344,3,126],[373,4,108],[403,3,85],[417,3,68],[635,1.3,68],[653,1.45,59],[666,2.89,55],[751,1.61,82],[773,1.7,64],[800,1.9,61],[827,3.74,42],[850,3.5,69],[880,3.61,71],[910,3.42,78],[931,3.52,61],[955,3.62,43],[973,3.68,34],[997,3.37,27],[897,3.7,41],[924,3.34,54],[954,3.3,52],[397,4.4,73],[652,4.35,41],[484,5.2,83],[505,5.22,53]]){
    const p=village(x,t);if(p.y>3)spruce(c,p,h,colour(0x516a31,.68+.66*r()),5);
  }
  // A second stand behind the front firs closes the bright gaps through
  // the trunks. Keep the valley between the tallest trees open.
  const rear=new Cuts();
  for(const [x,y,z,h] of [[-21,622,183,396],[84,642,58,326],[176,659,123,276],
    [252,672,64,239],[305,704,149,202],[358,710,83,164],[419,763,146,135]]){
    spruce(rear,at(x,y,z),h,0x253d26,6);
  }
  rear.finish(scene);
  for(const [x,y,z,h] of [[918,525,-51,40],[935,509,-10,53],[949,502,-12,71],[964,497,-14,77],[978,493,-10,57],[979,482,-95,49],
    [1002,492,-101,27],[1041,489,-108,22],[1051,502,-110,33],[1064,513,-111,28],
    [1084,507,-190,19],[1111,521,-189,24],[1133,521,-189,24],[1148,530,-184,28],
    [1158,531,-189,27],[1171,537,-185,28],[1185,543,-183,24],[1192,548,-188,31],
    [1337,480,-145,38],[1354,461,-150,40],[1372,461,-166,31],[1382,452,-146,37],
    [1406,432,-169,85],[1414,431,-148,58],[1242,336,-251,18],[1257,331,-252,20],
    [1275,327,-251,21],[1293,320,-252,20],[1404,310,-322,27],[1429,320,-322,33]]){
    spruce(c,at(x,y,z),h,colour(0x425d39,.77+.36*r()),4);
  }
  // Stagger the crowns front-to-back. The lower tiers need room to
  // swing past one another and behind the near edge of the outcrops.
  const edges=[];
  for(const [x,t,h,z] of [[41,1.31,848,503],[203,.56,618,273],[315,.82,431,437],
    [433,.67,271,767],[537,.51,170,808],[576,.71,131,759],
    [1661,.79,314,587],[1289,.79,121,604],[1327,.69,92,531]]){
    const p=at(x,row(bank(x,t)),z);
    const offset=x===315?55:x===1289||x===1327?167:0;
    const trunk=offset?new Cuts():c;
    spruce(trunk,p,h,x<200?0x365139:x>1250?0x778539:0x436936,h>700?9:h>500?10:h>290?7:h>160?5:4,(b,axis,radius,length,j)=>{
      const g=group(scene,axis);b.finish(g);
      if(offset)edges.push({tree:g,x,offset});
      tiers.push({g,axis,radius,y:row(axis)+length*.79,j,bend:0});
    });
    if(offset)for(const tree of trunk.finish(scene))edges.push({tree,x:0,offset});
  }
  c.finish(scene);
  return (time,p,dt,still,portrait)=>{
    for(const {tree,x,offset} of edges)tree.position.x=x+(portrait?offset:0);
    for(const a of tiers){
      const dx=p?p.x-a.g.position.x:1000,dy=p?p.y-a.y:1000;
      const distance=Math.hypot(dx,dy);
      const wind=(1-S(distance,12,a.radius+100))*Math.tanh(dx/40);
      a.bend+=(-wind*.093-a.bend)*(1-Math.exp(-dt*5.6));
      a.g.rotation.z=a.bend+.006*sin(time*1.47+a.axis.x*.012-a.j*.31);
      a.g.rotation.x=.43*Math.abs(a.bend)+.003*sin(time*1.69+a.j*.81);
    }
  };
}
