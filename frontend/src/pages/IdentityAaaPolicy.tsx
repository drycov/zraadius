import {t as tr,lazyT} from '../i18n';
import {useState} from 'react';
import {Alert,Button,Select,Space,Table,Tag} from '../ui';
import {useData,Fault} from '../hooks';
import type {Request,Nas} from '../api';
type Target={nas_id:number;shortname:string;source:string;eligible:boolean};
type Service={service:string;assigned:boolean;enabled:boolean;credential_ready:boolean;status:'configured'|'blocked';reasons:string[];targets:Target[]};
type Policy={identity:{username:string;enabled:boolean;pap_ready:boolean;mschap_ready:boolean};services:Service[];groups:{id:number;name:string}[];runtime_verified:boolean};
const reasons:Record<string,string>=lazyT({identity_disabled:'Учётная запись заблокирована',identity_expired:'Срок действия истёк',service_not_assigned:'Сервис не назначен',service_disabled:'Сервис отключён',credential_missing:'Нет подходящих реквизитов',no_effective_nas:'Нет эффективного NAS',nas_or_policy_ineligible:'NAS или политика не соответствует'});
export default function IdentityAaaPolicy({request,id}:{request:Request;id:number}){
 const [nas,setNas]=useState('all');
 const n=useData<Nas[]>(request,'nas');
 const d=useData<Policy>(request,'identities/'+id+'/aaa-policy'+(nas==='all'?'':'?nas_id='+encodeURIComponent(nas)));
 return <Space direction="vertical" className="full">
 <Alert type="info" message={tr("Анализ конфигурации, не результат Access-Accept. Реальная авторизация зависит от запроса, протокола, реквизитов и состояния FreeRADIUS. Группы AD пока не предоставляют права автоматически.")}/>
 <Fault error={d.error||n.error}/>
 <Space wrap><Select value={nas} onChange={v=>setNas(String(v))} options={[{value:'all',label:tr("Все NAS")},...(n.data??[]).map(x=>({value:String(x.id),label:x.shortname}))]}/><Button onClick={d.refresh}>{tr("Обновить")}</Button></Space>
 {d.data&&<Space wrap><Tag color={d.data.identity.enabled?'green':'red'}>{d.data.identity.enabled?tr("Identity активна"):tr("Identity заблокирована")}</Tag><Tag>{tr("PAP:")} {d.data.identity.pap_ready?tr("готов"):tr("нет")}</Tag><Tag>{tr("MS-CHAP:")} {d.data.identity.mschap_ready?tr("готов"):tr("нет")}</Tag></Space>}
 <Table<Service> rowKey="service" loading={d.loading} dataSource={d.data?.services??[]} columns={[
 {title:tr("Сервис"),dataIndex:'service'},
 {title:tr("Статус"),render:(_,r)=><Tag color={r.status==='configured'?'green':'red'}>{r.status==='configured'?tr("Настроен"):tr("Ограничен")}</Tag>},
 {title:tr("Причины"),render:(_,r)=>r.reasons.map(x=>reasons[x]??x).join('; ')||'—'},
 {title:tr("NAS / источник"),render:(_,r)=><Space wrap>{r.targets.map(t=><Tag key={t.nas_id+'-'+t.source} color={t.eligible?'green':'red'}>{t.shortname}: {t.source}</Tag>)}</Space>}
 ]}/>
 {d.data&&<span>{tr("Локальные группы:")} {d.data.groups.map(g=>g.name).join(', ')||'—'}</span>}
 </Space>
}
