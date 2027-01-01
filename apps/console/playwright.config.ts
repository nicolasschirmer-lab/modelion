import {defineConfig} from '@playwright/test';
export default defineConfig({
 testDir:'e2e',
 use:{baseURL:'http://127.0.0.1:4200',browserName:'chromium'},
 webServer:{command:'python3 -m http.server 4200 --bind 127.0.0.1 --directory dist/console/browser',url:'http://127.0.0.1:4200',reuseExistingServer:false,timeout:30000}
});
