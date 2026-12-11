import {test,expect} from '@playwright/test';

test('CSP permits only the observed SVG style hash while scripts, handlers, styles and network stay bounded',async({page})=>{
 await page.addInitScript(()=>{globalThis.__csp=[];document.addEventListener('securitypolicyviolation',event=>globalThis.__csp.push(event.effectiveDirective));});
 await page.goto('./#/request/step/1');
 // Use an allowed external script, not DevTools eval (which bypasses page CSP).
 await page.route('**/csp-regression.js',route=>route.fulfill({contentType:'text/javascript',body:"globalThis.__evalSupported=(new Function('return 42'))()===42;"}));
 await page.evaluate(()=>new Promise(resolve=>{const script=document.createElement('script');script.src='./csp-regression.js';script.onload=resolve;document.head.append(script);}));
 expect(await page.evaluate(()=>globalThis.__evalSupported)).toBe(true);
 const accepted=await page.evaluate(()=>{
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const line=document.createElementNS(svg.namespaceURI,'path');svg.append(line);document.body.append(svg);
  line.setAttribute('style','stroke:none;stroke-dashoffset:0.5;stroke-linejoin:round;fill:none;transform:translateZ(0)');
  const initial=getComputedStyle(line).strokeDashoffset;
  line.setAttribute('style','stroke:#5D14FE;stroke-opacity:0.8;stroke-width:4px;stroke-dasharray:8,8;color:#5D14FE;stroke-linecap:round;');
  return {initial,stroke:getComputedStyle(line).stroke,width:getComputedStyle(line).strokeWidth};
 });
 expect(accepted).toEqual({initial:'0.5px',stroke:'rgb(93, 20, 254)',width:'4px'});expect(await page.evaluate(()=>globalThis.__csp)).toEqual([]);
 await page.evaluate(()=>{
  const div=document.createElement('div');document.body.append(div);div.id='csp-negative';
  div.setAttribute('style','--forbidden-style: applied');
  div.setAttribute('onclick','globalThis.__forbiddenHandler=true');div.click();
  const script=document.createElement('script');script.textContent='globalThis.__forbiddenInline=true';document.head.append(script);
  const sheet=document.createElement('style');sheet.textContent='#csp-negative{--forbidden-sheet: applied}';document.head.append(sheet);
  const remote=document.createElement('script');remote.src='https://t1.kakaocdn.net/not-sdk.js';document.head.append(remote);
 });
 await expect.poll(()=>page.evaluate(()=>globalThis.__csp.length)).toBe(5);
 expect(await page.evaluate(()=>({handler:!!globalThis.__forbiddenHandler,inline:!!globalThis.__forbiddenInline,style:getComputedStyle(document.querySelector('#csp-negative')).getPropertyValue('--forbidden-style'),sheet:getComputedStyle(document.querySelector('#csp-negative')).getPropertyValue('--forbidden-sheet')}))).toEqual({handler:false,inline:false,style:'',sheet:''});
 expect(await page.evaluate(()=>globalThis.__csp.slice().sort())).toEqual(['script-src-attr','script-src-elem','script-src-elem','style-src-attr','style-src-elem'].sort());
});
