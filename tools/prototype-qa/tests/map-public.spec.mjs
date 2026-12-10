/* Release-only. Never run from the local suite or before exact-source approval. */
import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const allowed=['https://kkomjirak.github.io','https://dapi.kakao.com','https://t1.kakaocdn.net','https://mts.kakaocdn.net'];
const button=(page,name)=>page.getByRole('button',{name,exact:true});
const clean=(request,status=null)=>{const u=new URL(request.url());return {origin:u.origin,pathname:u.pathname,method:request.method(),type:request.resourceType(),status};};
async function bounded(action){try{return await action();}catch{throw new Error('Public operation failed; provider details intentionally omitted.');}}
test('approved public source bytes, real provider readiness and manual fallback',async({page,context,request,baseURL})=>{
 const manifest=JSON.parse(await readFile(process.env.PAGES_MANIFEST,'utf8')),root=new URL('../',baseURL),rows=[],failures=[],violations=[];
 for(const entry of manifest.files){
  if(typeof entry.path!=='string' || entry.path.startsWith('/') || entry.path.split('/').some(p=>['..','.'].includes(p)) || /[?#\\]/.test(entry.path) || !/^[a-f0-9]{64}$/.test(entry.sha256) || entry.path==='prototype/runtime-config.js')throw new Error('Unsafe manifest entry.');
  const response=await bounded(()=>request.get(new URL(entry.path,root).href));expect(response.status(),'static status').toBe(200);expect(createHash('sha256').update(await response.body()).digest('hex')===entry.sha256,'static source integrity').toBe(true);
 }
 const watch=target=>{target.on('request',r=>{const row=clean(r);if(!allowed.includes(row.origin) || row.method!=='GET' || r.headers().authorization)violations.push(row);});target.on('response',r=>rows.push(clean(r.request(),r.status())));target.on('requestfailed',r=>failures.push(clean(r)));target.on('pageerror',()=>failures.push({type:'pageerror'}));target.on('console',m=>{if(m.type()==='error')failures.push({type:'console-error'});});target.on('websocket',()=>violations.push({type:'websocket'}));};watch(page);
 await bounded(()=>page.goto('./#/request/step/1'));expect(await page.evaluate(async()=>{const {readMapRuntimeConfig}=await import('./js/maps/provider-adapter.js');return Boolean(readMapRuntimeConfig().kakaoMapJavaScriptKey);}), 'nonempty public config').toBe(true);
 expect(rows.some(r=>r.origin!=='https://kkomjirak.github.io'),'no eager provider request').toBe(false);
 await bounded(()=>button(page,'지도에서 선택').click());await expect.poll(()=>page.locator('[data-map-picker]').getAttribute('data-phase')).toBe('ready');
 // Public landmark query only; raw results/addresses/coordinates never leave the page.
 await bounded(()=>button(page,'주소 검색').click());await bounded(()=>page.getByLabel('장소·주소 검색',{exact:true}).fill('합정역'));await bounded(()=>button(page,'검색').click());await bounded(()=>page.locator('[data-map-result]').first().click());expect(await button(page,'이 위치로 선택').isEnabled(),'selectable public landmark').toBe(true);await bounded(()=>button(page,'이 위치로 선택').click());
 await bounded(()=>page.getByRole('tab',{name:'받는 곳',exact:true}).click());await bounded(()=>page.locator('[data-map-canvas]').click({position:{x:100,y:80}}));await expect.poll(()=>button(page,'이 위치로 선택').isEnabled()).toBe(true);await bounded(()=>button(page,'이 위치로 선택').click());
 expect(await page.locator('[data-map-canvas] a[href*="kakao"]').first().isVisible(),'provider attribution').toBe(true);
 expect(rows.some(r=>r.origin==='https://dapi.kakao.com' && r.pathname==='/v2/maps/sdk.js' && r.status===200),'authenticated SDK').toBe(true);
 expect(rows.some(r=>['https://t1.kakaocdn.net','https://mts.kakaocdn.net'].includes(r.origin) && r.type==='image' && r.status===200),'provider tiles').toBe(true);
 expect(rows.some(r=>r.origin==='https://dapi.kakao.com' && /keyword/.test(r.pathname) && r.status===200),'place search').toBe(true);
 expect(rows.some(r=>r.origin==='https://dapi.kakao.com' && /coord2address/.test(r.pathname) && r.status===200),'reverse geocode').toBe(true);
 expect(failures.length,'unexpected provider failures').toBe(0);expect(violations,'network boundary').toEqual([]);
 const fallback=await context.newPage();const expectedFailures=[];fallback.on('requestfailed',r=>{if(new URL(r.url()).pathname!=='/v2/maps/sdk.js')expectedFailures.push(clean(r));});await fallback.route('https://dapi.kakao.com/v2/maps/sdk.js?*',route=>route.abort('blockedbyclient'));
 await bounded(()=>fallback.goto('./#/request/step/1'));await bounded(()=>button(fallback,'지도에서 선택').click());await expect.poll(()=>fallback.locator('[data-map-picker]').getAttribute('data-phase')).toBe('error');
 // Existing confirmed canonical addresses survive the blocked SDK, no address copied into assertions.
 expect(await fallback.getByLabel('보내는 곳 상세 (합성)',{exact:true}).evaluate(node=>node.value.length>0),'confirmed address retained').toBe(true);
 await bounded(()=>fallback.getByLabel('받는 곳 상세 (합성)',{exact:true}).fill('DEMO 공개 수동 장소'));await bounded(()=>button(fallback,'다음 단계').click());expect(await fallback.getByTestId('screen-03').isVisible(),'manual step continuation').toBe(true);expect(expectedFailures).toEqual([]);
 await test.info().attach('sanitized-public-network.json',{body:JSON.stringify(rows,null,2),contentType:'application/json'});
});
