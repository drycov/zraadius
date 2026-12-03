import {t} from '../i18n';
import React,{useEffect,useMemo,useState} from 'react';
import {Alert,App,Button,Card,Checkbox,Col,Form,Input,InputNumber,Modal,Popconfirm,Row,Select,Space,Table,Tag,Typography} from '../ui';
import {ReloadOutlined} from '../ui/icons';
import {type Request,type User,type Group,type Nas,type Session,type Audit,type Dashboard,type Attribute} from '../api';
import {StatCard} from '../vendor/design-kit/components/StatCard';
import MfaPanel from '../MfaPanel';
import {enc,useData,useAction,Fault} from '../hooks';
const {Text}=Typography;
type AdminSession={session_id:string;username:string;created_at:string;expires_at:string};
export default function AccountPage({request}:{request:Request}){
 const d=useData<(AdminSession&{current:boolean})[]>(request,'iam/my-sessions');const a=useAction(d.refresh);const [form]=Form.useForm();
 return <Space direction="vertical" className="full"><Fault error={d.error}/><Card title={t("Смена собственного пароля")}><Form form={form} layout="vertical" onFinish={v=>a.run(()=>request('iam/password','PUT',v),()=>{form.resetFields();window.location.reload()})}><Form.Item name="current_password" label={t("Текущий пароль")} rules={[{required:true}]}><Input.Password autoComplete="current-password"/></Form.Item><Form.Item name="password" label={t("Новый пароль")} rules={[{required:true},{min:8,max:128,message:t("От 8 до 128 символов")},{pattern:/^[A-Za-z0-9]+$/,message:t("Только латинские буквы и цифры, без спецсимволов")}]} extra={t("8–128 символов: A–Z, a–z, 0–9")}><Input.Password autoComplete="new-password"/></Form.Item><Button htmlType="submit" type="primary" loading={a.busy}>{t("Сменить пароль и выйти")}</Button></Form></Card><MfaPanel request={request}/><Card title={t("Мои сессии")}><Table rowKey="session_id" dataSource={d.data??[]} loading={d.loading} columns={[{title:t("Создана"),dataIndex:'created_at'},{title:t("Истекает"),dataIndex:'expires_at'},{title:t("Текущая"),render:(_,x)=>x.current?t("Да"):t("Нет")}]}/></Card></Space>
}
