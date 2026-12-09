import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';

const root=new URL('../../../',import.meta.url);
const read=path=>readFileSync(new URL(path,root),'utf8');
const index=read('docs/index.html');
const hrefs=[...index.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gu)].map(match=>match[1]);
const historical='docs/superpowers/plans/2026-12-08-gagigo-flutter-prototype.md';
const spec='docs/superpowers/specs/2026-12-09-gagigo-interactive-html-prototype-design.md';
const plan='docs/superpowers/plans/2026-12-09-gagigo-interactive-html-prototype-implementation.md';

test('local entry links the existing prototype home using a repository-relative URL',()=>{
 assert.ok(hrefs.includes('./prototype/#/home'));
 const target=new URL('./prototype/#/home',new URL('docs/index.html',root));
 target.hash='';target.search='';
 assert.ok(existsSync(new URL('index.html',target)));
 assert.ok(!hrefs.some(href=>href.startsWith('/')));
});

test('original v0.2 and all three board links retain their exact destinations',()=>{
 const wireframe='product/wireframes/GAGIGO_mobile_wireframes_v0.2.html';
 for(const suffix of ['','?board=A','?board=B','?board=C']){
  assert.ok(hrefs.includes(wireframe+suffix),wireframe+suffix);
  assert.ok(existsSync(new URL(`docs/${wireframe}`,root)));
 }
});

for(const path of ['README.md','PROJECT_CONTEXT.md','MEMORY.md']){
 test(`${path} identifies current product/spec/plan/design authority, not a historical folder`,()=>{
  const source=read(path);
  assert.match(source,/(?:최신 기준|Current authority)[^\n]*PRODUCT\.md/u);
  for(const reference of [spec,plan,'docs/prototype/DESIGN.md',historical]){
   assert.ok(source.includes(reference),reference);
   assert.ok(existsSync(new URL(reference,root)),reference);
  }
  assert.ok(!source.includes('`docs/superpowers/plans/`'),'do not classify the entire plans folder as history');
  assert.doesNotMatch(source,/(?:역사 자료|Historical documents)[^\n]*`PRODUCT\.md`/u);
 });
 test(`${path} gives a no-build HTTP entry and explicitly synthetic role/contact UX`,()=>{
  const source=read(path);
  assert.ok(source.includes('python3 -m http.server 8000 --bind 127.0.0.1 --directory docs'));
  assert.ok(source.includes('http://127.0.0.1:8000/prototype/#/home'));
  assert.match(source,/(?:무빌드|no-build)/u);
  assert.match(source,/(?:합성 계정|synthetic accounts)/u);
  assert.match(source,/(?:캐리어 A\/B|carrier A\/B)/u);
  assert.match(source,/(?:데모 연락|demo contact)/u);
  assert.match(source,/(?:실인증.*(?:없|미구현)|no real identity verification)/u);
  assert.doesNotMatch(source,/(?:아직 Flutter 앱이나 Node 프로젝트가 없습니다|앱 코드·실제 외부 연동은 아직 없음|Flutter 프로토타입 내비게이션)/u);
 });
}

test('implemented DESIGN is canonical, request-input-aware, and honest about unverified access',()=>{
 const product=read('PRODUCT.md'),design=read('docs/prototype/DESIGN.md');
 assert.match(product,/구현·시각 검수 후[^\n]*docs\/prototype\/DESIGN\.md/u);
 assert.ok(!existsSync(new URL('DESIGN.md',root)),'no duplicate root DESIGN');
 assert.ok(design.includes('request-input.js'));
 assert.ok(design.includes('requestEdits'));
 for(const limit of ['screen reader','physical mobile','Safari','Firefox'])assert.ok(design.includes(limit),limit);
});
