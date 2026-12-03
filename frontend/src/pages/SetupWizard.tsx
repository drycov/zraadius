import {t,lazyT} from '../i18n';
import {useCallback,useEffect,useMemo,useState} from 'react';
import {Alert,Button,Card,Checkbox,Form,Input,Select,Space,Tag,Typography} from '../ui';
import {ApiError,client,errorDetail,type Nas,type Request} from '../api';
import {Fault,useData} from '../hooks';

const {Text,Paragraph}=Typography;

export type SetupStatus={
 schema_ready:boolean;
 admin_exists:boolean;
 admin_count:number;
 nas_count:number;
 nas_with_services:number;
 identity_count:number;
 group_count:number;
 bootstrap_available:boolean;
 setup_complete:boolean;
 next_step:string;
 flags:{
  radius_enable_nas:boolean;
  coa_enabled:boolean;
  radius_enable_sqlippool:boolean;
  legacy_token_enabled:boolean;
  radius_bind_ip:string;
  coa_allowed_networks:string;
 };
 recommended_services:string[];
};

type ChecklistStep={id:string;title:string;done:boolean;required:boolean;hint:string};
type Checklist={status:SetupStatus;steps:ChecklistStep[];actor:string};

const PASSWORD_RE=/^[A-Za-z0-9]{8,128}$/;
const USERNAME_RE=/^[A-Za-z0-9_.-]{1,64}$/;
const SECRET_RE=/^[A-Za-z0-9]{32,128}$/;

const STEP_LABELS:Record<string,string>=lazyT({
 welcome:'Обзор',
 bootstrap:'Администратор',
 nas:'Первый NAS',
 services:'Сервисы NAS',
 runtime:'Runtime / флаги',
 done:'Готово',
});

async function publicStatus():Promise<SetupStatus>{
 const response=await fetch('/api/v1/setup/status',{cache:'no-store'});
 if(!response.ok)throw new ApiError(response.status,'setup status unavailable');
 return response.json();
}

async function publicBootstrap(username:string,password:string){
 const response=await fetch('/api/v1/setup/bootstrap-admin',{
  method:'POST',
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify({username,password}),
  cache:'no-store',
 });
 if(!response.ok){
  let detail:string|undefined;
  try{
   const r:unknown=await response.json();
   if(r&&typeof r==='object'&&'detail' in r){
    const d=(r as {detail:unknown}).detail;
    if(typeof d==='string')detail=d.slice(0,500);
    else if(Array.isArray(d)){
     detail=d.map((item:unknown)=>{
      if(item&&typeof item==='object'&&'msg' in item&&typeof (item as {msg:unknown}).msg==='string'){
       const loc=Array.isArray((item as {loc?:unknown}).loc)?(item as unknown as {loc:unknown[]}).loc.filter(x=>x!=='body').join('.'):'';
       return (loc?loc+': ':'')+(item as {msg:string}).msg;
      }
      return '';
     }).filter(Boolean).join('; ').slice(0,500)||undefined;
    }
   }
  }catch{/* */}
  throw new ApiError(response.status,detail);
 }
 return response.json() as Promise<{status:string;username:string}>;
}

function Stepper({step,order}:{step:string;order:string[]}){
 return <ol className="zr-setup-steps" aria-label={t("Шаги мастера")}>
  {order.map((id,i)=>{
   const idx=order.indexOf(step);
   const state=i<idx?'done':i===idx?'current':'todo';
   return <li key={id} className={'zr-setup-step is-'+state} aria-current={state==='current'?'step':undefined}>
    <span className="zr-setup-step-index">{i+1}</span>
    <span>{STEP_LABELS[id]??id}</span>
   </li>;
  })}
 </ol>;
}

/** Pre-login bootstrap when no admin exists. */
export function BootstrapGate({onDone}:{onDone:()=>void}){
 const [status,setStatus]=useState<SetupStatus>();
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 const [username,setUsername]=useState('');
 const [password,setPassword]=useState('');
 const [confirm,setConfirm]=useState('');
 const load=useCallback(()=>{setError('');publicStatus().then(setStatus).catch(e=>setError(e instanceof Error?e.message:t("Не удалось получить статус")))},[]);
 useEffect(()=>{load()},[load]);
 if(error&&!status)return <main className="login"><Card title={t("ZRADIUS / Мастер настройки")}><Fault error={error}/><Button onClick={load}>{t("Повторить")}</Button></Card></main>;
 if(!status)return <main className="login"><Card title={t("ZRADIUS / Мастер настройки")}><Text type="secondary">{t("Проверка состояния системы…")}</Text></Card></main>;
 if(!status.bootstrap_available)return null;
 const submit=async()=>{
  if(busy)return;
  if(!PASSWORD_RE.test(password)){setError(t("Пароль: 8–128 символов, только латинские буквы и цифры"));return}
  if(password!==confirm){setError(t("Пароли не совпадают"));return}
  setBusy(true);setError('');
  try{
   await publicBootstrap(username.trim(),password);
   onDone();
  }catch(e){
   setError(e instanceof ApiError?e.message:e instanceof Error?e.message:t("Ошибка создания администратора"));
  }finally{setBusy(false)}
 };
 return <main className="login zr-setup-login"><Card title={t("ZRADIUS / Первоначальная настройка")}>
  <Alert type="info" message={t("Администратор консоли ещё не создан. Создайте первую учётную запись admin — после этого откроется обычный вход.")}/>
  <Fault error={error}/>
  <Space direction="vertical" className="full" style={{marginTop:16}}>
   <Text type="secondary">{t("Схема БД:")} {status.schema_ready?t("готова"):t("не готова")}{t(". NAS:")} {status.nas_count}.</Text>
   <Form layout="vertical" onFinish={()=>void submit()}>
    <Form.Item label={t("Логин администратора")} required><Input value={username} maxLength={64} autoComplete="username" onChange={e=>setUsername(e.target.value)} placeholder={t("admin")}/></Form.Item>
    <Form.Item label={t("Пароль")} required extra={password&&!PASSWORD_RE.test(password)?<span className="dk-text-danger">{t("Минимум 8 символов, только латинские буквы и цифры, без спецсимволов")}</span>:t("8–128 символов: A–Z, a–z, 0–9")}><Input.Password value={password} maxLength={128} autoComplete="new-password" onChange={e=>setPassword(e.target.value)}/></Form.Item>
    <Form.Item label={t("Подтверждение пароля")} required extra={confirm&&confirm!==password?<span className="dk-text-danger">{t("Пароли не совпадают")}</span>:undefined}><Input.Password value={confirm} maxLength={128} autoComplete="new-password" onChange={e=>setConfirm(e.target.value)}/></Form.Item>
    <Button block type="primary" htmlType="submit" loading={busy} disabled={!username.trim()||!PASSWORD_RE.test(password)||password!==confirm}>{t("Создать администратора")}</Button>
   </Form>
   <Text type="secondary">{t("Эквивалент:")} <code>{t("docker compose exec api python bootstrap_admin.py")}</code></Text>
  </Space>
 </Card></main>;
}

/** Guided post-login wizard. */
export default function SetupWizard({request}:{request:Request}){
 const onNavigate=(page:string)=>{location.hash='/'+page};
 const [status,setStatus]=useState<SetupStatus>();
 const checklist=useData<Checklist>(request,'setup/checklist');
 const services=useData<{code:string;name:string}[]>(request,'services');
 const nasList=useData<Nas[]>(request,'nas');
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 const [step,setStep]=useState('welcome');
 const [nasForm,setNasForm]=useState({address:'',name:'',vendor:'mikrotik',secret:'',description:''});
 const [selectedNas,setSelectedNas]=useState('');
 const [selectedServices,setSelectedServices]=useState<string[]>([]);
 const [dismissed,setDismissed]=useState(()=>{try{return localStorage.getItem('zradius.setup.dismissed')==='1'}catch{return false}});

 const refreshStatus=useCallback(async()=>{
  try{
   const s=await request<SetupStatus>('setup/status');
   setStatus(s);
   checklist.refresh();
   nasList.refresh();
   return s;
  }catch(e){setError(e instanceof Error?e.message:t("Ошибка статуса"));return undefined}
 },[request,checklist,nasList]);

 useEffect(()=>{void refreshStatus()},[refreshStatus]);

 const order=useMemo(()=>{
  const base=['welcome'];
  if(status&&status.nas_count===0)base.push('nas');
  if(status&&status.nas_with_services===0)base.push('services');
  base.push('runtime','done');
  return base;
 },[status]);

 useEffect(()=>{
  if(!status)return;
  if(status.next_step==='add_nas')setStep(s=>s==='welcome'||s==='nas'?s:'nas');
  else if(status.next_step==='assign_services')setStep(s=>['welcome','nas','services'].includes(s)?s:'services');
  else if(status.setup_complete)setStep(s=>s==='done'?s:s);
 },[status]);

 const createNas=async()=>{
  if(busy)return;
  const address=nasForm.address.trim();
  const name=nasForm.name.trim();
  const secret=nasForm.secret;
  if(!address||!name){setError(t("Укажите адрес (IP или CIDR) и имя NAS"));return}
  if(!SECRET_RE.test(secret)){
   setError(t("Shared secret: минимум 32 символа, только латиница и цифры (без спецсимволов и пробелов)"));
   return;
  }
  setBusy(true);setError('');
  try{
   const row=await request<{id:number}>('nas','POST',{
    address,
    name,
    vendor:nasForm.vendor,
    secret,
    description:nasForm.description,
   });
   setSelectedNas(String(row.id));
   setSelectedServices(['device-aaa','l2tp']);
   await refreshStatus();
   setStep('services');
  }catch(e){
   setError(e instanceof ApiError?e.message:e instanceof Error?e.message:t("Не удалось создать NAS"));
  }finally{setBusy(false)}
 };

 const saveServices=async()=>{
  if(!selectedNas){setError(t("Выберите NAS"));return}
  setBusy(true);setError('');
  try{
   await request('nas/'+selectedNas+'/services','PUT',{services:selectedServices});
   await refreshStatus();
   setStep('runtime');
  }catch(e){setError(e instanceof Error?e.message:t("Не удалось сохранить сервисы"))}
  finally{setBusy(false)}
 };

 const dismiss=()=>{try{localStorage.setItem('zradius.setup.dismissed','1')}catch{/* */}setDismissed(true)};

 if(dismissed&&status?.setup_complete){
  return <Space direction="vertical" className="full">
   <Alert type="success" message={t("Базовая настройка уже выполнена.")}/>
   <Button onClick={()=>{try{localStorage.removeItem('zradius.setup.dismissed')}catch{/* */}setDismissed(false)}}>{t("Открыть мастер снова")}</Button>
  </Space>;
 }

 return <Space direction="vertical" size="large" className="full zr-setup">
  <Alert type="info" message={t("Мастер проводит только безопасную конфигурацию management plane. Применение клиентов FreeRADIUS требует RADIUS_ENABLE_NAS и перезапуска контейнера radius.")}/>
  <Fault error={error||checklist.error||services.error||nasList.error}/>
  <Stepper step={step} order={order}/>
  {step==='welcome'&&<Card title={t("Добро пожаловать в ZRADIUS")}>
   <Paragraph>{t("Пройдите шаги: реестр NAS → назначение сервисов → проверка runtime-флагов. Администратор уже создан.")}</Paragraph>
   <Space wrap>
    <Tag color={status?.schema_ready?'green':'red'}>{t("Схема")} {status?.schema_ready?'OK':t("нет")}</Tag>
    <Tag>{t("NAS:")} {status?.nas_count??'—'}</Tag>
    <Tag>{t("С сервисами:")} {status?.nas_with_services??'—'}</Tag>
    <Tag>{t("Identities:")} {status?.identity_count??'—'}</Tag>
   </Space>
   {!!checklist.data?.steps?.length&&<ul className="zr-setup-checklist">{checklist.data.steps.map(s=>
    <li key={s.id} className={s.done?'is-done':''}><strong>{s.done?'✓':'○'} {s.title}</strong>{s.required?t(" (обязательно)"):''}<div className="zr-muted">{s.hint}</div></li>
   )}</ul>}
   <Button type="primary" style={{marginTop:16}} onClick={()=>setStep(status?.nas_count? (status.nas_with_services?'runtime':'services'):'nas')}>{t("Продолжить")}</Button>
  </Card>}
  {step==='nas'&&<Card title={t("Добавить первый NAS")}>
   <Alert type="warning" message={t("Shared secret ≥32, только A–Z a–z 0–9. Адрес: хост или сеть с нулевыми host-битами (10.216.0.0/16), не 10.216.1.0/16.")}/>
   <Form layout="vertical" style={{marginTop:12}} onFinish={()=>void createNas()}>
    <Form.Item label={t("IP / CIDR NAS")} required extra={t("Хост или подсеть management, напр. 10.216.0.0/16")}><Input value={nasForm.address} onChange={e=>setNasForm(f=>({...f,address:e.target.value}))} placeholder="10.216.0.0/16"/></Form.Item>
    <Form.Item label={t("Имя (shortname)")} required><Input value={nasForm.name} maxLength={64} onChange={e=>setNasForm(f=>({...f,name:e.target.value}))} placeholder={t("mgmt-equipment")}/></Form.Item>
    <Form.Item label={t("Производитель")}><Select value={nasForm.vendor} options={[{value:'mikrotik',label:t("MikroTik")},{value:'cisco',label:t("Cisco")},{value:'other',label:t("Other")}]} onChange={v=>setNasForm(f=>({...f,vendor:v}))}/></Form.Item>
    <Form.Item label={t("Shared Secret")} required extra={nasForm.secret&&!SECRET_RE.test(nasForm.secret)?<span className="dk-text-danger">{t("≥32 символа, только A–Z a–z 0–9")}</span>:t("≥32, только латиница и цифры")}><Input.Password value={nasForm.secret} maxLength={128} onChange={e=>setNasForm(f=>({...f,secret:e.target.value}))}/></Form.Item>
    <Form.Item label={t("Описание")}><Input value={nasForm.description} maxLength={200} onChange={e=>setNasForm(f=>({...f,description:e.target.value}))}/></Form.Item>
    <Space>
     <Button type="primary" htmlType="submit" loading={busy} disabled={!nasForm.address.trim()||!nasForm.name.trim()||!SECRET_RE.test(nasForm.secret)}>{t("Создать NAS")}</Button>
     {(status?.nas_count??0)>0&&<Button onClick={()=>setStep('services')}>{t("Уже есть NAS — далее")}</Button>}
    </Space>
   </Form>
  </Card>}
  {step==='services'&&<Card title={t("Назначить сервисы NAS")}>
   <Form layout="vertical">
    <Form.Item label={t("NAS")} required>
     <Select
      value={selectedNas||undefined}
      placeholder={t("Выберите NAS")}
      options={(nasList.data??[]).map(n=>({value:String(n.id),label:`${n.shortname} (${n.nasname})`}))}
      onChange={async v=>{
       setSelectedNas(v);
       try{const r=await request<{services:string[]}>('nas/'+v+'/services');setSelectedServices(r.services)}catch{setSelectedServices([])}
      }}
     />
    </Form.Item>
    <Form.Item label={t("Сервисы")}>
     <Select
      mode="multiple"
      style={{width:'100%'}}
      value={selectedServices}
      onChange={setSelectedServices}
      options={(services.data??[]).map(s=>({value:s.code,label:s.name||s.code}))}
     />
    </Form.Item>
    <Space>
     <Button type="primary" loading={busy} disabled={!selectedNas} onClick={()=>void saveServices()}>{t("Сохранить и далее")}</Button>
     <Button onClick={()=>setStep('runtime')}>{t("Пропустить")}</Button>
    </Space>
   </Form>
  </Card>}
  {step==='runtime'&&<Card title={t("Runtime-флаги и следующие шаги")}>
   <Paragraph>{t("Флаги читаются из окружения контейнеров. Изменение — в")} <code>{t(".env")}</code>{t(", затем recreate radius/api.")}</Paragraph>
   <ul className="zr-setup-checklist">
    <li><strong>{t("RADIUS_ENABLE_NAS")}</strong>: {status?.flags.radius_enable_nas?<Tag color="green">{t("true")}</Tag>:<Tag>{t("false")}</Tag>} {t("— без true clients не применяются")}</li>
    <li><strong>{t("RADIUS_BIND_IP")}</strong>: <code>{status?.flags.radius_bind_ip}</code></li>
    <li><strong>{t("COA_ENABLED")}</strong>: {status?.flags.coa_enabled?'true':'false'}</li>
    <li><strong>{t("RADIUS_ENABLE_SQLIPPOOL")}</strong>: {status?.flags.radius_enable_sqlippool?'true':'false'}</li>
   </ul>
   <Alert type="warning" message={t("После смены NAS или RADIUS_ENABLE_NAS: docker compose up -d --force-recreate radius")}/>
   <Space style={{marginTop:16}}>
    <Button type="primary" onClick={()=>setStep('done')}>{t("Завершить")}</Button>
    <Button onClick={()=>onNavigate('nas')}>{t("Открыть раздел NAS")}</Button>
   </Space>
  </Card>}
  {step==='done'&&<Card title={t("Настройка завершена")}>
   <Alert type={status?.setup_complete?'success':'info'} message={status?.setup_complete?t("Минимальный контур готов: admin, NAS и сервисы."):t("Базовые шаги пройдены; при необходимости добавьте NAS и сервисы.")}/>
   <Paragraph>{t("Рекомендуется: создать unified identity, проверить lab Access-Accept/Reject, включить MFA для admin.")}</Paragraph>
   <Space wrap>
    <Button type="primary" onClick={()=>onNavigate('users')}>{t("Учётные записи")}</Button>
    <Button onClick={()=>onNavigate('services')}>{t("Сервисы")}</Button>
    <Button onClick={()=>onNavigate('overview')}>{t("Обзор")}</Button>
    <Button onClick={dismiss}>{t("Скрыть мастер")}</Button>
   </Space>
  </Card>}
  <Space>
   <Button onClick={()=>void refreshStatus()}>{t("Обновить статус")}</Button>
   {step!=='welcome'&&<Button onClick={()=>setStep('welcome')}>{t("К обзору")}</Button>}
  </Space>
 </Space>;
}
