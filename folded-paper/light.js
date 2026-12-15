import {T,mesh} from "./craft.js";
import {colourTarget,shadowTarget} from './lighting.js';

export function light(scene,renderer,mobile){
  scene.background=new T.Color(0xc4e4fa);
  scene.add(new T.HemisphereLight(0xfff8f0,0xffdfba,1.49));
  const key=new T.DirectionalLight(0xfff1d9,4.74);
  key.target.position.set(830,75,35);key.position.set(-810,1640,938);
  const mapSize=mobile?1536:2560;
  key.castShadow=true;key.shadow.mapSize.set(mapSize,mapSize);
  shadowTarget(renderer,key);
  Object.assign(key.shadow.camera,{left:-1380,right:1380,top:1420,bottom:-1420,near:55,far:4500});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias=-.000095;key.shadow.normalBias=.7;
  scene.add(key,key.target);
  const cool=new T.DirectionalLight(0xfff1c7,1.69);
  cool.position.set(740,330,-975);scene.add(cool);
  const target=colourTarget();
  const size=new T.Vector2(),frame=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,2);
  const uniforms={resolution:{value:size},base:{value:target.texture},bufferZ:{value:target.depthTexture},
    units:{value:1},start:{value:0},height:{value:1},lens:{value:new T.Vector3()}};
  // Paint the sky before the transparent paper, so contrails still
  // composite against clear air where the depth buffer is empty.
  const sky=mesh(scene,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{start:uniforms.start,height:uniforms.height},depthWrite:false,
    vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader:`varying vec2 st; uniform float start,height;
      void main(){
        float row=start+height*(1.-st.y);
        float h=smoothstep(12.,437.,row+18.*(1.-st.x));
        vec3 col=mix(vec3(.176,.464,.806),vec3(.788,.92,1.),h);
        gl_FragColor=vec4(col+vec3(.045,.046,.066)*(1.-st.x),1.);
      }`
  }),false);
  sky.frustumCulled=false;sky.renderOrder=-100;
  mesh(frame,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    defines:{SAMPLES:mobile?7:10},uniforms,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      uniform sampler2D base,bufferZ;uniform vec2 resolution;
      uniform float units,start,height;
      uniform vec3 lens;
      varying vec2 st;
      float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
      // Linearise perspective depth before comparing neighbouring folds.
      float depth(vec2 uv){
        float d=texture2D(bufferZ,uv).r;
        if(lens.x==0.||d==1.)return d;
        float distance=lens.x*lens.y/(lens.y-d*(lens.y-lens.x));
        return .5+(distance-lens.z)/6000.;
      }
      float ambient(float f){return clamp((f-.1)*.82,-.93,1.)*(1.-smoothstep(4.,18.,abs(f)));}
      void main(){
        float row=start+height*(1.-st.y);
        float d=depth(st);
        float seed=hash(gl_FragCoord.xy);
        vec3 col=texture2D(base,st).rgb;
        // The atmospheric blend has already returned to the original
        // colour on distant ridges. They need no contact-shadow taps.
        if(d<1.&&d*6000.-3000.<680.){
          if(row<1120.){
            vec3 original=col;
            float angle=seed*3.14159;
            vec2 v=vec2(cos(angle),sin(angle));
            float shade=0.,edge=0.;
            for(int i=0;i<SAMPLES;i++){
              float f=float(i)/float(SAMPLES);
              float stepSize=1.1+f*f*34./units;
              vec2 delta=v*stepSize/resolution;
              float a=(d-depth(st+delta))*6000.;
              float b=(d-depth(st-delta))*6000.;
              float scale=stepSize*units;
              shade+=max(0.,ambient(a/scale)+ambient(b/scale));
              if(i<4)edge+=smoothstep(4.,25.,max(-a,-b));
              v=mat2(-.73737,.67549,-.67549,-.73737)*v;
            }
            col*=exp(-shade*.049*16./float(SAMPLES)*(1.-smoothstep(560.,680.,d*6000.-3000.)));
            float dist=d*6000.-3000.;
            // The warm front light gives way to cooler blue sky between ridges.
            vec3 air=vec3(.73,.87,1.);
            float mountain=smoothstep(500.,646.,dist);
            col=mix(col,air,.092*smoothstep(55.,565.,dist)*(1.-mountain));
            vec3 baseColour=col;
            col*=vec3(1.065,1.065,1.12);
            float lum=dot(col,vec3(.21,.72,.07));
            col=max(vec3(0.),mix(vec3(lum),col,1.026));
            col+=vec3(1.,.81,.50)*edge*.014;
            col=mix(col,baseColour,mountain);
            // Let ambient shade fade into the folded soil. The portrait
            // lens sees grass on both sides of the old hard cutoff.
            col=mix(col,original,smoothstep(991.,1120.,row));
          }
        }
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
        float grain=seed-.5+(.5-hash(floor(gl_FragCoord.xy/2.)))*.4;
        gl_FragColor.rgb+=grain*(d==1.?.009:.017);
      }`
  }),false);
  // Let Three refresh the sunlight with each surface draw. Moving folds
  // cast shadows on themselves, so reusing an earlier pose makes them flash.
  function render(start,height,camera,cssWidth){
    uniforms.lens.value.set(camera.isPerspectiveCamera?camera.near:0,camera.far,camera.position.z);
    renderer.getDrawingBufferSize(size);
    // At close to one render pixel per CSS pixel, the needles, rotor
    // blades and train rails benefit from extra edge coverage. Denser
    // buffers already smooth these features when displayed.
    const samples=size.x<cssWidth*1.3?4:2;
    if(target.samples!==samples){
      target.dispose();
      target.samples=samples;
    }
    if(target.width!==size.x||target.height!==size.y)target.setSize(size.x,size.y);
    uniforms.units.value=height/size.y;
    uniforms.start.value=start;uniforms.height.value=height;
    renderer.setRenderTarget(target);
    try{renderer.render(scene,camera)}finally{renderer.setRenderTarget(null)}
    renderer.render(frame,flat);
  }
  render.release=()=>{
    target.setSize(1,1);
    key.shadow.map?.dispose();
  };
  render.prepare=camera=>{
    renderer.compile(frame,flat);
    renderer.setRenderTarget(target);
    try{renderer.compile(scene,camera)}finally{renderer.setRenderTarget(null)}
  };
  return render;
}
