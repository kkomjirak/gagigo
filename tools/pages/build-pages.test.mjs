import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, readFile, writeFile, readdir, symlink, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {createServer} from 'node:http';
import {publicationMarker,validatePagesManifest,verifyPublicContent} from './public-integrity.mjs';

const script = fileURLToPath(new URL('./build-pages.mjs', import.meta.url));
const sourceSha = 'a'.repeat(40);
const key = 'synthetic-public-test-key';
const fallback = 'globalThis.__GAGIGO_RUNTIME_CONFIG__ ??= Object.freeze({kakaoMapJavaScriptKey:null});\n';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), 'gagigo-pages-'));
  t.after(() => rm(root, {recursive:true, force:true}));
  const source = path.join(root, 'docs');
  await mkdir(path.join(source, 'prototype'), {recursive:true});
  await writeFile(path.join(source, 'prototype/runtime-config.js'), fallback);
  await writeFile(path.join(source, '.nojekyll'), '');
  await writeFile(path.join(source, 'index.html'), '<a href="prototype/">가지고</a>');
  await writeFile(path.join(source, 'prototype/한글.svg'), '<svg/>');
  return {root, source, output:path.join(root, '.pages'), manifest:path.join(root, '.pages-manifest.json')};
}
function run(f, value=key, args=[]) {
  const env = {...process.env};
  delete env.KAKAO_MAP_JAVASCRIPT_KEY;
  if (value !== undefined) env.KAKAO_MAP_JAVASCRIPT_KEY = value;
  return spawnSync(process.execPath, [script, '--source',f.source,'--output',f.output,'--manifest',f.manifest,'--source-sha',sourceSha,...args], {env,encoding:'utf8'});
}
async function tree(root, prefix='') {
  const result=[];
  for (const entry of await readdir(path.join(root,prefix),{withFileTypes:true})) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) result.push(...await tree(root,relative));
    else result.push({path:relative,sha256:hash(await readFile(path.join(root,relative)))});
  }
  return result.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
}
test('recursive staging changes only generated config, preserves source, and produces sorted complete hashes',async t=>{
  const f=await fixture(t), before=await tree(f.source), result=run(f);
  assert.equal(result.status,0,result.stderr);
  assert.equal(result.stdout.includes(key),false);assert.equal(result.stderr.includes(key),false);
  assert.deepEqual(await tree(f.source),before);
  const generated=await readFile(path.join(f.output,'prototype/runtime-config.js'),'utf8');
  const scope={}; new Function('globalThis',generated)(scope);
  assert.deepEqual(scope.__GAGIGO_RUNTIME_CONFIG__,{kakaoMapJavaScriptKey:key});
  assert.ok(Object.isFrozen(scope.__GAGIGO_RUNTIME_CONFIG__));
  const manifest=JSON.parse(await readFile(f.manifest,'utf8'));
  assert.deepEqual(manifest,{schemaVersion:2,sourceSha,files:(await tree(f.output)).filter(f=>!['prototype/runtime-config.js','.nojekyll'].includes(f.path)),publicationMarkers:[publicationMarker]});
  assert.deepEqual((await tree(f.output)).filter(f=>f.path!=='prototype/runtime-config.js'),before.filter(f=>f.path!=='prototype/runtime-config.js'));
  assert.equal((await tree(f.output)).some(f=>f.path.includes('manifest')),false);
  assert.equal((await readFile(path.join(f.source,'prototype/runtime-config.js'),'utf8')).includes(key),false);
});
test('JSON encoding prevents quotes, backslashes and Unicode separators from changing script meaning',async t=>{
  const f=await fixture(t), value='synthetic-"\\-</script>-\u2028-\u2029-safe';
  const result=run(f,value);assert.equal(result.status,0,result.stderr);
  const generated=await readFile(path.join(f.output,'prototype/runtime-config.js'),'utf8'), scope={};
  new Function('globalThis',generated)(scope);assert.equal(scope.__GAGIGO_RUNTIME_CONFIG__.kakaoMapJavaScriptKey,value);
  assert.equal(generated.includes('</script>'),false);assert.equal(generated.includes('\u2028'),false);
  assert.equal(result.stdout.includes(value)||result.stderr.includes(value),false);
});
for (const value of [undefined,'','[REDACTED]','short',' leading-space','trailing-space ','synthetic\ninvalid','x'.repeat(201)]) test(`invalid key fails closed (${value===undefined?'missing':value.length})`,async t=>{
  const f=await fixture(t),before=await tree(f.source);
  const actual=value===undefined?spawnSync(process.execPath,[script,'--source',f.source,'--output',f.output,'--manifest',f.manifest,'--source-sha',sourceSha],{env:{PATH:process.env.PATH},encoding:'utf8'}):run(f,value);
  assert.notEqual(actual.status,0);assert.deepEqual(await tree(f.source),before);
  if(value)assert.equal((actual.stdout+actual.stderr).includes(value),false);
  assert.equal((await readdir(f.root)).includes('.pages'),false);
});
test('malformed SHA and unknown/duplicate arguments fail without echoing inputs',async t=>{
  const f=await fixture(t);
  for(const args of [['--source-sha','not-a-sha'],['--unexpected','sensitive-input'],['--source',f.source]]) {
    const result=run(f,key,args);assert.notEqual(result.status,0);assert.equal((result.stdout+result.stderr).includes('sensitive-input'),false);
  }
  const {buildPages}=await import('./build-pages.mjs');
  for (const invalid of ['not-a-sha','a'.repeat(39),'A'.repeat(40),'a'.repeat(41)]) {
    await assert.rejects(buildPages({...f,sourceSha:invalid,key}),{message:'INVALID_SOURCE_SHA'});
  }
});
test('generated caches, logs, credentials and audit evidence are never published',async t=>{
  const f=await fixture(t);
  for(const relative of ['.git/config','node_modules/x.js','test-results/a.png','playwright-report/index.html','.superpowers/private.json','nested/evidence/render.png','nested/logs/run.txt','nested/debug.log','nested/trace.zip','nested/traces/network.trace','nested/screenshots/error.png','nested/.cache/private.json','nested/.local-audit/private.json','nested/network.har','.env','nested/credentials.json','.pages-manifest.json']) {
    await mkdir(path.dirname(path.join(f.source,relative)),{recursive:true});await writeFile(path.join(f.source,relative),'synthetic-private');
  }
  const result=run(f);assert.equal(result.status,0,result.stderr);
  assert.equal((await tree(f.output)).length,4);
});
test('source config must remain the exact frozen null fallback',async t=>{
  const f=await fixture(t);await writeFile(path.join(f.source,'prototype/runtime-config.js'),'globalThis.__GAGIGO_RUNTIME_CONFIG__={kakaoMapJavaScriptKey:"synthetic-committed-value"};');
  const result=run(f);assert.notEqual(result.status,0);assert.equal(result.stderr.includes('synthetic-committed-value'),false);
});
test('unsafe overlapping paths and symlink targets are rejected before deletion',async t=>{
  const f=await fixture(t);await writeFile(path.join(f.root,'keep.txt'),'keep');
  for(const output of [f.source,f.root,path.join(f.source,'stage')]) {
    const result=run({...f,output});assert.notEqual(result.status,0);
    assert.equal(await readFile(path.join(f.root,'keep.txt'),'utf8'),'keep');
  }
  assert.notEqual(run({...f,manifest:path.join(f.output,'manifest.json')}).status,0);
  assert.notEqual(run({...f,manifest:path.join(f.source,'manifest.json')}).status,0);
  await symlink(f.source,f.output,'dir');assert.notEqual(run(f).status,0);
  await rm(f.output);await symlink(path.join(f.source,'index.html'),f.manifest);assert.notEqual(run(f).status,0);
});
test('source symlinks cannot copy bytes from outside the publication tree',async t=>{
  const f=await fixture(t);await writeFile(path.join(f.root,'outside.txt'),'private');await symlink(path.join(f.root,'outside.txt'),path.join(f.source,'leak.txt'));
  assert.notEqual(run(f).status,0);assert.equal((await readdir(f.root)).includes('.pages'),false);
});
test('explicit staging output can be rebuilt without keeping stale files',async t=>{
  const f=await fixture(t);assert.equal(run(f).status,0);await writeFile(path.join(f.output,'stale.txt'),'stale');
  assert.equal(run(f).status,0);assert.equal((await tree(f.output)).some(f=>f.path==='stale.txt'),false);
});
test('symlinked parent paths cannot bypass source overlap and ordinary directories cannot be replaced',async t=>{
  const f=await fixture(t);await symlink(f.source,path.join(f.root,'alias'),'dir');
  const {buildPages}=await import('./build-pages.mjs');
  await assert.rejects(buildPages({...f,output:path.join(f.root,'alias/.pages'),manifest:path.join(f.root,'alias/.pages-manifest.json'),sourceSha,key}),{message:'OVERLAPPING_PATHS'});
  await mkdir(path.join(f.root,'ordinary'));await writeFile(path.join(f.root,'ordinary/keep'),'keep');
  assert.notEqual(run({...f,output:path.join(f.root,'ordinary')}).status,0);
  assert.equal(await readFile(path.join(f.root,'ordinary/keep'),'utf8'),'keep');
});
test('invalid configuration does not replace an existing complete artifact or manifest',async t=>{
  const f=await fixture(t);assert.equal(run(f).status,0);const before=await tree(f.output),manifest=await readFile(f.manifest);
  assert.notEqual(run(f,'[REDACTED]').status,0);assert.deepEqual(await tree(f.output),before);assert.deepEqual(await readFile(f.manifest),manifest);
});
test('workflow pins every action to the approved immutable SHA',async()=>{
  const workflow=await readFile(new URL('../../.github/workflows/deploy-pages.yml',import.meta.url),'utf8');
  const uses=[...workflow.matchAll(/uses:\s*(\S+)/g)].map(match=>match[1]);
  assert.deepEqual(uses,[
    'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
    'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
    'actions/configure-pages@45bfe0192ca1faeb007ade9deae92b16b8254a0d',
    'actions/upload-pages-artifact@fc324d3547104276b827a68afc52ff2a11cc49c9',
    'actions/deploy-pages@368f82528645a54fb793d4d04e342629a3f51346'
  ]);
});
test('workflow gates secret-free PR verification before push-only artifact staging and deployment',async()=>{
  const workflow=await readFile(new URL('../../.github/workflows/deploy-pages.yml',import.meta.url),'utf8');
  assert.match(workflow,/pull_request:\s+branches: \[main\]/);assert.match(workflow,/push:\s+branches: \[main\]/);
  assert.match(workflow,/concurrency:\s+group: pages\s+cancel-in-progress: false/);
  const verify=workflow.split('  verify:')[1].split('  stage:')[0];
  assert.doesNotMatch(verify,/secrets\.|pages: write|id-token: write|build-pages\.mjs --source/);
  assert.match(verify,/node --test docs\/prototype\/tests\/\*\.test\.mjs tools\/pages\/build-pages\.test\.mjs/);
  assert.match(verify,/node tools\/prototype-qa\/static-check\.mjs/);
  assert.match(verify,/playwright test --config tools\/prototype-qa\/playwright\.config\.mjs/);
  for (const job of ['stage','deploy']) {
    const section=workflow.split(`  ${job}:`)[1];
    assert.match(section,/if: github\.event_name == 'push' && github\.ref == 'refs\/heads\/main'/);
    assert.match(section,job==='stage'?/needs: verify/:/needs: stage/);
  }
  assert.equal([...workflow.matchAll(/secrets\./g)].length,1);
  assert.match(workflow,/KAKAO_MAP_JAVASCRIPT_KEY: \$\{\{ secrets\.KAKAO_MAP_JAVASCRIPT_KEY \}\}/);
  assert.match(workflow,/--source docs --output \.pages --manifest \.pages-manifest\.json --source-sha "\$SOURCE_SHA"/);
  assert.match(workflow,/enablement: false/);assert.match(workflow,/path: \.pages\s/);
  assert.match(workflow,/pages: write/);assert.match(workflow,/id-token: write/);
  assert.doesNotMatch(workflow,/workflow_dispatch|pull_request_target|build_type|printenv|set -x/);
});
test('missing or nonempty source marker is rejected before replacing an artifact',async t=>{
  const f=await fixture(t);assert.equal(run(f).status,0);
  const before=await tree(f.output),approved=await readFile(f.manifest);
  await rm(path.join(f.source,'.nojekyll'));
  assert.notEqual(run(f).status,0);assert.deepEqual(await tree(f.output),before);assert.deepEqual(await readFile(f.manifest),approved);
  await writeFile(path.join(f.source,'.nojekyll'),'not-a-marker');
  assert.notEqual(run(f).status,0);assert.deepEqual(await readFile(f.manifest),approved);
});
test('artifact-only marker is preserved locally but never requested over HTTP, including marker 404',async t=>{
  const f=await fixture(t);assert.equal(run(f).status,0);
  const manifest=JSON.parse(await readFile(f.manifest,'utf8')),calls=[];
  const result=await verifyPublicContent(manifest,'https://example.test/site/',async url=>{
    const relative=decodeURIComponent(new URL(url).pathname.replace('/site/',''));calls.push(relative);
    return {status:()=>relative==='.nojekyll'?404:200,body:()=>readFile(path.join(f.output,relative))};
  });
  assert.deepEqual(result,{verifiedContent:2,artifactOnlyMarkers:1});assert.equal(calls.includes('.nojekyll'),false);
  assert.equal((await readFile(path.join(f.output,'.nojekyll'))).length,0);
});
test('actual content 404, hidden content 404, transport failure and byte mismatch still fail closed',async t=>{
  const f=await fixture(t);await writeFile(path.join(f.source,'.content'),'public-content');assert.equal(run(f).status,0);
  const manifest=JSON.parse(await readFile(f.manifest,'utf8'));
  for(const missing of ['index.html','.content'])await assert.rejects(verifyPublicContent(manifest,'https://example.test/',async url=>({status:()=>new URL(url).pathname===`/${missing}`?404:200,body:()=>readFile(path.join(f.output,decodeURIComponent(new URL(url).pathname.slice(1))))})),/non-200/);
  await assert.rejects(verifyPublicContent(manifest,'https://example.test/',async()=>{throw new Error('private-response');}),/non-200/);
  await assert.rejects(verifyPublicContent(manifest,'https://example.test/',async()=>({status:()=>200,body:async()=>Buffer.from('wrong-bytes')})),/integrity mismatch/);
});
test('real HTTP marker omission passes while a missing published content response fails',async t=>{
  const f=await fixture(t);assert.equal(run(f).status,0);
  const manifest=JSON.parse(await readFile(f.manifest,'utf8')),hits=[];let missingContent=false;
  const server=createServer(async(request,response)=>{
    const relative=decodeURIComponent(new URL(request.url,'http://localhost').pathname.slice(1));hits.push(relative);
    if(relative==='.nojekyll' || (missingContent && relative==='index.html')){response.writeHead(404);response.end();return;}
    try{response.writeHead(200);response.end(await readFile(path.join(f.output,relative)));}catch{response.end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const root=`http://127.0.0.1:${server.address().port}/`;
  const get=async url=>{const response=await fetch(url,{redirect:'error'});return {status:()=>response.status,body:async()=>Buffer.from(await response.arrayBuffer())};};
  assert.equal((await get(new URL('.nojekyll',root))).status(),404);hits.length=0;
  assert.deepEqual(await verifyPublicContent(manifest,root,get),{verifiedContent:2,artifactOnlyMarkers:1});
  assert.equal(hits.includes('.nojekyll'),false);
  missingContent=true;await assert.rejects(verifyPublicContent(manifest,root,get),/non-200/);
});
test('old manifests and relabelled/missing markers cannot silently bypass content verification',()=>{
  const entry={path:'index.html',sha256:hash('content')};
  const current={schemaVersion:2,sourceSha,files:[entry],publicationMarkers:[publicationMarker]};
  assert.equal(validatePagesManifest(current),current);
  for(const invalid of [
    {sourceSha,files:[entry,{...publicationMarker}]},
    {...current,publicationMarkers:[]},
    {...current,publicationMarkers:[{...entry}]},
    {...current,publicationMarkers:[{...publicationMarker,sha256:hash('wrong')}]},
    {...current,files:[publicationMarker]},
    {...current,files:[entry,entry]},
    ...['../escape','/absolute','a//b','a/./b','a%2fb','a?query','a#hash','a\\b','https:other','prototype/runtime-config.js'].map(path=>({...current,files:[{path,sha256:entry.sha256}]}))
  ])assert.throws(()=>validatePagesManifest(invalid));
});
