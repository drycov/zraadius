import {locale,t} from '../i18n';
import {Alert,Button,Card,StatCard,Tag} from '../ui';
import {ActivityOutlined,AuditOutlined,ReloadOutlined,ServerOutlined,UserOutlined,WandOutlined} from '../ui/icons';
import {type Request,type Dashboard} from '../api';
import {useData,Fault} from '../hooks';

type SetupStatus={setup_complete:boolean;next_step:string;nas_count:number;nas_with_services?:number;admin_exists?:boolean;identity_count?:number;schema_ready?:boolean;flags?:Record<string,string|boolean>};
const fmt=(v:number|undefined)=>v===undefined?'—':v.toLocaleString(locale());

export default function Overview({request}:{request:Request}){
 const d=useData<Dashboard>(request,'dashboard');
 const setup=useData<SetupStatus>(request,'setup/status');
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
 const steps=s?[s.schema_ready!==false,s.admin_exists!==false,s.nas_count>0,(s.nas_with_services??0)>0]:[];
 const done=steps.filter(Boolean).length;
 const flags=Object.entries(s?.flags??{});
 return <>
  <Fault error={d.error}/>
  {s&&!s.setup_complete&&<Alert type="warning" message={t('Базовая настройка не завершена')} description={<>{t('Следующий шаг')}: <code>{s.next_step}</code></>} action={<Button size="small" type="primary" icon={<WandOutlined/>} onClick={()=>{location.hash='/setup'}}>{t('Открыть мастер настройки')}</Button>}/>}
  <div className="zr-toolbar">
   <span className="zr-muted">{t('Сводка по реестру и RADIUS Accounting')}</span>
   <span className="zr-toolbar__spacer"/>
   <Button size="small" icon={<ReloadOutlined/>} loading={d.loading} onClick={()=>{d.refresh();setup.refresh()}}>{t('Обновить')}</Button>
  </div>
  <div className="zr-stat-grid" aria-busy={d.loading}>{stats.map(x=>{const n=v?.[x.key];return <StatCard key={x.key} label={x.label} href={x.href} value={d.loading&&n===undefined?'…':fmt(n)} tone={n!==undefined?x.tone?.(n):undefined}/>})}</div>
  <div className="zr-overview">
   <div className="zr-overview__col">
    <Card title={t('Быстрые действия')}>
     <div className="zr-quick">
      <a href="#/users"><UserOutlined/>{t('Создать учётную запись')}</a>
      <a href="#/nas"><ServerOutlined/>{t('Добавить NAS')}</a>
      <a href="#/accounting"><ActivityOutlined/>{t('Открытые сессии')}</a>
      <a href="#/audit"><AuditOutlined/>{t('Журнал аудита')}</a>
     </div>
    </Card>
    <Alert type="info" message={t('Открытые записи Accounting не гарантируют фактическую доступность клиента. NAS в реестре не означает применение к FreeRADIUS.')}/>
   </div>
   <div className="zr-overview__col">
    <Card title={t('Готовность')} extra={s&&<Tag color={s.setup_complete?'green':'orange'}>{s.setup_complete?t('Настроено'):done===steps.length?t('Требуется проверка'):t('{0} из {1}',done,steps.length)}</Tag>}>
     {setup.error?<Fault error={setup.error}/>:!s?<span className="zr-muted">{t('Загрузка…')}</span>:<>
      <div className="zr-meter" aria-label={t('Прогресс настройки')}><span style={{width:(steps.length?done/steps.length*100:0)+'%'}}/></div>
      <ul className="zr-setup-checklist">
       <li className={steps[0]?'is-done':''}>{t('Схема БД')}</li>
       <li className={steps[1]?'is-done':''}>{t('Администратор консоли')}</li>
       <li className={steps[2]?'is-done':''}>{t('NAS зарегистрирован')} <span className="zr-muted zr-num">({s.nas_count})</span></li>
       <li className={steps[3]?'is-done':''}>{t('Сервисы назначены NAS')}</li>
      </ul>
     </>}
    </Card>
    {flags.length>0&&<Card title={t('Runtime-флаги')}>
     <div className="zr-flags">{flags.map(([k,val])=><div key={k}><code>{k}</code>{typeof val==='boolean'?<Tag color={val?'green':undefined} dot={val}>{val?'true':'false'}</Tag>:<span className="zr-mono">{String(val)||'—'}</span>}</div>)}</div>
    </Card>}
   </div>
  </div>
 </>
}
