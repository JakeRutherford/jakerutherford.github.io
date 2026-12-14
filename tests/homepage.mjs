import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, statSync} from 'node:fs';

const home=new URL('../index.html',import.meta.url);
const html=readFileSync(home,'utf8');

test('The homepage opens directly into the paper scene',()=>{
  assert.deepEqual([...html.matchAll(/<script\b[^>]*src="([^"]+)"/g)].map(m=>m[1]),['folded-paper/main.js']);
  assert.doesNotMatch(html,/role="tab|[?&]preview=|tab-alpine|spatial-studies/);
  assert.match(html,/<img src="assets\/meadow.jpg"/);
  assert.match(html,/<strong>Staff Research Engineer at Clio<\/strong>/);
});

test('Navigation targets exist and outside links open separately',()=>{
  for(const [tag,href] of html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/g)){
    if(href.startsWith('#'))assert.ok(html.includes('id="'+href.slice(1)+'"'),href);
    if(href.startsWith('https:')){
      assert.match(tag,/target="_blank"/);
      assert.match(tag,/rel="noopener"/);
    }
  }
});

test('Every local dependency can be served from the static site directory',()=>{
  const seen=new Set();
  function check(file){
    if(seen.has(file.href))return;
    seen.add(file.href);
    assert.ok(file.href.startsWith(new URL('./',home).href));
    assert.ok(statSync(file).isFile(),file.href);
    if(file.pathname.endsWith('/three.module.js'))return;
    const type=file.pathname.split('.').pop();
    const references={
      html: /<(?:link|script|img|source)\b[^>]*?(?:src|srcset|href)="(?!data:|https:)([^"]+)"/g,
      js: /(?:from\s*|(?:new URL|import)\(\s*)['"](\.{1,2}\/[^'"]+)['"]/g,
      css: /url\(['"]?([^'")]+)['"]?\)/g
    }[type];
    if(references)for(const [,url] of readFileSync(file,'utf8').matchAll(references))check(new URL(url,file));
  }
  check(home);
  assert.ok(seen.has(new URL('folded-paper/runtime.js',home).href));
  check(new URL('folded-paper/engine.js',home));
  for(const file of ['folded-paper/scene.js','folded-paper/portfolio.js','folded-paper/portrait.js','assets/geist.ttf','assets/meadow.jpg','assets/meadow-portrait.jpg']){
    assert.ok(seen.has(new URL(file,home).href),file);
  }
});
