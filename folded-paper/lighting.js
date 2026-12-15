import * as T from '../assets/vendor/three.module.js';

// The shadow texture belongs to a renderer. Paper and foil are shared
// between the two scenes and the unshadowed canvas used during a pickup.
const maps=new WeakMap();
const source=T.ShaderChunk.shadowmap_pars_fragment;
const start=source.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
const end=source.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )',start);

// Match Three's soft PCF footprint. Its four weights along each axis are
// [1-f, 1, 1, f] / 3. Pair adjacent taps and let the depth sampler do
// the interpolation, so four lookups perform all sixteen comparisons.
const filter=`
  #elif defined( SHADOWMAP_TYPE_PCF_SOFT )
    vec2 coord=shadowCoord.xy*shadowMapSize+.5;
    vec2 f=fract(coord),origin=floor(coord)-.5;
    vec2 a=2.-f,b=1.+f;
    vec2 lo=(origin-1.+1./a)/shadowMapSize;
    vec2 hi=(origin+1.+f/b)/shadowMapSize;
    float z=shadowCoord.z;
    shadow=(
      texture(foldDepth,vec3(lo,z))*a.x*a.y+
      texture(foldDepth,vec3(hi.x,lo.y,z))*b.x*a.y+
      texture(foldDepth,vec3(lo.x,hi.y,z))*a.x*b.y+
      texture(foldDepth,vec3(hi,z))*b.x*b.y
    )/9.;
  `;
const shadows='uniform highp sampler2DShadow foldDepth;\n'+source.slice(0,start)+filter+source.slice(end);

export function shadowTarget(renderer,light){
  if(!renderer.isWebGLRenderer||start<0||end<start)return;
  const size=light.shadow.mapSize;
  const limit=renderer.capabilities.maxTextureSize;
  const {x,y}=size.set(Math.min(size.x,limit),Math.min(size.y,limit));
  const depth=new T.DepthTexture(x,y);
  depth.compareFunction=T.LessEqualCompare;
  depth.minFilter=depth.magFilter=T.LinearFilter;
  // The depth attachment is sampled directly. Three still writes colour
  // during the shadow pass, so give it a single-channel attachment.
  light.shadow.map=new T.WebGLRenderTarget(x,y,{format:T.RedFormat,depthTexture:depth});
  maps.set(renderer,depth);
}

export function paperShadow(shader,renderer){
  const depth=maps.get(renderer);
  if(!depth)return;
  shader.uniforms.foldDepth={value:depth};
  shader.fragmentShader=shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',shadows);
}

export function colourTarget(){
  return new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),samples:2});
}
