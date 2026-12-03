import {t} from '../i18n';
import React,{useEffect,useMemo,useState} from 'react';
import {Alert,App,Button,Card,Checkbox,Col,Form,Input,InputNumber,Modal,Popconfirm,Row,Select,Space,Table,Tag,Typography} from '../ui';
import {ReloadOutlined} from '../ui/icons';
import {type Request,type User,type Group,type Nas,type Session,type Audit,type Dashboard,type Attribute} from '../api';
import {StatCard} from '../ui';
import MfaPanel from '../MfaPanel';
import {enc,useData,useAction,Fault} from '../hooks';
const {Text}=Typography;
type ProxyRealmRow={id:number;realm:string;home_ip:string;enabled:boolean};
export default function ProxyPage({request}:{request:Request}){
 const d=useData<ProxyRealmRow[]>(request,'proxy/realms');const n=useData<Nas[]>(request,'nas');const a=useAction(d.refresh);const [form]=Form.useForm();const [grant]=Form.useForm();
 return <Space direction="vertical" className="full"><Alert type="warning" message={t("Экспериментальный Proxy. Включение realm требует перезапуска radius. Разрешите только доверенные upstream через firewall.")}/><Fault error={d.error||n.error}/><Card title={t("Home Server / Realm")}><Form form={form} layout="vertical" onFinish={v=>a.run(()=>request('proxy/realms','POST',v),()=>form.resetFields())}><Form.Item name="realm" label={t("Realm")} rules={[{required:true}]}><Input placeholder={t("partner.example")}/></Form.Item><Form.Item name="home_ip" label={t("Upstream IPv4")} rules={[{required:true}]}><Input/></Form.Item><Form.Item name="secret" label={t("Shared secret")} rules={[{required:true,min:32}]}><Input.Password autoComplete="new-password"/></Form.Item><Button type="primary" htmlType="submit" loading={a.busy}>{t("Создать")}</Button></Form></Card><Table<ProxyRealmRow> rowKey="id" dataSource={d.data??[]} loading={d.loading} columns={[{title:t("Realm"),dataIndex:'realm'},{title:t("Home server"),dataIndex:'home_ip'},{title:t("Статус"),render:(_,x)=><Tag>{x.enabled?'Enabled':'Disabled'}</Tag>},{title:'',render:(_,x)=><Button disabled={a.busy} onClick={()=>a.run(()=>request('proxy/realms/'+x.id+'/state','PUT',{enabled:!x.enabled}))}>{x.enabled?t("Отключить"):t("Включить")}</Button>}]}/><Card title={t("Разрешить NAS")}><Form form={grant} layout="inline" onFinish={v=>a.run(()=>request('proxy/realms/'+v.realm_id+'/grants/'+v.nas_id,'PUT'))}><Form.Item name="realm_id" rules={[{required:true}]}><Select placeholder={t("Realm")} style={{minWidth:180}} options={(d.data??[]).map(x=>({value:x.id,label:x.realm}))}/></Form.Item><Form.Item name="nas_id" rules={[{required:true}]}><Select placeholder={t("NAS")} style={{minWidth:180}} options={(n.data??[]).map(x=>({value:x.id,label:x.shortname}))}/></Form.Item><Button htmlType="submit" loading={a.busy}>{t("Разрешить")}</Button></Form></Card></Space>
}
