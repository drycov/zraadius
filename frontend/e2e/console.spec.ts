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

test('login, navigation and NAS creation with numeric/string payload preservation',async({page})=>{
 let created:unknown;
 await mockApi(page,'admin',(path,method,_u,route)=>{if(path.endsWith('/nas')&&method==='POST'){created=route.request().postDataJSON();return route.fulfill({status:201,json:{id:1}})}});
 await signIn(page);
 await expect(page.getByRole('heading',{name:'Главная'})).toBeVisible();
 await page.getByRole('button',{name:'NAS и подсети',exact:true}).click();await expect(page).toHaveURL(/#\/nas$/);
 await page.getByLabel('IP / CIDR',{exact:true}).fill('192.0.2.10');await page.getByLabel('Имя',{exact:true}).fill('BNG-01');await page.getByLabel('Shared Secret',{exact:true}).fill('a'.repeat(32));await page.getByRole('button',{name:'Добавить',exact:true}).click();
 await expect.poll(()=>created).toMatchObject({address:'192.0.2.10',name:'BNG-01',vendor:'mikrotik'});
 await page.goBack();await expect(page.getByRole('heading',{name:'Главная'})).toBeVisible();
});

test('accounting exact filter and cursor navigation',async({page})=>{
 const calls:string[]=[];
 await mockApi(page,'admin',(path,_m,u,route)=>{if(path.endsWith('/accounting')){calls.push(u.search);const start=u.searchParams.has('before')?100:201;return route.fulfill({json:Array.from({length:u.searchParams.has('before')?1:101},(_,i)=>({radacctid:start-i,username:'test-user',nasipaddress:'192.0.2.1',acctstoptime:'2026-01-01'}))})}});
 await signIn(page,'/#/accounting');
 await page.getByLabel('Логин',{exact:true}).fill('test-user');await page.getByRole('button',{name:'Применить'}).click();
 await expect.poll(()=>calls.some(s=>s.includes('username=test-user'))).toBeTruthy();
 await page.getByRole('button',{name:'Далее',exact:true}).click();
 await expect.poll(()=>calls.some(s=>s.includes('before=102')&&s.includes('username=test-user'))).toBeTruthy();
});

test('subscriber groups expand inline, load on demand and filter',async({page})=>{
 const calls:string[]=[];
 await mockApi(page,'admin',(path,_m,_u,route)=>{
  calls.push(path);
  if(path.endsWith('/groups'))return route.fulfill({json:[{name:'INTERNET-100M'},{name:'INTERNET-500M'}]});
  if(path.endsWith('/profile'))return route.fulfill({json:[{attribute:'Mikrotik-Rate-Limit',op:':=',value:'100M/100M'}]});
 });
 await signIn(page,'/#/groups');
 await page.getByRole('tab',{name:'Legacy RADIUS группы'}).click();
 const first=page.getByRole('button',{name:'INTERNET-100M',exact:true});
 const second=page.getByRole('button',{name:'INTERNET-500M',exact:true});
 await expect(first).toHaveAttribute('aria-expanded','false');
 expect(calls.some(x=>x.endsWith('/profile'))).toBeFalsy();
 await first.click();await expect(first).toHaveAttribute('aria-expanded','true');await expect(page.getByText('100M/100M',{exact:true})).toBeVisible();
 await second.click();await expect(first).toHaveAttribute('aria-expanded','false');await expect(second).toHaveAttribute('aria-expanded','true');
 await second.click();await expect(second).toHaveAttribute('aria-expanded','false');
 await page.getByRole('searchbox',{name:'Поиск групп'}).fill('500M');await expect(first).toHaveCount(0);await expect(second).toBeVisible();
});

test('sidebar marks the active route and keeps IAM restricted',async({page})=>{
 await mockApi(page,'operator');
 await signIn(page,'/#/nas','operator');
 const nas=page.getByRole('button',{name:'NAS и подсети',exact:true});
 await expect(nas).toHaveAttribute('aria-current','page');
 // Account and IAM live in the profile menu; operators never see IAM.
 await page.locator('.zr-user__trigger').click();
 await expect(page.getByRole('menuitem',{name:'Моя учётная запись'})).toBeVisible();
 await expect(page.getByRole('menuitem',{name:'Администраторы'})).toHaveCount(0);
 await page.keyboard.press('Escape');
 await expect(page.getByRole('menu')).toHaveCount(0);
 await page.getByRole('button',{name:'Главная',exact:true}).click();
 await expect(page).toHaveURL(/#\/overview$/);
 await page.goBack();await expect(nas).toHaveAttribute('aria-current','page');
});

test('advanced section is folded until opened or active',async({page})=>{
 await mockApi(page);
 await signIn(page);
 await expect(page.getByRole('button',{name:'RADIUS Proxy',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Расширенные'}).click();
 await page.getByRole('button',{name:'RADIUS Proxy',exact:true}).click();
 await expect(page).toHaveURL(/#\/proxy$/);
 await expect(page.getByRole('button',{name:'Расширенные'})).toBeDisabled();
});

test('home lists setup steps with links',async({page})=>{
 await mockApi(page);
 await signIn(page);
 await expect(page.getByText('Сервисы на NAS',{exact:true})).toBeVisible();
 await page.getByRole('link',{name:'Открыть',exact:true}).click();
 await expect(page).toHaveURL(/#\/services$/);
});

test('language switch translates the console and persists',async({page})=>{
 await mockApi(page);
 await signIn(page);
 await expect(page.getByRole('heading',{name:'Главная'})).toBeVisible();
 await page.getByRole('button',{name:'EN',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Home'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Users',exact:true})).toBeVisible();
 await expect(page).toHaveTitle('Home · ZRADIUS');
 await page.reload();
 await expect(page.getByRole('heading',{name:'Sign in to the console'})).toBeVisible();
 await expect(page.locator('html')).toHaveAttribute('lang','en');
});

test('command palette jumps to a section',async({page})=>{
 await mockApi(page);
 await signIn(page);
 await expect(page.getByRole('heading',{name:'Главная'})).toBeVisible();
 await page.keyboard.press('Control+k');
 await page.getByRole('combobox',{name:'Поиск раздела'}).fill('прокси');
 await expect(page.getByRole('option')).toHaveCount(0);
 await page.getByRole('combobox',{name:'Поиск раздела'}).fill('realm');
 await page.keyboard.press('Enter');
 await expect(page).toHaveURL(/#\/proxy$/);
});

test('a section that fails to load does not blank the console',async({page})=>{
 await mockApi(page);
 // Simulates a stale chunk after a redeploy: the lazy page module cannot be fetched.
 await page.route(/\/src\/pages\/Accounting\.tsx/,route=>route.abort());
 await signIn(page);
 await expect(page.getByRole('heading',{name:'Главная'})).toBeVisible();
 await page.getByRole('button',{name:'Сессии',exact:true}).click();
 await expect(page.getByText('Не удалось загрузить раздел. Возможно, консоль обновилась.')).toBeVisible();
 await expect(page.getByRole('button',{name:'Перезагрузить страницу'})).toBeVisible();
 await page.getByRole('button',{name:'NAS и подсети',exact:true}).click();
 await expect(page.getByRole('heading',{name:'NAS и подсети'})).toBeVisible();
});
