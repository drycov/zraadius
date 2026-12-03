import {t} from './i18n';
import {useEffect,useRef,useState} from 'react';
import {Alert,App} from './ui';
import type {Request} from './api';
export const enc=encodeURIComponent;
/** Loads `path`. A refresh keeps the previous data on screen until the new response arrives. */
export function useData<T>(request:Request,path:string){
 const [data,setData]=useState<T>();
 const [error,setError]=useState('');
 const [loading,setLoading]=useState(true);
 const [revision,reload]=useState(0);
 const lastPath=useRef(path);
 useEffect(()=>{
  let active=true;setLoading(true);setError('');
  if(lastPath.current!==path){lastPath.current=path;setData(undefined)}
  request<T>(path).then(v=>{if(active)setData(v)}).catch(e=>{if(active){setError(String(e.message));setData(undefined)}}).finally(()=>{if(active)setLoading(false)});
  return()=>{active=false};
 },[request,path,revision]);
 return {data,error,loading,refresh:()=>reload(v=>v+1)};
}
export function Fault({error}:{error:string}){return error?<Alert type="error" message={t('Ошибка запроса')} description={error}/>:null}
export function useAction(refresh:()=>void){const {message}=App.useApp();const [busy,setBusy]=useState(false);return {busy,run:async(fn:()=>Promise<unknown>,done?:()=>void)=>{setBusy(true);try{await fn();message.success(t("Изменения сохранены"));done?.();refresh()}catch(e){message.error(e instanceof Error?e.message:t("Ошибка запроса"))}finally{setBusy(false)}}}}
