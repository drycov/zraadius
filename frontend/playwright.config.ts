import {defineConfig} from '@playwright/test';
// PW_CHANNEL=msedge (or chrome) runs the suite on an installed browser instead of a downloaded one.
export default defineConfig({testDir:'./e2e',use:{baseURL:'http://127.0.0.1:4173',channel:process.env.PW_CHANNEL||undefined},webServer:{command:'npm run dev -- --host 127.0.0.1 --port 4173',url:'http://127.0.0.1:4173',reuseExistingServer:!process.env.CI},reporter:'list'});
