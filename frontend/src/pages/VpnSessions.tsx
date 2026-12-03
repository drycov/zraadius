import {t as tr} from '../i18n';
import {useEffect,useState} from 'react';
import {App,Popconfirm,Alert,Button,Checkbox,Form,Input,Select,Space,Table,Tag} from '../ui';
import Disclosure from '../ui/Disclosure';
import {useData,Fault} from '../hooks';
import type {Request,Nas} from '../api';
type Session={radacctid:number;username:string;acctsessionid:string;nasipaddress:string;framedipaddress:string|null;acctstarttime:string|null;acctupdatetime:string|null;acctstoptime:string|null;acctsessiontime:number|null;acctinputoctets:number|null;acctoutputoctets:number|null;acctterminatecause:string|null;state:string};
type Command={id:number;radacctid:number;username:string;nasipaddress:string;acctsessionid:string;status:string;created_at:string;completed_at:string|null;acctstoptime:string|null};
type Capabilities={enabled:boolean;permitted:boolean};
type Summary={recorded:number;reported_open:number;no_update_15m:number};
function bytes(v:number|null){return v==null?'—':new Intl.NumberFormat('ru',{maximumFractionDigits:2}).format(v/1048576)+' MiB'}
function date(v:string|null){return v?new Date(v).toLocaleString():'—'}
function duration(v:number|null){return v==null?'—':Math.floor(v/3600)+tr("ч ")+Math.floor(v%3600/60)+tr("м ")+v%60+tr("с")}
function Sessions({request,nas}:{request:Request;nas:Nas[]}){
 const [form]=Form.useForm();const [filters,setFilters]=useState({active:true,username:'',nas:''});const [history,setHistory]=useState<number[]>([]);const [auto,setAuto]=useState(false);
 const params=new URLSearchParams({active:String(filters.active),limit:'101'});if(filters.username)params.set('username',filters.username);if(filters.nas)params.set('nas',filters.nas);if(history.length)params.set('before',String(history[history.length-1]));
 const d=useData<Session[]>(request,'ppp/sessions?'+params.toString());const summary=useData<Summary>(request,'ppp/session-summary');const refresh=()=>{d.refresh();summary.refresh()};
 useEffect(()=>{if(!auto)return;const t=window.setInterval(()=>{if(document.visibilityState==='visible')refresh()},30000);return()=>window.clearInterval(t)},[auto,filters,history,request]);
 const capabilities=useData<Capabilities>(request,'ppp/disconnect-capabilities');const commands=useData<Command[]>(request,'ppp/disconnect-history');const [busy,setBusy]=useState<number|null>(null);const {message}=App.useApp();
 async function disconnect(row:Session){
  setBusy(row.radacctid);
  try{const result=await request<{status:string}>('ppp/sessions/'+row.radacctid+'/disconnect','POST');if(result.status==='ack')message.success(tr("NAS подтвердил Disconnect; ожидается Accounting-Stop"));else message.warning('Disconnect: '+result.status)}
  catch(e){message.error(e instanceof Error?e.message:tr("Ошибка Disconnect"))}
  finally{setBusy(null);refresh();commands.refresh()}
 }
 const rows=(d.data??[]).slice(0,100);
 return <Space direction="vertical" className="full"><Alert type="info" message={tr("Только явно помеченные L2TP Accounting-записи. Отсутствие Stop не гарантирует доступность туннеля.")}/><Fault error={d.error||summary.error||capabilities.error||commands.error}/>{capabilities.data&&!capabilities.data.enabled&&<Alert type="warning" message={tr("Disconnect отключён в конфигурации сервера (COA_ENABLED).")}/>}
 <Space wrap><Tag>{tr("Записей:")} {summary.data?.recorded??'—'}</Tag><Tag>{tr("Без Stop:")} {summary.data?.reported_open??'—'}</Tag><Tag color="orange">{tr("Без обновления 15 мин:")} {summary.data?.no_update_15m??'—'}</Tag></Space>
 <Form form={form} layout="inline" initialValues={{active:true}} onFinish={v=>{setHistory([]);setFilters({active:!!v.active,username:v.username??'',nas:v.nas??''})}}><Form.Item name="active" valuePropName="checked"><Checkbox>{tr("Только без Stop")}</Checkbox></Form.Item><Form.Item name="username" label={tr("Username")}><Input maxLength={253}/></Form.Item><Form.Item name="nas" label={tr("NAS")}><Select allowClear options={nas.map(x=>({value:x.nasname,label:x.shortname+' / '+x.nasname}))}/></Form.Item><Button type="primary" htmlType="submit">{tr("Применить")}</Button><Button onClick={()=>{form.resetFields();setHistory([]);setFilters({active:true,username:'',nas:''})}}>{tr("Сбросить")}</Button></Form>
 <Space wrap><Button onClick={refresh}>{tr("Обновить")}</Button><Checkbox checked={auto} onChange={e=>setAuto(e.target.checked)}>{tr("Автообновление 30 сек")}</Checkbox></Space>
 <Table<Session> rowKey="radacctid" loading={d.loading} pagination={false} dataSource={rows} columns={[{title:tr("Username"),dataIndex:'username'},{title:tr("NAS"),dataIndex:'nasipaddress'},{title:tr("Remote IP"),dataIndex:'framedipaddress'},{title:tr("Session ID"),dataIndex:'acctsessionid'},{title:tr("Start"),render:(_,x)=>date(x.acctstarttime)},{title:tr("Interim"),render:(_,x)=>date(x.acctupdatetime)},{title:tr("Stop"),render:(_,x)=>date(x.acctstoptime)},{title:tr("Длительность"),render:(_,x)=>duration(x.acctsessiontime)},{title:tr("RX (NAS)"),render:(_,x)=>bytes(x.acctinputoctets)},{title:tr("TX (NAS)"),render:(_,x)=>bytes(x.acctoutputoctets)},{title:tr("Состояние"),render:(_,x)=><Tag color={x.state==='stale'||x.state==='unknown'?'orange':x.state==='reported_open'?'green':undefined}>{({closed:tr("Закрыта"),reported_open:tr("Без Stop"),stale:tr("Устарела"),unknown:tr("Неизвестно")} as Record<string,string>)[x.state]??x.state}</Tag>},{title:tr("Причина Stop"),dataIndex:'acctterminatecause'},{title:tr("Действия"),render:(_,x)=>!x.acctstoptime&&capabilities.data?.enabled&&capabilities.data.permitted?<Popconfirm title={tr("Завершить VPN-сессию ")+x.username+tr(" на ")+x.nasipaddress+'?'} onConfirm={()=>disconnect(x)}><Button danger loading={busy===x.radacctid} disabled={busy!==null||d.loading}>{tr("Disconnect")}</Button></Popconfirm>:null}]}/>
 <Space><Button disabled={!history.length||d.loading} onClick={()=>setHistory(v=>v.slice(0,-1))}>{tr("Назад")}</Button><Button disabled={d.loading||(d.data?.length??0)<=100} onClick={()=>setHistory(v=>[...v,rows[rows.length-1].radacctid])}>{tr("Далее")}</Button></Space><Disclosure title={tr("Журнал Disconnect")}><Button onClick={commands.refresh}>{tr("Обновить журнал")}</Button><Table<Command> rowKey="id" loading={commands.loading} dataSource={commands.data??[]} columns={[{title:tr("ID"),dataIndex:'id'},{title:tr("Username"),dataIndex:'username'},{title:tr("NAS"),dataIndex:'nasipaddress'},{title:tr("Session ID"),dataIndex:'acctsessionid'},{title:tr("Результат"),render:(_,x)=><Tag color={x.status==='ack'?'green':x.status==='nak'?'red':'orange'}>{x.status.toUpperCase()}</Tag>},{title:tr("Запрос"),render:(_,x)=>date(x.created_at)},{title:tr("Ответ"),render:(_,x)=>date(x.completed_at)},{title:tr("Accounting Stop"),render:(_,x)=>date(x.acctstoptime)}]}/></Disclosure></Space>
}
export default function VpnSessions(props:{request:Request;nas:Nas[]}){
 return <Disclosure title={tr("Active VPN Sessions / Accounting")}><Sessions {...props}/></Disclosure>
}
