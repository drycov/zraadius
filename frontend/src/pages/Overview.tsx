import {locale,t} from '../i18n';
import {Alert,Button,Card,StatCard,Tag} from '../ui';
import {ActivityOutlined,AuditOutlined,ReloadOutlined,ServerOutlined,UserOutlined,WandOutlined} from '../ui/icons';
import {type Request,type Dashboard} from '../api';
import {useData,Fault} from '../hooks';

type ChecklistStep={id:string;title:string;done:boolean;required:boolean;hint:string};
// Where each unfinished setup step is fixed; steps without a page (schema, first admin) only show their hint.
const STEP_TARGET:Record<string,string>={nas:'nas',nas_services:'services',runtime_nas:'setup',bind:'setup',identities:'users'};
type SetupStatus={setup_complete:boolean;next_step:string;nas_count:number;nas_with_services?:number;admin_exists?:boolean;identity_count?:number;schema_ready?:boolean;flags?:Record<string,string|boolean>};
const fmt=(v:number|undefined)=>v===undefined?'—':v.toLocaleString(locale());

export default function Overview({request}:{request:Request}){
 const d=useData<Dashboard>(request,'dashboard');
 const setup=useData<SetupStatus>(request,'setup/status');
 const checklist=useData<{steps:ChecklistStep[]}>(request,'setup/checklist');
 const v=d.data;const s=setup.data;
 const stats:{key:keyof Dashboard;label:string;href:string;tone?:(n:number)=>'warning'|'danger'|undefined}[]=[
  {key:'users',label:t('Пользователи'),href:'#/users'},
  {key:'disabled_users',label:t('Заблокированные'),href:'#/users',tone:n=>n>0?'warning':undefined},
  {key:'groups',label:t('Группы'),href:'#/groups'},
  {key:'nas',label:t('NAS в реестре'),href:'#/nas'},
  {key:'open_sessions',label:t('Открытые записи сессий'),href:'#/accounting'},
  {key:'accounting_records',label:t('Записи Accounting'),href:'#/accounting'},
  {key:'audit_24h',label:t('Операции за 24 часа'),href:'#/audit'},
 ];
 const allSteps=checklist.data?.steps??[];
 const required=allSteps.filter(x=>x.required);
 const done=required.filter(x=>x.done).length;
 const flags=Object.entries(s?.flags??{});
 return <>
  <Fault error={d.error}/>
  {s&&!s.setup_complete&&<Alert type="warning" message={t('Базовая настройка не завершена')} description={<>{t('Следующий шаг')}: <code>{s.next_step}</code></>} action={<Button size="small" type="primary" icon={<WandOutlined/>} onClick={()=>{location.hash='/setup'}}>{t('Открыть мастер настройки')}</Button>}/>}
  <div className="zr-toolbar">
   <span className="zr-muted">{t('Сводка по реестру и RADIUS Accounting')}</span>
   <span className="zr-toolbar__spacer"/>
   <Button size="small" icon={<ReloadOutlined/>} loading={d.loading} onClick={()=>{d.refresh();setup.refresh();checklist.refresh()}}>{t('Обновить')}</Button>
  </div>
  <div className="zr-stat-grid" aria-busy={d.loading}>{stats.map(x=>{const n=v?.[x.key];return <StatCard key={x.key} label={x.label} href={x.href} value={d.loading&&n===undefined?'…':fmt(n)} tone={n!==undefined?x.tone?.(n):undefined}/>})}</div>
  <div className="zr-overview">
   <div className="zr-overview__col">
    <Card title={t('Быстрые действия')}>
     <div className="zr-quick">
      <a href="#/users"><UserOutlined/>{t('Создать учётную запись')}</a>
      <a href="#/nas"><ServerOutlined/>{t('Добавить NAS')}</a>
      <a href="#/accounting"><ActivityOutlined/>{t('Открытые сессии')}</a>
      <a href="#/audit"><AuditOutlined/>{t('Журнал действий')}</a>
     </div>
    </Card>
    <Alert type="info" message={t('Открытые записи Accounting не гарантируют фактическую доступность клиента. NAS в реестре не означает применение к FreeRADIUS.')}/>
   </div>
   <div className="zr-overview__col">
    <Card title={t('Следующие шаги')} extra={s&&<Tag color={s.setup_complete?'green':'orange'}>{s.setup_complete?t('Настроено'):t('{0} из {1}',done,required.length)}</Tag>}>
     {checklist.error?<Fault error={checklist.error}/>:!checklist.data?<span className="zr-muted">{t('Загрузка…')}</span>:<>
      <div className="zr-meter" aria-label={t('Прогресс настройки')}><span style={{width:(required.length?done/required.length*100:0)+'%'}}/></div>
      <ul className="zr-next-steps">{allSteps.map(x=>{const target=STEP_TARGET[x.id];return <li key={x.id} className={x.done?'is-done':''}>
       <span className="zr-next-steps__mark" aria-label={x.done?t('Выполнено'):t('Не выполнено')}/>
       <span className="zr-next-steps__text"><b>{t(x.title)}</b>{!x.required&&<span className="zr-muted"> · {t('необязательно')}</span>}{!x.done&&<small className="zr-muted">{t(x.hint)}</small>}</span>
       {!x.done&&target&&<a className="zr-next-steps__go" href={'#/'+target}>{t('Открыть')}</a>}
      </li>})}</ul>
     </>}
     <Button className="zr-next-steps__wizard" size="small" icon={<WandOutlined/>} onClick={()=>{location.hash='/setup'}}>{t('Открыть мастер настройки')}</Button>
    </Card>
    {flags.length>0&&<Card title={t('Runtime-флаги')}>
     <div className="zr-flags">{flags.map(([k,val])=><div key={k}><code>{k}</code>{typeof val==='boolean'?<Tag color={val?'green':undefined} dot={val}>{val?'true':'false'}</Tag>:<span className="zr-mono">{String(val)||'—'}</span>}</div>)}</div>
    </Card>}
   </div>
  </div>
 </>
}
