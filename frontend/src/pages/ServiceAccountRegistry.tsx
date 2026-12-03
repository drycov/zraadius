import {t,lazyT} from '../i18n';
import {useState} from 'react';
import {Alert,Button,Space,Table,Tag,Modal,Select} from '../ui';
import {useData,useAction,Fault} from '../hooks';
import type {Request} from '../api';

type Lifecycle={id:number;username:string;account_owner:string;account_purpose:string;enabled:boolean;account_expires_at:string|null;rotation_interval_days:number|null;credential_updated_at:string|null;rotation_due_at:string|null;lifecycle_status:string;rotation_status:string};
const statusLabels:Record<string,string>=lazyT({active:'Активна',disabled:'Заблокирована',expiring:'Истекает',expired:'Просрочена',current:'Актуален',due_soon:'Скоро ротация',overdue:'Ротация просрочена',not_configured:'Не настроено',missing:'Нет реквизитов',unknown:'Неизвестно'});
const color=(s:string)=>['active','current'].includes(s)?'green':['expired','overdue','disabled','missing'].includes(s)?'red':['expiring','due_soon'].includes(s)?'orange':undefined;
const status=(s:string)=><Tag color={color(s)}>{statusLabels[s]??s}</Tag>;
const date=(s:string|null)=>s?new Date(s).toLocaleString():'—';
function CredentialRotation({request,initial,refresh}:{request:Request;initial:Lifecycle;refresh:()=>void}){
 const [password,setPassword]=useState('');const [visible,setVisible]=useState(false);const [confirm,setConfirm]=useState(false);const [error,setError]=useState('');
 const a=useAction(refresh);
 const generate=()=>{
  if(!globalThis.crypto?.getRandomValues){setError(t("Web Crypto недоступен"));return}
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  // Rejection sampling keeps the 62-symbol alphabet uniform (248 = 4*62).
  let out='';while(out.length<40){for(const b of crypto.getRandomValues(new Uint8Array(64))){if(b<248&&out.length<40)out+=alphabet[b%62]}}
  setPassword(out);setConfirm(false);setVisible(false);setError('');
 };
 const copy=async()=>{try{await navigator.clipboard.writeText(password);setError('')}catch{setError(t("Буфер обмена недоступен; используйте показ пароля и сохраните его вручную."))}};
 const clear=()=>{setPassword('');setVisible(false);setConfirm(false);setError('')};
 return <Space direction="vertical" className="full">
 <strong>{t("Ротация единого пароля")}</strong>
 <Alert type="warning" message={t("Новый пароль вступит в силу немедленно для новых запросов. Сохраните его в защищённом хранилище и согласуйте обновление всех интеграций. Активные сессии не разрываются автоматически.")}/>
 <label>{t("Новый пароль")}<input type={visible?'text':'password'} autoComplete="new-password" value={password} minLength={24} maxLength={128} onChange={e=>{setPassword(e.target.value);setConfirm(false)}} disabled={a.busy}/></label>
 <Space wrap><Button disabled={a.busy} onClick={generate}>{t("Сгенерировать 40 символов")}</Button><Button disabled={!password||a.busy} onClick={()=>setVisible(v=>!v)}>{visible?t("Скрыть"):t("Показать")}</Button><Button disabled={!password||a.busy} onClick={()=>void copy()}>{t("Копировать пароль")}</Button><Button disabled={a.busy} onClick={clear}>{t("Очистить")}</Button></Space>
 <Fault error={error}/>
 <label><input type="checkbox" checked={confirm} disabled={a.busy} onChange={e=>setConfirm(e.target.checked)}/> {t("Новый пароль сохранён, обновление интеграций согласовано")}</label>
 <Button danger type="primary" loading={a.busy} disabled={!confirm||password.length<24||password.length>128||a.busy} onClick={()=>a.run(()=>request('identities/'+initial.id+'/rotate-credential','POST',{password,expected_updated_at:initial.credential_updated_at,confirm:true}),clear)}>{t("Подтвердить ротацию")}</Button>
 </Space>
}
function LifecycleEditor({request,initial,refresh}:{request:Request;initial:Lifecycle;refresh:()=>void}){
 const [expires,setExpires]=useState(initial.account_expires_at?new Date(initial.account_expires_at).toISOString().slice(0,16):'');
 const [days,setDays]=useState(initial.rotation_interval_days===null?'':String(initial.rotation_interval_days));
 const a=useAction(refresh);
 const invalidDays=days!==''&&(!/^[0-9]+$/.test(days)||Number(days)<1||Number(days)>3650);
 const invalidDate=expires!==''&&!Number.isFinite(Date.parse(expires+'Z'));
 return <Space direction="vertical" className="full">
 <Alert type="info" message={t("После обновления FreeRADIUS истёкший срок блокирует новые запросы Unified Identity. Активные сессии автоматически не завершаются.")}/>
 <Space wrap>{status(initial.lifecycle_status)}{status(initial.rotation_status)}</Space>
 <span>{t("Ответственный:")} {initial.account_owner||'—'}</span>
 <span>{t("Назначение:")} {initial.account_purpose||'—'}</span>
 <label>{t("Окончание действия (UTC, пусто — бессрочно)")}<input type="datetime-local" value={expires} onChange={e=>setExpires(e.target.value)} disabled={a.busy}/></label>
 <label>{t("Интервал ротации (дни, пусто — не задан)")}<input type="number" min={1} max={3650} step={1} value={days} onChange={e=>setDays(e.target.value)} disabled={a.busy}/></label>
 <span>{t("Последнее обновление реквизитов:")} {date(initial.credential_updated_at)}</span>
 <span>{t("Следующая ротация:")} {date(initial.rotation_due_at)}</span>
 <Button type="primary" loading={a.busy} disabled={invalidDays||invalidDate||a.busy} onClick={()=>a.run(()=>request('identities/'+initial.id+'/lifecycle','PUT',{account_expires_at:expires?new Date(expires+'Z').toISOString():null,rotation_interval_days:days?Number(days):null}))}>{t("Сохранить сроки")}</Button>
 <CredentialRotation key={initial.id+'-'+initial.credential_updated_at} request={request} initial={initial} refresh={refresh}/>
 </Space>
}
export function IdentityLifecycle({request,id,refresh}:{request:Request;id:number;refresh:()=>void}){
 const d=useData<Lifecycle>(request,'identities/'+id+'/lifecycle');
 return <Space direction="vertical" className="full"><Fault error={d.error}/>{d.data&&<LifecycleEditor key={id+'-'+d.data.account_expires_at+'-'+d.data.rotation_interval_days} request={request} initial={d.data} refresh={()=>{d.refresh();refresh()}}/>}</Space>
}
export default function ServiceAccountRegistry({request,refresh}:{request:Request;refresh:()=>void}){
 const [offset,setOffset]=useState(0);const [filter,setFilter]=useState('all');const [selected,setSelected]=useState<Lifecycle>();
 const d=useData<{items:Lifecycle[];more:boolean}>(request,'identities/service-registry?limit=100&offset='+offset);
 const rows=d.data?.items??[];
 return <Space direction="vertical" className="full">
 <Alert type="info" message={t("Реестр сроков действия и ротации. Фильтр применяется к текущей странице. После обновления FreeRADIUS истёкший срок ограничивает новые подключения; флаг доступа и активные сессии не изменяются автоматически.")}/>
 <Fault error={d.error}/>
 <Space wrap><Select value={filter} onChange={v=>setFilter(String(v))} options={[{value:'all',label:t("Все на странице")},{value:'expired',label:t("Просроченные УЗ")},{value:'expiring',label:t("Истекают")},{value:'overdue',label:t("Просрочена ротация")},{value:'due_soon',label:t("Скоро ротация")}]}/><Button onClick={d.refresh}>{t("Обновить")}</Button></Space>
 <Table<Lifecycle> rowKey="id" loading={d.loading} dataSource={rows.filter(r=>filter==='all'||r.lifecycle_status===filter||r.rotation_status===filter)} pagination={false} columns={[
 {title:t("Логин"),dataIndex:'username'},{title:t("Ответственный"),dataIndex:'account_owner'},{title:t("Состояние УЗ"),render:(_,r)=>status(r.lifecycle_status)},{title:t("Доступ"),render:(_,r)=><Tag color={r.enabled?'green':'red'}>{r.enabled?t("Включён"):t("Отключён")}</Tag>},{title:t("Истечение"),render:(_,r)=>date(r.account_expires_at)},{title:t("Ротация"),render:(_,r)=>status(r.rotation_status)},{title:t("Следующая ротация"),render:(_,r)=>date(r.rotation_due_at)},{title:t("Действия"),render:(_,r)=><Button onClick={()=>setSelected(r)}>{t("Настроить")}</Button>}
 ]}/>
 <Space wrap><Button disabled={!offset||d.loading} onClick={()=>setOffset(v=>Math.max(0,v-100))}>{t("Назад")}</Button><span>{t("Страница")} {offset/100+1}</span><Button disabled={!d.data?.more||d.loading} onClick={()=>setOffset(v=>v+100)}>{t("Далее")}</Button></Space>
 <Modal title={selected?.username} open={!!selected} onCancel={()=>setSelected(undefined)} footer={null}>{selected&&<IdentityLifecycle key={selected.id} request={request} id={selected.id} refresh={()=>{d.refresh();refresh()}}/>}</Modal>
 </Space>
}
