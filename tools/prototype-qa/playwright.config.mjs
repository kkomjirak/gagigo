import {defineConfig} from '@playwright/test';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url));
export default defineConfig({testDir:'./tests',testIgnore:'**/map-public.spec.mjs',timeout:30000,expect:{timeout:5000},fullyParallel:false,workers:2,reporter:'list',outputDir:'./test-results',use:{baseURL:'http://127.0.0.1:8000/docs/prototype/',viewport:{width:390,height:844},trace:'off',screenshot:'only-on-failure',serviceWorkers:'block'},webServer:{command:'python3 -m http.server 8000 --bind 127.0.0.1 --directory .',cwd:root,url:'http://127.0.0.1:8000',reuseExistingServer:false},projects:[{name:'chromium',use:{browserName:'chromium'}}]});
