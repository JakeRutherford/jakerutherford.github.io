import {T,V,at,mesh,L,S,random} from "./craft.js";

// The snow cornices have very specific asymmetric silhouettes. Each knot
// marks a crease on the skyline, with a second and third course running
// down the face. UVs stay on the ridge, even when drawing its reflection.
const crests=[
  [0,318],[238,293],[276,278],[302,269],[314,278],[338,281],[384,304],
  [415,291],[446,306],[477,316],[506,308],[533,319],[565,313],[604,295],
  [635,315],[652,310],[666,315],[694,301],[706,303],[724,307],[733,295],
  [741,296],[755,287],[775,278],[791,283],[808,264],[817,264],[836,239],
  [849,240],[867,215],[877,210],[887,200],[894,200],[908,188],[934,205],
  [943,204],[975,224],[988,218],[1003,222],[1016,206],[1027,207],[1040,196],
  [1050,196],[1066,172],[1078,156],[1090,156],[1117,136],[1146,164],[1159,162],
  [1179,191],[1191,183],[1200,191],[1210,188],[1236,216],[1248,217],[1260,229],
  [1275,231],[1304,251],[1365,259],[1403,261],[1439,251],[1471,238],[1500,252],
  [1517,249],[1539,256],[1566,230],[1575,232],[1598,218],[1624,235],[1656,236],[1700,247]
];
const foot=[[0,350],[436,343],[535,360],[686,397],[751,423],[860,468],[956,486],
  [1026,456],[1104,435],[1179,370],[1240,314],[1254,256],[1271,222],[1290,209],[1327,201],
  [1366,208],[1399,264],[1418,304],[1481,294],[1608,267],[1700,236]];
function line(x){
  const i=foot.findIndex(([u])=>u>x);
  if(i<1)return 320;
  const [a,b]=foot[i-1],[c,d]=foot[i];return L(b,d,(x-a)/(c-a));
}
export function ridge(scene,stock){
  const rng=random(263),xyz=[],uv=[],rgb=[],ix=[];
  for(const [i,[x,y]] of crests.entries()){
    const crag=S(x,635,843)*(1-S(x,1190,1395));
    const spine=-1420+crag*408+(i%2===0?1:-1)*(17+49*rng());
    const levels=[0,.22,.48,.79,1];
    for(const [j,u] of levels.entries()){
      const X=x-u*(57+139*crag)+u*(x-990)*.075;
      const Y=L(y,610,u);
      const p=at(X,Y,L(spine,-529,u)+(rng()-.5)*55);
      xyz.push(p.x,p.y,p.z);
      // Only the band from row 112 to 512 contains sampled ink. The
      // extra margin around the snow line protects the mipmap edges.
      uv.push(X/1672,1-(Y-112)/400);
      rgb.push(...new T.Color(0x7597b5).multiplyScalar(.69+rng()*.59).toArray());
      if(i&&j){
        const k=xyz.length/3-1;
        ix.push(k-6,k-5,k,k-6,k,k-1);
      }
    }
  }
  const geo=new T.BufferGeometry();
  for(const [name,values,n] of [['position',xyz,3],['uv',uv,2],['color',rgb,3]])geo.setAttribute(name,new T.Float32BufferAttribute(values,n));
  geo.setIndex(ix);geo.computeVertexNormals();
  const boundary=new Float32Array(1672);
  for(let x=0;x<1672;x++)boundary[x]=line(x);
  const limits=new T.DataTexture(boundary,1672,1,T.RedFormat,T.FloatType);
  limits.needsUpdate=true;
  const surface=new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,
    uniforms:{art:{value:stock},limits:{value:limits}},
    vertexShader:`
      varying vec2 coords;varying vec3 shade;
      void main(){
        coords=uv;
        shade=color*(.87+.31*abs(dot(normal,normalize(vec3(-.8,1.,.6)))));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 coords; varying vec3 shade;
      uniform sampler2D art,limits;
      void main(){
        float bottom=texture2D(limits,vec2(coords.x,.5)).r;
        float y=112.+(1.-coords.y)*400.;
        float fade=smoothstep(bottom-22.,bottom,y);
        gl_FragColor=vec4(mix(texture2D(art,coords).rgb,shade,fade),1.);
      }`
  });
  mesh(scene,geo,surface,false).name="Snowline";
}
