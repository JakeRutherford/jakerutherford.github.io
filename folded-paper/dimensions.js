// Coordinates of the original unscaled paper model, shared by layout and rendering.
export const W=1672,portraitWidth=954,rim=951;
// The full panoramic backing, including both outer slopes. The 46.5vw
// minimum for --paper-width keeps the widest desktop lens inside it.
export const panoramaWidth=3600;
export const bottom=117+.65*W;
export function fieldWidth(w,landscapeHeight,mobile){
  return mobile?portraitWidth:Math.max(W,w*.65*W/landscapeHeight);
}
export function join(width,field){
  const ratio=width/field,base=750;
  return {mouth:width/2,ratio,lip:(rim-base)*ratio,edge:(bottom-.077*W-base)*ratio};
}

// The cave canvas travels with the document. Paint 30% extra at either
// end of a stable (large) viewport, so a native scroll never needs to wait
// for a new GPU frame. Changing the browser chrome can't move the lens.
export function caveFrame({canvasHeight,unit,h},caveTop){
  const viewport=canvasHeight/1.6;
  const offset=Math.max(0,Math.min(Math.round(-caveTop-.3*viewport),h*unit-canvasHeight));
  const view=Math.max(0,Math.min(-caveTop,h*unit-viewport));
  return {offset,span:canvasHeight/unit,middle:(offset+canvasHeight/2)/unit,
    centre:(view+viewport/2)/unit,viewSpan:viewport/unit};
}
