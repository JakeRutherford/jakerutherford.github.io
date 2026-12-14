import {T} from './craft.js';

// Preserve creases by sharing only identical corners. A small direct-mapped
// cache is enough for adjoining triangles, and is reused across every part.
// Collisions merely miss a chance to share a vertex.
const slots=new Uint32Array(4096);
export function packPaper(scene){
  scene.traverse(o=>{
    const g=o.geometry;
    if(!o.isMesh||g.index||!g.userData.paperCut)return;
    const {position,normal,color}=g.attributes;
    if(position.usage!==T.StaticDrawUsage||color.itemSize!==3)return;
    const p=position.array,n=normal.array,c=color.array;
    const bits=new Uint32Array(p.buffer,p.byteOffset,p.length);
    const count=position.count;
    const indices=count<65535?new Uint16Array(count):new Uint32Array(count);
    slots.fill(0);
    let length=0;
    for(let i=0;i<count;i++){
      const a=3*i;
      const hash=(Math.imul(bits[a],73856093)^Math.imul(bits[a+1],19349663)^Math.imul(bits[a+2],83492791))>>>20;
      const b=slots[hash]-1;
      if(b>=0&&p[a]===p[b]&&p[a+1]===p[b+1]&&p[a+2]===p[b+2]&&
        n[a]===n[b]&&n[a+1]===n[b+1]&&n[a+2]===n[b+2]&&
        c[a]===c[b]&&c[a+1]===c[b+1]&&c[a+2]===c[b+2]){
        indices[i]=b/3;
      }else{
        const j=3*length;
        slots[hash]=j+1;
        indices[i]=length++;
        for(let k=0;k<3;k++){
          p[j+k]=p[a+k];n[j+k]=n[a+k];c[j+k]=c[a+k];
        }
      }
    }
    // Keep positions exact. Signed unit normals and half-float linear
    // colours retain the folds and bright highlights at half the cost.
    const size=3*length;
    const normals=new Int8Array(size),colors=new Uint16Array(size);
    for(let i=0;i<size;i++){
      normals[i]=Math.round(127*n[i]);
      colors[i]=T.DataUtils.toHalfFloat(c[i]);
    }
    g.setAttribute('position',new T.BufferAttribute(p.slice(0,size),3));
    g.setAttribute('normal',new T.BufferAttribute(normals,3,true));
    g.setAttribute('color',new T.Float16BufferAttribute(colors,3));
    g.setIndex(new T.BufferAttribute(indices,1));
  });
}
