import {t} from '../i18n';
import React,{useEffect,useMemo,useState} from 'react';
import {Alert,App,Button,Card,Checkbox,Col,Form,Input,InputNumber,Modal,Popconfirm,Row,Select,Space,Table,Tag,Typography} from '../ui';
import {ReloadOutlined} from '../ui/icons';
import {type Request,type User,type Group,type Nas,type Session,type Audit,type Dashboard,type Attribute} from '../api';
import {StatCard} from '../vendor/design-kit/components/StatCard';
import MfaPanel from '../MfaPanel';
import {enc,useData,useAction,Fault} from '../hooks';
const {Text}=Typography;
export default function Overview({request}:{request:Request}){
 const d=useData<Dashboard>(request,'dashboard');
 const setup=useData<{setup_complete:boolean;next_step:string;nas_count:number}>(request,'setup/status');
 const labels:Record<keyof Dashboard,string>={users:t("Пользователи"),disabled_users:t("Заблокированные"),groups:t("Группы"),nas:t("NAS в реестре"),open_sessions:t("Открытые записи сессий"),accounting_records:t("Записи Accounting"),audit_24h:t("Операции за 24 часа")};
 return <Space direction="vertical" size="large" className="full"><Fault error={d.error}/>{setup.data&&!setup.data.setup_complete&&<Alert type="warning" showIcon message={<span>{t("Базовая настройка не завершена (шаг:")} {setup.data.next_step}). <a href="#/setup">{t("Открыть мастер настройки")}</a></span>}/>}<Button icon={<ReloadOutlined/>} onClick={d.refresh}>{t("Обновить")}</Button><div className="dk-grid-auto" aria-busy={d.loading}>{Object.entries(labels).map(([key,label])=><StatCard key={key} label={label} value={d.loading?'…':d.data?.[key as keyof Dashboard]??'—'}/>)}</div><Alert type="info" showIcon message={t("Открытые записи Accounting не гарантируют фактическую доступность клиента. NAS в реестре не означает применение к FreeRADIUS.")}/></Space>
}
