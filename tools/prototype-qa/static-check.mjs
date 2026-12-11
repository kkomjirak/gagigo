import {readFile,readdir,access} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
export function scanSource(source,file='source') {
 const patterns=[
  ['external URL',/https?:\/\/(?!www\.w3\.org\/2000\/svg)|(?:src|href|from)\s*=?\s*["']\/\//],
  ['network/permission API',/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|getCurrentPosition|watchPosition|getUserMedia|serviceWorker)\b|navigator\s*\.\s*(?:geolocation|contacts)/],
  ['HTML insertion',/\b(?:innerHTML|outerHTML|insertAdjacentHTML)\b|document\s*\.\s*write\b/],
  ['string execution',/\b(?:eval|Function)\s*\(/],
  ['inline handler/style',/<[^>]+\s(?:on[a-z]+|style)\s*=/i],
  ['upload or financial input',/<input\b[^>]*(?:type\s*=\s*["']?file|name\s*=\s*["']?(?:cvc|cardNumber|accountNumber))/i],
  ['absolute asset path',/(?:src|href)\s*=\s*["']\/(?!\/)|url\(["']?\//i],
  ['external form',/<form\b[^>]*action\s*=\s*["'][^#]/i],
  ['private fixture pattern',/\b01[016789][- ]?\d{3,4}[- ]?\d{4}\b|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i],
  ['unsafe embed',/<(?:iframe|object|embed)\b/i]
 ];
 // Exceptions apply only to one rule, exact relative file, and exact literal.
 const exceptions=[
  ['external URL','js/maps/kakao-loader.js',/\bconst SDK_URL=(['"])https:\/\/dapi\.kakao\.com\/v2\/maps\/sdk\.js\1;/g],
  ['external URL','index.html',/<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-eval'; script-src-elem 'self' https:\/\/dapi\.kakao\.com\/v2\/maps\/sdk\.js https:\/\/t1\.kakaocdn\.net\/mapjsapi\/js\/main\/ https:\/\/t1\.kakaocdn\.net\/mapjsapi\/js\/libs\/services\/; script-src-attr 'none'; style-src 'self'; style-src-attr 'unsafe-hashes' 'sha256-hOMd\+Dhp2F5DIE1FLRBnLXtb7tSSEC8PtoDU2BkpGr4=' 'sha256-ZTE8WChksKcyL0yzqwIws\/8UdwXbailo\/WpbjazUIik='; img-src 'self' data: https:\/\/t1\.kakaocdn\.net https:\/\/mts\.kakaocdn\.net; connect-src https:\/\/dapi\.kakao\.com; object-src 'none'; base-uri 'none'; form-action 'none'">/g]
 ];
 return patterns.filter(([rule,regex])=>{
  let checked=source;
  for(const [allowedRule,allowedFile,literal] of exceptions)if(rule===allowedRule && file===allowedFile)checked=checked.replace(literal,'');
  return regex.test(checked);
 }).map(([rule])=>({file,rule}));
}
export async function staticCheck(root=fileURLToPath(new URL('../../docs/prototype/',import.meta.url))) {
 const files=[];async function walk(dir){for(const item of await readdir(dir,{withFileTypes:true})){if(item.name==='tests')continue;const p=path.join(dir,item.name);if(item.isDirectory())await walk(p);else if(/\.(?:js|css|html|svg)$/.test(p))files.push(p);}}
 await walk(root);const findings=[];
 for(const file of files){const source=await readFile(file,'utf8');findings.push(...scanSource(source,path.relative(root,file)));
  const references=[...source.matchAll(/(?:from\s*|import\s*)['"](\.[^'"]+)['"]|(?:src|href)=["'](\.\/[^"']+)["']/g)].map(m=>m[1]||m[2]);
  for(const reference of references)try{await access(path.resolve(path.dirname(file),reference.split('#')[0]));}catch{findings.push({file:path.relative(root,file),rule:`missing local dependency ${reference}`});}
 }
 for(const kind of ['item','pickup','delivery','value'])try{await access(path.join(root,`assets/placeholder-${kind}.svg`));}catch{findings.push({file:'assets',rule:`missing ${kind}`});}
 return {filesScanned:files.length,findings};
}
if(process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){const result=await staticCheck();console.log(JSON.stringify(result,null,2));if(result.findings.length)process.exitCode=1;}
