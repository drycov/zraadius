import React,{createContext,useContext,useEffect,useId,useRef,useState,useSyncExternalStore} from 'react';
import {t} from '../i18n';
type Node=React.ReactNode;type Style=React.CSSProperties;type Children={children?:Node;className?:string;style?:Style};
type Values=Record<string,any>;
type Rule={required?:boolean;min?:number;max?:number;pattern?:RegExp;message?:string};
type Field={name:string;rules:Rule[];child:React.ReactElement};
function makeForm(){
 let values:Values={},initial:Values={},errors:Record<string,string>={},revision=0,initialized=false,submitter:()=>void=()=>{};const listeners=new Set<()=>void>();const fields=new Map<string,Field>();
 const notify=()=>{revision++;listeners.forEach(fn=>fn())};
 return {subscribe:(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn)}},snapshot:()=>revision,values:()=>values,errors:()=>errors,fields,
 init:(v:Values)=>{initial={...v};if(!initialized){values={...initial,...values};initialized=true}},
 set:(name:string,v:unknown)=>{values={...values,[name]:v};errors={...errors,[name]:''};notify()},
 setFieldsValue:(v:Values)=>{values={...values,...v};errors={};notify()},
 resetFields:()=>{values={...initial};errors={};notify()},
 validate:()=>{const result:Values={};const next:Record<string,string>={};for(const [name,f] of fields){const v=values[name];result[name]=f.child.props.type==="checkbox"||f.child.type===Checkbox?(v??false):v;const empty=v===undefined||v===null||v===''||(Array.isArray(v)&&!v.length);for(const rule of f.rules){if(rule.required&&empty){next[name]=rule.message??t('Обязательное поле');break}if(!empty&&((rule.min!==undefined&&String(v).length<rule.min)||(rule.max!==undefined&&String(v).length>rule.max)||(rule.pattern&&!rule.pattern.test(String(v))))){next[name]=rule.message??(rule.min!==undefined&&String(v).length<rule.min?t('Минимум {0} символов',rule.min):t('Проверьте значение'));break}}}errors=next;notify();return Object.keys(next).length?null:result},
 bind:(fn:()=>void)=>{submitter=fn;return()=>{submitter=()=>{}}},submit:()=>submitter()};
}
type FormInstance=ReturnType<typeof makeForm>;
const FormContext=createContext<{form:FormInstance;disabled:boolean}|null>(null);
function useForm():[FormInstance]{const ref=useRef<FormInstance>();if(!ref.current)ref.current=makeForm();return [ref.current]}
function FormBase({form:external,initialValues,layout,disabled=false,onFinish,children,style,className}:Children&{form?:FormInstance;initialValues?:Values;layout?:'inline'|'vertical'|'horizontal';disabled?:boolean;onFinish?:(v:Values)=>unknown}){
 const [local]=useForm();const form=external??local;const ref=useRef<HTMLFormElement>(null);form.init(initialValues??{});
 useEffect(()=>form.bind(()=>ref.current?.requestSubmit()),[form]);
 return <FormContext.Provider value={{form,disabled}}><form ref={ref} noValidate className={'zr-form'+(layout==='inline'?' zr-form-inline':'')+(className?' '+className:'')} style={style} onSubmit={e=>{e.preventDefault();if(disabled)return;const v=form.validate();if(v)void onFinish?.(v)}}>{children}</form></FormContext.Provider>
}
type FormItemProps={name?:string;label?:Node;required?:boolean;rules?:Rule[];valuePropName?:'checked';extra?:Node;children:React.ReactElement};
function FieldLabel({htmlFor,label,required}:{htmlFor:string;label:Node;required?:boolean}){
 return <label className={'zr-field__label'+(required?' is-required':'')} htmlFor={htmlFor}>{label}</label>
}
function FormItem(props:FormItemProps){return props.name===undefined?<PlainFormItem {...props}/>:<BoundFormItem {...props} name={props.name}/>}
// Without `name` the item is only a labelled wrapper: the child keeps its own value/onChange.
function PlainFormItem({label,required,extra,children}:FormItemProps){
 const id=useId();const child=React.cloneElement(children,{id:children.props.id??id});
 return <div className={'zr-field'+(label?'':' zr-field--unlabelled')}>{label&&<FieldLabel htmlFor={child.props.id} label={label} required={required}/>}{child}{extra&&<div className="zr-muted zr-field-extra">{extra}</div>}</div>
}
function BoundFormItem({name,label,required,rules=[],valuePropName,extra,children}:FormItemProps&{name:string}){
 const ctx=useContext(FormContext);if(!ctx)throw new Error('Form.Item outside Form');const {form,disabled}=ctx;const id=useId();
 useSyncExternalStore(form.subscribe,form.snapshot,form.snapshot);
 useEffect(()=>{form.fields.set(name,{name,rules,child:children});return()=>{form.fields.delete(name)}},[form,name,rules,children]);
 const v=form.values()[name];const error=form.errors()[name];const checked=valuePropName==='checked';
 const isRequired=required??rules.some(r=>r.required);
 const child=React.cloneElement(children,{id,name,...(!label&&!children.props['aria-label']&&children.props.placeholder?{'aria-label':children.props.placeholder}:{}),disabled:disabled||children.props.disabled,'aria-invalid':!!error,'aria-describedby':error?id+'-error':undefined,...(checked?{checked:v??false}:{value:v??''}),onChange:(arg:any)=>{const next=arg?.target?(checked?arg.target.checked:arg.target.value):arg;form.set(name,next);children.props.onChange?.(arg)}});
 return <div className={'zr-field'+(label?'':' zr-field--unlabelled')}>{label&&<FieldLabel htmlFor={id} label={label} required={isRequired}/>}{child}{extra&&!error&&<div className="zr-muted zr-field-extra">{extra}</div>}{error&&<div id={id+'-error'} className="zr-field__error" role="alert">{error}</div>}</div>
}
export const Form=Object.assign(FormBase,{Item:FormItem,useForm});

function InputBase(props:React.InputHTMLAttributes<HTMLInputElement>){return <input {...props} className={'zr-input'+(props.className?' '+props.className:'')}/>}
function Password(props:React.InputHTMLAttributes<HTMLInputElement>){
 const [visible,setVisible]=useState(false);
 const label=visible?t('Скрыть пароль'):t('Показать пароль');
 return <span className="zr-password"><InputBase {...props} type={visible?'text':'password'}/><button type="button" className="zr-password-toggle" disabled={props.disabled} aria-label={label} aria-pressed={visible} title={label} onClick={()=>setVisible(v=>!v)}>{visible
  ?<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><path d="M1 1l22 22"/></svg>
  :<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>}</button></span>
}
function Search(props:React.InputHTMLAttributes<HTMLInputElement>){return <InputBase type="search" {...props}/>}
function TextArea(props:React.TextareaHTMLAttributes<HTMLTextAreaElement>){return <textarea {...props} className={'zr-input'+(props.className?' '+props.className:'')}/>}
export const Input=Object.assign(InputBase,{Password,Search,TextArea});
export function InputNumber({value,onChange,min,max,...rest}:Omit<React.InputHTMLAttributes<HTMLInputElement>,'onChange'|'value'> & {value?:number|string|null;onChange?:(v:number|null)=>void}){return <InputBase {...rest} type="number" min={min} max={max} value={value??''} onChange={e=>onChange?.(e.target.value===''?null:e.target.valueAsNumber)}/>}
export function Checkbox({children,...props}:React.InputHTMLAttributes<HTMLInputElement>){return <label className="zr-checkbox"><input {...props} type="checkbox"/>{children}</label>}
type Option={value:string|number;label:Node};
export function Select({options=[],value,onChange,mode,placeholder,allowClear,disabled,style,id,name,className,...aria}: {options?:Option[];value?:any;onChange?:(v:any)=>void;mode?:'multiple';placeholder?:string;allowClear?:boolean;disabled?:boolean;style?:Style;id?:string;name?:string;className?:string;'aria-label'?:string;'aria-invalid'?:boolean;'aria-describedby'?:string}){
 const multiple=mode==='multiple';const index=(v:any)=>{const i=options.findIndex(o=>o.value===v);return i<0?'':String(i)};
 // A Select outside Form.Item has no <label>: fall back to the placeholder as its accessible name.
 return <select {...aria} aria-label={aria['aria-label']??(id?undefined:placeholder)} id={id} name={name} className={'zr-input zr-select'+(className?' '+className:'')} multiple={multiple} disabled={disabled} style={style} value={multiple?(Array.isArray(value)?value.map(index).filter(Boolean):[]):index(value)} onChange={e=>{if(multiple)onChange?.(Array.from(e.target.selectedOptions).map(o=>options[Number(o.value)].value));else onChange?.(e.target.value===''?undefined:options[Number(e.target.value)].value)}}>{!multiple&&<option value="" disabled={!allowClear}>{placeholder??t('Выберите значение')}</option>}{options.map((o,i)=><option key={String(o.value)} value={String(i)}>{o.label}</option>)}</select>
}
