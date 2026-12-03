import {useCallback,useEffect,useMemo,useState} from 'react';
import {Alert,Button,Card,Checkbox,Form,Input,Select,Space,Tag,Typography} from '../ui';
import {ApiError,client,type Nas,type Request} from '../api';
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

const STEP_LABELS:Record<string,string>={
 welcome:'\u041e\u0431\u0437\u043e\u0440',
 bootstrap:'\u0410\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u043e\u0440',
 nas:'\u041f\u0435\u0440\u0432\u044b\u0439 NAS',
 services:'\u0421\u0435\u0440\u0432\u0438\u0441\u044b NAS',
 runtime:'Runtime / \u0444\u043b\u0430\u0433\u0438',
 done:'\u0413\u043e\u0442\u043e\u0432\u043e',
};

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
  try{const r:unknown=await response.json();if(r&&typeof r==='object'&&'detail' in r&&typeof (r as {detail:unknown}).detail==='string')detail=(r as {detail:string}).detail.slice(0,500)}catch{/* */}
  throw new ApiError(response.status,detail);
 }
 return response.json() as Promise<{status:string;username:string}>;
}

function Stepper({step,order}:{step:string;order:string[]}){
 return <ol className="zr-setup-steps" aria-label="\u0428\u0430\u0433\u0438 \u043c\u0430\u0441\u0442\u0435\u0440\u0430">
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
 const load=useCallback(()=>{setError('');publicStatus().then(setStatus).catch(e=>setError(e instanceof Error?e.message:'\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043f\u043e\u043b\u0443\u0447\u0438\u0442\u044c \u0441\u0442\u0430\u0442\u0443\u0441'))},[]);
 useEffect(()=>{load()},[load]);
 if(error&&!status)return <main className="login"><Card title="ZRADIUS / \u041c\u0430\u0441\u0442\u0435\u0440 \u043d\u0430\u0441\u0442\u0440\u043e\u0439\u043a\u0438"><Fault error={error}/><Button onClick={load}>\u041f\u043e\u0432\u0442\u043e\u0440\u0438\u0442\u044c</Button></Card></main>;
 if(!status)return <main className="login"><Card title="ZRADIUS / \u041c\u0430\u0441\u0442\u0435\u0440 \u043d\u0430\u0441\u0442\u0440\u043e\u0439\u043a\u0438"><Text type="secondary">\u041f\u0440\u043e\u0432\u0435\u0440\u043a\u0430 \u0441\u043e\u0441\u0442\u043e\u044f\u043d\u0438\u044f \u0441\u0438\u0441\u0442\u0435\u043c\u044b\u2026</Text></Card></main>;
 if(!status.bootstrap_available)return null;
 const submit=async()=>{
  if(busy)return;
  if(password!==confirm){setError('\u041f\u0430\u0440\u043e\u043b\u0438 \u043d\u0435 \u0441\u043e\u0432\u043f\u0430\u0434\u0430\u044e\u0442');return}
  setBusy(true);setError('');
  try{
   await publicBootstrap(username.trim(),password);
   onDone();
  }catch(e){
   setError(e instanceof ApiError?e.message:e instanceof Error?e.message:'\u041e\u0448\u0438\u0431\u043a\u0430 \u0441\u043e\u0437\u0434\u0430\u043d\u0438\u044f \u0430\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u043e\u0440\u0430');
  }finally{setBusy(false)}
 };
 return <main className="login zr-setup-login"><Card title="ZRADIUS / \u041f\u0435\u0440\u0432\u043e\u043d\u0430\u0447\u0430\u043b\u044c\u043d\u0430\u044f \u043d\u0430\u0441\u0442\u0440\u043e\u0439\u043a\u0430">
  <Alert type="info" message="\u0410\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u043e\u0440 \u043a\u043e\u043d\u0441\u043e\u043b\u0438 \u0435\u0449\u0451 \u043d\u0435 \u0441\u043e\u0437\u0434\u0430\u043d. \u0421\u043e\u0437\u0434\u0430\u0439\u0442\u0435 \u043f\u0435\u0440\u0432\u0443\u044e \u0443\u0447\u0451\u0442\u043d\u0443\u044e \u0437\u0430\u043f\u0438\u0441\u044c admin \u2014 \u043f\u043e\u0441\u043b\u0435 \u044d\u0442\u043e\u0433\u043e \u043e\u0442\u043a\u0440\u043e\u0435\u0442\u0441\u044f \u043e\u0431\u044b\u0447\u043d\u044b\u0439 \u0432\u0445\u043e\u0434."/>
  <Fault error={error}/>
  <Space direction="vertical" className="full" style={{marginTop:16}}>
   <Text type="secondary">\u0421\u0445\u0435\u043c\u0430 \u0411\u0414: {status.schema_ready?'\u0433\u043e\u0442\u043e\u0432\u0430':'\u043d\u0435 \u0433\u043e\u0442\u043e\u0432\u0430'}. NAS: {status.nas_count}.</Text>
   <Form layout="vertical" onFinish={()=>void submit()}>
    <Form.Item label="\u041b\u043e\u0433\u0438\u043d \u0430\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u043e\u0440\u0430" required><Input value={username} maxLength={64} autoComplete="username" onChange={e=>setUsername(e.target.value)} placeholder="admin"/></Form.Item>
    <Form.Item label="\u041f\u0430\u0440\u043e\u043b\u044c (16\u2013128 \u0441\u0438\u043c\u0432\u043e\u043b\u043e\u0432)" required><Input.Password value={password} maxLength={128} autoComplete="new-password" onChange={e=>setPassword(e.target.value)}/></Form.Item>
    <Form.Item label="\u041f\u043e\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043d\u0438\u0435 \u043f\u0430\u0440\u043e\u043b\u044f" required><Input.Password value={confirm} maxLength={128} autoComplete="new-password" onChange={e=>setConfirm(e.target.value)}/></Form.Item>
    <Button block type="primary" htmlType="submit" loading={busy} disabled={!username.trim()||password.length<16}>\u0421\u043e\u0437\u0434\u0430\u0442\u044c \u0430\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u043e\u0440\u0430</Button>
   </Form>
   <Text type="secondary">\u042d\u043a\u0432\u0438\u0432\u0430\u043b\u0435\u043d\u0442: <code>docker compose exec api python bootstrap_admin.py</code></Text>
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
  }catch(e){setError(e instanceof Error?e.message:'\u041e\u0448\u0438\u0431\u043a\u0430 \u0441\u0442\u0430\u0442\u0443\u0441\u0430');return undefined}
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
  setBusy(true);setError('');
  try{
   const row=await request<{id:number}>('nas','POST',{
    address:nasForm.address.trim(),
    name:nasForm.name.trim(),
    vendor:nasForm.vendor,
    secret:nasForm.secret,
    description:nasForm.description,
   });
   setSelectedNas(String(row.id));
   setSelectedServices(['l2tp','device-aaa']);
   await refreshStatus();
   setStep('services');
  }catch(e){setError(e instanceof Error?e.message:'\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u0441\u043e\u0437\u0434\u0430\u0442\u044c NAS')}
  finally{setBusy(false)}
 };

 const saveServices=async()=>{
  if(!selectedNas){setError('\u0412\u044b\u0431\u0435\u0440\u0438\u0442\u0435 NAS');return}
  setBusy(true);setError('');
  try{
   await request('nas/'+selectedNas+'/services','PUT',{services:selectedServices});
   await refreshStatus();
   setStep('runtime');
  }catch(e){setError(e instanceof Error?e.message:'\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u0441\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c \u0441\u0435\u0440\u0432\u0438\u0441\u044b')}
  finally{setBusy(false)}
 };

 const dismiss=()=>{try{localStorage.setItem('zradius.setup.dismissed','1')}catch{/* */}setDismissed(true)};

 if(dismissed&&status?.setup_complete){
  return <Space direction="vertical" className="full">
   <Alert type="success" message="\u0411\u0430\u0437\u043e\u0432\u0430\u044f \u043d\u0430\u0441\u0442\u0440\u043e\u0439\u043a\u0430 \u0443\u0436\u0435 \u0432\u044b\u043f\u043e\u043b\u043d\u0435\u043d\u0430."/>
   <Button onClick={()=>{try{localStorage.removeItem('zradius.setup.dismissed')}catch{/* */}setDismissed(false)}}>\u041e\u0442\u043a\u0440\u044b\u0442\u044c \u043c\u0430\u0441\u0442\u0435\u0440 \u0441\u043d\u043e\u0432\u0430</Button>
  </Space>;
 }

 return <Space direction="vertical" size="large" className="full zr-setup">
  <Alert type="info" message="\u041c\u0430\u0441\u0442\u0435\u0440 \u043f\u0440\u043e\u0432\u043e\u0434\u0438\u0442 \u0442\u043e\u043b\u044c\u043a\u043e \u0431\u0435\u0437\u043e\u043f\u0430\u0441\u043d\u0443\u044e \u043a\u043e\u043d\u0444\u0438\u0433\u0443\u0440\u0430\u0446\u0438\u044e management plane. \u041f\u0440\u0438\u043c\u0435\u043d\u0435\u043d\u0438\u0435 \u043a\u043b\u0438\u0435\u043d\u0442\u043e\u0432 FreeRADIUS \u0442\u0440\u0435\u0431\u0443\u0435\u0442 RADIUS_ENABLE_NAS \u0438 \u043f\u0435\u0440\u0435\u0437\u0430\u043f\u0443\u0441\u043a\u0430 \u043a\u043e\u043d\u0442\u0435\u0439\u043d\u0435\u0440\u0430 radius."/>
  <Fault error={error||checklist.error||services.error||nasList.error}/>
  <Stepper step={step} order={order}/>
  {step==='welcome'&&<Card title="\u0414\u043e\u0431\u0440\u043e \u043f\u043e\u0436\u0430\u043b\u043e\u0432\u0430\u0442\u044c \u0432 ZRADIUS">
   <Paragraph>\u041f\u0440\u043e\u0439\u0434\u0438\u0442\u0435 \u0448\u0430\u0433\u0438: \u0440\u0435\u0435\u0441\u0442\u0440 NAS \u2192 \u043d\u0430\u0437\u043d\u0430\u0447\u0435\u043d\u0438\u0435 \u0441\u0435\u0440\u0432\u0438\u0441\u043e\u0432 \u2192 \u043f\u0440\u043e\u0432\u0435\u0440\u043a\u0430 runtime-\u0444\u043b\u0430\u0433\u043e\u0432. \u0410\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u043e\u0440 \u0443\u0436\u0435 \u0441\u043e\u0437\u0434\u0430\u043d.</Paragraph>
   <Space wrap>
    <Tag color={status?.schema_ready?'green':'red'}>\u0421\u0445\u0435\u043c\u0430 {status?.schema_ready?'OK':'\u043d\u0435\u0442'}</Tag>
    <Tag>NAS: {status?.nas_count??'\u2014'}</Tag>
    <Tag>\u0421 \u0441\u0435\u0440\u0432\u0438\u0441\u0430\u043c\u0438: {status?.nas_with_services??'\u2014'}</Tag>
    <Tag>Identities: {status?.identity_count??'\u2014'}</Tag>
   </Space>
   {checklist.data&&<ul className="zr-setup-checklist">{checklist.data.steps.map(s=>
    <li key={s.id} className={s.done?'is-done':''}><strong>{s.done?'\u2713':'\u25cb'} {s.title}</strong>{s.required?' (\u043e\u0431\u044f\u0437\u0430\u0442\u0435\u043b\u044c\u043d\u043e)':''}<div className="zr-muted">{s.hint}</div></li>
   )}</ul>}
   <Button type="primary" style={{marginTop:16}} onClick={()=>setStep(status?.nas_count? (status.nas_with_services?'runtime':'services'):'nas')}>\u041f\u0440\u043e\u0434\u043e\u043b\u0436\u0438\u0442\u044c</Button>
  </Card>}
  {step==='nas'&&<Card title="\u0414\u043e\u0431\u0430\u0432\u0438\u0442\u044c \u043f\u0435\u0440\u0432\u044b\u0439 NAS">
   <Alert type="warning" message="Shared secret: \u226532 \u0441\u0438\u043c\u0432\u043e\u043b\u0430, \u0442\u043e\u043b\u044c\u043a\u043e A\u2013Z a\u2013z 0\u20139. \u0410\u0434\u0440\u0435\u0441 \u043d\u0435 loopback/unspecified."/>
   <Form layout="vertical" style={{marginTop:12}} onFinish={()=>void createNas()}>
    <Form.Item label="IP-\u0430\u0434\u0440\u0435\u0441 NAS" required><Input value={nasForm.address} onChange={e=>setNasForm(f=>({...f,address:e.target.value}))} placeholder="10.0.0.1"/></Form.Item>
    <Form.Item label="\u0418\u043c\u044f (shortname)" required><Input value={nasForm.name} maxLength={64} onChange={e=>setNasForm(f=>({...f,name:e.target.value}))} placeholder="edge-1"/></Form.Item>
    <Form.Item label="\u041f\u0440\u043e\u0438\u0437\u0432\u043e\u0434\u0438\u0442\u0435\u043b\u044c"><Select value={nasForm.vendor} options={[{value:'mikrotik',label:'MikroTik'},{value:'cisco',label:'Cisco'},{value:'other',label:'Other'}]} onChange={v=>setNasForm(f=>({...f,vendor:v}))}/></Form.Item>
    <Form.Item label="Shared Secret" required><Input.Password value={nasForm.secret} maxLength={128} onChange={e=>setNasForm(f=>({...f,secret:e.target.value}))}/></Form.Item>
    <Form.Item label="\u041e\u043f\u0438\u0441\u0430\u043d\u0438\u0435"><Input value={nasForm.description} maxLength={200} onChange={e=>setNasForm(f=>({...f,description:e.target.value}))}/></Form.Item>
    <Space>
     <Button type="primary" htmlType="submit" loading={busy} disabled={!nasForm.address||!nasForm.name||nasForm.secret.length<32}>\u0421\u043e\u0437\u0434\u0430\u0442\u044c NAS</Button>
     {(status?.nas_count??0)>0&&<Button onClick={()=>setStep('services')}>\u0423\u0436\u0435 \u0435\u0441\u0442\u044c NAS \u2014 \u0434\u0430\u043b\u0435\u0435</Button>}
    </Space>
   </Form>
  </Card>}
  {step==='services'&&<Card title="\u041d\u0430\u0437\u043d\u0430\u0447\u0438\u0442\u044c \u0441\u0435\u0440\u0432\u0438\u0441\u044b NAS">
   <Form layout="vertical">
    <Form.Item label="NAS" required>
     <Select
      value={selectedNas||undefined}
      placeholder="\u0412\u044b\u0431\u0435\u0440\u0438\u0442\u0435 NAS"
      options={(nasList.data??[]).map(n=>({value:String(n.id),label:`${n.shortname} (${n.nasname})`}))}
      onChange={async v=>{
       setSelectedNas(v);
       try{const r=await request<{services:string[]}>('nas/'+v+'/services');setSelectedServices(r.services)}catch{setSelectedServices([])}
      }}
     />
    </Form.Item>
    <Form.Item label="\u0421\u0435\u0440\u0432\u0438\u0441\u044b">
     <Select
      mode="multiple"
      style={{width:'100%'}}
      value={selectedServices}
      onChange={setSelectedServices}
      options={(services.data??[]).map(s=>({value:s.code,label:s.name||s.code}))}
     />
    </Form.Item>
    <Space>
     <Button type="primary" loading={busy} disabled={!selectedNas} onClick={()=>void saveServices()}>\u0421\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c \u0438 \u0434\u0430\u043b\u0435\u0435</Button>
     <Button onClick={()=>setStep('runtime')}>\u041f\u0440\u043e\u043f\u0443\u0441\u0442\u0438\u0442\u044c</Button>
    </Space>
   </Form>
  </Card>}
  {step==='runtime'&&<Card title="Runtime-\u0444\u043b\u0430\u0433\u0438 \u0438 \u0441\u043b\u0435\u0434\u0443\u044e\u0449\u0438\u0435 \u0448\u0430\u0433\u0438">
   <Paragraph>\u0424\u043b\u0430\u0433\u0438 \u0447\u0438\u0442\u0430\u044e\u0442\u0441\u044f \u0438\u0437 \u043e\u043a\u0440\u0443\u0436\u0435\u043d\u0438\u044f \u043a\u043e\u043d\u0442\u0435\u0439\u043d\u0435\u0440\u043e\u0432. \u0418\u0437\u043c\u0435\u043d\u0435\u043d\u0438\u0435 \u2014 \u0432 <code>.env</code>, \u0437\u0430\u0442\u0435\u043c recreate radius/api.</Paragraph>
   <ul className="zr-setup-checklist">
    <li><strong>RADIUS_ENABLE_NAS</strong>: {status?.flags.radius_enable_nas?<Tag color="green">true</Tag>:<Tag>false</Tag>} \u2014 \u0431\u0435\u0437 true clients \u043d\u0435 \u043f\u0440\u0438\u043c\u0435\u043d\u044f\u044e\u0442\u0441\u044f</li>
    <li><strong>RADIUS_BIND_IP</strong>: <code>{status?.flags.radius_bind_ip}</code></li>
    <li><strong>COA_ENABLED</strong>: {status?.flags.coa_enabled?'true':'false'}</li>
    <li><strong>RADIUS_ENABLE_SQLIPPOOL</strong>: {status?.flags.radius_enable_sqlippool?'true':'false'}</li>
   </ul>
   <Alert type="warning" message="\u041f\u043e\u0441\u043b\u0435 \u0441\u043c\u0435\u043d\u044b NAS \u0438\u043b\u0438 RADIUS_ENABLE_NAS: docker compose up -d --force-recreate radius"/>
   <Space style={{marginTop:16}}>
    <Button type="primary" onClick={()=>setStep('done')}>\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044c</Button>
    <Button onClick={()=>onNavigate('nas')}>\u041e\u0442\u043a\u0440\u044b\u0442\u044c \u0440\u0430\u0437\u0434\u0435\u043b NAS</Button>
   </Space>
  </Card>}
  {step==='done'&&<Card title="\u041d\u0430\u0441\u0442\u0440\u043e\u0439\u043a\u0430 \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043d\u0430">
   <Alert type={status?.setup_complete?'success':'info'} message={status?.setup_complete?'\u041c\u0438\u043d\u0438\u043c\u0430\u043b\u044c\u043d\u044b\u0439 \u043a\u043e\u043d\u0442\u0443\u0440 \u0433\u043e\u0442\u043e\u0432: admin, NAS \u0438 \u0441\u0435\u0440\u0432\u0438\u0441\u044b.':'\u0411\u0430\u0437\u043e\u0432\u044b\u0435 \u0448\u0430\u0433\u0438 \u043f\u0440\u043e\u0439\u0434\u0435\u043d\u044b; \u043f\u0440\u0438 \u043d\u0435\u043e\u0431\u0445\u043e\u0434\u0438\u043c\u043e\u0441\u0442\u0438 \u0434\u043e\u0431\u0430\u0432\u044c\u0442\u0435 NAS \u0438 \u0441\u0435\u0440\u0432\u0438\u0441\u044b.'}/>
   <Paragraph>\u0420\u0435\u043a\u043e\u043c\u0435\u043d\u0434\u0443\u0435\u0442\u0441\u044f: \u0441\u043e\u0437\u0434\u0430\u0442\u044c unified identity, \u043f\u0440\u043e\u0432\u0435\u0440\u0438\u0442\u044c lab Access-Accept/Reject, \u0432\u043a\u043b\u044e\u0447\u0438\u0442\u044c MFA \u0434\u043b\u044f admin.</Paragraph>
   <Space wrap>
    <Button type="primary" onClick={()=>onNavigate('users')}>\u0423\u0447\u0451\u0442\u043d\u044b\u0435 \u0437\u0430\u043f\u0438\u0441\u0438</Button>
    <Button onClick={()=>onNavigate('services')}>\u0421\u0435\u0440\u0432\u0438\u0441\u044b</Button>
    <Button onClick={()=>onNavigate('overview')}>\u041e\u0431\u0437\u043e\u0440</Button>
    <Button onClick={dismiss}>\u0421\u043a\u0440\u044b\u0442\u044c \u043c\u0430\u0441\u0442\u0435\u0440</Button>
   </Space>
  </Card>}
  <Space>
   <Button onClick={()=>void refreshStatus()}>\u041e\u0431\u043d\u043e\u0432\u0438\u0442\u044c \u0441\u0442\u0430\u0442\u0443\u0441</Button>
   {step!=='welcome'&&<Button onClick={()=>setStep('welcome')}>\u041a \u043e\u0431\u0437\u043e\u0440\u0443</Button>}
  </Space>
 </Space>;
}
