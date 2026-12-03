import React,{createContext,useCallback,useContext,useEffect,useMemo,useRef,useState} from 'react';
import {t} from '../i18n';
import {CheckCircleOutlined,CheckOutlined,CloseOutlined,CopyOutlined,ErrorOutlined,InfoOutlined,WarningOutlined} from './icons';
type Node=React.ReactNode;
type Style=React.CSSProperties;
type Children={children?:Node;className?:string;style?:Style};
const cx=(...parts:(string|false|null|undefined)[])=>parts.filter(Boolean).join(' ');

export function Spinner({label,large}:{label?:string;large?:boolean}){return <span className={cx('zr-spin',large&&'zr-spin--lg')} role="status" aria-label={label??t('Загрузка')}/>}
export const Spin=Spinner;

type ButtonProps=Omit<React.ButtonHTMLAttributes<HTMLButtonElement>,'type'>&{type?:'primary'|'default'|'text'|'link';htmlType?:'button'|'submit'|'reset';danger?:boolean;loading?:boolean;block?:boolean;icon?:Node;size?:'small'|'middle'|'large';ghost?:boolean};
export function Button({type,htmlType,danger,loading,block,icon,size,ghost,children,className,disabled,...rest}:ButtonProps){
 const iconOnly=!!icon&&(children===undefined||children===null||children===false);
 return <button {...rest} type={htmlType??'button'} disabled={disabled||loading} aria-busy={loading||undefined}
  className={cx('zr-btn',type==='primary'&&'zr-btn--primary',danger&&'zr-btn--danger',(ghost||type==='text'||type==='link')&&'zr-btn--ghost',size==='small'&&'zr-btn--sm',iconOnly&&'zr-btn--icon',block&&'zr-block',className)}>
  {loading?<Spinner/>:icon}{children!==undefined&&children!==null&&children!==false&&(typeof children==='string'?<span>{children}</span>:children)}
 </button>
}

export function Card({title,extra,children,className,style}:Children&{title?:Node;extra?:Node;loading?:boolean}){
 return <section className={cx('zr-card',className)} style={style}>
  {(title||extra)&&<header className="zr-card__head">{title?<h2 className="zr-card__title">{title}</h2>:<span className="zr-card__title"/>}{extra&&<div className="zr-card__extra">{extra}</div>}</header>}
  <div className="zr-card__body">{children}</div>
 </section>
}

const alertIcons={info:InfoOutlined,success:CheckCircleOutlined,warning:WarningOutlined,error:ErrorOutlined};
export function Alert({type='info',message,description,action}:{type?:'error'|'warning'|'info'|'success';message?:Node;description?:Node;showIcon?:boolean;action?:Node}){
 const Icon=alertIcons[type];
 return <div className={'zr-alert zr-alert--'+type} role={type==='error'?'alert':'status'}><Icon/><div className="zr-alert__body">{message&&<div className="zr-alert__title">{message}</div>}{description&&<div className="zr-alert__desc">{description}</div>}</div>{action}</div>
}

const tagColors:Record<string,string>={green:'green',success:'green',red:'red',error:'red',orange:'orange',warning:'orange',gold:'orange',blue:'blue',processing:'blue',cyan:'blue',purple:'violet',violet:'violet'};
export function Tag({color,children,dot}:{color?:string;children?:Node;dot?:boolean}){
 const tone=color?tagColors[color]:undefined;
 const showDot=dot??(tone==='green'||tone==='red'||tone==='orange');
 return <span className={cx('zr-tag',tone&&'zr-tag--'+tone,showDot&&'zr-tag--dot')}>{typeof children==='string'||typeof children==='number'?<span>{children}</span>:children}</span>
}

export function Space({direction,wrap,size,children,className,style,align}:Children&{direction?:'vertical'|'horizontal';wrap?:boolean;size?:'small'|'middle'|'large'|number;align?:'start'|'center'|'end'|'baseline'}){
 const gap=typeof size==='number'?size:size==='large'?16:size==='small'?6:direction==='vertical'?12:8;
 return <div className={cx('zr-space',direction==='vertical'&&'zr-stack',className)} style={{gap,flexWrap:wrap?'wrap':undefined,alignItems:align==='start'?'flex-start':align==='end'?'flex-end':align,...style}}>{children}</div>
}
export function Row({gutter,children,className,style}:Children&{gutter?:number|number[]}){const g=Array.isArray(gutter)?gutter:[gutter??12,gutter??12];return <div className={cx('zr-grid',className)} style={{columnGap:g[0],rowGap:g[1]??g[0],...style}}>{children}</div>}
export function Col({xs,md,span,children}:Children&{xs?:number;md?:number;span?:number;sm?:number;lg?:number;xl?:number}){return <div className="zr-col" style={{'--zr-xs':xs??span??24,'--zr-md':md??span??xs??24} as Style}>{children}</div>}

function CopyButton({text}:{text:string}){
 const [copied,setCopied]=useState(false);
 useEffect(()=>{if(!copied)return;const id=window.setTimeout(()=>setCopied(false),1600);return()=>clearTimeout(id)},[copied]);
 return <Button size="small" ghost icon={copied?<CheckOutlined/>:<CopyOutlined/>} aria-label={copied?t('Скопировано'):t('Копировать')} title={copied?t('Скопировано'):t('Копировать')} onClick={async()=>{try{await navigator.clipboard.writeText(text);setCopied(true)}catch{setCopied(false)}}}/>
}
function Text({children,type,copyable,style,code,strong}:Children&{type?:'secondary'|'danger'|'success'|'warning';copyable?:boolean|{text:string};code?:boolean;strong?:boolean}){
 const cls=type==='secondary'?'zr-muted':type==='danger'?'zr-text-danger':undefined;
 let body:Node=children;if(code)body=<code>{body}</code>;if(strong)body=<strong>{body}</strong>;
 if(!copyable)return <span className={cls} style={style}>{body}</span>;
 const text=typeof copyable==='object'?copyable.text:String(children);
 return <span className={cx('zr-copy',cls)} style={style}><span style={{minWidth:0}}>{body}</span><CopyButton text={text}/></span>
}
export const Typography={Text,Paragraph:Text};

export function QRCode({value,size=220}:{value:string;size?:number;color?:string;bgColor?:string;bordered?:boolean}){
 const ref=useRef<HTMLCanvasElement>(null);const [error,setError]=useState(false);
 useEffect(()=>{const canvas=ref.current;if(!canvas)return;void import('qrcode').then(QR=>QR.toCanvas(canvas,value,{width:size,margin:2,errorCorrectionLevel:'M'})).catch(()=>setError(true))},[value,size]);
 return error?<Alert type="error" message={t('QR недоступен — используйте ручной ключ')}/>:<canvas ref={ref} style={{borderRadius:6,background:'#fff',padding:6,alignSelf:'flex-start'}} aria-label={t('QR-код настройки MFA')}/>
}

export function StatCard({label,value,hint,tone,href,className}:{label:Node;value:Node;hint?:Node;tone?:'warning'|'danger'|'success';href?:string;className?:string}){
 const body=<><div className="zr-stat__label">{label}</div><div className="zr-stat__value">{value}</div>{hint&&<div className="zr-stat__hint">{hint}</div>}</>;
 const cls=cx('zr-stat',tone&&'zr-stat--'+tone,className);
 return href?<a className={cls} href={href}>{body}</a>:<div className={cls}>{body}</div>
}

/* Toast notifications: a small stack, newest last, each auto-dismissed. */
type ToastKind='success'|'warning'|'error';
type Message={success:(s:string)=>void;warning:(s:string)=>void;error:(s:string)=>void;info:(s:string)=>void};
const noop=()=>{};
const MessageContext=createContext<{message:Message}>({message:{success:noop,warning:noop,error:noop,info:noop}});
const toastIcons={success:CheckCircleOutlined,warning:WarningOutlined,error:ErrorOutlined};
function AppBase({children}:Children){
 const [toasts,setToasts]=useState<{kind:ToastKind;text:string;id:number}[]>([]);
 const seq=useRef(0);
 const dismiss=useCallback((id:number)=>setToasts(list=>list.filter(x=>x.id!==id)),[]);
 const push=useCallback((kind:ToastKind,text:string)=>{const id=++seq.current;setToasts(list=>[...list.slice(-3),{kind,text,id}]);window.setTimeout(()=>dismiss(id),kind==='error'?8000:4500)},[dismiss]);
 const message=useMemo(()=>({success:(s:string)=>push('success',s),warning:(s:string)=>push('warning',s),error:(s:string)=>push('error',s),info:(s:string)=>push('success',s)}),[push]);
 return <MessageContext.Provider value={{message}}>{children}<div className="zr-toasts" aria-live="polite">{toasts.map(x=>{const Icon=toastIcons[x.kind];return <div key={x.id} className={'zr-toast zr-toast--'+x.kind} role={x.kind==='error'?'alert':'status'}><Icon/><div className="zr-toast__text">{x.text}</div><Button size="small" ghost icon={<CloseOutlined/>} aria-label={t('Закрыть')} onClick={()=>dismiss(x.id)}/></div>})}</div></MessageContext.Provider>
}
export const App=Object.assign(AppBase,{useApp:()=>useContext(MessageContext)});

/** Empty placeholder used by tables and lists. */
export function Empty({children}:{children?:Node}){return <div className="zr-empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13l3.5 7v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6Z"/></svg><span>{children??t('Нет данных')}</span></div>}
