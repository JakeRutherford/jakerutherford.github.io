import {T,paper} from "./craft.js";

// Narrow pools of ambient shade below fixed footings. Project onto the
// receiving sheets in world XZ, so the colour never bleeds onto the props
// or across open water. Moving parts still cast the directional shadow.
export function groundMaterial(){
  const size=1024,unit=size/2048;
  const mask=new Uint8Array(size*size).fill(255);
  function shade(x,z,w,d,density){
    const a=x*unit,b=(z+680)*unit;
    const h=w*unit,r=d*unit;
    for(let j=Math.max(0,Math.floor(b-2*r));j<Math.min(size,b+2*r);j++){
      for(let i=Math.max(0,Math.floor(a-2*h));i<Math.min(size,a+2*h);i++){
        const k=((i-a)/h)**2+((j-b)/r)**2;
        if(k<4)mask[j*size+i]*=1-density*Math.exp(-k*1.42);
      }
    }
  }
  for(const [x,z,w,d] of [[36,831,176,159],[203,730,105,110],[317,761,88,89],[429,756,70,60],
    [528,728,42,48],[1289,760,49,51],[1327,747,36,42],[1647,759,67,79],[735,-4,82,59],
    [461,-44,54,39],[609,45,42,30],[682,-212,54,34],[499,-214,102,99],[1032,993,164,102],
    [1444,1000,108,75],[284,991,98,67],[391,1222,73,55]]){
    shade(x+14,z-12,w*1.28,d*1.25,.36);
    shade(x,z,w*.75,d*.85,.48);
  }
  for(const x of [42,140,228,291,549,636,1015,1380,1479,1569,1660]){
    shade(x,1238,87,97,.63);
  }
  const tex=new T.DataTexture(mask,size,size,T.RedFormat);
  tex.magFilter=tex.minFilter=T.LinearFilter;
  tex.needsUpdate=true;
  const ground=paper.clone();
  ground.onBeforeCompile=(shader,renderer)=>{
    paper.onBeforeCompile(shader,renderer);
    shader.uniforms.ambientMap={value:tex};
    shader.fragmentShader='uniform sampler2D ambientMap;\n'+shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',`
        float contact=texture2D(ambientMap,(fibre.xz+vec2(0.,680.))/2048.).r;
        diffuseColor.rgb*=mix(vec3(.16,.105,.073),vec3(1.065,1.04,1.02),contact);
        #include <roughnessmap_fragment>`);
  };
  return ground;
}
