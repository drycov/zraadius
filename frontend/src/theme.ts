import {useEffect,useSyncExternalStore} from 'react';
export type ThemeChoice='system'|'dark'|'light';
const KEY='zradius.theme';
const listeners=new Set<()=>void>();
function read():ThemeChoice{try{const v=localStorage.getItem(KEY);if(v==='dark'||v==='light'||v==='system')return v}catch{/* storage unavailable */}return 'system'}
let choice:ThemeChoice=read();
const media=typeof window!=='undefined'?window.matchMedia('(prefers-color-scheme: light)'):null;
export function resolvedTheme():'dark'|'light'{return choice==='system'?(media?.matches?'light':'dark'):choice}
function apply(){document.documentElement.setAttribute('data-theme',resolvedTheme())}
if(typeof document!=='undefined')apply();
export function setTheme(next:ThemeChoice){choice=next;try{localStorage.setItem(KEY,next)}catch{/* storage unavailable */}apply();listeners.forEach(fn=>fn())}
const subscribe=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn)}};
const get=()=>choice;
/** Current theme choice; follows the OS setting while the choice is "system". */
export function useTheme():ThemeChoice{
 const value=useSyncExternalStore(subscribe,get,get);
 useEffect(()=>{if(!media)return;const update=()=>{if(choice==='system')apply()};media.addEventListener('change',update);return()=>media.removeEventListener('change',update)},[]);
 return value;
}
