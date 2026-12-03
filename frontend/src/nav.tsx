import type {ReactNode} from 'react';
import {t} from './i18n';
import {ActivityOutlined,AdminOutlined,AuditOutlined,CableOutlined,CertOutlined,DashboardOutlined,DictionaryOutlined,IdCardOutlined,LayersOutlined,NetworkOutlined,PolicyOutlined,ProxyOutlined,RouterOutlined,ServerOutlined,TeamOutlined,TunnelOutlined,UserOutlined,WandOutlined,WifiOutlined} from './ui/icons';

/* Titles and descriptions are source strings; render them through t(). */
export type RouteMeta={key:string;title:string;description:string;icon:ReactNode;section:string;adminOnly?:boolean;keywords?:string};
export type Section={key:string;title:string};

export const sections:Section[]=[
 {key:'monitoring',title:'Мониторинг'},
 {key:'access',title:'Доступ'},
 {key:'services',title:'Услуги'},
 {key:'infra',title:'Инфраструктура'},
 {key:'admin',title:'Администрирование'},
];

export const routes:RouteMeta[]=[
 {key:'overview',section:'monitoring',icon:<DashboardOutlined/>,title:'Обзор',description:'Состояние реестра, сессий и аудита за последние сутки.',keywords:'dashboard'},
 {key:'accounting',section:'monitoring',icon:<ActivityOutlined/>,title:'Accounting',description:'Записи RADIUS Accounting, фильтры и принудительное завершение сессий.',keywords:'sessions disconnect'},
 {key:'audit',section:'monitoring',icon:<AuditOutlined/>,title:'Аудит',description:'Журнал операций администраторов консоли.',keywords:'log'},
 {key:'users',section:'access',icon:<UserOutlined/>,title:'Пользователи',description:'Единый каталог учётных записей, сервисы, профили и миграция Legacy.',keywords:'identity accounts'},
 {key:'groups',section:'access',icon:<TeamOutlined/>,title:'Группы и профили',description:'Глобальные группы, наследуемые права и группы Legacy RADIUS.',keywords:'groups'},
 {key:'policies',section:'access',icon:<PolicyOutlined/>,title:'Политики AAA',description:'Каталог политик ALLOW/DENY, профили доступа и соответствие.',keywords:'allow deny rules'},
 {key:'ppp',section:'services',icon:<TunnelOutlined/>,title:'L2TP / PPP',description:'VPN-пользователи, PPP-профили, пулы, сессии и мониторинг.',keywords:'vpn l2tp ppp'},
 {key:'hotspot',section:'services',icon:<WifiOutlined/>,title:'Hotspot и ваучеры',description:'Временные ваучеры Hotspot.',keywords:'voucher'},
 {key:'ipoe',section:'services',icon:<CableOutlined/>,title:'IPoE / MAC',description:'Привязки MAC/IP и Option 82.',keywords:'mac dhcp'},
 {key:'device',section:'services',icon:<RouterOutlined/>,title:'Device AAA',description:'Доступ администраторов к сетевому оборудованию.',keywords:'routeros mikrotik login'},
 {key:'nas',section:'infra',icon:<ServerOutlined/>,title:'NAS',description:'Реестр сетевых устройств доступа и группы NAS.',keywords:'clients bng'},
 {key:'services',section:'infra',icon:<LayersOutlined/>,title:'Сервисы AAA',description:'Привязка сервисов AAA к NAS и группам.',keywords:'binding'},
 {key:'ipam',section:'infra',icon:<NetworkOutlined/>,title:'IPAM / IP-пулы',description:'Реестр IP-пулов и выделенных адресов.',keywords:'pool address'},
 {key:'proxy',section:'infra',icon:<ProxyOutlined/>,title:'RADIUS Proxy',description:'Realm и upstream-серверы проксирования.',keywords:'realm home server'},
 {key:'pki',section:'infra',icon:<CertOutlined/>,title:'PKI / сертификаты',description:'Реестр публичных сертификатов для EAP-TLS.',keywords:'certificate eap tls'},
 {key:'dictionary',section:'infra',icon:<DictionaryOutlined/>,title:'Словари',description:'Атрибуты словарей FreeRADIUS.',keywords:'attributes vendor'},
 {key:'setup',section:'admin',icon:<WandOutlined/>,title:'Мастер настройки',description:'Пошаговая базовая настройка: NAS, сервисы и runtime-флаги.',keywords:'wizard'},
 {key:'iam',section:'admin',icon:<AdminOutlined/>,title:'Администраторы / IAM',description:'Учётные записи консоли, роли, сессии и сервисные токены.',adminOnly:true,keywords:'roles tokens'},
 {key:'account',section:'admin',icon:<IdCardOutlined/>,title:'Моя учётная запись',description:'Пароль, двухфакторная аутентификация и активные сессии.',keywords:'mfa password'},
];
export const routeKeys=routes.map(r=>r.key);
export const routeByKey=new Map(routes.map(r=>[r.key,r]));
export const sectionTitle=(key:string)=>t(sections.find(s=>s.key===key)?.title??'');
