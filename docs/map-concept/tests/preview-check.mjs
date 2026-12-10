import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const require=createRequire(new URL('../../../tools/prototype-qa/package.json', import.meta.url));
const {chromium}=require('playwright');
const root=resolve(fileURLToPath(new URL('../', import.meta.url)));
const evidence=resolve(root,'evidence');
const baseUrl=process.env.MAP_CONCEPT_URL || 'http://127.0.0.1:8011/map-concept/';
const widths=[320,375,430];

await mkdir(evidence,{recursive:true});
const browser=await chromium.launch({headless:true});
try {
  for(const width of widths) {
    const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:1});
    await page.goto(baseUrl,{waitUntil:'networkidle'});
    const report=await page.evaluate(() => ({
      scrollWidth:document.documentElement.scrollWidth,
      clientWidth:document.documentElement.clientWidth,
      controls:[...document.querySelectorAll('button')].map(button=>({label:button.textContent.trim()||button.getAttribute('aria-label'),width:button.getBoundingClientRect().width,height:button.getBoundingClientRect().height})).filter(control=>control.width>0 && control.height>0),
      missingAssets:[...document.images].filter(image=>!image.complete || !image.naturalWidth).map(image=>image.getAttribute('src'))
    }));
    if(report.scrollWidth!==report.clientWidth) throw new Error(`${width}px horizontal overflow: ${report.scrollWidth}/${report.clientWidth}`);
    if(report.controls.some(control=>control.height<44)) throw new Error(`${width}px target under 44px: ${JSON.stringify(report.controls)}`);
    if(report.missingAssets.length) throw new Error(`${width}px missing assets: ${report.missingAssets.join(', ')}`);
    await page.locator('.map-shell').screenshot({path:resolve(evidence,`route-selection-${width}px.png`)});
    await page.close();
  }
  const page=await browser.newPage({viewport:{width:375,height:900},reducedMotion:'reduce'});
  await page.goto(baseUrl,{waitUntil:'networkidle'});
  await page.getByRole('button',{name:'로딩'}).click();
  const motion=await page.locator('.map-loading span').first().evaluate(element=>getComputedStyle(element).animationName);
  if(motion!=='none') throw new Error(`reduced-motion shimmer is still active: ${motion}`);
  await page.locator('.map-shell').screenshot({path:resolve(evidence,'route-selection-loading-reduced-motion.png')});
  await page.getByRole('button',{name:'지도 오류'}).click();
  if(!await page.getByRole('alert').isVisible()) throw new Error('map error alert is not visible');
  await page.locator('.map-shell').screenshot({path:resolve(evidence,'route-selection-map-error.png')});
  await page.close();
  console.log(JSON.stringify({status:'ok',widths,evidence},null,2));
} finally {
  await browser.close();
}
