import {T,at,cos,sin,row,W,V,S} from './craft.js';
import {rim,portraitWidth} from './dimensions.js';

// In portrait the meadow occupies the same width as a floor of the cave.
// Keep its trail end at 1:1 in scene units. Looking down the lake from
// here fits the wider railway and the village in the same field of view.
export {portraitWidth};
const depth=1205,focus=2350,slope=.45,lateral=.071;
const eye=at(W/2-focus*lateral,rim-focus*slope,depth+focus);
const horizon=rim-focus*(sin+slope);
const near=850,far=6400;

export function project(x,y,z){
  const k=focus/(eye.z-z);
  return {x:eye.x+(x-eye.x)*k,y:rim+(y-rim+(z-depth)*slope)*k,k};
}
export function atDepth(p,z){
  const k=(eye.z-z)/focus;
  return {x:eye.x+(p.x-eye.x)*k,y:rim+(p.y-rim)*k-(z-depth)*slope};
}
// Horizontal edge at an actor's depth, in world units. The portrait
// camera sees a wider stretch of the far hills than of the near bank.
export function viewEdge(world,side,z){
  const width=world.viewWidth??(world.portrait?portraitWidth:W);
  const x=(W+side*width)/2;
  return world.portrait?atDepth({x,y:0},z).x:x;
}
// Intersect the same ray with the surface of the water or meadow.
export function atHeight(p,h){
  const z=eye.z-(eye.y-h)*focus*cos/Math.max(p.y-horizon,1);
  return atDepth(p,z);
}
export function portraitCamera(){
  const camera=new T.PerspectiveCamera(40,1,near,far);
  camera.position.copy(eye);
  return camera;
}
export function frame(camera,left,start,width,height){
  const dx=near/focus,dy=dx/cos;
  camera.projectionMatrix.makePerspective(
    (left-eye.x)*dx,(left+width-eye.x)*dx,
    (horizon-start)*dy,(horizon-start-height)*dy,near,far);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

// The distant painted ridge is cut along a precise silhouette. Reposition
// each crease on its original depth plane to frame the summit above the town.
export function skyline(scene){
  const ridge=scene.getObjectByName('Snowline');
  const geo=ridge.geometry,original=geo.attributes.position;
  const high=original.clone();
  // A lower spur of the same range closes the pass on the right.
  const spur=new T.Mesh(geo.clone(),ridge.material);
  const folds=spur.geometry.attributes.position;
  scene.add(spur);
  for(let i=0;i<high.count;i++){
    const v=V().fromBufferAttribute(original,i);
    const x=W/2+(v.x-991)*.77;
    const y=-66+(row(v)-136)*.88+110*S(v.x,1190,1300);
    const p=atDepth({x,y},v.z);
    high.setXYZ(i,...at(p.x,p.y,v.z).toArray());
    const z=-735+(v.z+1000)*.14;
    const q=atDepth({x:1160+(v.x-908)*.85,y:-22+(row(v)-188)*.64+Math.max(0,770-v.x)},z);
    folds.setXYZ(i,...at(q.x,q.y,z).toArray());
  }
  spur.geometry.computeVertexNormals();
  return portrait=>{
    spur.visible=portrait;
    const next=portrait?high:original;
    if(next===geo.attributes.position)return;
    geo.setAttribute('position',next);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
  };
}
