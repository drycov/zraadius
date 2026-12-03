import {test,expect,type Page} from '@playwright/test';

type Handler=(path:string,method:string,url:URL,route:import('@playwright/test').Route)=>unknown;
async function mockApi(page:Page,role='admin',extra?:Handler){
 await page.route('**/api/v1/**',async route=>{
  const url=new URL(route.request().url());const path=url.pathname;const method=route.request().method();
  if(path.endsWith('/setup/status'))return route.fulfill({json:{bootstrap_available:false,setup_complete:true,next_step:'done',nas_count:1,schema_ready:true,admin_exists:true}});
  if(path.endsWith('/setup/checklist'))return route.fulfill({json:{actor:role,status:{},steps:[{id:'nas',title:'Первый NAS в реестре',done:true,required:true,hint:''},{id:'nas_services',title:'Сервисы на NAS',done:false,required:true,hint:'Назначьте l2tp / device-aaa / hotspot и т.д.'}]}});
  if(path.endsWith('/iam/login'))return route.fulfill({json:{access_token:'test-session',username:role,role}});
  if(path.endsWith('/dashboard'))return route.fulfill({json:{users:1,nas:0,groups:0,disabled_users:0,open_sessions:0,accounting_records:0,audit_24h:0}});
  const handled=extra?.(path,method,url,route);
  if(handled!==undefined){await handled;return}
  return route.fulfill({json:[]});
 });
}
async function signIn(page:Page,url='/',login='admin'){
 await page.goto(url);
 await page.getByLabel('Логин',{exact:true}).fill(login);
 await page.getByLabel('Пароль',{exact:true}).fill('test-password');
 await page.getByRole('button',{name:'Войти'}).click();
}

test('zz shots',async({page})=>{
 await page.setViewportSize({width:1366,height:820});
 await mockApi(page);
 await signIn(page,'/#/proxy');
 await expect(page.getByRole('heading',{name:'RADIUS Proxy'})).toBeVisible();
 await page.getByRole('button',{name:'Главная',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Главная'})).toBeVisible();
 await page.waitForTimeout(400);
 await page.screenshot({path:'C:/Users/DB22F~1.RYK/AppData/Local/Temp/zr/home2.png'});
});
