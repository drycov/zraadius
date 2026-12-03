import {createContext,useContext,useId,useState,type ReactNode} from 'react';
import {t} from '../i18n';
import {ChevronDown,LayersOutlined} from './icons';

const PlainContext=createContext(false);
export function PlainSections({children}:{children:ReactNode}){return <PlainContext.Provider value={true}>{children}</PlainContext.Provider>}
type Props={title:string;description?:string;meta?:string;children:ReactNode;open?:boolean;onToggle?:(open:boolean)=>void;defaultOpen?:boolean};
export default function Disclosure({title,description,meta,children,open,onToggle,defaultOpen=false}:Props){
 const [local,setLocal]=useState(defaultOpen);
 const expanded=open??local;
 const id=useId();
 const plain=useContext(PlainContext);
 if(plain&&open===undefined)return <section className="zr-plain-section"><header className="zr-section-heading"><h3>{title}</h3>{meta&&<span>{meta}</span>}{description&&<p>{description}</p>}</header><div className="zr-section-body">{children}</div></section>;
 return <section className="zr-disclosure">
  <button type="button" className="zr-disclosure-trigger" id={id+'-trigger'} aria-expanded={expanded} aria-controls={id+'-panel'} onClick={()=>{if(open===undefined)setLocal(!expanded);onToggle?.(!expanded)}}>
   <span className="zr-disclosure-symbol" aria-hidden="true"><LayersOutlined/></span>
   <span className="zr-disclosure-label"><strong>{title}</strong>{description&&<small>{description}</small>}</span>
   {meta&&<span className="zr-disclosure-meta">{meta}</span>}
   <ChevronDown className="zr-disclosure-chevron"/>
  </button>
  <div id={id+'-panel'} role="region" aria-labelledby={id+'-trigger'} hidden={!expanded} className="zr-disclosure-panel">{expanded?children:null}</div>
 </section>
}
export function GroupList<T extends {id:number|string;name:string;description?:string}>({items,loading,render}:{items:T[];loading:boolean;render:(item:T)=>ReactNode}){
 const [selected,setSelected]=useState<number|string>();
 const [query,setQuery]=useState('');
 const visible=items.filter(x=>(x.name+' '+(x.description??'')).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
 return <div className="zr-group-list">
  <div className="zr-group-toolbar"><input className="zr-input" type="search" aria-label={t('Поиск групп')} placeholder={t('Поиск по имени или описанию')} value={query} onChange={e=>setQuery(e.target.value)}/><span className="zr-muted">{visible.length} / {items.length}</span></div>
  {loading?<div role="status" className="zr-group-empty">{t('Загрузка групп…')}</div>:visible.length?visible.map(x=><Disclosure key={x.id} title={x.name} description={x.description} open={selected===x.id} onToggle={v=>setSelected(v?x.id:undefined)}>{render(x)}</Disclosure>):<div className="zr-group-empty">{query?t('Группы не найдены'):t('Нет групп. Создайте первую группу.')}</div>}
 </div>
}
