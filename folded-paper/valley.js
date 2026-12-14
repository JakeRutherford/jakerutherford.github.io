import {V,T,Cuts,L,S,random,at,row,colour,dye} from "./craft.js";
import {crags} from "./crags.js";
import {groundMaterial} from "./ground.js";
import {ridge} from "./ridge.js";

function interp(profile,x){
  let i=1;
  while(i<profile.length-1&&x>profile[i][0])i++;
  const [a,b]=profile[i-1],[c,d]=profile[i];
  return L(b,d,T.MathUtils.clamp((x-a)/(c-a),0,1));
}

// Contours run across the landscape. Objects and paths use the same
// barycentric coordinates as the triangles supporting them.
function terrain(c,defs,colours,step,seed,rise){
  const r=random(seed);
  const layers=defs.map(([z,profile])=>{
    const a=[];
    for(let x=-100;x<1810;x+=step){
      const depth=z;
      a.push(at(x,interp(profile,x)+rise*(r()-.5),depth));
    }
    return a;
  });
  const pasture=seed===202||seed===740;
  if(!pasture)for(let j=1;j<layers.length;j++){
    const prev=layers[j-1],next=layers[j];
    for(let i=1;i<prev.length;i++){
      const a=prev[i-1],b=prev[i],d=next[i-1],e=next[i];
      const col=colour(colours[j-1],.81+.37*r());
      c.tri(a,d,b,col);c.tri(b,d,e,colour(col,.89+.23*r()));
      // Exposed fibre along the lip of the next sheet.
      const lift=V(0,.92,.21);
      c.quad(a.clone().add(lift),b.clone().add(lift),b.clone().lerp(e,.021).add(lift),a.clone().lerp(d,.021).add(lift),0xffe4a2);
    }
  }
  // Continue the same cut sheets past the two camera edges. Decay the
  // slope towards the front so the lip remains level across the panorama.
  const surface=(x,t)=>{
    if(seed===740&&(x< -100||x>1748)){
      const end=x<0?-100:1748,d=Math.abs(x-end);
      const p=surface(end,t);
      const rise=(1-t/5)*(x<0?52:129)*S(d,0,427);
      p.x=x;
      p.y+=rise+S(d,0,170)*(8*Math.sin(d*.024+t)+15*Math.sin(d*.012-t*.63));
      return p;
    }
    const i=Math.floor((x+100)/step),u=(x+100)/step-i;
    const j=Math.min(Math.floor(t),layers.length-2),v=t-j;
    const a=layers[j][i],b=layers[j][i+1],d=layers[j+1][i],e=layers[j+1][i+1];
    if(u+v<=1)return a.clone().multiplyScalar(1-u-v).addScaledVector(b,u).addScaledVector(d,v);
    return e.clone().multiplyScalar(u+v-1).addScaledVector(b,1-v).addScaledVector(d,1-u);
  };
  if(pasture)meadow(c,surface,seed===202);
  return surface;
}

// Sweep broad interlocking cuts down the meadows. Every contour uses the
// same height field as the path and footings, with a small overlap.
function meadow(c,surface,far){
  const knots=far?[0,.69,1.18,1.61,2.08,2.51,2.91,3.53,4.01,4.37,4.85,5.42,6]:[0,.78,1.38,2.11,2.8,3.38,4.25,5];
  const grass=far?[0x8b953e,0xb1b045,0xdfc84c,0xdfca63,0x99a032,0xc8bb3d,0xc3ae3b,0x8b9832,
     0xe9ca55,0xb9b42e,0xb2aa35,0xc6b749]:[0x949538,0xb7ab36,0xaaa137,0xb5a63a,0x93902d,0x8b882b,0x78792c];
  const width=far?1.75:2.7;
  function along(x,j){
    if(j===0||j===knots.length-1)return knots[j];
    const bend=.105*Math.sin(.022*x+1.87*j)+.064*Math.sin(.011*x-.72*j);
    return knots[j]+bend*(far?1:1.63);
  }
  for(let j=0;j<grass.length;j++){
    let last;
    for(let x=far?-76:-1028;x<=(far?1772:2700);x+=14){
      const u=along(x,j),v=along(x,j+1);
      const first=surface(x,u),end=surface(x,v);
      const swing=1.09+.21*Math.sin(.014*x+j*2.8)+.12*Math.cos(.023*x-j*.89);
      const lip=end.clone().add(V(0,width,0));
      const band=[
        dye(first.clone().add(V(0,-.65,0)),grass[j],.78*swing),
        dye(surface(x,L(u,v,.16)),grass[j],.98*swing),
        dye(surface(x,L(u,v,.62)).add(V(0,width*.61,0)),grass[j],swing),
        dye(lip.clone(),grass[j],1.18*swing)
      ];
      if(last){
        for(let k=0;k<3;k++)c.quad(last.band[k],band[k],band[k+1],last.band[k+1]);
        const hem=far?.92:1.37;
        c.quad(last.lip,lip,lip.clone().add(V(0,-hem,.02)),last.lip.clone().add(V(0,-hem,.02)),0xffe796);
        c.quad(last.lip.clone().add(V(0,-hem,.02)),lip.clone().add(V(0,-hem,.02)),end.clone().add(V(0,-.86,0)),last.end.clone().add(V(0,-.86,0)),0x86652d);
      }
      last={band,end,lip};
    }
  }
}

export function landscape(scene,stock){
  ridge(scene,stock);
  crags(scene);
  const c=new Cuts();
  const hill=terrain(c,[
    [-665,[[0,395],[380,344],[538,361],[738,431],[902,487],[1050,510],[1270,378],[1420,352],[1630,293],[1760,305]]],
    [-521,[[0,386],[405,375],[555,433],[680,451],[890,526],[1040,564],[1180,464],[1330,369],[1550,365],[1770,299]]],
    [-401,[[0,467],[515,439],[689,505],[998,574],[1150,548],[1310,409],[1492,437],[1750,383]]],
    [-247,[[0,495],[700,518],[980,586],[1100,628],[1160,630],[1270,527],[1720,460]]],
    [-81,[[0,620],[800,600],[1080,640],[1200,636],[1250,603],[1720,552]]],
    [44,[[0,689],[1720,642]]]
  ],[0xb6b55c,0x71905d,0x689378,0x5f7977,0x526f8d],49,69,13);

  const village=terrain(c,[
    [-357,[[0,418],[320,434],[488,456],[620,467],[764,487],[900,550],[1050,624],[1800,752]]],
    [-257,[[0,445],[377,464],[488,483],[649,484],[813,520],[940,587],[1045,634],[1800,747]]],
    [-162,[[0,440],[310,452],[515,499],[670,516],[805,527],[943,584],[1110,688],[1750,780]]],
    [-63,[[0,503],[347,524],[500,556],[645,575],[810,593],[910,585],[1020,649],[1800,810]]],
    [33,[[0,528],[350,586],[495,570],[661,603],[817,611],[940,638],[1120,714],[1800,835]]],
    [121,[[0,588],[404,614],[564,632],[650,640],[837,662],[1010,713],[1800,826]]],
    [243,[[0,666],[418,667],[546,690],[751,730],[1800,903]]]
  ],[0xabaa3e,0xd4c351,0xb1b33a,0xe7ce5f,0xb4ad36,0x9b9a30],67,202,5);

  const cliff=terrain(c,[
    [-514,[[-100,861],[1040,700],[1190,406],[1340,346],[1490,357],[1630,298],[1810,325]]],
    [-391,[[0,980],[1104,678],[1248,461],[1320,332],[1398,331],[1465,391],[1618,325],[1800,374]]],
    [-252,[[0,980],[1129,715],[1270,481],[1390,404],[1492,431],[1633,375],[1800,381]]],
    [-142,[[0,980],[1190,691],[1306,500],[1430,469],[1559,469],[1700,422],[1800,466]]],
    [-42,[[0,980],[1165,681],[1250,528],[1401,492],[1540,500],[1655,435],[1800,489]]],
    [80,[[0,1022],[1125,683],[1196,630],[1450,648],[1590,627],[1670,560],[1800,595]]],
    [235,[[0,1050],[1240,801],[1620,711],[1800,687]]]
  ],[0x889441,0x536884,0x97a443,0x9ea340,0x65798f,0x546178],34,720,14);

  const bank=terrain(c,[
    [660,[[-100,530],[200,625],[389,723],[614,797],[782,852],[850,858],[1104,825],[1290,782],[1437,750],[1605,779],[1750,712]]],
    [786,[[-100,605],[295,735],[530,796],[756,839],[875,848],[1055,832],[1250,807],[1370,788],[1500,806],[1710,772]]],
    [930,[[-100,686],[166,720],[356,766],[646,851],[850,882],[1004,853],[1180,845],[1390,817],[1470,828],[1680,813]]],
    [1045,[[-100,772],[250,816],[487,846],[678,900],[812,914],[1001,892],[1240,906],[1510,840],[1780,808]]],
    [1205,[[-100,851],[194,891],[441,936],[660,919],[871,965],[1134,935],[1234,957],[1497,923],[1710,864]]],
    [1335,[[-100,934],[163,961],[389,987],[690,971],[912,995],[1260,977],[1430,993],[1660,940],[1850,965]]]
  ],[0xb4ae3d,0xc4b13e,0xada937,0x999532,0x757226],44,740,7);
  const ground=groundMaterial();
  for(const m of c.finish(scene))m.material=ground;
  return {hill,village,bank,cliff,ground};
}
