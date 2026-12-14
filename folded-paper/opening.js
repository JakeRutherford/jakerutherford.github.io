import {W} from './craft.js';

// The path, actors, cut face and drag targets all use the daylight
// drawing's centre and the same line where grass gives way to stone.
import {rim} from './dimensions.js';
export {rim};
export const centre=W/2;
export const approach=[[612,1.96],[660,2],[718,2.15],[769,2.65],[793,3.05],[822,3.52],[centre,4]];
export const overOpening=(x,y)=>y>=rim-4&&Math.abs(x-centre)<Math.min(94,47+(y-rim)*1.25);
