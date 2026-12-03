import React,{lazy,Suspense,useCallback,useEffect,useMemo,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Alert,App,Button,Card,Form,Input,Spinner} from './ui';
import {client,ApiError,type Request} from './api';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/shell.css';
import {loadLang,t,useLang} from './i18n';
import './theme';
import {useRoute} from './routing';
import {AuthLayout,Shell} from './shell';
const PppPage=lazy(()=>import('./pages/PppPage'));
const Overview=lazy(()=>import('./pages/Overview'));
const Users=lazy(()=>import('./pages/Users'));
const Groups=lazy(()=>import('./pages/Groups'));
const NasPage=lazy(()=>import('./pages/NasPage'));
const Accounting=lazy(()=>import('./pages/Accounting'));
const Audits=lazy(()=>import('./pages/Audits'));
const Dictionary=lazy(()=>import('./pages/Dictionary'));
const ServicesPage=lazy(()=>import('./pages/ServicesPage'));
const PolicyPage=lazy(()=>import('./pages/PolicyPage'));
const IpoePage=lazy(()=>import('./pages/IpoePage'));
const IpamPage=lazy(()=>import('./pages/IpamPage'));
const HotspotPage=lazy(()=>import('./pages/HotspotPage'));
const DevicePage=lazy(()=>import('./pages/DevicePage'));
const PkiPage=lazy(()=>import('./pages/PkiPage'));
const ProxyPage=lazy(()=>import('./pages/ProxyPage'));
const IamPage=lazy(()=>import('./pages/IamPage'));
const AccountPage=lazy(()=>import('./pages/AccountPage'));
const SetupWizard=lazy(()=>import('./pages/SetupWizard'));
const BootstrapGate=lazy(()=>import('./pages/SetupWizard').then(m=>({default:m.BootstrapGate})));

const views:Record<string,React.ComponentType<{request:Request}>>={ppp:PppPage,iam:IamPage,account:AccountPage,setup:SetupWizard,proxy:ProxyPage,pki:PkiPage,device:DevicePage,hotspot:HotspotPage,ipam:IpamPage,ipoe:IpoePage,policies:PolicyPage,services:ServicesPage,overview:Overview,users:Users,groups:Groups,nas:NasPage,accounting:Accounting,dictionary:Dictionary,audit:Audits};
type Identity={username:string;role:string};

function CenteredLoading({text}:{text:string}){return <main className="login"><Card title="ZRADIUS"><div className="zr-loading"><Spinner/>{text}</div></Card></main>}

function LoginScreen({notice,onSignedIn}:{notice:string;onSignedIn:(token:string,identity:Identity)=>void}){
 const [mfaRequired,setMfaRequired]=useState(false);const [busy,setBusy]=useState(false);const [error,setError]=useState('');
 return <AuthLayout><Form layout="vertical" className="zr-auth__form" onFinish={async v=>{
  setBusy(true);setError('');
  try{
   const result=await client('')<{access_token?:string;username:string;role:string;mfa_required?:boolean}>('iam/login','POST',v);
   if(result.mfa_required){setMfaRequired(true);return}
   if(!result.access_token)throw new Error('Missing session');
   onSignedIn(result.access_token,{username:result.username,role:result.role});
  }catch(e){setError(e instanceof ApiError&&e.status===401?t('Неверные учётные данные или код MFA'):e instanceof ApiError&&e.status===429?t('Слишком много попыток входа'):t('API недоступен'))}
  finally{setBusy(false)}
 }}>
  <h1>{t('Вход в консоль')}</h1>
  <p>{mfaRequired?t('Введите код из приложения-аутентификатора.'):t('Используйте учётную запись администратора ZRADIUS.')}</p>
  {notice&&!error&&<Alert type="info" message={notice}/>}
  {error&&<Alert type="error" message={error}/>}
  <Form.Item name="username" label={t('Логин')} rules={[{required:true}]}><Input autoComplete="username" autoFocus/></Form.Item>
  <Form.Item name="password" label={t('Пароль')} rules={[{required:true}]}><Input.Password autoComplete="current-password"/></Form.Item>
  {mfaRequired&&<Form.Item name="otp" label={t('Код TOTP или резервный код')} rules={[{required:true}]}><Input autoComplete="one-time-code" inputMode="numeric" autoFocus/></Form.Item>}
  <Button block type="primary" htmlType="submit" loading={busy}>{t('Войти')}</Button>
 </Form></AuthLayout>
}

function Console(){
 useLang();
 const [token,setToken]=useState('');const [identity,setIdentity]=useState<Identity>();const [page,setPage]=useRoute();const [notice,setNotice]=useState('');
 const [bootstrapNeeded,setBootstrapNeeded]=useState<boolean|null>(null);
 const expire=useCallback(()=>{setToken('');setIdentity(undefined);setNotice(t('Сессия завершена. Войдите повторно.'))},[]);
 const request=useMemo(()=>client(token,expire),[token,expire]);
 useEffect(()=>{if(token){setBootstrapNeeded(false);return}let active=true;fetch('/api/v1/setup/status',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(s=>{if(active)setBootstrapNeeded(!!(s&&s.bootstrap_available))}).catch(()=>{if(active)setBootstrapNeeded(false)});return()=>{active=false}},[token]);
 const effectivePage=page==='iam'&&identity?.role!=='admin'?'overview':page;
 const View=views[effectivePage]??Overview;
 if(!token&&bootstrapNeeded===null)return <CenteredLoading text={t('Загрузка…')}/>;
 if(!token&&bootstrapNeeded)return <Suspense fallback={<CenteredLoading text={t('Загрузка мастера…')}/>}><BootstrapGate onDone={()=>{setBootstrapNeeded(false);setNotice(t('Администратор создан. Войдите в систему.'))}}/></Suspense>;
 if(!token)return <LoginScreen notice={notice} onSignedIn={(next,who)=>{setNotice('');setIdentity(who);setToken(next)}}/>;
 return <Shell page={effectivePage} onNavigate={setPage} identity={identity} onLogout={async()=>{try{await request('iam/logout','POST')}catch{/* already signed out */}finally{setToken('');setIdentity(undefined);setPage('overview')}}}>
  <Suspense fallback={<div className="zr-loading" role="status"><Spinner/>{t('Загрузка раздела…')}</div>}><View key={effectivePage} request={request}/></Suspense>
 </Shell>
}
function Root(){useLang();return <App><Console/></App>}
// English is a lazy chunk: wait for it so an EN user never sees a flash of Russian.
const mount=()=>createRoot(document.getElementById('root')!).render(<React.StrictMode><Root/></React.StrictMode>);
loadLang().then(mount,mount);
