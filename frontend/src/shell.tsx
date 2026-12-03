import React,{useEffect,useMemo,useRef,useState} from 'react';
import {LANGS,setLang,t,useLang} from './i18n';
import {setTheme,useTheme,type ThemeChoice} from './theme';
import {routes,sections,routeByKey,sectionTitle,type RouteMeta} from './nav';
import {Alert,Button,Modal,Space,Tag} from './ui';
import {ChevronRight,ChevronsLeft,ChevronsRight,LogoutOutlined,MenuOutlined,MonitorOutlined,MoonOutlined,SearchOutlined,SunOutlined} from './ui/icons';

const isMac=typeof navigator!=='undefined'&&/Mac|iPhone|iPad/.test(navigator.platform);
const RAIL_KEY='zradius.sidebar.rail';
function readRail(){try{return localStorage.getItem(RAIL_KEY)==='1'}catch{return false}}

export function Brand(){
 return <div className="zr-brand"><span className="zr-brand__mark" aria-hidden="true">ZR</span><span className="zr-brand__text"><span className="zr-brand__name">ZRADIUS</span><span className="zr-brand__sub">{t('AAA-консоль')}</span></span></div>
}

export function LangSwitch(){
 const lang=useLang();
 return <div className="zr-seg" role="group" aria-label={t('Язык интерфейса')}>{LANGS.map(l=><button key={l.id} type="button" aria-pressed={lang===l.id} onClick={()=>setLang(l.id)}>{l.label}</button>)}</div>
}
export function ThemeSwitch(){
 const theme=useTheme();
 const items:{id:ThemeChoice;label:string;icon:React.ReactNode}[]=[{id:'system',label:t('Как в системе'),icon:<MonitorOutlined/>},{id:'light',label:t('Светлая тема'),icon:<SunOutlined/>},{id:'dark',label:t('Тёмная тема'),icon:<MoonOutlined/>}];
 return <div className="zr-seg" role="group" aria-label={t('Тема оформления')}>{items.map(x=><button key={x.id} type="button" aria-pressed={theme===x.id} aria-label={x.label} title={x.label} onClick={()=>setTheme(x.id)}>{x.icon}</button>)}</div>
}

function Sidebar({items,active,onNavigate,rail,onToggleRail,onJump}:{items:RouteMeta[];active:string;onNavigate:(key:string)=>void;rail:boolean;onToggleRail:()=>void;onJump:()=>void}){
 return <aside className="zr-sidebar" aria-label={t('Боковая панель')}>
  <Brand/>
  <nav className="zr-nav" aria-label={t('Основная навигация')}>
   <button type="button" className="zr-nav__jump" onClick={onJump} title={t('Перейти к разделу')}><SearchOutlined/><span>{t('Перейти…')}</span><kbd>{isMac?'⌘K':'Ctrl K'}</kbd></button>
   {sections.map(section=>{
    const list=items.filter(r=>r.section===section.key);
    if(!list.length)return null;
    return <div key={section.key} className="zr-nav__section" role="group" aria-label={t(section.title)}>
     <span className="zr-nav__heading">{t(section.title)}</span>
     {list.map(r=><button key={r.key} type="button" className="zr-nav__link" aria-current={r.key===active?'page':undefined} title={rail?t(r.title):undefined} onClick={()=>onNavigate(r.key)}>{r.icon}<span>{t(r.title)}</span></button>)}
    </div>
   })}
  </nav>
  <div className="zr-sidebar__foot">
   <span className="zr-sidebar__version">v0.1.0-alpha</span>
   <Button className="zr-sidebar__rail-toggle" ghost size="small" icon={rail?<ChevronsRight/>:<ChevronsLeft/>} aria-label={rail?t('Развернуть панель'):t('Свернуть панель')} title={rail?t('Развернуть панель'):t('Свернуть панель')} onClick={onToggleRail}/>
  </div>
 </aside>
}

function CommandPalette({open,items,onClose,onNavigate}:{open:boolean;items:RouteMeta[];onClose:()=>void;onNavigate:(key:string)=>void}){
 const [query,setQuery]=useState('');const [index,setIndex]=useState(0);const input=useRef<HTMLInputElement>(null);
 useEffect(()=>{if(open){setQuery('');setIndex(0);window.setTimeout(()=>input.current?.focus(),0)}},[open]);
 const q=query.trim().toLocaleLowerCase();
 const found=items.filter(r=>!q||[t(r.title),r.title,r.key,r.keywords??'',sectionTitle(r.section)].join(' ').toLocaleLowerCase().includes(q));
 const go=(key:string)=>{onClose();onNavigate(key)};
 return <Modal open={open} title={t('Перейти к разделу')} footer={null} onCancel={onClose} className="zr-palette">
  <input ref={input} className="zr-palette__input" role="combobox" aria-expanded="true" aria-controls="zr-palette-list" aria-label={t('Поиск раздела')} placeholder={t('Название раздела…')} value={query}
   onChange={e=>{setQuery(e.target.value);setIndex(0)}}
   onKeyDown={e=>{if(e.key==='ArrowDown'){e.preventDefault();setIndex(i=>Math.min(i+1,found.length-1))}else if(e.key==='ArrowUp'){e.preventDefault();setIndex(i=>Math.max(i-1,0))}else if(e.key==='Enter'&&found[index]){e.preventDefault();go(found[index].key)}}}/>
  {found.length?<ul id="zr-palette-list" className="zr-palette__list" role="listbox">{found.map((r,i)=><li key={r.key}><button type="button" role="option" aria-selected={i===index} className="zr-palette__item" onMouseEnter={()=>setIndex(i)} onClick={()=>go(r.key)}>{r.icon}<span>{t(r.title)}</span><small>{sectionTitle(r.section)}</small></button></li>)}</ul>:<div className="zr-palette__empty">{t('Ничего не найдено')}</div>}
  <div className="zr-palette__hint"><span><kbd>↑</kbd> <kbd>↓</kbd> {t('выбор')}</span><span><kbd>Enter</kbd> {t('открыть')}</span><span><kbd>Esc</kbd> {t('закрыть')}</span></div>
 </Modal>
}

export function PageHeader({route,actions}:{route:RouteMeta;actions?:React.ReactNode}){
 return <header className="zr-page-head"><div className="zr-page-head__text"><h1>{route.icon}{t(route.title)}</h1><p>{t(route.description)}</p></div>{actions&&<div className="zr-page-head__actions">{actions}</div>}</header>
}


/** Keeps a failing page from blanking the whole console; also covers a stale chunk after a redeploy. */
class PageBoundary extends React.Component<{children:React.ReactNode},{error?:Error}>{
 state:{error?:Error}={};
 static getDerivedStateFromError(error:Error){return {error}}
 componentDidCatch(error:Error){console.error(error)}
 render(){
  const {error}=this.state;if(!error)return this.props.children;
  const chunk=/dynamically imported module|Loading chunk|Importing a module script failed/i.test(error.message);
  return <Alert type="error" message={chunk?t('Не удалось загрузить раздел. Возможно, консоль обновилась.'):t('Раздел не удалось отобразить')} description={chunk?undefined:<code>{error.message}</code>} action={<Space>{!chunk&&<Button size="small" onClick={()=>this.setState({error:undefined})}>{t('Повторить')}</Button>}<Button size="small" onClick={()=>location.reload()}>{t('Перезагрузить страницу')}</Button></Space>}/>;
 }
}

export function Shell({page,onNavigate,identity,onLogout,children}:{page:string;onNavigate:(key:string)=>void;identity?:{username:string;role:string};onLogout:()=>void;children:React.ReactNode}){
 const lang=useLang();
 const [rail,setRail]=useState(readRail);const [navOpen,setNavOpen]=useState(false);const [palette,setPalette]=useState(false);
 const items=useMemo(()=>routes.filter(r=>!r.adminOnly||identity?.role==='admin'),[identity?.role]);
 const route=routeByKey.get(page)??routes[0];
 useEffect(()=>{try{localStorage.setItem(RAIL_KEY,rail?'1':'0')}catch{/* storage unavailable */}},[rail]);
 useEffect(()=>{setNavOpen(false)},[page]);
 useEffect(()=>{document.title=t(route.title)+' · ZRADIUS'},[route.title,lang]);
 useEffect(()=>{const onKey=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setPalette(v=>!v)}};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[]);
 const navigate=(key:string)=>{setNavOpen(false);onNavigate(key)};
 const roleLabel=identity?.role==='admin'?t('Administrator'):identity?.role==='operator'?t('Operator'):identity?.role==='auditor'?t('Auditor'):identity?.role;
 return <div className={'zr-app'+(rail?' is-rail':'')+(navOpen?' is-nav-open':'')}>
  <Sidebar items={items} active={page} onNavigate={navigate} rail={rail} onToggleRail={()=>setRail(v=>!v)} onJump={()=>setPalette(true)}/>
  <div className="zr-scrim" onClick={()=>setNavOpen(false)}/>
  <div className="zr-main">
   <div className="zr-topbar">
    <Button className="zr-topbar__menu" ghost icon={<MenuOutlined/>} aria-label={t('Меню')} aria-expanded={navOpen} onClick={()=>setNavOpen(v=>!v)}/>
    <div className="zr-crumbs"><span>{sectionTitle(route.section)}</span><ChevronRight/><b>{t(route.title)}</b></div>
    <div className="zr-topbar__group">
     <Button ghost size="small" icon={<SearchOutlined/>} aria-label={t('Перейти к разделу')} title={t('Перейти к разделу')+(isMac?' (⌘K)':' (Ctrl+K)')} onClick={()=>setPalette(true)}/>
     <LangSwitch/><ThemeSwitch/>
    </div>
    <div className="zr-user">
     <span className="zr-user__avatar" aria-hidden="true">{identity?.username.slice(0,2)}</span>
     <span className="zr-user__name">{identity?.username}</span>
     {roleLabel&&<Tag color={identity?.role==='admin'?'violet':'blue'} dot={false}>{roleLabel}</Tag>}
     <Button ghost size="small" icon={<LogoutOutlined/>} aria-label={t('Выход')} title={t('Выход')} onClick={onLogout}/>
    </div>
   </div>
   <main className="zr-content" id="main">
    <PageHeader route={route}/>
    <PageBoundary key={page}>{children}</PageBoundary>
   </main>
  </div>
  <CommandPalette open={palette} items={items} onClose={()=>setPalette(false)} onNavigate={navigate}/>
 </div>
}

export function AuthLayout({children}:{children:React.ReactNode}){
 useLang();
 return <div className="zr-auth">
  <aside className="zr-auth__aside">
   <Brand/>
   <div className="zr-auth__claim">
    <h2>{t('Единая точка управления AAA')}</h2>
    <p>{t('Учётные записи, политики доступа, NAS и RADIUS Accounting — в одной консоли оператора.')}</p>
    <div className="zr-auth__features">{['RADIUS','802.1X / EAP','L2TP / PPPoE','Hotspot','Device AAA','CoA / Disconnect'].map(x=><span key={x}>{x}</span>)}</div>
   </div>
   <div className="zr-auth__foot">ZRADIUS · FreeRADIUS management plane</div>
  </aside>
  <section className="zr-auth__panel">
   <div className="zr-auth__panel-top"><LangSwitch/><ThemeSwitch/></div>
   {children}
  </section>
 </div>
}
