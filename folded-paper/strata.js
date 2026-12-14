import {centre} from './opening.js';
import {V,T,group,at,Cuts,colour,S,mesh,paper} from './craft.js';

// Accordion pleats share hinges. Recompute the hinge positions as the page
// descends, keeping the cut length of each leaf constant along its section.
export function strata(scene,{bank}){
  const sections=[],root=group(scene),back=new Cuts();
  const inks=[0xb4a049,0x8c813b,0xa57440,0x835237,0x653c28,0x574337,0x3d3435,0x302a2e,0x222028,0x15161b,0x101115,0x0d0e10];
  const edge=new Cuts();
  let last;
  for(let i=-21;i<=63;i++){
    const x=-100+44*i;
    const p=bank(x,5);
    const base=at(x,1300,p.z-1);
    if(last){
      back.quad(last.p,last.base,base,p,0x111010);
      edge.line([last.p,p],1.42,0xffde91);
    }
    last={p,base};
    sections.push({p,x});
  }
  back.finish(root,false);edge.finish(root,false);
  const geometry=new T.BufferGeometry(),pos=[],col=[],points=[];
  const coords=sections.map(()=>Array.from({length:inks.length*2+1},()=>V()));
  for(let j=0;j<inks.length;j++){
    for(let i=1;i<sections.length;i++){
      const [a,b,c]=coords[i-1].slice(j*2),[d,e,f]=coords[i].slice(j*2);
      for(const [v,k] of [[[a,b,d,b,e,d],j<7?colour(0xe8bb86,1-j*.116):colour(inks[j],1.6)],[[b,c,e,e,c,f],colour(inks[j],.9+.12*Math.sin(i*1.74))]]){
        for(const vertex of v){points.push(vertex);pos.push(0,0,0);col.push(k.r,k.g,k.b)}
      }
    }
  }
  const attr=new T.Float32BufferAttribute(pos,3);
  geometry.setAttribute("position",attr);geometry.setAttribute("color",new T.Float32BufferAttribute(col,3));
  const folds=mesh(root,geometry,paper,false);folds.frustumCulled=false;
  let prev=-1;
  return scroll=>{
    if(prev===scroll)return;prev=scroll;
    for(const [i,{p,x}] of sections.entries()){
      const line=coords[i];line[0].copy(p);
      for(let j=0;j<inks.length;j++){
        const alpha=S(scroll+Math.sin(.01*x)*.055,0,.4+j*.055);
        const theta=(j%2?-.26:.61)+(1-alpha)*.98+Math.sin(x*.012+j*1.4)*.31;
        const length=23+j*1.34+Math.cos(x*.017-j)*6;
        const a=line[2*j],b=line[2*j+1],d=line[2*j+2];
        b.copy(a).add(V(0,-1.95,3.5));
        d.copy(b).add(V(0,-length*Math.cos(theta),length*Math.sin(theta)));
        // Fold the exposed layers back either side of the cave.
        const clearance=S(Math.abs(x-centre),74,224);
        d.z=p.z+1+clearance*Math.max(0,d.z-p.z-1);
        b.z=Math.min(b.z,d.z+1.6);
      }
    }
    points.forEach((p,i)=>attr.setXYZ(i,p.x,p.y,p.z));
    attr.needsUpdate=true;geometry.computeVertexNormals();
  };
}
