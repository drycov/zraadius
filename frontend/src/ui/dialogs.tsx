import React,{useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {t} from '../i18n';
import {Button} from './primitives';
import {CloseOutlined,WarningOutlined} from './icons';
type Node=React.ReactNode;type Style=React.CSSProperties;type Children={children?:Node;className?:string;style?:Style};

export function Modal({open,title,children,footer,onCancel,onOk,confirmLoading,cancelButtonProps,wide,size,okText,cancelText,okDanger,className}:Children&{open:boolean;wide?:boolean;size?:'sm'|'md'|'wide';title?:Node;footer?:Node;onCancel?:()=>void;onOk?:()=>void;confirmLoading?:boolean;destroyOnClose?:boolean;cancelButtonProps?:{style?:Style};okText?:Node;cancelText?:Node;okDanger?:boolean}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const d=ref.current;if(open&&d&&!d.open)d.showModal();else if(!open&&d?.open)d.close()},[open]);
 if(!open)return null;
 const variant=wide||size==='wide'?' zr-dialog--wide':size==='sm'?' zr-dialog--sm':'';
 return createPortal(<dialog ref={ref} className={'zr-dialog'+variant+(className?' '+className:'')} aria-label={typeof title==='string'?title:undefined}
  onCancel={e=>{e.preventDefault();if(!confirmLoading)onCancel?.()}}
  onMouseDown={e=>{if(e.target===e.currentTarget&&!confirmLoading)onCancel?.()}}>
  <div className="zr-dialog__head"><h3>{title}</h3><Button ghost size="small" icon={<CloseOutlined/>} disabled={confirmLoading} aria-label={t('Закрыть')} onClick={onCancel}/></div>
  <div className="zr-dialog__body">{children}</div>
  {footer!==null&&<div className="zr-dialog__foot">{footer??<><Button style={cancelButtonProps?.style} disabled={confirmLoading} onClick={onCancel}>{cancelText??t('Отмена')}</Button><Button type="primary" danger={okDanger} loading={confirmLoading} onClick={onOk??onCancel}>{okText??'OK'}</Button></>}</div>}
 </dialog>,document.body)
}

/** Confirmation dialog wrapped around a trigger element. */
export function Popconfirm({title,description,onConfirm,okText,children,disabled}:{title:Node;description?:Node;onConfirm:()=>unknown;okText?:Node;okType?:string;disabled?:boolean;children:React.ReactElement}){
 const [open,setOpen]=useState(false);const [busy,setBusy]=useState(false);
 const danger=!!children.props.danger;
 return <>{React.cloneElement(children,{onClick:(e:any)=>{e.preventDefault();if(!disabled)setOpen(true)}})}
  <Modal open={open} size="sm" title={danger?t('Подтвердите удаление'):t('Подтвердите действие')} confirmLoading={busy} okText={okText??t('Подтвердить')} okDanger={danger} onCancel={()=>setOpen(false)}
   onOk={async()=>{setBusy(true);try{await onConfirm();setOpen(false)}finally{setBusy(false)}}}>
   <div className="zr-confirm"><WarningOutlined/><div><div>{title}</div>{description&&<div className="zr-confirm__text">{description}</div>}</div></div>
  </Modal></>
}
