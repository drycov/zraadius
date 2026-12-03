import React,{lazy,Suspense,useCallback,useEffect,useMemo,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Alert,App,Button,Card,Checkbox,Col,Form,Input,InputNumber,Layout,Menu,Modal,Popconfirm,Row,Select,Space,Table,Tag,Typography} from './ui';
import {DashboardOutlined,UserOutlined,TeamOutlined,ClusterOutlined,HistoryOutlined,BookOutlined,LogoutOutlined,ReloadOutlined} from './ui/icons';
import {client,ApiError,type Request,type User,type Group,type Nas,type Session,type Audit,type Dashboard,type Attribute} from './api';
import './vendor/design-kit/css/index.css';
import './style.css';
import './setup-wizard.css';
import {detectScheme} from './vendor/design-kit/theme';
import {StatCard} from './vendor/design-kit/components/StatCard';
import {Alert as KitAlert} from './vendor/design-kit/components/Alert';
import {Fault} from './hooks';
import {useRoute} from './routing';
import SidebarNav from './ui/SidebarNav';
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

const {Header,Sider,Content}=Layout;
const {Text}=Typography;
const nav=[{key:'ppp',label:'L2TP / PPP Profiles',icon:<ClusterOutlined/>},{key:'setup',label:'\u041c\u0430\u0441\u0442\u0435\u0440 \u043d\u0430\u0441\u0442\u0440\u043e\u0439\u043a\u0438',icon:<DashboardOutlined/>},{key:'iam',label:'\u0410\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u043e\u0440\u044b / IAM',icon:<TeamOutlined/>},{key:'account',label:'\u041c\u043e\u044f \u0443\u0447\u0451\u0442\u043d\u0430\u044f \u0437\u0430\u043f\u0438\u0441\u044c',icon:<UserOutlined/>},{key:'proxy',label:'RADIUS Proxy',icon:<ClusterOutlined/>},{key:'pki',label:'PKI / Certificates',icon:<BookOutlined/>},{key:'device',label:'Device AAA',icon:<UserOutlined/>},{key:'hotspot',label:'Hotspot / Vouchers',icon:<ClusterOutlined/>},{key:'ipam',label:'IPAM / IP Pools',icon:<ClusterOutlined/>},{key:'ipoe',label:'IPoE / MAC',icon:<ClusterOutlined/>},{key:'policies',label:'\u041f\u043e\u043b\u0438\u0442\u0438\u043a\u0438 AAA',icon:<ClusterOutlined/>},{key:'services',label:'\u0421\u0435\u0440\u0432\u0438\u0441\u044b AAA',icon:<ClusterOutlined/>},{key:'overview',label:'Dashboard',icon:<DashboardOutlined/>},{key:'users',label:'\u041f\u043e\u043b\u044c\u0437\u043e\u0432\u0430\u0442\u0435\u043b\u0438',icon:<UserOutlined/>},{key:'groups',label:'\u0413\u0440\u0443\u043f\u043f\u044b \u0438 \u043f\u0440\u043e\u0444\u0438\u043b\u0438',icon:<TeamOutlined/>},{key:'nas',label:'NAS',icon:<ClusterOutlined/>},{key:'accounting',label:'Accounting',icon:<HistoryOutlined/>},{key:'dictionary',label:'\u0421\u043b\u043e\u0432\u0430\u0440\u0438',icon:<BookOutlined/>},{key:'audit',label:'\u0410\u0443\u0434\u0438\u0442',icon:<HistoryOutlined/>}];
function Console(){const [mfaRequired,setMfaRequired]=useState(false);const [token,setToken]=useState('');const [identity,setIdentity]=useState<{username:string;role:string}>();const [page,setPage]=useRoute();const [error,setError]=useState('');const [busy,setBusy]=useState(false);const [bootstrapNeeded,setBootstrapNeeded]=useState<boolean|null>(null);const expire=useCallback(()=>{setToken('');setIdentity(undefined);setMfaRequired(false);setError('\u0421\u0435\u0441\u0441\u0438\u044f \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043d\u0430. \u0412\u043e\u0439\u0434\u0438\u0442\u0435 \u043f\u043e\u0432\u0442\u043e\u0440\u043d\u043e.')},[]);const request=useMemo(()=>client(token,expire),[token,expire]);
 useEffect(()=>{if(token){setBootstrapNeeded(false);return}let active=true;fetch('/api/v1/setup/status',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(s=>{if(active)setBootstrapNeeded(!!(s&&s.bootstrap_available))}).catch(()=>{if(active)setBootstrapNeeded(false)});return()=>{active=false}},[token]);const views:Record<string,React.ComponentType<{request:Request}>>={ppp:PppPage,iam:IamPage,account:AccountPage,setup:SetupWizard,proxy:ProxyPage,pki:PkiPage,device:DevicePage,hotspot:HotspotPage,ipam:IpamPage,ipoe:IpoePage,policies:PolicyPage,services:ServicesPage,overview:Overview,users:Users,groups:Groups,nas:NasPage,accounting:Accounting,dictionary:Dictionary,audit:Audits};const effectivePage=page==='iam'&&identity?.role!=='admin'?'overview':page;const View=views[effectivePage]??Overview;
 if(!token&&bootstrapNeeded===null)return <main className="login"><Card title="ZRADIUS"><Text type="secondary">\u0417\u0430\u0433\u0440\u0443\u0437\u043a\u0430\u2026</Text></Card></main>;
 if(!token&&bootstrapNeeded)return <Suspense fallback={<main className="login"><Card title="ZRADIUS">\u0417\u0430\u0433\u0440\u0443\u0437\u043a\u0430 \u043c\u0430\u0441\u0442\u0435\u0440\u0430\u2026</Card></main>}><BootstrapGate onDone={()=>{setBootstrapNeeded(false);setError('\u0410\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u043e\u0440 \u0441\u043e\u0437\u0434\u0430\u043d. \u0412\u043e\u0439\u0434\u0438\u0442\u0435 \u0432 \u0441\u0438\u0441\u0442\u0435\u043c\u0443.')}}/></Suspense>;
 if(!token)return <main className="login"><Card title="ZRADIUS / Management Console"><Text type="secondary">\u0412\u0445\u043e\u0434 \u0432 \u0441\u0438\u0441\u0442\u0435\u043c\u0443 \u0443\u043f\u0440\u0430\u0432\u043b\u0435\u043d\u0438\u044f</Text><Fault error={error}/><Form layout="vertical" onFinish={async v=>{setBusy(true);setError('');try{const result=await client('')<{access_token?:string;username:string;role:string;mfa_required?:boolean}>('iam/login','POST',v);if(result.mfa_required){setMfaRequired(true);return}if(!result.access_token)throw new Error('Missing session');setMfaRequired(false);setIdentity(result);setToken(result.access_token)}catch(e){setError(e instanceof ApiError&&e.status===401?'\u041d\u0435\u0432\u0435\u0440\u043d\u044b\u0435 \u0443\u0447\u0451\u0442\u043d\u044b\u0435 \u0434\u0430\u043d\u043d\u044b\u0435 \u0438\u043b\u0438 \u043a\u043e\u0434 MFA':e instanceof ApiError&&e.status===429?'\u0421\u043b\u0438\u0448\u043a\u043e\u043c \u043c\u043d\u043e\u0433\u043e \u043f\u043e\u043f\u044b\u0442\u043e\u043a \u0432\u0445\u043e\u0434\u0430':'API \u043d\u0435\u0434\u043e\u0441\u0442\u0443\u043f\u0435\u043d')}finally{setBusy(false)}}}><Form.Item name="username" label="\u041b\u043e\u0433\u0438\u043d" rules={[{required:true}]}><Input autoComplete="username"/></Form.Item><Form.Item name="password" label="\u041f\u0430\u0440\u043e\u043b\u044c" rules={[{required:true}]}><Input.Password autoComplete="current-password"/></Form.Item>{mfaRequired&&<Form.Item name="otp" label="\u041a\u043e\u0434 TOTP \u0438\u043b\u0438 \u0440\u0435\u0437\u0435\u0440\u0432\u043d\u044b\u0439 \u043a\u043e\u0434" rules={[{required:true}]}><Input autoComplete="one-time-code"/></Form.Item>}<Button block type="primary" htmlType="submit" loading={busy}>\u0412\u043e\u0439\u0442\u0438</Button></Form></Card></main>;
 return <Layout className="shell"><Sider breakpoint="lg" collapsedWidth="0" width={260}><div className="brand dk-sidebar__brand">ZRADIUS <small>AAA Management</small></div><SidebarNav items={nav.filter(n=>n.key!=='iam'||identity?.role==='admin')} active={effectivePage} onNavigate={setPage}/></Sider><Layout><Header className="header"><Text>{identity?.username} <Tag>{identity?.role}</Tag></Text><Button icon={<LogoutOutlined/>} onClick={async()=>{try{await request('iam/logout','POST')}finally{setToken('');setIdentity(undefined);setPage('overview')}}}>\u0412\u044b\u0445\u043e\u0434</Button></Header><Content className="content dk-content"><div className="dk-page-head"><h1>{nav.find(n=>n.key===effectivePage)?.label}</h1></div><Suspense fallback={<div role="status">\u0417\u0430\u0433\u0440\u0443\u0437\u043a\u0430 \u0440\u0430\u0437\u0434\u0435\u043b\u0430\u2026</div>}><View key={effectivePage} request={request}/></Suspense></Content></Layout></Layout>
}
function Root(){
 const [scheme,setScheme]=useState(detectScheme);
 useEffect(()=>{const media=window.matchMedia('(prefers-color-scheme: light)');const update=()=>setScheme(detectScheme());media.addEventListener('change',update);return()=>media.removeEventListener('change',update)},[]);
 useEffect(()=>{document.documentElement.setAttribute('data-tg-theme',scheme);document.body.classList.add('dk-body')},[scheme]);
 return <App><Console/></App>
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><Root/></React.StrictMode>);
