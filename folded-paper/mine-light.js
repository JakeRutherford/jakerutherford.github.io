import {T,V,mesh} from './craft.js';

// One buffered render target for the entire descent. A shifted
// perspective keeps the cut plane locked to the page, while objects
// in front and behind have genuine perspective and occlude one another.
export function illumination(canvas,scene,mobile){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,depth:false,premultipliedAlpha:true,antialias:false});
  renderer.debug.checkShaderErrors=false;
  const camera=new T.PerspectiveCamera(40,1,400,5500);
  const main=new T.DirectionalLight(0xffe1ac,3.38);
  main.castShadow=true;
  const mapSize=mobile?1024:1536;
  main.shadow.mapSize.set(mapSize,mapSize);main.shadow.normalBias=1.13;main.shadow.bias=-.00022;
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
  const shader=new T.ShaderMaterial({defines:{SAMPLES:mobile?7:12},uniforms,depthTest:false,depthWrite:false,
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
      for(int i=0;i<SAMPLES;i++){
        float k=float(i)/float(SAMPLES),size=1.25*pixel+k*k*59.;
        vec2 offset=size*dir/pixel/resolution;
        float a=d-z(st-offset),b=d-z(st+offset);
        dark+=max(0.,occlude(a/size)+occlude(b/size));
        if(i<2)edge+=smoothstep(8.,43.,max(-a,-b));
        dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
      }
      base*=exp(-.086*dark*12./float(SAMPLES));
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
      // No distant rock or depth-buffer noise may darken the lawn.
      float cover=smoothstep(-2.50*joinLine.w,-1.95*joinLine.w,page);
      gl_FragColor=vec4(base,max(wall,foreground)*cover);
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(grain-.5)*.028;
      // The browser composites a premultiplied bitmap. Do the conversion
      // here to avoid a second pass over the image during transfer.
      gl_FragColor.rgb*=gl_FragColor.a;
    }`});
  mesh(post,new T.PlaneGeometry(2,2),shader,false).frustumCulled=false;
  function draw({width,centre,middle,span,viewSpan,rows,edge,ratio:scale},w,h,dpr){
    const dist=width===900?2440:1910,rise=dist*.39;
    // The shorter entrance buffer uses the same pixel density as the
    // full descent, avoiding a resolution change as the viewer scrolls.
    const fullHeight=1.6*viewSpan*w/width;
    const ratio=Math.min(dpr,mobile?1.55:1.6,Math.sqrt((mobile?1240000:2750000)/(w*fullHeight)));
    const cw=Math.round(w*ratio),ch=Math.round(h*ratio);
    if(cw!==target.width||ch!==target.height){
      renderer.setSize(cw,ch,false);target.setSize(cw,ch);
      resolution.set(cw,ch);
    }
    uniforms.pixel.value=width/cw;
    uniforms.joinLine.value.set(middle-span*.5-edge,span,dist,109*scale);
    if(width===900)uniforms.stairwell.value.set(rows[2]-edge,rows[3]-edge);
    else uniforms.stairwell.value.set(0,0);
    camera.position.set(width*.5,rise-centre,dist);
    camera.fov=2*Math.atan(span/(2*dist))*180/Math.PI;
    camera.aspect=width/span;camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9]=-2*(rise+middle-centre)/span;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    // Hold the sun in place over the opening. Farther down, let it
    // follow the viewport without sliding the edge across a visible room.
    const lightCentre=Math.max(viewSpan*.5+edge,centre);
    const box=main.shadow.camera,range=Math.max(1400,.65*viewSpan+655);
    main.target.position.set(width*.5,-lightCentre,-55);
    main.position.copy(main.target.position).add(V(-680,1150,876).normalize().multiplyScalar(range+1170));
    Object.assign(box,{left:-range,right:range,top:range,bottom:-range,near:.1,far:5400});
    box.updateProjectionMatrix();
    const sorted=rows.map((v,i)=>i).sort((a,b)=>Math.abs(rows[a]-centre)-Math.abs(rows[b]-centre));
    lamps.forEach((l,k)=>{
      const i=sorted[k],side=width===1600&&(i===1||i===4)?-1:1;
      l.position.set((width===900?68:800)+side*418,145-rows[i],-61);
      l.color.set([0x85e7ff,0xffad57,0x88dbff,0xffdb75,0xffc47c,0xffad61][i]);
      l.intensity=118000*(1-T.MathUtils.smoothstep(Math.abs(centre-rows[i]),viewSpan*.5+50,viewSpan*.5+520));
    });
    renderer.setRenderTarget(target);
    try{renderer.render(scene,camera)}finally{renderer.setRenderTarget(null)}
    renderer.render(post,flat);
  }
  draw.release=()=>{
    target.setSize(1,1);
    main.shadow.map?.dispose();
    main.shadow.map=null;
  };
  draw.prepare=()=>{
    renderer.compile(post,flat);
    renderer.setRenderTarget(target);
    try{renderer.compile(scene,camera)}
    finally{renderer.setRenderTarget(null)}
  };
  return draw;
}
