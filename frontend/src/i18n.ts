import {useSyncExternalStore} from 'react';
import ru from './locales/ru';

/*
 * Source strings in the code are the keys. Most are Russian, some are English
 * (technical labels). `en` translates Russian sources to English, `ru` translates
 * English sources to Russian. A missing entry falls back to the source text, so
 * technical terms such as NAS, RADIUS or CoA need no entry at all.
 */
export type Lang='ru'|'en';
export const LANGS:{id:Lang;label:string}[]=[{id:'ru',label:'RU'},{id:'en',label:'EN'}];
const KEY='zradius.lang';
const listeners=new Set<()=>void>();
function initial():Lang{
 try{const v=localStorage.getItem(KEY);if(v==='ru'||v==='en')return v}catch{/* storage unavailable */}
 return 'ru';
}
let current:Lang=initial();
if(typeof document!=='undefined')document.documentElement.lang=current;

export function getLang():Lang{return current}
/** Loads the dictionary for `lang` (English is a separate chunk, fetched on first use). */
export async function loadLang(lang:Lang=current):Promise<void>{
 if(lang==='en'&&!dictionaries.en)dictionaries.en=(await import('./locales/en')).default;
}
export async function setLang(next:Lang){
 if(next===current)return;
 try{await loadLang(next)}catch{/* chunk failed: keep the current language */return}
 current=next;
 try{localStorage.setItem(KEY,next)}catch{/* storage unavailable */}
 document.documentElement.lang=next;
 listeners.forEach(fn=>fn());
}
function subscribe(fn:()=>void){listeners.add(fn);return()=>{listeners.delete(fn)}}
/** Re-renders the caller when the language changes. Use once near the root. */
export function useLang():Lang{return useSyncExternalStore(subscribe,getLang,getLang)}

const dictionaries:Partial<Record<Lang,Record<string,string>>>={ru};
/** Translate a source string. `{0}`, `{1}`… are replaced with the extra arguments. */
export function t(source:string,...args:unknown[]):string{
 const text=dictionaries[current]?.[source]??source;
 return args.length?text.replace(/\{(\d+)\}/g,(m,i)=>{const v=args[Number(i)];return v===undefined?m:String(v)}):text;
}
/** A map of labels that is translated on every read, for module-level constants. */
export function lazyT<T extends object>(source:T):T{
 return new Proxy(source,{get(target,key,receiver){const v=Reflect.get(target,key,receiver);return typeof v==='string'?t(v):v}});
}
/** Locale for Intl / toLocaleString. */
export function locale():string{return current==='ru'?'ru-RU':'en-GB'}
