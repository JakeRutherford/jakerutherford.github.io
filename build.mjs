import {build} from 'esbuild';
import {readFile} from 'node:fs/promises';

// GitHub Pages serves the checked-in ES module directly. Keep the worker
// and the main-thread fallback on the same code, next to the ridge texture.
const check=process.argv.includes('--check');
const outfile='folded-paper/runtime.js';
const output=await build({
  entryPoints:['folded-paper/engine.js'],outfile,
  bundle:true,format:'esm',target:'es2022',minify:true,legalComments:'inline',
  banner:{js:'// Generated from engine.js by npm run build. Three.js licence in assets/vendor/three-LICENSE.txt.'},
  write:!check
});
if(check&&output.outputFiles[0].text!==await readFile(outfile,'utf8')){
  throw new Error('The published renderer is stale. Run npm run build and commit '+outfile);
}
