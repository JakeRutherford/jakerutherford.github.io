// The cutting mat uses the dimensions of the art direction study. All parts
// are modelled in one right-handed space, Y up, with the lake at height 0.
import * as T from "../assets/vendor/three.module.js";
import {paperShadow} from './lighting.js';
export {T};
export {W} from './dimensions.js';
export const sin=.315, cos=Math.sqrt(1-sin*sin), tau=2*Math.PI;
export const V=(...v)=>new T.Vector3(...v);
export const at=(x,row,z)=>V(x,(610+z*sin-row)/cos,z);
export const row=p=>610+sin*p.z-cos*p.y;
export const {lerp:L,smoothstep:S,clamp}=T.MathUtils;
export const random=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
export const colour=(c,k=1)=>new T.Color(c).multiplyScalar(k);
// An optional dye on a corner interpolates across the paper surface.
// Cloning a point leaves the dye behind for independently coloured edges.
export function dye(v,tint,light=1){
  v.dye=colour(tint,light);return v;
}
export const ivory=0xffedc2,gold=0xea9f42,brass=0xad5b22,ink=0x263944;
export const paper=new T.MeshStandardMaterial({vertexColors:true,roughness:.87,side:T.DoubleSide});
export const foil=new T.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.32,side:T.DoubleSide});
export const lamp=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
// A tile of pressed fibres in model coordinates. Large folds and fine
// details share a grain size even while a petal or a hinge is moving.
function stockTexture(){
  const n=256,noise=random(2701),pulp=new Float32Array(n*n);
  for(let k=0;k<57000;k++){
    const x=noise()*n,y=noise()*n,a=noise()*tau;
    const len=1+noise()**3*7,ink=(noise()-.5)*67;
    for(let j=0;j<len;j++){
      const u=Math.floor(x+j*Math.cos(a))&255,v=Math.floor(y+j*Math.sin(a))&255;
      pulp[v*n+u]+=ink;
    }
  }
  const map=new T.DataTexture(Uint8Array.from(pulp,x=>clamp(x+128,0,255)),n,n,T.RedFormat);
  map.wrapT=map.wrapS=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipMapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}
const pulp=stockTexture();
foil.onBeforeCompile=paperShadow;
paper.onBeforeCompile=(s,renderer)=>{
  paperShadow(s,renderer);
  s.uniforms.pulp={value:pulp};
  s.vertexShader='varying vec3 fibre;\n'+s.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nfibre=position;');
  s.fragmentShader='uniform sampler2D pulp; varying vec3 fibre;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 grainUV=fibre.xy+fibre.z*vec2(.39,.59);
    float lint=texture2D(pulp,grainUV*.0056).r-.5;
    float fleck=texture2D(pulp,(grainUV.yx+fibre.z*vec2(.51,-.74))*.00142).r-.5;
    diffuseColor.rgb*=1.+.45*lint+.16*fleck;
  `);
};
export function group(parent,p=V()){
  const g=new T.Group();g.position.copy(p);parent.add(g);return g;
}
export function mesh(parent,geometry,material,shadow=true){
  const m=new T.Mesh(geometry,material);m.castShadow=shadow;m.receiveShadow=true;parent.add(m);return m;
}

// Unit primitives are immutable. Reuse their vertices instead of building
// a cylinder (including normals, UVs and indices) for every rung and twig.
const cylinders=new Map(),spheres=new Map();
function cylinder(n,open){
  const key=2*n+Number(open);
  if(!cylinders.has(key))cylinders.set(key,new T.CylinderGeometry(1,1,1,n,1,open));
  return cylinders.get(key);
}
function sphere(n){
  if(!spheres.has(n))spheres.set(n,new T.SphereGeometry(1,n,Math.ceil(n*.65)));
  return spheres.get(n);
}

// Collect the small cuts of one rigid part into a single draw per material.
// Separate normals on each face leave sharp creases even on thin sheets.
const white=0xfff8e2,up=V(0,1,0),unit=new T.BoxGeometry(),q=new T.Quaternion();
// Write directly at the precision used by the GPU. Grow in bounded blocks
// so a large hillside never needs a second copy of all its vertices to grow.
class Batch{
  blocks=[];
  used=0;
  size=0;
  get count(){return this.size/9}
  vertex(v,n,tint){
    if(!this.block||this.used===this.block.length){
      this.block=new Float32Array(this.size?Math.min(this.size*2,18432):216);
      this.blocks.push(this.block);
      this.used=0;
    }
    const {block,used:i}=this;
    block[i]=v.x;block[i+1]=v.y;block[i+2]=v.z;
    block[i+3]=n.x;block[i+4]=n.y;block[i+5]=n.z;
    block[i+6]=tint.r;block[i+7]=tint.g;block[i+8]=tint.b;
    this.used+=9;this.size+=9;
  }
  finish(g){
    const size=this.size/3;
    const p=new Float32Array(size),n=new Float32Array(size),c=new Float32Array(size);
    let j=0;
    for(const block of this.blocks){
      for(let i=0;i<block.length&&j<size;i+=9,j+=3){
        p[j]=block[i];p[j+1]=block[i+1];p[j+2]=block[i+2];
        n[j]=block[i+3];n[j+1]=block[i+4];n[j+2]=block[i+5];
        c[j]=block[i+6];c[j+1]=block[i+7];c[j+2]=block[i+8];
      }
    }
    g.setAttribute('position',new T.BufferAttribute(p,3));
    g.setAttribute('normal',new T.BufferAttribute(n,3));
    g.setAttribute('color',new T.BufferAttribute(c,3));
  }
}
const edge=V(),face=V(),paint=new T.Color();
export class Cuts{
  batches=new Map();
  use(mat){
    if(!this.batches.has(mat))this.batches.set(mat,new Batch());
    return this.batches.get(mat);
  }
  tri(a,b,c,tint=white,mat=paper){
    const out=this.use(mat),n=face.subVectors(b,a).cross(edge.subVectors(c,a)).normalize(),k=paint.set(tint);
    out.vertex(a,n,a.dye||k);out.vertex(b,n,b.dye||k);out.vertex(c,n,c.dye||k);
  }
  quad(a,b,c,d,tint,mat){this.tri(a,b,c,tint,mat);this.tri(a,c,d,tint,mat)}
  geo(geo,p,tint=0xffffff,mat=paper,scale=V(1,1,1),rot){
    const batch=this.use(mat),v=edge,n=face,k=paint.set(tint);
    const {position,normal}=geo.attributes;
    for(let j=0;j<(geo.index?.count??position.count);j++){
      const i=geo.index?geo.index.getX(j):j;
      v.fromBufferAttribute(position,i).multiply(scale);n.fromBufferAttribute(normal,i).divide(scale).normalize();
      if(rot){v.applyQuaternion(rot);n.applyQuaternion(rot)}
      batch.vertex(v.add(p),n,k);
    }
  }
  box(p,w,h,d,k,mat,rot){this.geo(unit,p,k,mat,V(w,h,d),rot)}
  rod(a,b,r,k,mat,end=r,sides=8,open=false){
    const axis=b.clone().sub(a),len=axis.length();
    if(len<.001)return;
    const mid=a.clone().lerp(b,.5),rot=q.setFromUnitVectors(up,axis.normalize());
    if(end===r&&r>0)this.geo(cylinder(sides,open),mid,k,mat,V(r,len,r),rot);
    else this.geo(new T.CylinderGeometry(end,r,len,sides,1,open),mid,k,mat,undefined,rot);
  }
  line(points,r,k=ivory,mat=paper){
    const n=points.length-1;
    for(let j=0;j<n;j++)this.rod(points[j],points[j+1],r,k,mat,r,4,true);
  }
  disc(p,r,h,k,mat,rt=r,n=32){
    if(rt===r&&r>0)this.geo(cylinder(n,false),p,k,mat,V(r,h,r));
    else this.geo(new T.CylinderGeometry(rt,r,h,n),p,k,mat);
  }
  ball(p,w,h,d,k,mat,n=12){this.geo(sphere(n),p,k,mat,V(w,h,d))}
  ring(p,r,w,k,mat,n=40){this.geo(new T.TorusGeometry(r,w,5,n).rotateX(Math.PI/2),p,k,mat)}
  finish(parent,shadow=true){
    const parts=[];
    for(const [mat,b] of this.batches){
      const g=new T.BufferGeometry();
      g.userData.paperCut=true;
      b.finish(g);
      parts.push(mesh(parent,g,mat,shadow&&mat!==lamp));
    }
    this.batches.clear();return parts;
  }
}
