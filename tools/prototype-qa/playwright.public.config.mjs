import {defineConfig} from '@playwright/test';
import {readFileSync} from 'node:fs';
// Playwright 1.65.2 otherwise attaches an automatic ARIA snapshot on failure.
// Provider addresses must never enter error-context.md, even with trace off.
process.env.PLAYWRIGHT_NO_COPY_PROMPT='1';
const publicUrl=process.env.MAP_PUBLIC_URL,manifestPath=process.env.PAGES_MANIFEST;
if(publicUrl!=='https://kkomjirak.github.io/gagigo/prototype/' || !manifestPath)throw new Error('Public verification requires approved MAP_PUBLIC_URL and PAGES_MANIFEST.');
let manifest;try{manifest=JSON.parse(readFileSync(manifestPath,'utf8'));}catch{throw new Error('Approved Pages manifest is unreadable.');}
if(!/^[a-f0-9]{40}$/.test(manifest.sourceSha) || !Array.isArray(manifest.files) || !manifest.files.length)throw new Error('Approved Pages manifest is invalid.');
export default defineConfig({testDir:'./tests',testMatch:'map-public.spec.mjs',timeout:120000,workers:1,retries:0,reporter:'list',outputDir:'./public-test-results',use:{baseURL:publicUrl,viewport:{width:375,height:844},trace:'off',screenshot:'off',video:'off',serviceWorkers:'block'},projects:[{name:'public-chromium',use:{browserName:'chromium'}}]});
