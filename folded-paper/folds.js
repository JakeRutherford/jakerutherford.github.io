import {V,group,at,sin,colour} from './craft.js';

// Sculpt profiles in the same elevation as the study. The third coordinate
// runs through the form, along the sight line of the orthographic camera.
// Each joint has its own pivot, so profiles stay in register as they turn.
export function figure(scene,x,y,z){
  const root=group(scene,at(x,y,z));
  root.rotation.x=-Math.asin(sin);
  return root;
}

export function profile(x,y,z=0){
  const p=(u,v,w=0)=>V(u-x,y-v,w-z);
  // A section spans two silhouettes and has a centre depth and half-width.
  // Fold locations can be biased to give knees, jaw or a cuff a sharp ridge.
  function form(c,rows,tones,crease=.51,mat){
    const shade=[.8,1,.97,.84,.61,.6,.65,.76];
    const ring=([x1,y1,x2,y2,depth,r,peak=crease])=>{
      const a=p(x1,y1,depth),b=p(x2,y2,depth);
      return [[0,0],[peak*.35,.72],[peak,1],[.66+.34*peak,.64],
        [1,0],[.81,-.72],[peak,-1],[.16,-.74]].map(([f,u])=>
          a.clone().lerp(b,f).add(V(0,0,r*u)));
    };
    let prev;
    const skins=rows.map(ring);
    for(const section of skins){
      if(prev)for(let j=0;j<8;j++){
        const n=(j+1)%8;
        const k=Array.isArray(tones)?tones[j%tones.length]:colour(tones,shade[j]);
        c.quad(prev[j],section[j],section[n],prev[n],k,mat);
      }
      prev=section;
    }
    for(const end of [skins[0],skins[skins.length-1]]){
      for(let j=1;j<7;j++)c.tri(end[0],end[j],end[j+1],tones[0]??tones,mat);
    }
    return skins;
  }
  return {p,form};
}
