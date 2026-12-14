import {T,V,mesh} from './craft.js';

// One viewport-sized render target for the entire descent. A shifted
// perspective keeps the cut plane locked to the page, while objects
// in front and behind have genuine perspective and occlude one another.
export function illumination(canvas,scene){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,premultipliedAlpha:false,antialias:false,powerPreference:'high-performance'});
  const camera=new T.PerspectiveCamera(40,1,400,5500);
  const main=new T.DirectionalLight(0xffe1ac,3.38);
  main.castShadow=true;
  main.shadow.mapSize.set(2048,2048);main.shadow.normalBias=1.13;main.shadow.bias=-.00022;
  const fill=new T.DirectionalLight(0xa3e7ff,1.29);
  fill.position.set(400,350,-1100);
  const lamps=[0,1,2].map(()=>new T.PointLight(0xffc071,84500,533,2));
  scene.add(main,main.target,fill,new T.HemisphereLight(0xf1f6ff,0xeac7b8,1.18),...lamps);
  scene.background=new T.Color(0x162031);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;

  const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),samples:4});
  const post=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,2);
  const resolution=new T.Vector2();
  const uniforms={colour:{value:target.texture},depth:{value:target.depthTexture},
    stairwell:{value:new T.Vector2()},
    joinLine:{value:new T.Vector4()},resolution:{value:resolution},pixel:{value:1}};
  // Short-range contact shadows in the folds and along rock seams.
  const shader=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
    varying vec2 st;
    uniform vec4 joinLine;uniform sampler2D colour,depth;uniform float pixel;uniform vec2 resolution,stairwell;
    float noise(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
    float z(vec2 p){return 2200000./(5500.-5100.*texture2D(depth,p).r);}
    float occlude(float f){return clamp(.78*(f-.12),-.9,1.)*(1.-smoothstep(3.,13.,abs(f)));}
    void main(){
      float d=z(st);
      vec2 paper=vec2(gl_FragCoord.x,gl_FragCoord.y-joinLine.x/pixel);
      float grain=noise(floor(paper));
      vec3 base=texture2D(colour,st).rgb;
      vec2 dir=vec2(cos(grain*3.142),sin(grain*3.142));
      float dark=0.,edge=0.;
      for(int i=0;i<12;i++){
        float k=float(i)/12.,size=1.25*pixel+k*k*59.;
        vec2 offset=size*dir/pixel/resolution;
        float a=d-z(st-offset),b=d-z(st+offset);
        dark+=max(0.,occlude(a/size)+occlude(b/size));
        if(i<2)edge+=smoothstep(8.,43.,max(-a,-b));
        dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
      }
      base*=exp(-.086*dark);
      base+=vec3(.8,.53,.31)*edge*.018;
      // Only the back wall blends into the layers of earth. Keep the
      // entrance and its flying robots solid up to the meadow.
      float page=joinLine.x+(1.-st.y)*joinLine.y;
      // Stagger the transition between strata along broken folds. The
      // ends of buried roots should recede behind the top layers of soil.
      float x=st.x*resolution.x*pixel;
      // On phones, the stairs and pipes run behind the first two roles.
      // Fade the light between the landings, leaving the robot route on the left clear.
      float shade=smoothstep(185.,320.,page-stairwell.x)
        *smoothstep(215.,335.,stairwell.y-page)*smoothstep(75.,167.,x);
      base=mix(base,base*.085+vec3(.003,.006,.011),shade);
      float crease=abs(fract(.0035*x)-.5)+.43*abs(fract(.0102*x+.37)-.5);
      float wall=smoothstep(joinLine.w*(.33-crease),joinLine.w*(.94-.45*crease),page);
      float foreground=1.-smoothstep(joinLine.z+18.,joinLine.z+41.,d);
      gl_FragColor=vec4(base,max(wall,foreground));
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(grain-.5)*.028;
    }`});
  mesh(post,new T.PlaneGeometry(2,2),shader,false).frustumCulled=false;
  return ({width,centre,span,rows,edge,ratio:scale},w,h)=>{
    const dist=width===900?2440:1910,rise=dist*.39;
    const ratio=Math.min(window.devicePixelRatio||1,1.7,Math.sqrt(2300000/(w*h)));
    const cw=Math.round(w*ratio),ch=Math.round(h*ratio);
    if(cw!==target.width||ch!==target.height){
      renderer.setSize(cw,ch,false);target.setSize(cw,ch);
      resolution.set(cw,ch);
    }
    uniforms.pixel.value=width/cw;
    uniforms.joinLine.value.set(centre-span*.5-edge,span,dist,109*scale);
    if(width===900)uniforms.stairwell.value.set(rows[2]-edge,rows[3]-edge);
    else uniforms.stairwell.value.set(0,0);
    camera.position.set(width*.5,rise-centre,dist);
    camera.fov=2*Math.atan(span/(2*dist))*180/Math.PI;
    camera.aspect=width/span;camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9]=-2*rise/span;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    // Hold the sun in place over the opening. Farther down, let it
    // follow the viewport without sliding the edge across a visible room.
    const lightCentre=Math.max(span*.5+edge,centre);
    const box=main.shadow.camera,range=Math.max(1400,.65*span+655);
    main.target.position.set(width*.5,-lightCentre,-55);
    main.position.copy(main.target.position).add(V(-680,1150,876).normalize().multiplyScalar(range+1170));
    Object.assign(box,{left:-range,right:range,top:range,bottom:-range,near:.1,far:5400});
    box.updateProjectionMatrix();
    const sorted=rows.map((v,i)=>i).sort((a,b)=>Math.abs(rows[a]-centre)-Math.abs(rows[b]-centre));
    lamps.forEach((l,k)=>{
      const i=sorted[k],side=width===1600&&(i===1||i===4)?-1:1;
      l.position.set((width===900?68:800)+side*418,145-rows[i],-61);
      l.color.set([0x85e7ff,0xffad57,0x88dbff,0xffdb75,0xffb96e,0x47c9ff][i]);
      l.intensity=118000*(1-T.MathUtils.smoothstep(Math.abs(centre-rows[i]),span*.5+50,span*.5+520));
    });
    renderer.setRenderTarget(target);
    try{renderer.render(scene,camera)}finally{renderer.setRenderTarget(null)}
    renderer.render(post,flat);
  };
}
