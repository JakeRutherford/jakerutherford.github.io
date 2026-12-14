import {Cuts,V,at,random,colour,row,dye} from "./craft.js";

// A fan of folded faces, running from a grassy seam down to a scree slope.
// The spine offsets lean into the hill rather than dropping vertically.
function spur(c,profile,z,base,run,seed){
  const r=random(seed);
  let prev;
  for(const [x,y,fall] of profile){

    const edge=at(x,y,z+16*r()),lip=at(x+6,y-4-r()*9,z-39);
    const drop=base-y;
    const toe=at(x+fall,base+15*r(),z+run);
    const rib=at(x+fall*.48+28*(r()-.53),y+drop*(.24+.53*r()),z+run*.6+r()*29);

    const back=at(x+18,y-2-r()*8,z-78);
    const facet=colour(0x8491a7,.92+r()*.32);
    if(prev){
      const {a,b,d,e,f}=prev;
      const steep=Math.abs(y-row(a))>Math.abs(x-a.x)*.82;
      c.quad(f,back,lip,b,steep?0x6f8394:0x8e9e42);
      c.quad(b,lip,edge,a,colour(steep?0x7991a5:0xbabd4e,.85+r()*.47));
      c.line([a,edge],.88,0xffe4a4);
      // Let the narrow highlight on the paper edge
      // taper out to a point partway down the slope.
      const seam=a.clone().lerp(edge,.185);
      c.tri(a,seam,d,colour(facet,1.45));
      c.tri(seam,edge,d,facet);
      c.tri(edge,d,rib,colour(facet,.72+.43*r()));
      c.tri(d,rib,e,colour(facet,.92));
      c.tri(e,rib,toe,colour(facet,.71+.25*r()));
      if(r()>.27)c.line([edge,d],.56,0xcacacc);
      c.line([a,d,e],.54,0xefddc4);
    }
    prev={a:edge,b:lip,d:rib,e:toe,f:back};
  }
}

// Break the east wall at changes of slope. Each course has its own
// skyline, knee and apron. The fold angles turn from one course to the
// next and leave open space for the viaduct and forested shoulder.
function ridge(c,sections,depth,seed,stone){
  const rnd=random(seed);
  let prev;
  for(const [x,y,u,v,w,h,shelf] of sections){
    const z=depth+14*rnd();
    const a=at(x,y,z),b=at(u,v,z+22+14*rnd()),d=at(w,h,z+52+17*rnd());
    const e=at(x+(shelf?10:-5),y-(shelf||-9),z-20);
    const f=at(w-22,638,z+72);
    if(prev){
      const [A,B,D,E,F]=prev;
      const tint=colour(stone,.84+.34*rnd());
      const prop=rnd();
      const lit=A.clone().lerp(a,.085+.24*prop);
      c.tri(A,lit,B,colour(tint,1.5));
      c.tri(lit,a,B,colour(tint,.9+prop*.32));
      c.tri(a,B,b,colour(tint,.63+.29*rnd()));
      c.tri(B,D,b,colour(tint,.9+prop*.14));
      c.tri(b,d,D,colour(tint,.76));
      c.quad(D,d,f,F,colour(tint,.78));
      if(shelf&&Math.abs(row(A)-y)<1.3*(x-A.x)){
        c.quad(E,e,a,A,colour(0xadb644,.83+rnd()*.43));
        c.line([A,a],.69,0xf4df9f);
      }else c.quad(E,e,a,A,colour(tint,.96));
      if(prop>.33)c.line([A,B,D],.51,0xc0c8ce);
      if(prop<.45)c.line([a,B],.46,0xccc9bd);
    }
    prev=[a,b,d,e,f];
  }
}
export function crags(scene){
  const c=new Cuts();
  ridge(c,[
    [968,493,908,531,867,590,5],[1063,435,991,472,935,603,6],
    [1130,389,1086,430,1014,580,3],[1192,358,1131,398,1060,552,11],
    [1235,331,1166,393,1121,507,13],[1259,308,1227,336,1149,489,3],
    [1287,303,1256,340,1179,521,3],[1302,302,1284,330,1216,484,2],
    [1335,301,1301,337,1240,494,2],[1355,302,1324,376,1253,526,1],
    [1372,302,1343,345,1285,494,2],[1397,306,1364,371,1331,518,4],
    [1412,313,1382,368,1346,522,8],[1509,343,1452,399,1360,568,6],
    [1581,336,1530,433,1508,535,8],[1712,305,1702,436,1662,560,8]
  ],-319,54,0x7196b6);
  ridge(c,[
    [961,509,940,534,920,610,8],[1014,460,981,499,966,615,6],
    [1116,439,1102,483,1062,562,4],[1151,378,1122,423,1071,572,8],
    [1190,358,1175,394,1134,479,7],[1244,342,1187,432,1141,511,8],
    [1273,331,1222,398,1168,526,11],[1301,309,1255,393,1205,543,8],
    [1331,354,1271,448,1242,511,0],[1378,405,1337,465,1350,561,0]
  ],-254,66,0x6988a9);
  // A shoulder descends in front of the gorge. Its foot stops behind
  // the two long piers, leaving both visible down to the talus.
  ridge(c,[
    [927,501,913,540,900,609,7],[978,470,955,520,923,581,4],
    [1038,488,1017,515,987,572,4],[1060,482,1042,509,1009,595,7],
    [1076,491,1082,518,1099,566,8],[1118,507,1098,523,1115,581,4],
    [1158,523,1169,550,1197,584,7],[1212,552,1233,571,1261,596,4],
    [1262,599,1248,612,1266,631,8]
  ],-211,76,0x67899c);
  ridge(c,[
    [841,568,826,592,818,619,4],[884,546,857,566,853,605,8],
    [917,523,883,566,864,617,7],[978,507,906,559,899,588,9],
    [998,493,975,542,935,594,10],[1033,489,1007,505,966,569,8],
    [1048,479,1021,515,988,565,7],[1061,507,1033,550,1016,604,0],
    [1077,517,1080,562,1050,609,3],[1089,555,1094,575,1091,608,0],
    [1105,611,1098,622,1103,637,0]
  ],-92,23,0x728ead);
  spur(c,[[1174,609,-2],[1203,554,-29],[1236,538,-40],[1255,496,-53],[1309,482,-54],
    [1331,481,-43],[1357,459,-47],[1403,440,-42],[1461,414,-67],[1512,433,-51],
    [1596,395,-47],[1659,362,-38],[1732,336,-21]],-115,674,112,469);
  spur(c,[[1169,637,-23],[1201,583,-28],[1222,567,-49],[1241,551,-67],[1288,535,-65],
    [1303,512,-31],[1364,497,-74],[1401,475,-32],[1448,473,-43],[1477,473,-19],[1518,464,-31],[1544,458,-45],
    [1587,460,-67],[1633,444,-48],[1688,429,-49],[1748,419,-18]],-21,690,139,94);
  // A shelf of darker schist takes the compressive load of the four
  // brackets. Fade its recess into the rock below the lip.
  const sockets=[[1442,463,1445,504],[1460,458,1466,510],[1484,455,1477,526],
    [1495,453,1507,515],[1519,450,1511,532],[1535,450,1529,514],[1556,448,1544,499]];
  let last;
  for(const [x,y,u,v] of sockets){
    const back=at(x,y,66),knee=at(u,v,49);
    const toe=at(u-15,v+26,-4);
    if(last){
      const [a,b,d]=last;
      c.quad(dye(a,0x443926),dye(back,0x4b3b2b),dye(knee,0x6b6974),dye(b,0x777377));
      c.quad(b,knee,dye(toe,0x82808b),dye(d,0x868490));
    }
    last=[back,knee,toe];
  }
  // Distant snow and low shelf partially obscure the pier footings.
  const snow=[ [1020,606],[1040,601],[1056,604],[1064,608],[1085,603],[1103,607],
    [1115,600],[1124,599],[1131,602],[1148,593],[1159,594],[1177,585],[1197,580] ];
  for(let i=1;i<snow.length;i++){
    const [x,y]=snow[i-1],[u,v]=snow[i];
    const a=at(x,y,-1),b=at(u,v,0),d=at(x-14,627,26),e=at(u-14,627,26);
    c.quad(a,b,e,d,0xcbddef);
    c.tri(a,b,d.clone().add(V(0,.4,1.7)),0xe3edfc);
  }
  c.finish(scene);
}
