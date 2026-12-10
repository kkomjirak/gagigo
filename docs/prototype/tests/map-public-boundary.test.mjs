import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('release-only browser config suppresses provider DOM snapshots and all raw capture',async()=>{
 const source=await readFile(new URL('../../../tools/prototype-qa/playwright.public.config.mjs',import.meta.url),'utf8');
 assert.match(source,/process\.env\.PLAYWRIGHT_NO_COPY_PROMPT\s*=\s*['"]1['"]/);
 for(const option of ['trace','screenshot','video'])assert.match(source,new RegExp(`${option}:['"]off['"]`));
 assert.match(source,/testMatch:'map-public\.spec\.mjs'/);
 const local=await readFile(new URL('../../../tools/prototype-qa/playwright.config.mjs',import.meta.url),'utf8');
 assert.match(local,/testIgnore:'\*\*\/map-public\.spec\.mjs'/);
});
