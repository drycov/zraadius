import type {ReactNode} from 'react';
import {t} from './i18n';
import {ActivityOutlined,AdminOutlined,AuditOutlined,CableOutlined,CertOutlined,DashboardOutlined,DictionaryOutlined,IdCardOutlined,LayersOutlined,NetworkOutlined,PolicyOutlined,ProxyOutlined,RouterOutlined,ServerOutlined,TeamOutlined,TunnelOutlined,UserOutlined,WandOutlined,WifiOutlined} from './ui/icons';

/* Titles and descriptions are source strings; render them through t(). */
/* hidden: reachable from the home page, the profile menu and Ctrl+K, but not listed in the sidebar. */
export type RouteMeta={key:string;title:string;description:string;icon:ReactNode;section:string;adminOnly?:boolean;hidden?:boolean;keywords?:string};
/* collapsible: folded by default, unfolds itself while one of its pages is open. Empty title: no heading. */
export type Section={key:string;title:string;collapsible?:boolean};

export const sections:Section[]=[
 {key:'start',title:''},
 {key:'access',title:'Пользователи и доступ'},
 {key:'network',title:'Сеть и оборудование'},
 {key:'control',title:'Контроль'},
 {key:'advanced',title:'Расширенные',collapsible:true},
 {key:'settings',title:'Настройки'},
];

export const routes:RouteMeta[]=[
 {key:'overview',section:'start',icon:<DashboardOutlined/>,title:'Главная',description:'Состояние системы и следующие шаги настройки.',keywords:'dashboard overview обзор'},
 {key:'users',section:'access',icon:<UserOutlined/>,title:'Пользователи',description:'Единый каталог учётных записей: создание, услуги, профили и блокировка.',keywords:'identity accounts'},
 {key:'groups',section:'access',icon:<TeamOutlined/>,title:'Группы',description:'Группы пользователей и наследуемые права.',keywords:'groups profiles'},
 {key:'policies',section:'access',icon:<PolicyOutlined/>,title:'Политики доступа',description:'Правила ALLOW/DENY, профили доступа и проверка соответствия.',keywords:'aaa allow deny rules'},
 {key:'device',section:'access',icon:<RouterOutlined/>,title:'Доступ к оборудованию',description:'Вход администраторов на роутеры и коммутаторы: роли RouterOS и права на NAS.',keywords:'device aaa routeros mikrotik login'},
 {key:'nas',section:'network',icon:<ServerOutlined/>,title:'NAS и подсети',description:'Роутеры и сети, которые обращаются к RADIUS: адрес или подсеть, shared secret, группы NAS.',keywords:'nas clients bng cidr'},
 {key:'services',section:'network',icon:<LayersOutlined/>,title:'Сервисы на NAS',description:'Какие услуги RADIUS включены на каждом NAS и группе.',keywords:'services aaa binding'},
 {key:'ppp',section:'network',icon:<TunnelOutlined/>,title:'VPN (L2TP)',description:'VPN-пользователи, PPP-профили, пулы, сессии и конфиг RouterOS.',keywords:'vpn l2tp ppp'},
 {key:'accounting',section:'control',icon:<ActivityOutlined/>,title:'Сессии',description:'Активные и завершённые сессии RADIUS, принудительное отключение.',keywords:'accounting sessions disconnect'},
 {key:'audit',section:'control',icon:<AuditOutlined/>,title:'Журнал действий',description:'Кто и что менял в консоли.',keywords:'audit log аудит'},
 {key:'hotspot',section:'advanced',icon:<WifiOutlined/>,title:'Hotspot и ваучеры',description:'Временные ваучеры Hotspot.',keywords:'voucher'},
 {key:'ipoe',section:'advanced',icon:<CableOutlined/>,title:'IPoE / MAC',description:'Привязки MAC/IP и Option 82.',keywords:'mac dhcp'},
 {key:'ipam',section:'advanced',icon:<NetworkOutlined/>,title:'IP-пулы',description:'Реестр IP-пулов и выделенных адресов.',keywords:'ipam pool address'},
 {key:'proxy',section:'advanced',icon:<ProxyOutlined/>,title:'RADIUS Proxy',description:'Realm и upstream-серверы проксирования.',keywords:'realm home server'},
 {key:'pki',section:'advanced',icon:<CertOutlined/>,title:'Сертификаты (PKI)',description:'Реестр публичных сертификатов для EAP-TLS.',keywords:'pki certificate eap tls'},
 {key:'dictionary',section:'advanced',icon:<DictionaryOutlined/>,title:'Словари RADIUS',description:'Атрибуты словарей FreeRADIUS.',keywords:'dictionary attributes vendor'},
 {key:'setup',section:'settings',hidden:true,icon:<WandOutlined/>,title:'Мастер настройки',description:'Пошаговая базовая настройка: NAS, сервисы и runtime-флаги.',keywords:'wizard setup'},
 {key:'iam',section:'settings',hidden:true,icon:<AdminOutlined/>,title:'Администраторы',description:'Учётные записи консоли, роли, сессии и сервисные токены.',adminOnly:true,keywords:'iam roles tokens'},
 {key:'account',section:'settings',hidden:true,icon:<IdCardOutlined/>,title:'Моя учётная запись',description:'Пароль, двухфакторная аутентификация и активные сессии.',keywords:'mfa password profile'},
];
export const routeKeys=routes.map(r=>r.key);
export const routeByKey=new Map(routes.map(r=>[r.key,r]));
export const sectionTitle=(key:string)=>{const title=sections.find(s=>s.key===key)?.title;return title?t(title):''};
