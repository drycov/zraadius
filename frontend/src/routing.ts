import {useEffect,useState} from 'react';
import {routeKeys} from './nav';
const routes=new Set(routeKeys);
function read(){const route=location.hash.replace(/^#\/?/,'');return routes.has(route)?route:'overview'}
export function useRoute():[string,(page:string)=>void]{const [page,setPage]=useState(read);useEffect(()=>{const update=()=>setPage(read());window.addEventListener('hashchange',update);return()=>window.removeEventListener('hashchange',update)},[]);return [page,(next)=>{if(routes.has(next)){location.hash='/'+next;setPage(next)}}]}
